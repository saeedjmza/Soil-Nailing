const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const RESOURCES_DIR = path.join(ROOT_DIR, 'resources');
const RELEASE_DIR = path.join(ROOT_DIR, 'release');

function getAllFiles(dirPath, arrayOfFiles = []) {
  if (!fs.existsSync(dirPath)) return arrayOfFiles;
  const files = fs.readdirSync(dirPath);
  for (const file of files) {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      getAllFiles(fullPath, arrayOfFiles);
    } else {
      arrayOfFiles.push(fullPath);
    }
  }
  return arrayOfFiles;
}

function pack() {
  if (!fs.existsSync(DIST_DIR) || !fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error('[Error] dist/index.html does not exist. Run npm run build first.');
    process.exit(1);
  }

  if (!fs.existsSync(RESOURCES_DIR)) fs.mkdirSync(RESOURCES_DIR, { recursive: true });
  if (!fs.existsSync(RELEASE_DIR)) fs.mkdirSync(RELEASE_DIR, { recursive: true });

  const allFiles = getAllFiles(DIST_DIR).filter((fullPath) => {
    const relPath = path.relative(DIST_DIR, fullPath).replace(/\\/g, '/');
    return (
      !relPath.startsWith('assets/aistudio/') &&
      !relPath.startsWith('win-desktop-parts/') &&
      !relPath.startsWith('android-apk-parts/') &&
      !relPath.endsWith('.map') &&
      !relPath.endsWith('.apk') &&
      !relPath.endsWith('.exe') &&
      !relPath.endsWith('.zip') &&
      relPath !== 'SoilNail_Design_Suite_Offline.html'
    );
  });

  console.log(`Packing ${allFiles.length} production files from dist into resources/app_assets.bundle...`);

  const fileRecords = [];
  let totalRawSize = 0;

  for (const fullPath of allFiles) {
    const relPath = path.relative(DIST_DIR, fullPath).replace(/\\/g, '/');
    const rawData = fs.readFileSync(fullPath);
    totalRawSize += rawData.length;
    const compressedData = zlib.deflateRawSync(rawData, { level: 9 });
    fileRecords.push({
      relPath,
      rawSize: rawData.length,
      compressedSize: compressedData.length,
      compressedData,
    });
  }

  let headerSize = 12; // "SNDA" (4) + version (4) + fileCount (4)
  for (const rec of fileRecords) {
    const pathBuf = Buffer.from(rec.relPath, 'utf8');
    headerSize += 2 + pathBuf.length + 4 + 4 + rec.compressedSize;
  }

  const bundleBuf = Buffer.alloc(headerSize);
  let offset = 0;
  bundleBuf.write('SNDA', offset, 4, 'ascii');
  offset += 4;
  bundleBuf.writeInt32LE(1, offset);
  offset += 4;
  bundleBuf.writeInt32LE(fileRecords.length, offset);
  offset += 4;

  for (const rec of fileRecords) {
    const pathBuf = Buffer.from(rec.relPath, 'utf8');
    bundleBuf.writeUInt16LE(pathBuf.length, offset);
    offset += 2;
    pathBuf.copy(bundleBuf, offset);
    offset += pathBuf.length;
    bundleBuf.writeUInt32LE(rec.rawSize, offset);
    offset += 4;
    bundleBuf.writeUInt32LE(rec.compressedSize, offset);
    offset += 4;
    rec.compressedData.copy(bundleBuf, offset);
    offset += rec.compressedSize;
  }

  const outPath = path.join(RESOURCES_DIR, 'app_assets.bundle');
  fs.writeFileSync(outPath, bundleBuf);

  console.log(
    `Packed ${fileRecords.length} assets: ${(totalRawSize / 1024).toFixed(1)} KB raw -> ${(bundleBuf.length / 1024).toFixed(1)} KB single bundle (resources/app_assets.bundle).`
  );
}

pack();
