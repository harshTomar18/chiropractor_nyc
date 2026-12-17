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

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8MB max per image
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new Error('Unsupported file type. Only JPG, PNG, WebP, and SVG are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export async function processAndSaveMedia(file) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
  const baseName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;

  if (file.mimetype === 'image/svg+xml') {
    const rawSvg = file.buffer.toString('utf8');
    const safeSvg = sanitizeHtml(rawSvg, {
      allowedTags: sanitizeHtml.defaults.allowedTags.concat([
        'svg', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'g', 'defs', 'linearGradient', 'stop',
      ]),
      allowedAttributes: false,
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

  const origFilename = `${baseName}${ext}`;
  const webpFilename = `${baseName}.webp`;
  const thumbFilename = `${baseName}-thumb.webp`;

  await fs.writeFile(path.join(UPLOAD_DIR, origFilename), file.buffer);

  const image = sharp(file.buffer);
  const metadata = await image.metadata();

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
