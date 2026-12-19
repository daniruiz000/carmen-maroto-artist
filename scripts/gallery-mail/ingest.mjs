import { createHash } from 'node:crypto';
import sharp from 'sharp';

const SENDER = 'carmen0maroto@gmail.com';
const hex = /^[a-f0-9]{64}$/;
export const blank = () => ({ version: 2, nextId: 1, processed: [], works: [] });
const reject = code => { throw Object.assign(new Error(code), { code }); };
const sha = value => createHash('sha256').update(value).digest('hex');
const name = (header, expected) => String(header.name ?? '').toLowerCase() === expected;
const commandRE = /^(a(?:ñ|n)adir|retirar)(?:\s*:\s*|\s+)(.+)$/iu;
const closingQuote = { '"': '"', '“': '”', '«': '»' };

export function verifyHeaders(headers) {
  if (!Array.isArray(headers)) reject('cabeceras-invalidas');
  const from = headers.filter(h => name(h, 'from'));
  if (from.length !== 1) reject('remitente-no-verificado');
  const mailbox = /^\s*(?:"(?:[^"\\]|\\.)*"|[^<>,\r\n]+)?\s*<\s*([^<>\s]+)\s*>\s*$/.exec(String(from[0].value))?.[1] ?? String(from[0].value).trim();
  if (mailbox.toLowerCase() !== SENDER) reject('remitente-no-verificado');

  // Never rely on From alone or on arbitrary later Authentication-Results.
  // Gmail adds the first result for its actual external MX handoff.
  const inbound = headers.findIndex(h => name(h, 'received') && /\bby mx\.google\.com\b/i.test(h.value));
  if (inbound < 0) reject('autenticacion-gmail-ausente');
  const nearest = headers.slice(inbound + 1).find(h => name(h, 'authentication-results'));
  const auth = String(nearest?.value ?? '');
  if (!/^\s*mx\.google\.com\s*;/i.test(auth) ||
      !/;\s*dkim\s*=\s*pass\b[^;]*\bheader\.(?:i|d)\s*=\s*"?@?gmail\.com(?=[\s;"(]|$)/i.test(auth) ||
      !/;\s*dmarc\s*=\s*pass\b[^;]*\bheader\.from\s*=\s*"?gmail\.com(?=[\s;"(]|$)/i.test(auth)) reject('autenticacion-gmail-no-valida');
  const subjects = headers.filter(h => name(h, 'subject'));
  if (subjects.length !== 1) reject('asunto-no-valido');
  const subject = String(subjects[0].value).normalize('NFC').trim();
  if (/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(subject)) reject('asunto-no-valido');
  const close = closingQuote[subject[0]];
  const command = close ? (subject.endsWith(close) ? subject.slice(1, -1).trim() : '') : subject;
  const m = commandRE.exec(command);
  if (!m) reject('orden-no-reconocida');
  const value = m[2].trim();
  if (!value || /^[:"“”«»]/u.test(value)) reject('asunto-no-valido');
  if (m[1].toLowerCase() === 'retirar') {
    const code = /^(?:obra\s+)?(?:\(\s*(CM-\d{3,5})\s*\)|(CM-\d{3,5}))$/iu.exec(value);
    if (!code) reject('codigo-no-valido');
    const id = Number((code[1] ?? code[2]).slice(3)) - 1;
    if (id < 0) reject('codigo-no-valido');
    return { type: 'remove', id };
  }
  if (!value || Array.from(value).length > 100 || /[<>@]/u.test(value) || /https?:|www\.|(?:\+?\d[\s.-]*){8,}/iu.test(value)) reject('titulo-no-valido');
  return { type: 'add', title: value };
}

const originalAsset = /^galeria-obras\/originales\/cuadro\d+\.jpg$/;

export function parseCatalog(cat) {
  if (!cat || ![1, 2].includes(cat.version) || !Number.isInteger(cat.nextId) ||
      cat.nextId < (cat.version === 1 ? 11 : 1) || cat.nextId > 100000 ||
      !Array.isArray(cat.works) || !Array.isArray(cat.processed) ||
      !cat.processed.every(x => typeof x === 'string' && hex.test(x))) reject('catalogo-no-valido');

  const seen = new Set();
  for (const w of cat.works) {
    if (!w || !Number.isInteger(w.id) || w.id < (cat.version === 1 ? 10 : 0) ||
        w.id >= cat.nextId - 1 || typeof w.title !== 'string' || !w.title.trim() ||
        w.title.length > 200 || seen.has(w.id)) reject('catalogo-no-valido');
    if (cat.version === 1) {
      if (typeof w.digest !== 'string' || !hex.test(w.digest) ||
          w.asset !== `galeria-obras/${w.digest}.webp`) reject('catalogo-no-valido');
    } else {
      if (w.code !== codeOf(w.id) || !['published', 'retired'].includes(w.status) ||
          !['cover', 'contain'].includes(w.framing) || !Array.isArray(w.images) ||
          !w.images.length || (w.explain !== undefined && typeof w.explain !== 'string') ||
          (w.alt !== undefined && typeof w.alt !== 'string')) reject('catalogo-no-valido');
      if (w.digest === undefined) {
        if (!w.images.every(asset => typeof asset === 'string' && originalAsset.test(asset))) reject('catalogo-no-valido');
      } else if (typeof w.digest !== 'string' || !hex.test(w.digest) || w.images.length !== 1 ||
                 w.images[0] !== `galeria-obras/${w.digest}.webp`) reject('catalogo-no-valido');
    }
    seen.add(w.id);
  }
  if (cat.version === 1 && (!Array.isArray(cat.hidden) ||
      !cat.hidden.every(x => Number.isInteger(x) && x >= 0 && (x < 10 || seen.has(x))))) reject('catalogo-no-valido');
  return structuredClone(cat);
}

export async function normalizeImage(bytes) {
  if (!Buffer.isBuffer(bytes) || !bytes.length || bytes.length > 18 * 1024 * 1024) reject('adjunto-tamano');
  let pipeline;
  try {
    pipeline = sharp(bytes, { limitInputPixels: 40_000_000, failOn: 'warning' });
    const data = await pipeline.metadata();
    if (!['jpeg', 'png', 'webp'].includes(data.format) || (data.pages ?? 1) !== 1 ||
        !data.width || !data.height || data.width * data.height > 40_000_000) reject('adjunto-formato');
    return await pipeline.rotate().resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true })
      .toColorspace('srgb').webp({ quality: 87, effort: 5 }).toBuffer();
  } catch (error) {
    if (error.code === 'adjunto-formato') throw error;
    reject('adjunto-imagen-no-valida');
  }
}

export const codeOf = id => `CM-${String(id + 1).padStart(3, '0')}`;


export function publicArtworkText(value) {
  if (typeof value !== 'string' || value.length > 700 ||
      /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value)) return null;
  const text = value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  if (Array.from(text).length > 420 || !/\p{L}.*\s.*\p{L}/u.test(text) ||
      /[<>@]|https?:|www\.|\bmailto:|(?:\+?\d[\s().-]*){8,}|\b(?:reti(?:ra|rar)|a(?:ñ|n)adir)\s*:|\b(?:tel[eé]fono|m[oó]vil|direcci[oó]n|correo)\s*:/iu.test(text) ||
      /^(?:hola\b|(?:te\s+)?adjunto\b|te (?:mando|env[ií]o) (?:la|una) (?:foto|imagen)\b|descripci[oó]n:)/iu.test(text)) return null;
  return text;
}

export async function prepareUpdate({ catalogue, messageId, headers, image = null, authorText = null, generatedDescription = null }) {
  const cat = parseCatalog(catalogue);
  if (typeof messageId !== 'string' || !/^[a-f0-9]{8,64}$/i.test(messageId)) reject('identificador-no-valido');
  const cmd = verifyHeaders(headers);
  const event = sha(`gmail:${messageId.toLowerCase()}`);
  const result = (changed, code, asset, imageBytes) => ({ changed, code, catalogue: cat, asset, imageBytes });
  if (cat.processed.includes(event)) return result(false, 'mensaje-ya-procesado');
  if (cmd.type === 'remove') {
    if (image) reject('retirar-no-admite-adjunto');
    const work = cat.works.find(x => x.id === cmd.id);
    if (cat.version === 1) {
      if (cmd.id >= 10 && !work) reject('obra-no-encontrada');
      if (cat.hidden.includes(cmd.id)) return result(false, 'obra-ya-retirada');
      cat.hidden.push(cmd.id);
    } else {
      if (!work) reject('obra-no-encontrada');
      if (work.status === 'retired') return result(false, 'obra-ya-retirada');
      work.status = 'retired';
    }
    cat.processed.push(event);
    return result(true, codeOf(cmd.id));
  }
  if (!image) reject('falta-foto');
  const imageBytes = await normalizeImage(image);
  const digest = sha(imageBytes);
  if (cat.works.some(x => x.digest === digest)) return result(false, 'foto-ya-registrada');
  const id = cat.nextId - 1;
  if (cat.nextId > 99999) reject('catalogo-completo');
  const asset = `galeria-obras/${digest}.webp`;
  cat.nextId++;
  const authored = cat.version === 2 ? publicArtworkText(authorText) : null;
  const generated = cat.version === 2 && !authored ? publicArtworkText(generatedDescription) : null;
  const description = authored ?? generated;
  cat.works.push(cat.version === 1
    ? { id, title: cmd.title, asset, digest }
    : { id, code: codeOf(id), title: cmd.title, images: [asset], digest, framing: 'contain', status: 'published', ...(description ? { description } : {}) });
  cat.processed.push(event);
  return { ...result(true, codeOf(id), asset, imageBytes), descriptionSource: authored ? 'author' : generated ? 'generated' : null };
}
