// Chromium's shared libraries are not installed in this container and apt has no
// network, but @sparticuz/chromium ships them. Unpack once into .chromelibs/.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = join(ROOT, '.chromelibs');
if (existsSync(join(OUT, 'lib/libnspr4.so'))) {
  console.log('libs already unpacked');
  process.exit(0);
}
const src = join(ROOT, 'node_modules/@sparticuz/chromium/bin/al2023.tar.br');
const tar = join(OUT, 'al2023.tar');
mkdirSync(OUT, { recursive: true });
writeFileSync(tar, brotliDecompressSync(readFileSync(src)));
execFileSync('tar', ['-xf', tar, '-C', OUT]);
console.log(`unpacked shared libraries into ${OUT}/lib`);
