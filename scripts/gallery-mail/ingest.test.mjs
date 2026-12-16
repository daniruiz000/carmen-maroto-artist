import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { blank, verifyHeaders, prepareUpdate, normalizeImage } from './ingest.mjs';
const headers = subject => [
  {name:'Received',value:'from mail-example.google.com by mx.google.com with ESMTPS;'},
  {name:'Authentication-Results',value:'mx.google.com; dkim=pass header.i=@gmail.com; dmarc=pass (p=NONE) header.from=gmail.com'},
  {name:'From',value:'Carmen <carmen0maroto@gmail.com>'},{name:'Subject',value:subject}
];
const photo = await sharp({create:{width:435,height:800,channels:3,background:'#9F3F25'}}).jpeg().toBuffer();
test('a verified message publishes the entire vertical photo with a stable new code', async () => {
  const first = await prepareUpdate({catalogue:blank(),messageId:'abcdef01',headers:headers('Añadir: Atardecer'),image:photo});
  assert.equal(first.code,'CM-011');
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
test('retirement is reversible and only accepts a known exact code', async () => {
  const ret = await prepareUpdate({catalogue:blank(),messageId:'abcdef03',headers:headers('Retirar: CM-003')});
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
