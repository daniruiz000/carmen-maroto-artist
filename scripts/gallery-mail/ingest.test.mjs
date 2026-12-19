import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { blank, parseCatalog, publicArtworkText, verifyHeaders, prepareUpdate, normalizeImage } from './ingest.mjs';
const headers = subject => [
  {name:'Received',value:'from mail-example.google.com by mx.google.com with ESMTPS;'},
  {name:'Authentication-Results',value:'mx.google.com; dkim=pass header.i=@gmail.com; dmarc=pass (p=NONE) header.from=gmail.com'},
  {name:'From',value:'Carmen <carmen0maroto@gmail.com>'},{name:'Subject',value:subject}
];
const photo = await sharp({create:{width:435,height:800,channels:3,background:'#9F3F25'}}).jpeg().toBuffer();
test('a verified message publishes the entire vertical photo with a stable new code', async () => {
  const first = await prepareUpdate({catalogue:blank(),messageId:'abcdef01',headers:headers('Añadir: Atardecer'),image:photo});
  assert.equal(first.code,'CM-001');
  assert.equal(first.catalogue.works[0].code,'CM-001');
  assert.equal(first.catalogue.works[0].title,'Atardecer');
  const m = await sharp(first.imageBytes).metadata();
  assert.equal(m.format,'webp');
  assert.equal(m.width,435);
  assert.equal(m.height,800);
  assert.equal(m.exif,undefined);
  assert.ok(!JSON.stringify(first.catalogue).includes('abcdef01'));
});
test('replays and photo duplicates are ignored', async () => {
  const args = {catalogue:blank(),messageId:'abcdef01',headers:headers('Añadir: Atardecer'),image:photo};
  const first = await prepareUpdate(args);
  assert.equal((await prepareUpdate({...args,catalogue:first.catalogue})).code,'mensaje-ya-procesado');
  assert.equal((await prepareUpdate({...args,catalogue:first.catalogue,messageId:'abcdef02'})).code,'foto-ya-registrada');
});
test('legacy retirement still accepts an existing original during rollout', async () => {
  const ret = await prepareUpdate({catalogue:{version:1,nextId:11,processed:[],hidden:[],works:[]},messageId:'abcdef03',headers:headers('Retirar: CM-003')});
  assert.equal(ret.changed,true);
  assert.deepEqual(ret.catalogue.hidden,[2]);
  assert.equal(ret.catalogue.works.length,0);
  await assert.rejects(prepareUpdate({catalogue:ret.catalogue,messageId:'abcdef04',headers:headers('Retirar: CM-999')}), {code:'obra-no-encontrada'});
  await assert.rejects(prepareUpdate({catalogue:ret.catalogue,messageId:'abcdef05',headers:headers('Retirar: Atardecer')}), {code:'codigo-no-valido'});
});
test('rejects forged sender evidence, injected command titles and malformed images', async () => {
  const fake=headers('Añadir: prueba');
  fake[1].value='mx.google.com; dkim=fail header.i=@gmail.com; dmarc=fail header.from=gmail.com';
  fake.push(headers('Añadir: prueba')[1]);
  assert.throws(()=>verifyHeaders(fake), {code:'autenticacion-gmail-no-valida'});
  assert.throws(()=>verifyHeaders(headers('Añadir: <script>')), {code:'titulo-no-valido'});
  await assert.rejects(normalizeImage(Buffer.from('not an image')), {code:'adjunto-imagen-no-valida'});
});

test('unified retirement treats an original and an emailed work equally', async () => {
  const old = {id:0,code:'CM-001',title:'Original',images:['galeria-obras/originales/cuadro0.jpg'],framing:'cover',status:'published'};
  const cat = {...blank(),nextId:2,works:[old]};
  const add = await prepareUpdate({catalogue:cat,messageId:'abcdef11',headers:headers('Añadir: Atardecer'),image:photo});
  assert.equal(add.code,'CM-002');
  const first = await prepareUpdate({catalogue:add.catalogue,messageId:'abcdef12',headers:headers('Retirar: CM-001')});
  const both = await prepareUpdate({catalogue:first.catalogue,messageId:'abcdef13',headers:headers('Retirar: CM-002')});
  assert.deepEqual(both.catalogue.works.map(w => [w.code,w.status]),[['CM-001','retired'],['CM-002','retired']]);
  assert.deepEqual(both.catalogue.works[0].images,old.images);
  assert.equal(both.catalogue.nextId,3);
  assert.equal(old.status,'published');
  assert.equal((await prepareUpdate({catalogue:both.catalogue,messageId:'abcdef14',headers:headers('Retirar: CM-002')})).code,'obra-ya-retirada');
  await assert.rejects(prepareUpdate({catalogue:both.catalogue,messageId:'abcdef15',headers:headers('Retirar: CM-003')}),{code:'obra-no-encontrada'});
  assert.throws(() => parseCatalog({...cat,works:[{...old,code:'CM-009'}]}),{code:'catalogo-no-valido'});
  assert.throws(() => parseCatalog({...cat,works:[{...old,images:['../outside.jpg']}]}),{code:'catalogo-no-valido'});
});

test('uses Carmen’s text in preference to any generated reading', async () => {
  const authorText = 'La calma que queda al cerrar una puerta.';
  const added = await prepareUpdate({catalogue:blank(),messageId:'abcdef22',headers:headers('Añadir: Atardecer'),image:photo,authorText,generatedDescription:'Otra lectura del cuadro.'});
  assert.equal(added.descriptionSource,'author');
  assert.equal(added.catalogue.works[0].description,authorText);
});
test('blank or unsafe authored text uses only a valid generated description', async () => {
  const args = {catalogue:blank(),messageId:'abcdef23',headers:headers('Añadir: Atardecer'),image:photo};
  const empty = await prepareUpdate(args);
  assert.equal(empty.descriptionSource,null);
  assert.equal(empty.catalogue.works[0].description,undefined);
  const added = await prepareUpdate({...args,authorText:'Teléfono: 612 345 678',generatedDescription:'Queda la tranquilidad de un patio al caer la tarde.'});
  assert.equal(added.descriptionSource,'generated');
  assert.equal(added.catalogue.works[0].description,'Queda la tranquilidad de un patio al caer la tarde.');
  for (const unsafe of ['Hola Dani', 'www.example.test texto', 'Retirar: CM-001', 'Enviado a hola@example.test', 'Te mando la foto del cuadro', '<b>texto privado</b>']) assert.equal(publicArtworkText(unsafe),null);
});
test('withdrawal ignores any text and preserves the existing optional description', async () => {
  const added = await prepareUpdate({catalogue:blank(),messageId:'abcdef24',headers:headers('Añadir: Atardecer'),image:photo,authorText:'El eco de una tarde.'});
  const retired = await prepareUpdate({catalogue:added.catalogue,messageId:'abcdef25',headers:headers('Retirar: CM-001'),authorText:'Este texto no es parte de la obra.'});
  assert.equal(retired.catalogue.works[0].description,'El eco de una tarde.');
  assert.equal(retired.catalogue.works[0].status,'retired');
});

test('small subject typos are accepted without accepting an ambiguous command', () => {
  for (const subject of ['Añadir Fuerza','" Añadir Fuerza "','«Añadir: Fuerza»','“ Añadir Fuerza ”']) {
    assert.deepEqual(verifyHeaders(headers(subject)), {type:'add', title:'Fuerza'});
  }
  assert.deepEqual(verifyHeaders(headers('Retirar CM-011')), {type:'remove', id:10});
  for (const subject of ['AñadirFuerza','Añadir :','Añadir:: Fuerza','"Añadir Fuerza','Retirar Fuerza','Hola, añadir Fuerza']) {
    assert.throws(() => verifyHeaders(headers(subject)));
  }
});

test('retirement tolerates Obra or paired parentheses around one exact code only', () => {
  for (const [subject, id] of [
    ['Retirar (CM-015)', 14], ['Retirar Obra CM-009', 8],
    ['«Retirar: obra ( cm-015 )»', 14], ['Retirar: CM-009', 8],
  ]) assert.deepEqual(verifyHeaders(headers(subject)), {type:'remove', id});
  for (const subject of [
    'Retirar (CM-015', 'Retirar CM-015)', 'Retirar ((CM-015))', 'Retirar (Obra CM-015)',
    'Retirar (CM-015 CM-009)', 'Retirar CM-015 y CM-009', 'Retirar Obra CM-015, CM-009',
    'Retirar ObraCM-009', 'Retirar Todas (CM-015)', 'Retirar Obra CM-015 por favor',
    'Retirar Obra CM-000', 'Retirar (CM-15)', 'Retirar Obra CM-123456',
  ]) assert.throws(() => verifyHeaders(headers(subject)), {code:'codigo-no-valido'});
  assert.deepEqual(verifyHeaders(headers('Añadir Obra (CM-015)')), {type:'add', title:'Obra (CM-015)'});
});
