import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Doctor from '../models/Doctor.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(backendRoot, '.env') });

const IMAGES_DIR = path.join(backendRoot, 'uploads', 'doctors');
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
const STRIP_TOKENS = new Set([
  'dr',
  'drs',
  'dc',
  'md',
  'dpt',
  'lcp',
  'ms',
  'nmd',
  'pc',
  'pllc',
  'dacrb',
  'ccsp',
  'atc',
  'ma',
  'mst',
  'fnp',
  'jr',
  'sr',
]);

function normalizeTokens(input = '') {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok && !STRIP_TOKENS.has(tok));
}

function buildKeys(input = '') {
  const tokens = normalizeTokens(input);
  if (!tokens.length) return [];
  const keys = [tokens.join(' ')];
  if (tokens.length >= 3) {
    // First + Last (ignoring middle initial/name)
    keys.push(`${tokens[0]} ${tokens[tokens.length - 1]}`);
  }
  if (tokens.length >= 2 && tokens[0].length === 1) {
    // Initial + Last (e.g. "a shadi")
    keys.push(`${tokens[0]} ${tokens[tokens.length - 1]}`);
  }
  return [...new Set(keys)];
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const force = process.argv.includes('--force');

  if (!process.env.MONGODB_URI) {
    console.error('Error: MONGODB_URI is not set in backend/.env');
    process.exit(1);
  }
  if (!fs.existsSync(IMAGES_DIR)) {
    console.error(`Error: Images directory not found: ${IMAGES_DIR}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(IMAGES_DIR)
    .filter((f) => IMAGE_EXTS.has(path.extname(f).toLowerCase()))
    .sort();

  const keyToFile = new Map();
  for (const file of files) {
    const base = path.basename(file, path.extname(file));
    const keys = buildKeys(base);
    for (const key of keys) {
      if (!keyToFile.has(key)) {
        keyToFile.set(key, file);
      }
    }
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to MongoDB. Scanning ${files.length} image files...`);

  const doctors = await Doctor.find({}).sort({ name: 1 });
  let matched = 0;
  let skippedExisting = 0;
  let unmatched = 0;
  const unmatchedNames = [];

  for (const doc of doctors) {
    if (doc.image && !force && !doc.image.startsWith('/uploads/doctors/')) {
      skippedExisting += 1;
      continue;
    }

    const candidateKeys = [
      ...buildKeys(doc.name),
      ...buildKeys(doc.role),
    ];

    let matchedFile = null;
    for (const key of candidateKeys) {
      if (keyToFile.has(key)) {
        matchedFile = keyToFile.get(key);
        break;
      }
    }

    if (!matchedFile) {
      unmatched += 1;
      unmatchedNames.push(doc.name);
      continue;
    }

    const imageUrl = `/uploads/doctors/${matchedFile}`;
    if (doc.image === imageUrl) {
      matched += 1;
      continue;
    }

    if (!dryRun) {
      await Doctor.updateOne({ _id: doc._id }, { $set: { image: imageUrl } });
    }
    matched += 1;
    console.log(`${dryRun ? '[DRY-RUN] ' : ''}Attached ${imageUrl} -> ${doc.name}`);
  }

  console.log('\n--- Summary ---');
  console.log(`Total doctors in DB : ${doctors.length}`);
  console.log(`Matched & updated   : ${matched}`);
  console.log(`Skipped (has image) : ${skippedExisting}`);
  console.log(`Unmatched           : ${unmatched}`);
  if (unmatchedNames.length) {
    console.log('\nUnmatched doctors:');
    unmatchedNames.forEach((n) => console.log(`  - ${n}`));
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Failed to attach doctor images:', err);
  process.exit(1);
});
