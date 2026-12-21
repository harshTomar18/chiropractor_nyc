import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Location from '../models/Location.js';
import { LOCATIONS, SPECIALTIES } from '../../../frontend/src/data/healthcareData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(backendRoot, '.env') });

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error('Error: MONGODB_URI is not set in backend/.env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB. Replacing locations collection...');

  const deleted = await Location.deleteMany({});
  console.log(`Removed ${deleted.deletedCount || 0} old location documents.`);

  const docs = LOCATIONS.map((l, i) => ({
    slug: l.slug,
    name: l.name,
    borough: l.borough,
    heroEyebrow: l.zipRange ? `${l.borough} · ZIP ${l.zipRange}` : l.borough,
    heroHeading: `Chiropractor in ${l.name}`,
    heroDescription:
      l.heroDescription ||
      `Browse licensed chiropractors and spine specialists listed in ${l.name}.`,
    trustNote: 'Independent Provider Directory · Verified Listings',
    address: l.address,
    phone: l.phone || '',
    hours: l.hours || '',
    transit: l.transit || '',
    coordinates: {
      lat: 40.758,
      lng: -73.9855,
      x: l.mapCoords?.x ?? 50,
      y: l.mapCoords?.y ?? 50,
    },
    nearbyAreas: l.nearbyAreas || [],
    highlights: l.highlights || [],
    availableServices: SPECIALTIES.slice(0, 6).map((s) => s.name),
    conditionsTreated: [
      'Herniated & Bulging Discs',
      'Sciatica & Nerve Impingement',
      'Auto & Whiplash Injuries',
      'Workplace & Lifting Strains',
      'Shoulder, Knee & Joint Pain',
    ],
    providersHeading: `Chiropractors in ${l.name}`,
    providersDescription: `Independent chiropractors and spine specialists listed in ${l.name}.`,
    aboutEyebrow: 'Directory Coverage',
    aboutTitle: `Best Chiropractors & Spine Care in ${l.name}`,
    aboutImage: l.overviewImage || l.heroImage || '',
    aboutContent:
      l.aboutContent ||
      `<p>Browse independent chiropractors listed in <strong>${l.name}</strong> (${l.address}).</p>`,
    seoContent: l.seoContent || '',
    image: l.heroImage || '',
    overviewImage: l.overviewImage || '',
    faqs: [
      {
        q: `Which areas and ZIP codes are covered in the ${l.name} directory?`,
        a: `This directory covers ${l.address}${l.nearbyAreas?.length ? `, including ${l.nearbyAreas.slice(0, 5).join(', ')}` : ''}. Transit access includes ${l.transit}.`,
      },
      {
        q: `Do chiropractors listed in ${l.name} accept Workers’ Compensation and No-Fault insurance?`,
        a: `Many independent clinics listed in ${l.name} accept NY Workers’ Compensation, motor vehicle No-Fault (PIP), Medicare, Medicaid, and major PPO plans. Check each doctor’s profile for accepted insurance details.`,
      },
      {
        q: `How do I request an appointment with a chiropractor in ${l.name}?`,
        a: `Select any listed doctor in ${l.name} to view their profile, clinic hours, and phone number, or submit an appointment request directly from their card.`,
      },
      {
        q: `What conditions do chiropractors in ${l.name} commonly evaluate?`,
        a: `Listed providers evaluate back pain, neck pain, sciatica, herniated discs, headaches and migraines, sports injuries, and auto or workplace injuries.`,
      },
    ],
    ctaHeading: `Find a Chiropractor in ${l.name}`,
    ctaDescription: l.address,
    ctaText: `Browse ${l.name} Doctors`,
    order: i,
    isActive: true,
    seo: {
      metaTitle: `Chiropractor in ${l.name}, NY | Chiropractor NYC`,
      metaDescription: `Find top-rated chiropractors in ${l.name} (${l.address}). Compare credentials, conditions treated, accepted insurance, and Google reviews.`,
      canonicalUrl: `https://chiropractornyc.co/chiropractor-in-${l.slug}`,
      localBusinessSchema: true,
      faqSchema: true,
    },
  }));

  await Location.insertMany(docs);
  console.log(`Inserted ${docs.length} new locations:`);
  docs.forEach((d) => console.log(`  - ${d.name} (/chiropractor-in-${d.slug})`));

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Failed to replace locations:', err);
  process.exit(1);
});
