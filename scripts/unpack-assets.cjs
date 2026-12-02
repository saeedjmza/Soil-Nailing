const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT_DIR = path.resolve(__dirname, '..');
const BUNDLE_PATH = path.join(ROOT_DIR, 'resources', 'app_assets.bundle');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

function unpack() {
  if (!fs.existsSync(BUNDLE_PATH)) {
    console.error('[Error] resources/app_assets.bundle not found.');
    process.exit(1);
  }

  const buf = fs.readFileSync(BUNDLE_PATH);
  if (buf.length < 12 || buf.toString('ascii', 0, 4) !== 'SNDA') {
    console.error('[Error] Invalid app_assets.bundle header.');
    process.exit(1);
  }

  let offset = 4;
  const version = buf.readInt32LE(offset);
  offset += 4;
  const fileCount = buf.readInt32LE(offset);
  offset += 4;

  if (version !== 1 || fileCount <= 0) {
    console.error('[Error] Unsupported bundle version or empty bundle.');
    process.exit(1);
  }

  fs.mkdirSync(DIST_DIR, { recursive: true });

  for (let i = 0; i < fileCount; i++) {
    const pathLen = buf.readUInt16LE(offset);
    offset += 2;
    const relPath = buf.toString('utf8', offset, offset + pathLen).replace(/\\/g, '/');
    offset += pathLen;
    const rawSize = buf.readUInt32LE(offset);
    offset += 4;
    const compSize = buf.readUInt32LE(offset);
    offset += 4;
    const compData = buf.subarray(offset, offset + compSize);
    offset += compSize;

    const rawData = zlib.inflateRawSync(compData);
    if (rawData.length !== rawSize) {
      console.warn(`[Warn] Size mismatch for ${relPath}`);
    }

    const outPath = path.join(DIST_DIR, relPath);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, rawData);
  }

  console.log(`Unpacked ${fileCount} production files from resources/app_assets.bundle into dist/.`);
}

unpack();
