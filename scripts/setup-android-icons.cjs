#!/usr/bin/env node
/**
 * Zero-dependency Android Adaptive, Legacy, and Round launcher icon generator.
 * Reads public/pwa-512x512.png (falls back to public/app-icon.png) and populates
 * android/app/src/main/res/ with crisp icons across all Android densities so
 * Android 8+ never shows the default Capacitor adaptive icon.
 *
 * Usage:
 *   node scripts/setup-android-icons.cjs [androidResDir] [sourcePng]
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const RES_DIR = path.resolve(process.argv[2] || path.join(ROOT, 'android', 'app', 'src', 'main', 'res'));
const SRC_CANDIDATES = process.argv[3]
  ? [path.resolve(process.argv[3])]
  : [
      path.join(ROOT, 'public', 'pwa-512x512.png'),
      path.join(ROOT, 'public', 'app-icon.png'),
    ];
const SRC_PNG = SRC_CANDIDATES.find((p) => fs.existsSync(p));

if (!SRC_PNG) {
  console.error('[ERROR] No source PNG icon found (checked public/pwa-512x512.png and public/app-icon.png).');
  process.exit(1);
}

// ---------- CRC32 for PNG chunks ----------
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

// ---------- Minimal PNG decoder (supports color types 2, 3, 6; 8-bit non-interlaced) ----------
function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!buf.subarray(0, 8).equals(sig)) {
    throw new Error(`Not a valid PNG: ${filePath}`);
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let palette = null;
  let trns = null;
  const idatParts = [];

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'PLTE') {
      palette = data;
    } else if (type === 'tRNS') {
      trns = data;
    } else if (type === 'IDAT') {
      idatParts.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  if (bitDepth !== 8 || interlace !== 0) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, interlace=${interlace})`);
  }

  const bppMap = { 2: 3, 3: 1, 6: 4 };
  const bpp = bppMap[colorType];
  if (!bpp) {
    throw new Error(`Unsupported PNG colorType=${colorType}`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idatParts));
  const stride = width * bpp;
  const recon = Buffer.alloc(stride * height);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? recon[rowOut + x - bpp] : 0;
      const b = y > 0 ? recon[rowOut - stride + x] : 0;
      const c = (x >= bpp && y > 0) ? recon[rowOut - stride + x - bpp] : 0;
      const val = raw[rowIn + x];
      let out = val;
      if (filter === 1) out = (val + a) & 0xff;
      else if (filter === 2) out = (val + b) & 0xff;
      else if (filter === 3) out = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) out = (val + paethPredictor(a, b, c)) & 0xff;
      recon[rowOut + x] = out;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  if (colorType === 6) {
    rgba.set(recon);
  } else if (colorType === 2) {
    for (let i = 0, j = 0; i < recon.length; i += 3, j += 4) {
      rgba[j] = recon[i];
      rgba[j + 1] = recon[i + 1];
      rgba[j + 2] = recon[i + 2];
      rgba[j + 3] = 255;
    }
  } else if (colorType === 3) {
    if (!palette) throw new Error('Indexed PNG missing PLTE chunk');
    for (let i = 0, j = 0; i < recon.length; i++, j += 4) {
      const idx = recon[i];
      rgba[j] = palette[idx * 3];
      rgba[j + 1] = palette[idx * 3 + 1];
      rgba[j + 2] = palette[idx * 3 + 2];
      rgba[j + 3] = trns && idx < trns.length ? trns[idx] : 255;
    }
  }

  return { width, height, rgba };
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- High-quality area-average resampling ----------
function resizeRgba(src, dstW, dstH) {
  const out = new Uint8Array(dstW * dstH * 4);
  const scaleX = src.width / dstW;
  const scaleY = src.height / dstH;

  for (let dy = 0; dy < dstH; dy++) {
    const sy0 = dy * scaleY;
    const sy1 = (dy + 1) * scaleY;
    const iy0 = Math.floor(sy0);
    const iy1 = Math.min(src.height - 1, Math.floor(sy1 - 1e-6));

    for (let dx = 0; dx < dstW; dx++) {
      const sx0 = dx * scaleX;
      const sx1 = (dx + 1) * scaleX;
      const ix0 = Math.floor(sx0);
      const ix1 = Math.min(src.width - 1, Math.floor(sx1 - 1e-6));

      let r = 0, g = 0, b = 0, a = 0, wSum = 0;
      for (let sy = iy0; sy <= iy1; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        if (wy <= 0) continue;
        for (let sx = ix0; sx <= ix1; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          if (wx <= 0) continue;
          const w = wx * wy;
          const si = (sy * src.width + sx) * 4;
          const pa = src.rgba[si + 3] / 255;
          r += src.rgba[si] * pa * w;
          g += src.rgba[si + 1] * pa * w;
          b += src.rgba[si + 2] * pa * w;
          a += pa * w;
          wSum += w;
        }
      }
      const di = (dy * dstW + dx) * 4;
      if (a > 0 && wSum > 0) {
        out[di] = Math.round(r / a);
        out[di + 1] = Math.round(g / a);
        out[di + 2] = Math.round(b / a);
        out[di + 3] = Math.round((a / wSum) * 255);
      }
    }
  }
  return { width: dstW, height: dstH, rgba: out };
}

function sampleCornerBg(img) {
  const pts = [
    [2, 2],
    [img.width - 3, 2],
    [2, img.height - 3],
    [img.width - 3, img.height - 3],
  ];
  let r = 0, g = 0, b = 0;
  for (const [x, y] of pts) {
    const i = (y * img.width + x) * 4;
    r += img.rgba[i];
    g += img.rgba[i + 1];
    b += img.rgba[i + 2];
  }
  r = Math.round(r / pts.length);
  g = Math.round(g / pts.length);
  b = Math.round(b / pts.length);
  const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  return { r, g, b, hex };
}

function roundedRectAlpha(x, y, size, radius) {
  const half = size / 2;
  const px = Math.abs(x + 0.5 - half) - (half - radius);
  const py = Math.abs(y + 0.5 - half) - (half - radius);
  const ox = Math.max(px, 0);
  const oy = Math.max(py, 0);
  const dist = Math.hypot(ox, oy) + Math.min(Math.max(px, py), 0) - radius;
  return Math.max(0, Math.min(1, 0.5 - dist));
}

function createAdaptiveForeground(src, size, iconRatio) {
  // Place resized icon centered on a transparent square canvas (Android safe zone)
  // Rounded mask aligns with the metallic outer bezel so no sharp corner seam shows.
  const out = new Uint8Array(size * size * 4);
  const innerSize = Math.round(size * iconRatio);
  const inner = resizeRgba(src, innerSize, innerSize);
  const pad = Math.floor((size - innerSize) / 2);
  const radius = innerSize * 0.21;

  for (let y = 0; y < innerSize; y++) {
    for (let x = 0; x < innerSize; x++) {
      const mask = roundedRectAlpha(x, y, innerSize, radius);
      if (mask <= 0) continue;
      const si = (y * innerSize + x) * 4;
      const di = ((y + pad) * size + (x + pad)) * 4;
      out[di] = inner.rgba[si];
      out[di + 1] = inner.rgba[si + 1];
      out[di + 2] = inner.rgba[si + 2];
      out[di + 3] = Math.round(inner.rgba[si + 3] * mask);
    }
  }
  return { width: size, height: size, rgba: out };
}

function createRoundIcon(src, size, bg) {
  // Draw solid bg circle with anti-aliased edge, with rounded icon centered cleanly inside
  const out = new Uint8Array(size * size * 4);
  const innerSize = Math.round(size * 0.78);
  const inner = resizeRgba(src, innerSize, innerSize);
  const pad = Math.floor((size - innerSize) / 2);
  const innerRadius = innerSize * 0.21;
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const radius = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      const coverage = Math.max(0, Math.min(1, radius - dist + 0.5));
      if (coverage <= 0) continue;

      let r = bg.r, g = bg.g, b = bg.b;
      const ix = x - pad;
      const iy = y - pad;
      if (ix >= 0 && ix < innerSize && iy >= 0 && iy < innerSize) {
        const mask = roundedRectAlpha(ix, iy, innerSize, innerRadius);
        const si = (iy * innerSize + ix) * 4;
        const sa = (inner.rgba[si + 3] / 255) * mask;
        r = inner.rgba[si] * sa + r * (1 - sa);
        g = inner.rgba[si + 1] * sa + g * (1 - sa);
        b = inner.rgba[si + 2] * sa + b * (1 - sa);
      }

      const di = (y * size + x) * 4;
      out[di] = Math.round(r);
      out[di + 1] = Math.round(g);
      out[di + 2] = Math.round(b);
      out[di + 3] = Math.round(coverage * 255);
    }
  }
  return { width: size, height: size, rgba: out };
}

function writeFileEnsure(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

// ---------- Main ----------
const src = decodePng(SRC_PNG);
const bg = sampleCornerBg(src);
console.log(`[ICONS] Source: ${SRC_PNG} (${src.width}x${src.height}), sampled bg: ${bg.hex}`);

const densities = [
  { name: 'mipmap-mdpi', legacy: 48, adaptive: 108 },
  { name: 'mipmap-hdpi', legacy: 72, adaptive: 162 },
  { name: 'mipmap-xhdpi', legacy: 96, adaptive: 216 },
  { name: 'mipmap-xxhdpi', legacy: 144, adaptive: 324 },
  { name: 'mipmap-xxxhdpi', legacy: 192, adaptive: 432 },
];

for (const d of densities) {
  const dir = path.join(RES_DIR, d.name);
  const sq = resizeRgba(src, d.legacy, d.legacy);
  const rd = createRoundIcon(src, d.legacy, bg);
  const fg = createAdaptiveForeground(src, d.adaptive, 0.56);
  writeFileEnsure(path.join(dir, 'ic_launcher.png'), encodePng(sq.width, sq.height, sq.rgba));
  writeFileEnsure(path.join(dir, 'ic_launcher_round.png'), encodePng(rd.width, rd.height, rd.rgba));
  writeFileEnsure(path.join(dir, 'ic_launcher_foreground.png'), encodePng(fg.width, fg.height, fg.rgba));
}

// Ensure adaptive icon XML uses our color background and generated foreground PNG
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
writeFileEnsure(path.join(RES_DIR, 'mipmap-anydpi-v26', 'ic_launcher.xml'), adaptiveXml);
writeFileEnsure(path.join(RES_DIR, 'mipmap-anydpi-v26', 'ic_launcher_round.xml'), adaptiveXml);

// Update background color resource
const bgXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${bg.hex}</color>
</resources>
`;
writeFileEnsure(path.join(RES_DIR, 'values', 'ic_launcher_background.xml'), bgXml);

// Remove default Capacitor vector foreground/background drawables so they can never override our icons
const staleFiles = [
  path.join(RES_DIR, 'drawable', 'ic_launcher_background.xml'),
  path.join(RES_DIR, 'drawable-v24', 'ic_launcher_foreground.xml'),
];
for (const sf of staleFiles) {
  if (fs.existsSync(sf)) {
    fs.unlinkSync(sf);
    console.log(`[ICONS] Removed stale default drawable: ${path.relative(RES_DIR, sf)}`);
  }
}

console.log(`[ICONS] Generated all Android adaptive, legacy, and round launcher icons in ${RES_DIR}`);
