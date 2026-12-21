import 'dotenv/config';
import mongoose from 'mongoose';
import {
  BLOG_POSTS,
  DOCTORS,
  INSURANCE_DATA,
  LOCATIONS,
  NETWORK_STATS,
  SPECIALTIES,
  TESTIMONIALS,
} from '../../../frontend/src/data/healthcareData.js';
import { connectDB } from '../config/db.js';
import AdminUser from '../models/AdminUser.js';
import BlogPost from '../models/BlogPost.js';
import Doctor from '../models/Doctor.js';
import FAQ from '../models/FAQ.js';
import Location from '../models/Location.js';
import MasterData from '../models/MasterData.js';
import Page from '../models/Page.js';
import Specialty from '../models/Specialty.js';
import WebsiteSettings from '../models/WebsiteSettings.js';

const HOME_SECTIONS = [
  {
    sectionKey: 'hero',
    type: 'hero',
    order: 0,
    visible: true,
    surface: 'surface-ivory',
    eyebrow: 'New York City · Chiropractor NYC',
    heading: 'Find Top Chiropractors',
    headingAccent: 'in New York City.',
    description:
      'Compare licensed chiropractors across Manhattan, Brooklyn, Queens, the Bronx, Staten Island, and Long Island for back pain, sciatica, neck pain, and injury care.',
    images: [
      {
        url: '/herosection.png',
        alt: 'Chiropractor NYC precision spine and musculoskeletal care',
        title: 'Chiropractor NYC Hero Visual',
      },
    ],
    buttons: [
      { text: 'Find a Specialist', url: '/doctors', variant: 'dark', action: 'link' },
      { text: 'AI Symptom Match', url: '#anatomy-explorer', variant: 'outline-dark', action: 'scroll' },
    ],
    items: [
      { label: 'Clinical Focus', value: 'Spine · Joints · Sports' },
      { label: 'NYC Access', value: '4 Clinics · Same-Day Care' },
      { label: 'Outcomes', value: '96% Non-Surgical Recovery' },
    ],
  },
  {
    sectionKey: 'ai_triage',
    type: 'ai_triage',
    order: 1,
    visible: true,
    surface: 'surface-dark',
    eyebrow: 'AI Clinical Triage',
    heading: 'Ask Our AI Spine & Injury Specialist.',
    description:
      'Describe your symptoms, accident history, or location to receive tailored clinical guidance and specialist matches.',
  },
  {
    sectionKey: 'pain_discovery',
    type: 'pain_discovery',
    order: 2,
    visible: true,
    surface: 'surface-dark',
    eyebrow: 'Interactive 3D Pain Discovery',
    heading: 'Understand Your Pain.',
    headingAccent: 'Find Your Path.',
    description:
      'Rotate and explore our 3D holographic anatomical model to learn about common conditions, recognize symptoms, and connect with specialized NYC chiropractors.',
    seoContent:
      'Educational information only — not a medical diagnosis. Consult a licensed NYC chiropractor or physician for an individual clinical evaluation.',
    buttons: [
      { text: 'Find Chiropractors', url: '/doctors', variant: 'primary', action: 'link' },
    ],
    items: [
      {
        id: 'head-neck',
        label: 'Head and Neck',
        subtitle: 'Cervical Spine & Cranial Alignment',
        summary:
          'Explore how upper cervical tension, forward-head posture, and whiplash affect nerve pathways, tension headaches, and neck mobility.',
        conditions: ['Cervical Disc Herniation', 'Tension & Cervicogenic Headaches', 'Tech Neck & Posture', 'Whiplash Trauma'],
        symptoms: ['Neck stiffness or limited rotation', 'Headaches radiating from the base of the skull', 'Tingling into the shoulders or upper back'],
        specialtySlug: 'neck-pain',
        ctaText: 'Find Chiropractors',
        ctaUrl: '/doctors?specialty=neck-pain',
      },
      {
        id: 'shoulders',
        label: 'Shoulders',
        subtitle: 'Glenohumeral & Rotator Cuff Mechanics',
        summary:
          'Understand how scapular alignment, rotator cuff strain, and joint impingement limit overhead reach and daily comfort.',
        conditions: ['Rotator Cuff Impingement', 'Frozen Shoulder', 'AC Joint Sprain', 'Biceps Tendinitis'],
        symptoms: ['Sharp pain when lifting overhead', 'Deep ache around the outer shoulder', 'Clicking or weakness during movement'],
        specialtySlug: 'shoulder-pain',
        ctaText: 'Find Chiropractors',
        ctaUrl: '/doctors?specialty=shoulder-pain',
      },
      {
        id: 'upper-back',
        label: 'Upper Back',
        subtitle: 'Thoracic Spine & Scapular Stability',
        summary:
          'See how prolonged desk posture and thoracic joint stiffness create mid-back tightness, rib discomfort, and compensatory neck strain.',
        conditions: ['Thoracic Facet Dysfunction', 'Postural Kyphosis', 'Myofascial Trigger Points', 'Costovertebral Strain'],
        symptoms: ['Tightness between the shoulder blades', 'Aching after long hours at a desk', 'Stiffness when twisting or taking deep breaths'],
        specialtySlug: 'spine-care',
        ctaText: 'Find Chiropractors',
        ctaUrl: '/doctors?specialty=spine-care',
      },
      {
        id: 'lower-back',
        label: 'Lower Back',
        subtitle: 'Lumbar Spine & Sciatic Pathway',
        summary:
          'Discover how lumbar disc pressure, facet joint irritation, and muscular imbalance contribute to localized back pain and radiating sciatica.',
        conditions: ['Lower Back Pain', 'Sciatica', 'Herniated Disc', 'Muscle Strain'],
        symptoms: ['Pain or stiffness', 'Radiating discomfort', 'Reduced mobility'],
        specialtySlug: 'chiropractor',
        ctaText: 'Find Chiropractors',
        ctaUrl: '/doctors?specialty=chiropractor',
      },
      {
        id: 'hips',
        label: 'Hips',
        subtitle: 'Pelvic Alignment & Sacroiliac Joint',
        summary:
          'Learn how pelvic tilt, sacroiliac joint irritation, and deep gluteal tension alter gait mechanics and place extra load on the lower spine.',
        conditions: ['SI Joint Dysfunction', 'Piriformis Syndrome', 'Hip Flexor Impingement', 'Greater Trochanteric Pain'],
        symptoms: ['Deep ache in the hip or glute', 'Discomfort when standing from a seated position', 'Pain radiating toward the outer thigh'],
        specialtySlug: 'spine-care',
        ctaText: 'Find Chiropractors',
        ctaUrl: '/doctors?specialty=spine-care',
      },
      {
        id: 'arms',
        label: 'Arms',
        subtitle: 'Elbow, Wrist & Upper-Extremity Nerves',
        summary:
          'Explore how repetitive occupational strain and cervical nerve irritation affect elbow tendons, forearm muscles, and wrist function.',
        conditions: ['Tennis & Golfer Elbow', 'Carpal Tunnel Syndrome', 'Ulnar Nerve Entrapment', 'Repetitive Wrist Strain'],
        symptoms: ['Grip weakness or forearm fatigue', 'Tingling or numbness in fingers', 'Localized tenderness around the elbow or wrist'],
        specialtySlug: 'pain-management',
        ctaText: 'Find Chiropractors',
        ctaUrl: '/doctors?specialty=pain-management',
      },
      {
        id: 'knees',
        label: 'Knees',
        subtitle: 'Patellofemoral Tracking & Joint Load',
        summary:
          'Understand how hip stability, ankle mobility, and patellar tracking work together to protect knee cartilage during walking and running.',
        conditions: ['Patellofemoral Pain', 'IT Band Syndrome', 'Meniscal Irritation', 'Patellar Tendinitis'],
        symptoms: ['Pain around or behind the kneecap', 'Stiffness on stairs or after sitting', 'Swelling or catching sensation'],
        specialtySlug: 'knee-pain',
        ctaText: 'Find Chiropractors',
        ctaUrl: '/doctors?specialty=knee-pain',
      },
      {
        id: 'legs',
        label: 'Legs',
        subtitle: 'Lower Extremity & Kinetic Chain',
        summary:
          'See how sciatic nerve referral, hamstring tightness, and ankle biomechanics influence leg endurance, balance, and athletic recovery.',
        conditions: ['Sciatic Nerve Referral', 'Hamstring & Calf Strains', 'Achilles Tendinopathy', 'Plantar Fasciitis'],
        symptoms: ['Shooting or burning sensation down the leg', 'Tightness or cramping during activity', 'Heel or ankle soreness after standing'],
        specialtySlug: 'sports-injuries',
        ctaText: 'Find Chiropractors',
        ctaUrl: '/doctors?specialty=sports-injuries',
      },
    ],
  },
  {
    sectionKey: 'doctors_slider',
    type: 'doctors_slider',
    order: 2,
    visible: true,
    surface: 'surface-ivory',
    eyebrow: 'Board-Certified Specialists',
    heading: 'Find Your NYC Doctor.',
    buttons: [{ text: 'View Full Directory', url: '/doctors', variant: 'dark', action: 'link' }],
  },
  {
    sectionKey: 'specialties_grid',
    type: 'specialties_grid',
    order: 3,
    visible: true,
    surface: 'surface-ivory',
    eyebrow: 'Clinical Specialties',
    heading: 'Precision Care Across Every Kinetic Chain.',
    description:
      'Each specialty is built around root-cause biomechanical diagnostics rather than temporary symptom masking.',
  },
  {
    sectionKey: 'journey_steps',
    type: 'journey_steps',
    order: 4,
    visible: true,
    surface: 'surface-sage',
    eyebrow: 'The Patient Journey',
    heading: 'From First Signal to Lasting Recovery.',
    description:
      'Every patient follows a structured, four-stage clinical pathway designed to pinpoint root causes and eliminate guesswork.',
    images: [
      {
        url: '/hero%20section%20image.jpg',
        alt: '3D clinical spine evaluation at Chiropractor NYC',
        title: 'Patient Journey Evaluation',
      },
    ],
    items: [
      {
        step: '01',
        title: 'Discover your condition.',
        body: 'Use AI clinical triage to pinpoint where pain originates and see how connected joints and nerves behave.',
      },
      {
        step: '02',
        title: 'Find the right specialist.',
        body: 'Match directly with board-certified NYC chiropractors, sports physicians, and spine rehabilitation experts by neighborhood.',
      },
      {
        step: '03',
        title: 'Get professional evaluation.',
        body: 'Experience an unhurried, 45-minute orthopedic, neurological, and biomechanical evaluation at any Manhattan or Brooklyn clinic.',
      },
      {
        step: '04',
        title: 'Explore treatment options.',
        body: 'Receive a clear, non-surgical care roadmap combining precision adjustments, decompression, and progressive loading.',
      },
    ],
  },
  {
    sectionKey: 'network_stats',
    type: 'network_stats',
    order: 5,
    visible: true,
    surface: 'surface-dark-alt',
    eyebrow: 'Connected Clinical Network',
    heading: 'An Integrated Chiropractor NYC Ecosystem Across New York.',
    description:
      'Every Chiropractor NYC clinic shares unified 3D diagnostic records, orthopedic imaging protocols, and collaborative care between chiropractors, doctors of physical therapy, and sports specialists.',
    items: NETWORK_STATS,
  },
  {
    sectionKey: 'locations_map',
    type: 'locations_map',
    order: 6,
    visible: true,
    surface: 'surface-ivory',
    eyebrow: 'NYC Clinic Network',
    heading: 'Neighborhood Care Across Manhattan, Brooklyn & Beyond.',
  },
  {
    sectionKey: 'testimonials',
    type: 'testimonials',
    order: 7,
    visible: true,
    surface: 'surface-ivory',
    eyebrow: 'Patient Experience',
    heading: 'Measured Outcomes. Human Stories.',
    items: TESTIMONIALS,
  },
  {
    sectionKey: 'final_cta',
    type: 'final_cta',
    order: 8,
    visible: true,
    surface: 'surface-dark',
    eyebrow: 'Begin Your Evaluation',
    heading: 'Better Care Begins With',
    headingAccent: 'Understanding.',
    description:
      'Book an unhurried 45-minute biomechanical and spinal evaluation at any of our NYC clinics. Leave your first visit with a clear root-cause diagnosis, imaging review, and a personalized non-surgical recovery roadmap.',
    images: [
      {
        url: '/images/specialty-care-3d.jpg',
        alt: '3D biomechanical joint and spine care precision model',
        title: 'Biomechanical Precision Showcase',
      },
    ],
    buttons: [
      { text: 'Book Your Evaluation', url: '/book', variant: 'primary', action: 'booking_modal' },
      { text: 'Find Your Specialist', url: '/doctors', variant: 'outline-light', action: 'link' },
    ],
    items: [
      { title: '45-Minute Root-Cause Evaluation', subtitle: 'Comprehensive orthopedic, neurological, and movement screening.' },
      { title: 'Same-Day & Next-Day NYC Appointments', subtitle: 'Midtown, Tribeca, Upper East Side, Williamsburg & beyond.' },
      { title: "Insurance, No-Fault & Workers' Comp Ready", subtitle: 'Seamless verification and coordinated specialist documentation.' },
    ],
  },
];

async function runSeed() {
  await connectDB();
  if (mongoose.connection.readyState !== 1) {
    throw new Error('Cannot seed: MongoDB is not connected.');
  }

  // 1. Super Admin
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@chiropractor-nyc.co').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMeNow!2026';
  const existingAdmin = await AdminUser.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await AdminUser.create({
      name: process.env.SEED_ADMIN_NAME || 'Super Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'super_admin',
      isActive: true,
    });
    console.log(`[Seed] Created Super Admin: ${adminEmail}`);
  }

  // 2. Website Settings
  await WebsiteSettings.findOneAndUpdate(
    { key: 'global' },
    {
      key: 'global',
      siteName: 'Chiropractor NYC',
      siteUrl: process.env.SITE_URL || 'https://chiropractornyc.co',
      phone: '(212) 555-0142',
      email: 'care@chiropractor-nyc.co',
      address: '244 Fifth Avenue, Suite M115, New York, NY 10001',
      businessHours: 'Mon–Fri: 8:30 AM – 6:00 PM',
      headerMenus: [
        { label: 'Specialties', url: '/specialties' },
        { label: 'Locations', url: '/locations' },
        { label: 'Doctors', url: '/doctors' },
        { label: 'About Us', url: '/about-us' },
        { label: 'Blogs', url: '/blogs' },
        { label: 'AI Assistant', url: '/assistant' },
        { label: 'Contact Us', url: '/contact' },
      ],
      footerMenus: {
        services: SPECIALTIES.slice(0, 6).map((s) => ({ label: s.name, url: `/services/${s.slug}` })),
        locations: LOCATIONS.slice(0, 6).map((l) => ({ label: l.name, url: `/chiropractor-in-${l.slug}` })),
        company: [
          { label: 'About Us', url: '/about-us' },
          { label: 'Doctors', url: '/doctors' },
          { label: 'Insurance', url: '/insurance' },
          { label: 'For Doctors', url: '/for-doctors' },
          { label: 'Blogs', url: '/blogs' },
          { label: 'Contact Us', url: '/contact' },
        ],
        legal: [
          { label: 'Privacy Policy', url: '/privacy' },
          { label: 'Terms of Service', url: '/terms' },
        ],
      },
      defaultSeo: {
        metaTitle: 'Chiropractor NYC',
        metaDescription:
          'Discover trusted NYC spine specialists, explore your condition with AI clinical triage, and book personalized chiropractic and orthopedic care.',
        medicalClinicSchema: true,
      },
    },
    { upsert: true }
  );

  // 3. Specialties
  for (let i = 0; i < SPECIALTIES.length; i += 1) {
    const s = SPECIALTIES[i];
    await Specialty.findOneAndUpdate(
      { slug: s.slug },
      {
        ...s,
        heroEyebrow: `Specialty ${s.code} · ${s.category || 'Specialty Care'}`,
        heroHeading: s.name,
        heroAccent: 'in New York City',
        trustText: "Workers' Comp · No-Fault · PPO",
        providersHeading: `${s.name} Specialists in NYC`,
        providersDescription: `Board-certified ${s.name} doctors practicing across our New York clinics.`,
        aboutEyebrow: 'About This Service',
        aboutTitle: `Comprehensive ${s.name} in New York City`,
        aboutImage: s.image || '',
        aboutContent: `<p>Whether your discomfort began after a workplace lifting incident, a motor vehicle collision, repetitive desk posture, or athletic training, <strong>${s.name}</strong> at Chiropractor NYC focuses on identifying the exact mechanical, neurological, or soft-tissue root cause rather than temporarily masking pain.</p><p>Our multidisciplinary team collaborates across <strong>Midtown Manhattan, Tribeca, Upper East Side, Williamsburg, Queens, Bronx, Staten Island, and Westchester</strong>, ensuring seamless access to imaging referrals, spinal decompression, and rehabilitation under one roof.</p>`,
        symptomsHeading: 'Common Symptoms & Causes We Evaluate',
        symptomsIntro: 'Early clinical evaluation prevents acute inflammation from progressing into chronic compensation patterns. Common presentations include:',
        conditionDescriptions: (s.conditions || []).map(
          () => 'Targeted orthopedic testing, kinetic-chain screening, and personalized non-surgical care.'
        ),
        evaluationHeading: `What to Expect During Your First ${s.name} Visit`,
        evaluationContent: `<p>Every new patient begins with an unhurried ${s.duration || '45 min consultation'} led by a board-certified specialist. We review your injury timeline, perform range-of-motion and neurological checks, and outline clear recovery milestones.</p><p>When diagnostic imaging such as MRI or digital X-rays are indicated, our integrated Imaging Centre coordinates fast turnaround directly with your treating doctor.</p>`,
        insuranceHeading: 'Workers’ Compensation, No-Fault (PIP) & Insurance Coverage',
        insuranceContent: '<p>We handle pre-visit benefit verification for <strong>New York Workers’ Compensation</strong>, <strong>No-Fault Auto Injury (PIP)</strong>, major PPO plans, and HSA/FSA accounts. Our administrative team prepares state-compliant clinical notes and coordinates directly with carriers so you can focus on recovery.</p>',
        steps: [
          { step: '01', title: 'Diagnostic Evaluation', body: `Unhurried ${s.duration || '45 min consultation'} with orthopedic and neurological screening.` },
          { step: '02', title: 'Targeted Care Plan', body: 'Personalized non-surgical treatment combining precision mobilization and decompression.' },
          { step: '03', title: 'Progressive Recovery', body: 'Measurable strength, mobility, and return-to-work milestones.' },
        ],
        faqs: [
          {
            q: `When should I see a ${s.name} specialist in New York City?`,
            a: 'You should schedule an evaluation if you experience persistent pain lasting more than a few days, restricted joint or spinal mobility, radiating numbness or tingling, or discomfort following a workplace incident or motor vehicle accident.',
          },
          {
            q: `Are Workers’ Compensation and No-Fault (PIP) accepted for ${s.name}?`,
            a: 'Yes. Our NYC Metro clinics coordinate directly with Workers’ Compensation carriers, No-Fault auto insurers, and major PPO plans, providing state-compliant clinical documentation and direct billing.',
          },
          {
            q: `What happens during my first ${s.name} appointment?`,
            a: `Your initial ${s.duration || '45 min consultation'} includes a detailed injury history, orthopedic and neurological examination, movement screening, and a clear, personalized non-surgical treatment roadmap.`,
          },
          {
            q: `How quickly can I book a ${s.name} visit near me?`,
            a: 'Many listed providers offer same-day and next-day appointments across Manhattan, Brooklyn, Queens, Bronx, Staten Island, and Long Island.',
          },
        ],
        ctaHeading: `Need ${s.name} Near You?`,
        ctaDescription: 'Same-day & next-day evaluations across 8 NYC Metro clinics.',
        ctaText: `Book ${s.name} Evaluation`,
        order: i,
        isActive: true,
        seo: {
          metaTitle: `${s.name} in NYC | Chiropractor NYC`,
          metaDescription: `${s.description} Same-day appointments across Manhattan, Brooklyn, Queens, Bronx, Staten Island, and Westchester.`,
          canonicalUrl: `https://chiropractornyc.co/services/${s.slug}`,
          medicalClinicSchema: true,
          faqSchema: true,
        },
      },
      { upsert: true }
    );
  }

  // 4. Doctors
  for (let i = 0; i < DOCTORS.length; i += 1) {
    const d = DOCTORS[i];
    await Doctor.findOneAndUpdate(
      { id: d.id },
      {
        ...d,
        order: i,
        featured: i < 4,
        isActive: true,
        seo: {
          metaTitle: `${d.name} — ${d.specialty} in ${d.location} | Chiropractor NYC`,
          metaDescription: d.bio,
          canonicalUrl: `https://chiropractornyc.co/doctors/${d.id}`,
        },
      },
      { upsert: true }
    );
  }

  // 5. Locations
  for (let i = 0; i < LOCATIONS.length; i += 1) {
    const l = LOCATIONS[i];
    await Location.findOneAndUpdate(
      { slug: l.slug },
      {
        ...l,
        heroEyebrow: `${l.borough} · Chiropractor NYC`,
        heroHeading: `Spine & Injury Specialists in ${l.name}.`,
        heroDescription: `Visit Chiropractor NYC in ${l.name} (${l.address}) for non-surgical spine care, pain management, and orthopedic rehabilitation.`,
        trustNote: `Workers' Compensation, No-Fault (PIP), and major PPO plans accepted at this location.`,
        providersHeading: `${l.name} Clinical Providers`,
        heroEyebrow: l.zipRange ? `${l.borough} · ZIP ${l.zipRange}` : l.borough,
        heroHeading: `Chiropractor in ${l.name}`,
        heroDescription:
          l.heroDescription ||
          `Browse licensed chiropractors and spine specialists listed in ${l.name}. Compare credentials, accepted insurance, and patient reviews.`,
        trustNote: 'Independent Provider Directory · Verified Listings',
        nearbyAreas: l.nearbyAreas || [],
        providersHeading: `Chiropractors in ${l.name}`,
        providersDescription: `Independent chiropractors and spine specialists listed in ${l.name}.`,
        aboutEyebrow: 'Directory Coverage',
        aboutTitle: `Best Chiropractors & Spine Care in ${l.name}`,
        aboutImage: l.overviewImage || l.image || '',
        aboutContent:
          l.aboutContent ||
          `<p>Browse independent chiropractors listed in <strong>${l.name}</strong> (${l.address}).</p>`,
        seoContent: l.seoContent || '',
        conditionsTreated: [
          'Herniated & Bulging Discs',
          'Sciatica & Nerve Impingement',
          'Auto & Whiplash Injuries',
          'Workplace & Lifting Strains',
          'Shoulder, Knee & Joint Pain',
        ],
        availableServices: SPECIALTIES.slice(0, 6).map((s) => s.name),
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
      },
      { upsert: true }
    );
  }

  // 6. Blogs
  for (const b of BLOG_POSTS) {
    await BlogPost.findOneAndUpdate(
      { slug: b.slug },
      {
        ...b,
        status: 'published',
        publishedAt: new Date(b.date || Date.now()),
        seo: {
          metaTitle: `${b.title} | Chiropractor NYC Blog`,
          metaDescription: b.excerpt,
          canonicalUrl: `https://chiropractornyc.co/blogs/${b.slug}`,
          articleSchema: true,
        },
      },
      { upsert: true }
    );
  }

  // 7. System Pages
  const systemPages = [
    {
      title: 'Home',
      slug: 'home',
      template: 'home',
      isSystemPage: true,
      sections: HOME_SECTIONS,
      seo: {
        metaTitle: 'Chiropractor NYC —',
        metaDescription:
          'Discover trusted NYC spine specialists, get AI-guided clinical triage, and book personalized chiropractic, orthopedic, and sports medicine care.',
        canonicalUrl: 'https://chiropractornyc.co/',
        medicalClinicSchema: true,
      },
    },
    {
      title: 'About Us',
      slug: 'about-us',
      template: 'about',
      isSystemPage: true,
      sections: [
        {
          sectionKey: 'hero',
          type: 'hero',
          order: 0,
          visible: true,
          surface: 'surface-ivory',
          eyebrow: 'About Chiropractor NYC',
          heading: 'Precision Spine & Injury Care,',
          headingAccent: 'Built for New York.',
          description:
            'We connect New Yorkers and injured workers with board-certified spine, orthopedic, neurology, pain management, and physical therapy specialists in calm, modern clinics.',
          images: [{ url: '/images/about-spine-3d.jpg', alt: '3D spine care model' }],
        },
      ],
      seo: {
        metaTitle: 'About Us | Chiropractor NYC',
        metaDescription: 'Learn about our multidisciplinary NYC spine, orthopedic, and injury rehabilitation network.',
        canonicalUrl: 'https://chiropractornyc.co/about-us',
      },
    },
    {
      title: 'Contact Us',
      slug: 'contact',
      template: 'contact',
      isSystemPage: true,
      sections: [
        {
          sectionKey: 'hero',
          type: 'hero',
          order: 0,
          visible: true,
          surface: 'surface-ivory',
          eyebrow: 'Patient Support',
          heading: 'Contact Our NYC Care Team',
          description:
            'Questions about insurance verification, medical records, or same-day evaluations? Reach our central care coordinators directly.',
        },
      ],
      seo: {
        metaTitle: 'Contact Us | Chiropractor NYC',
        metaDescription: 'Contact our NYC care coordinators for appointments, insurance verification, and medical records.',
        canonicalUrl: 'https://chiropractornyc.co/contact',
      },
    },
    {
      title: 'Insurance & Coverage',
      slug: 'insurance',
      template: 'insurance',
      isSystemPage: true,
      sections: [
        {
          sectionKey: 'hero',
          type: 'hero',
          order: 0,
          visible: true,
          surface: 'surface-ivory',
          eyebrow: 'Insurance & Workers’ Comp',
          heading: 'Coverage, Workers’ Comp & No-Fault Care',
          description:
            'Seamless benefit verification, state-compliant work-injury documentation, and direct carrier billing across all New York clinics.',
        },
      ],
      seo: {
        metaTitle: "Insurance, No-Fault & Workers' Comp | Chiropractor NYC",
        metaDescription: 'Accepted PPO insurance plans, NY No-Fault PIP, and Workers Compensation coverage.',
        canonicalUrl: 'https://chiropractornyc.co/insurance',
      },
    },
    {
      title: 'Clinical Specialties',
      slug: 'specialties',
      template: 'specialties',
      isSystemPage: true,
      sections: [
        {
          sectionKey: 'hero',
          type: 'hero',
          order: 0,
          visible: true,
          surface: 'surface-ivory',
          eyebrow: 'Clinical Specialties',
          heading: 'Chiropractor NYC &',
          headingAccent: 'Injury Specialties',
          description:
            'Evidence-based chiropractic, orthopedic, neurology, imaging, pain management, and accident care across New York City.',
        },
      ],
      seo: {
        metaTitle: 'Clinical Specialties | Chiropractor NYC',
        metaDescription: 'Explore Pain Management, Physical Therapy, Orthopedic, Neurology, and Chiropractic care in NYC.',
        canonicalUrl: 'https://chiropractornyc.co/specialties',
      },
    },
    {
      title: 'NYC Clinic Locations',
      slug: 'locations',
      template: 'locations',
      isSystemPage: true,
      sections: [
        {
          sectionKey: 'hero',
          type: 'hero',
          order: 0,
          visible: true,
          surface: 'surface-ivory',
          eyebrow: 'New York Metro Network',
          heading: 'Eight Clinics Across',
          headingAccent: 'New York.',
          description:
            'Architectural Chiropractor NYC clinics across Manhattan, Brooklyn, Queens, Bronx, Staten Island, and Westchester with same-day availability.',
          images: [{ url: '/images/clinic-location-3d.jpg', alt: 'Chiropractor NYC clinics' }],
        },
      ],
      seo: {
        metaTitle: 'NYC Clinic Locations | Chiropractor NYC',
        metaDescription: 'Manhattan, Brooklyn, Queens, Bronx, Staten Island & Westchester clinic locations.',
        canonicalUrl: 'https://chiropractornyc.co/locations',
      },
    },
    {
      title: 'NYC Doctors Directory',
      slug: 'doctors',
      template: 'doctors',
      isSystemPage: true,
      sections: [
        {
          sectionKey: 'hero',
          type: 'hero',
          order: 0,
          visible: true,
          surface: 'surface-ivory',
          eyebrow: 'Provider Network',
          heading: 'Board-Certified',
          headingAccent: 'NYC Specialists',
          description:
            'Filter by borough, clinical specialty, or treatment focus to find and book your Chiropractor NYC doctor.',
        },
      ],
      seo: {
        metaTitle: 'Find a NYC Spine & Injury Doctor | Chiropractor NYC',
        metaDescription: 'Browse board-certified chiropractors, orthopedists, neurologists, and physical therapists in NYC.',
        canonicalUrl: 'https://chiropractornyc.co/doctors',
      },
    },
    {
      title: 'Clinical Blog',
      slug: 'blogs',
      template: 'blogs',
      isSystemPage: true,
      sections: [
        {
          sectionKey: 'hero',
          type: 'hero',
          order: 0,
          visible: true,
          surface: 'surface-ivory',
          eyebrow: 'Clinical Journal',
          heading: 'Explore Our Blogs',
          description:
            'Evidence-based articles on spine recovery, injury care, and workers’ compensation across New York.',
        },
      ],
      seo: {
        metaTitle: 'Spine & Injury Recovery Blog | Chiropractor NYC',
        metaDescription: 'Evidence-based articles on herniated discs, sciatica, no-fault injury recovery, and posture.',
        canonicalUrl: 'https://chiropractornyc.co/blogs',
      },
    },
    {
      title: 'AI Symptom Assistant',
      slug: 'assistant',
      template: 'assistant',
      isSystemPage: true,
      seo: {
        metaTitle: 'AI Spine & Symptom Assistant | Chiropractor NYC',
        metaDescription: 'Describe your pain or injury for instant clinical guidance and specialist matching.',
        canonicalUrl: 'https://chiropractornyc.co/assistant',
      },
    },
    {
      title: 'For Doctors',
      slug: 'for-doctors',
      template: 'for-doctors',
      isSystemPage: true,
      seo: {
        metaTitle: 'For Referring Physicians & Attorneys | Chiropractor NYC',
        metaDescription: 'Collaborate with our multidisciplinary NYC musculoskeletal network.',
        canonicalUrl: 'https://chiropractornyc.co/for-doctors',
      },
    },
    {
      title: 'Book Evaluation',
      slug: 'book',
      template: 'book',
      isSystemPage: true,
      seo: {
        metaTitle: 'Book a 45-Minute Evaluation | Chiropractor NYC',
        metaDescription: 'Schedule your biomechanical, spine, or injury evaluation online.',
        canonicalUrl: 'https://chiropractornyc.co/book',
      },
    },
    {
      title: 'Privacy Policy',
      slug: 'privacy',
      template: 'legal',
      isSystemPage: true,
      seo: {
        metaTitle: 'Privacy Policy | Chiropractor NYC',
        metaDescription: 'Privacy policy for Chiropractor NYC.',
        canonicalUrl: 'https://chiropractornyc.co/privacy',
      },
    },
    {
      title: 'Terms & Conditions',
      slug: 'terms',
      template: 'legal',
      isSystemPage: true,
      seo: {
        metaTitle: 'Terms & Conditions | Chiropractor NYC',
        metaDescription: 'Terms and conditions for using the Chiropractor NYC directory.',
        canonicalUrl: 'https://chiropractornyc.co/terms',
      },
    },
  ];

  for (const p of systemPages) {
    await Page.findOneAndUpdate(
      { slug: p.slug },
      { ...p, status: 'published', publishedAt: new Date() },
      { upsert: true }
    );
  }

  // 8. FAQs & Master Data
  const existingFaqs = await FAQ.countDocuments();
  if (!existingFaqs) {
    await FAQ.insertMany([
      {
        question: 'Do I need a referral to book a chiropractic or orthopedic evaluation?',
        answer: 'No referral is needed for most PPO insurance plans, No-Fault auto claims, or Workers Compensation evaluations.',
        category: 'Appointments',
        assignedPages: ['home', 'insurance', 'book'],
        order: 0,
      },
      {
        question: 'Do you accept New York No-Fault (PIP) and Workers Compensation?',
        answer: 'Yes. All NYC clinic locations coordinate directly with No-Fault insurers, Workers Compensation carriers, and personal injury attorneys.',
        category: 'Insurance',
        assignedPages: ['insurance', 'contact'],
        order: 1,
      },
    ]);
  }

  const insuranceProviders = INSURANCE_DATA?.majorCarriers || [
    'Aetna',
    'BlueCross BlueShield',
    'Cigna',
    'UnitedHealthcare',
    'Oxford',
    'Medicare',
  ];
  for (let i = 0; i < insuranceProviders.length; i += 1) {
    const name = typeof insuranceProviders[i] === 'string' ? insuranceProviders[i] : insuranceProviders[i].name;
    if (!name) continue;
    await MasterData.findOneAndUpdate(
      { type: 'insurance', slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
      { type: 'insurance', name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), order: i, isActive: true },
      { upsert: true }
    );
  }

  console.log('[Seed] Complete: Pages, Specialties, Doctors, Locations, Blogs, FAQs, Settings seeded.');
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
