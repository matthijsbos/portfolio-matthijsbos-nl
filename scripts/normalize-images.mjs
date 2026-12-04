import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const TARGET_DIRS = ['src/content/posts/2021-01-09-samsung-smart-tv-power-diagnosis'];
const MAX_DIMENSION = 1800;
const JPEG_QUALITY = 83;
const PNG_COMPRESSION = 9;
const WEBP_QUALITY = 82;
const EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

async function* walk(dir) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(fullPath);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (EXTENSIONS.has(ext)) {
        yield fullPath;
      }
    }
  }
}

async function normalizeFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const originalBuffer = await fs.readFile(filePath);
  const meta = await sharp(originalBuffer).metadata();

  const needsResize =
    (meta.width && meta.width > MAX_DIMENSION) ||
    (meta.height && meta.height > MAX_DIMENSION);

  // .rotate() without arguments auto-orients based on EXIF and strips rotation tag
  let pipeline = sharp(originalBuffer).rotate();

  if (needsResize) {
    pipeline = pipeline.resize({
      width: MAX_DIMENSION,
      height: MAX_DIMENSION,
      fit: 'inside',
      withoutEnlargement: true,
    });
  }

  if (ext === '.jpg' || ext === '.jpeg') {
    pipeline = pipeline.jpeg({ quality: JPEG_QUALITY, mozjpeg: true });
  } else if (ext === '.png') {
    pipeline = pipeline.png({ compressionLevel: PNG_COMPRESSION, palette: true });
  } else if (ext === '.webp') {
    pipeline = pipeline.webp({ quality: WEBP_QUALITY });
  }

  const outputBuffer = await pipeline.toBuffer();

  if (outputBuffer.length < originalBuffer.length) {
    await fs.writeFile(filePath, outputBuffer);
    const savedKB = ((originalBuffer.length - outputBuffer.length) / 1024).toFixed(1);
    console.log(`normalized: ${filePath} (-${savedKB} KB)`);
  } else {
    console.log(`unchanged:  ${filePath}`);
  }
}

for (const dir of TARGET_DIRS) {
  for await (const file of walk(dir)) {
    await normalizeFile(file);
  }
}