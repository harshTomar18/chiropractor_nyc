import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import multer from 'multer';
import sharp from 'sharp';
import sanitizeHtml from 'sanitize-html';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.svg']);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8MB max per image
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME.has(file.mimetype) || (ext && !ALLOWED_EXT.has(ext))) {
      cb(new Error('Unsupported file type. Only JPG, PNG, WebP, and SVG images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export async function processAndSaveMedia(file) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const rawExt = path.extname(file.originalname || '').toLowerCase();
  const ext = ALLOWED_EXT.has(rawExt) ? rawExt : '.jpg';
  const baseName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;

  if (file.mimetype === 'image/svg+xml') {
    const rawSvg = file.buffer.toString('utf8');
    const safeSvg = sanitizeHtml(rawSvg, {
      allowedTags: [
        'svg', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'g', 'defs', 'linearGradient', 'stop',
      ],
      allowedAttributes: {
        '*': ['id', 'class', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity'],
        svg: ['xmlns', 'viewBox', 'width', 'height'],
        path: ['d'],
        circle: ['cx', 'cy', 'r'],
        rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
        line: ['x1', 'y1', 'x2', 'y2'],
        polyline: ['points'],
        polygon: ['points'],
        linearGradient: ['id', 'x1', 'y1', 'x2', 'y2'],
        stop: ['offset', 'stop-color', 'stop-opacity'],
      },
      disallowedTagsMode: 'discard',
    });
    const filename = `${baseName}.svg`;
    await fs.writeFile(path.join(UPLOAD_DIR, filename), safeSvg, 'utf8');
    return {
      filename,
      url: `/uploads/${filename}`,
      webpUrl: `/uploads/${filename}`,
      thumbnailUrl: `/uploads/${filename}`,
      width: 0,
      height: 0,
      size: Buffer.byteLength(safeSvg, 'utf8'),
    };
  }

  // Verify genuine raster image bytes before writing to disk
  const image = sharp(file.buffer);
  const metadata = await image.metadata();
  if (!metadata?.format || !['jpeg', 'png', 'webp', 'gif'].includes(metadata.format)) {
    throw new Error('Invalid image file contents.');
  }

  const origFilename = `${baseName}${ext}`;
  const webpFilename = `${baseName}.webp`;
  const thumbFilename = `${baseName}-thumb.webp`;

  await fs.writeFile(path.join(UPLOAD_DIR, origFilename), file.buffer);

  await sharp(file.buffer)
    .webp({ quality: 84 })
    .toFile(path.join(UPLOAD_DIR, webpFilename));

  await sharp(file.buffer)
    .resize({ width: 420, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toFile(path.join(UPLOAD_DIR, thumbFilename));

  return {
    filename: origFilename,
    url: `/uploads/${origFilename}`,
    webpUrl: `/uploads/${webpFilename}`,
    thumbnailUrl: `/uploads/${thumbFilename}`,
    width: metadata.width || 0,
    height: metadata.height || 0,
    size: file.size,
  };
}
