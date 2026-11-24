import { Buffer } from 'node:buffer';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { URL } from 'node:url';

const requireFromApi = createRequire(new URL('../apps/api/package.json', import.meta.url));
const sharp = requireFromApi('sharp');
const publicDir = new URL('../apps/web/public/', import.meta.url);
const svg = await readFile(new URL('favicon.svg', publicDir));

const touchIconSize = 180;
const svgSize = 48;
const density = (72 * touchIconSize) / svgSize;
const source = sharp(svg, { density });
const sizes = [16, 32, 48];
const pngs = await Promise.all(
  sizes.map((size) => source.clone().resize(size, size).png().toBuffer()),
);

const headerSize = 6;
const entrySize = 16;
const directory = Buffer.alloc(headerSize + entrySize * sizes.length);
directory.writeUInt16LE(1, 2); // Resource type: icon.
directory.writeUInt16LE(sizes.length, 4);

let pngOffset = directory.length;
for (const [index, png] of pngs.entries()) {
  const entryOffset = headerSize + entrySize * index;
  directory[entryOffset] = sizes[index];
  directory[entryOffset + 1] = sizes[index];
  directory.writeUInt16LE(1, entryOffset + 4); // Color planes.
  directory.writeUInt16LE(32, entryOffset + 6); // Bits per pixel.
  directory.writeUInt32LE(png.length, entryOffset + 8);
  directory.writeUInt32LE(pngOffset, entryOffset + 12);
  pngOffset += png.length;
}

const touchIcon = await source.flatten({ background: '#F7F1E3' }).png().toBuffer();
await Promise.all([
  writeFile(new URL('favicon.ico', publicDir), Buffer.concat([directory, ...pngs])),
  writeFile(new URL('apple-touch-icon.png', publicDir), touchIcon),
]);
