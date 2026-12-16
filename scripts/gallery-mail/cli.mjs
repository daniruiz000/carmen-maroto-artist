// Processes a selected Gmail message off-site. Reads private input over stdin.
// No mailbox, remote repository or web mutations. Output is the proposed change.
import { readFile } from 'node:fs/promises';
import { prepareUpdate } from './ingest.mjs';
let n = 0;
const chunks = [];
try {
  for await (const chunk of process.stdin) {
    n += chunk.length;
    if (n > 25 * 1024 * 1024) throw Object.assign(new Error(), {code:'entrada-demasiado-grande'});
    chunks.push(chunk);
  }
  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  const image = input.imagePath ? await readFile(input.imagePath) :
    typeof input.imageBase64 === 'string' ? Buffer.from(input.imageBase64, 'base64') : null;
  const {imageBytes, ...result} = await prepareUpdate({ ...input, image });
  const imageBase64 = imageBytes?.toString('base64');
  process.stdout.write(JSON.stringify({ ...result, ...(imageBase64 ? {imageBase64} : {}) }) + '\n');
} catch (error) {
  process.stdout.write(JSON.stringify({ changed: false, error: error.code ?? 'solicitud-no-valida' }) + '\n');
  process.exitCode = 2;
}
