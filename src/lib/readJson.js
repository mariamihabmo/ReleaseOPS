import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const root = resolve(__dirname, '..', '..');

export async function readProjectJson(relativePath) {
  const fullPath = resolve(root, relativePath);
  const raw = await readFile(fullPath, 'utf8');
  return JSON.parse(raw);
}

export function projectPath(relativePath) {
  return resolve(root, relativePath);
}
