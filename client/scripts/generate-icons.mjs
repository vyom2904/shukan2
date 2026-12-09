/**
 * Draws the SocietyConnect app icon (a car on an indigo gradient) and writes
 * the PNG sizes the manifest and iOS need. Pure Node, no image libraries.
 *
 *   node scripts/generate-icons.mjs
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');

/* ---------------------------- PNG encoding ---------------------------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuffer, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ------------------------------ drawing ------------------------------ */

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const mix = (a, b, t) => a + (b - a) * t;

function roundedRect(x, y, left, top, right, bottom, radius) {
  const innerLeft = left + radius;
  const innerRight = right - radius;
  const innerTop = top + radius;
  const innerBottom = bottom - radius;

  if (x >= innerLeft && x <= innerRight && y >= top && y <= bottom) return true;
  if (y >= innerTop && y <= innerBottom && x >= left && x <= right) return true;

  const cx = x < innerLeft ? innerLeft : innerRight;
  const cy = y < innerTop ? innerTop : innerBottom;
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
}

function drawIcon(size, { maskable = false } = {}) {
  const scale = 2; // supersample for smooth edges
  const s = size * scale;
  const buffer = Buffer.alloc(size * size * 4);

  const gradientTop = [79, 70, 229]; // brand-600
  const gradientBottom = [15, 23, 42]; // slate-900
  const carWhite = [255, 255, 255];

  const padding = maskable ? 0.24 : 0.16;
  const inner = s * (1 - padding * 2);
  const offset = s * padding;

  const bodyLeft = offset + inner * 0.1;
  const bodyRight = offset + inner * 0.9;
  const bodyTop = offset + inner * 0.46;
  const bodyBottom = offset + inner * 0.68;

  const cabinLeft = offset + inner * 0.24;
  const cabinRight = offset + inner * 0.76;
  const cabinTop = offset + inner * 0.32;
  const cabinBottom = offset + inner * 0.5;

  const wheelRadius = inner * 0.075;
  const wheelY = bodyBottom;

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;

      // Square background (iOS masks the corners itself).
      const t = py / Math.max(1, size - 1);
      r = mix(gradientTop[0], gradientBottom[0], t);
      g = mix(gradientTop[1], gradientBottom[1], t);
      b = mix(gradientTop[2], gradientBottom[2], t);
      a = 255;

      // Supersampled car mask.
      let hit = 0;
      const samples = scale * scale;
      for (let sy = 0; sy < scale; sy += 1) {
        for (let sx = 0; sx < scale; sx += 1) {
          const x = px * scale + sx + 0.5;
          const y = py * scale + sy + 0.5;

          const inBody = roundedRect(x, y, bodyLeft, bodyTop, bodyRight, bodyBottom, inner * 0.07);
          const inCabin = roundedRect(
            x,
            y,
            cabinLeft,
            cabinTop,
            cabinRight,
            cabinBottom,
            inner * 0.07
          );
          const inWheelA = (x - (offset + inner * 0.31)) ** 2 + (y - wheelY) ** 2 <= wheelRadius ** 2;
          const inWheelB = (x - (offset + inner * 0.69)) ** 2 + (y - wheelY) ** 2 <= wheelRadius ** 2;
          if (inBody || inCabin || inWheelA || inWheelB) hit += 1;
        }
      }

      const coverage = hit / samples;
      if (coverage > 0) {
        r = mix(r, carWhite[0], coverage);
        g = mix(g, carWhite[1], coverage);
        b = mix(b, carWhite[2], coverage);
      }

      const index = (py * size + px) * 4;
      buffer[index] = clamp(Math.round(r), 0, 255);
      buffer[index + 1] = clamp(Math.round(g), 0, 255);
      buffer[index + 2] = clamp(Math.round(b), 0, 255);
      buffer[index + 3] = a;
    }
  }

  return encodePng(size, size, buffer);
}

mkdirSync(OUT_DIR, { recursive: true });

const outputs = [
  ['icon-192.png', 192, {}],
  ['icon-512.png', 512, {}],
  ['icon-maskable-512.png', 512, { maskable: true }],
  ['apple-touch-icon.png', 180, {}],
  ['favicon-32.png', 32, {}],
];

for (const [name, size, options] of outputs) {
  writeFileSync(join(OUT_DIR, name), drawIcon(size, options));
  console.log(`wrote public/icons/${name} (${size}x${size})`);
}
