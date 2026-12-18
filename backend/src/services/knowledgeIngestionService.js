import crypto from 'crypto';
import sanitizeHtml from 'sanitize-html';
import BlogPost from '../models/BlogPost.js';
import Doctor from '../models/Doctor.js';
import FAQ from '../models/FAQ.js';
import KnowledgeChunk from '../models/KnowledgeChunk.js';
import Location from '../models/Location.js';
import MasterData from '../models/MasterData.js';
import Page from '../models/Page.js';
import Specialty from '../models/Specialty.js';
import WebsiteSettings from '../models/WebsiteSettings.js';

export function cleanText(input = '') {
  const stripped = sanitizeHtml(String(input || ''), {
    allowedTags: [],
    allowedAttributes: {},
  });
  return stripped
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sha256(str = '') {
  return crypto.createHash('sha256').update(String(str)).digest('hex');
}

export function chunkText(text = '', maxChars = 850, overlap = 120) {
  const clean = cleanText(text);
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const chunks = [];
  let start = 0;
  while (start < clean.length) {
    let end = Math.min(start + maxChars, clean.length);
    if (end < clean.length) {
      const lastPeriod = clean.lastIndexOf('. ', end);
      const lastSpace = clean.lastIndexOf(' ', end);
      if (lastPeriod > start + maxChars * 0.5) {
        end = lastPeriod + 1;
      } else if (lastSpace > start + maxChars * 0.5) {
        end = lastSpace;
      }
    }
    const piece = clean.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= clean.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

export async function generateEmbedding(text = '') {
  const apiKey = process.env.GEMINI_API_KEY;
  const input = cleanText(text).slice(0, 4000);
  if (!apiKey || !input) return [];

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${encodeURIComponent(
      apiKey
    )}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'models/text-embedding-004',
        content: { parts: [{ text: input }] },
      }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.embedding?.values) ? data.embedding.values : [];
  } catch {
    return [];
  }
}

function buildPageDoc(page) {
  const url = page.slug === 'home' ? '/' : `/${page.slug.replace(/^\/+/, '')}`;
  const parts = [
    `Page Title: ${page.title}`,
    page.seo?.metaDescription ? `Summary: ${page.seo.metaDescription}` : '',
  ];
  const imageAlts = [];

  (page.sections || []).forEach((sec) => {
    if (sec?.visible === false) return;
    if (sec.eyebrow) parts.push(sec.eyebrow);
    if (sec.heading) parts.push(sec.heading);
    if (sec.headingAccent) parts.push(sec.headingAccent);
    if (sec.subheading) parts.push(sec.subheading);
    if (sec.description) parts.push(sec.description);
    if (Array.isArray(sec.items)) {
      sec.items.forEach((it) => {
        if (typeof it === 'string') parts.push(it);
        else if (it && typeof it === 'object') {
          parts.push([it.title, it.name, it.description, it.text, it.quote].filter(Boolean).join(' — '));
        }
      });
    }
    if (Array.isArray(sec.images)) {
      sec.images.forEach((img) => {
        if (img?.alt) {
          imageAlts.push(img.alt);
          parts.push(`Image: ${img.alt}${img.caption ? ` (${img.caption})` : ''}`);
        }
      });
    }
  });

  return {
    sourceType: 'page',
    sourceId: String(page._id),
    title: page.title || 'Chiropractor NYC Page',
    url,
    text: parts.filter(Boolean).join('\n'),
    metadata: { imageAlts },
  };
}

function buildDoctorDoc(doc) {
  const rawId = doc.id || doc.slug || doc.name || String(doc._id);
  const doctorId = String(rawId)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const url = `/doctors/${doctorId}`;
  const imageAlts = doc.image ? [`${doc.name} profile portrait`] : [];
  const parts = [
    `Doctor: ${doc.name}${doc.credentials ? `, ${doc.credentials}` : ''}`,
    `Specialty: ${doc.specialty || 'Chiropractor'}`,
    doc.role ? `Role: ${doc.role}` : '',
    doc.location || doc.borough ? `Clinic & Borough: ${[doc.location, doc.borough].filter(Boolean).join(', ')}` : '',
    doc.experience ? `Experience: ${doc.experience}` : '',
    doc.education ? `Education: ${doc.education}` : '',
    doc.bio ? `Biography: ${doc.bio}` : '',
    doc.philosophy ? `Care Philosophy: ${doc.philosophy}` : '',
    doc.conditions?.length ? `Conditions Treated: ${doc.conditions.join(', ')}` : '',
    doc.procedures?.length ? `Procedures & Treatments: ${doc.procedures.join(', ')}` : '',
    doc.insuranceAccepted?.length ? `Accepted Insurance: ${doc.insuranceAccepted.join(', ')}` : '',
    doc.languages?.length ? `Languages: ${doc.languages.join(', ')}` : '',
    doc.certifications?.length ? `Certifications: ${doc.certifications.join(', ')}` : '',
    doc.googleRating ? `Google Rating: ${doc.googleRating} (${doc.googleReviewCount || 0} reviews)` : '',
    doc.faqs?.length
      ? `Doctor FAQs: ${doc.faqs.map((f) => `${f.question} ${f.answer}`).join(' ')}`
      : '',
  ];

  return {
    sourceType: 'doctor',
    sourceId: String(doc._id),
    title: doc.name,
    url,
    text: parts.filter(Boolean).join('\n'),
    metadata: {
      borough: doc.borough || '',
      specialty: doc.specialtySlug || doc.specialty || '',
      conditions: doc.conditions || [],
      imageAlts,
    },
  };
}

function buildSpecialtyDoc(spec) {
  const url = `/services/${spec.slug}`;
  const imageAlts = spec.image ? [`${spec.name} clinical visual`] : [];
  const parts = [
    `Service / Specialty: ${spec.name}`,
    spec.tagline ? `Tagline: ${spec.tagline}` : '',
    spec.description ? `Overview: ${spec.description}` : '',
    spec.aboutContent ? `Clinical Details: ${spec.aboutContent}` : '',
    spec.duration ? `Typical Visit Duration: ${spec.duration}` : '',
    spec.conditions?.length ? `Related Conditions: ${spec.conditions.join(', ')}` : '',
    spec.treatments?.length ? `Treatments Included: ${spec.treatments.join(', ')}` : '',
    spec.faqs?.length
      ? `Service FAQs: ${spec.faqs.map((f) => `${f.question} ${f.answer}`).join(' ')}`
      : '',
  ];

  return {
    sourceType: 'specialty',
    sourceId: String(spec._id),
    title: spec.name,
    url,
    text: parts.filter(Boolean).join('\n'),
    metadata: {
      specialty: spec.slug || spec.name,
      conditions: spec.conditions || [],
      imageAlts,
    },
  };
}

function buildLocationDoc(loc) {
  const cleanLocSlug = String(loc.slug || '').replace(/^chiropractor-in-/i, '');
  const url = `/chiropractor-in-${cleanLocSlug}`;
  const parts = [
    `Clinic Location: ${loc.name} (${loc.borough || 'NYC'})`,
    loc.address ? `Address: ${loc.address}` : '',
    loc.phone ? `Phone: ${loc.phone}` : '',
    loc.hours ? `Hours: ${loc.hours}` : '',
    loc.transit ? `Subway & Transit: ${loc.transit}` : '',
    loc.highlights?.length ? `Clinic Highlights: ${loc.highlights.join(', ')}` : '',
    loc.aboutTitle ? loc.aboutTitle : '',
    loc.aboutContent ? loc.aboutContent : '',
    loc.faqs?.length ? `Clinic FAQs: ${loc.faqs.map((f) => `${f.question} ${f.answer}`).join(' ')}` : '',
  ];

  return {
    sourceType: 'location',
    sourceId: String(loc._id),
    title: `${loc.name} Clinic`,
    url,
    text: parts.filter(Boolean).join('\n'),
    metadata: {
      borough: loc.borough || '',
      imageAlts: loc.heroImage ? [`${loc.name} clinic`] : [],
    },
  };
}

function buildBlogDoc(post) {
  const url = `/blogs/${post.slug}`;
  const imageAlts = post.featuredImageAlt ? [post.featuredImageAlt] : [];
  const parts = [
    `Blog Article: ${post.title}`,
    post.category ? `Category: ${post.category}` : '',
    post.authorName ? `Author: ${post.authorName}` : '',
    post.excerpt ? `Summary: ${post.excerpt}` : '',
    post.intro ? `Introduction: ${post.intro}` : '',
    post.content ? `Article Content: ${post.content}` : '',
    post.tags?.length ? `Tags: ${post.tags.join(', ')}` : '',
    imageAlts.length ? `Image Description: ${imageAlts.join(', ')}` : '',
  ];

  return {
    sourceType: 'blog',
    sourceId: String(post._id),
    title: post.title,
    url,
    text: parts.filter(Boolean).join('\n'),
    metadata: { tags: post.tags || [], imageAlts },
  };
}

function buildConditionDoc(cond) {
  const url = `/doctors?conditions=${encodeURIComponent(cond.name)}`;
  return {
    sourceType: 'condition',
    sourceId: String(cond._id),
    title: cond.name,
    url,
    text: `Condition Treated at Chiropractor NYC: ${cond.name}. ${cond.description || ''}`,
    metadata: { conditions: [cond.name] },
  };
}

function buildFaqDoc(faq) {
  return {
    sourceType: 'faq',
    sourceId: String(faq._id),
    title: faq.question,
    url: '/assistant',
    text: `FAQ Question: ${faq.question}\nAnswer: ${faq.answer}`,
    metadata: { tags: [faq.category || 'general'].filter(Boolean) },
  };
}

function buildSettingsDoc(settings) {
  const entries = (settings.aiTrainingKnowledge || [])
    .map(
      (k) =>
        `Topic: ${k.topic}. Keywords: ${k.keywords}. Related Condition: ${k.relatedCondition}. Guidance: ${k.guidance}`
    )
    .join('\n');
  return {
    sourceType: 'settings',
    sourceId: 'global',
    title: settings.siteName || 'Chiropractor NYC Contact & General Info',
    url: '/contact',
    text: [
      `Clinic Name: ${settings.siteName || 'Chiropractor NYC'}`,
      settings.phone ? `Main Phone: ${settings.phone}` : '',
      settings.email ? `Email: ${settings.email}` : '',
      settings.address ? `Main Address: ${settings.address}` : '',
      settings.businessHours ? `Hours: ${settings.businessHours}` : '',
      entries,
    ]
      .filter(Boolean)
      .join('\n'),
    metadata: {},
  };
}

async function upsertExtractedDoc(doc, excludedUrls = new Set()) {
  if (!doc || excludedUrls.has(doc.url)) {
    if (doc?.sourceType && doc?.sourceId) {
      await KnowledgeChunk.deleteMany({ sourceType: doc.sourceType, sourceId: doc.sourceId });
    }
    return 0;
  }

  const chunks = chunkText(doc.text);
  if (chunks.length === 0) {
    await KnowledgeChunk.deleteMany({ sourceType: doc.sourceType, sourceId: doc.sourceId });
    return 0;
  }

  const existingChunks = await KnowledgeChunk.find({
    sourceType: doc.sourceType,
    sourceId: doc.sourceId,
  }).lean();
  const existingByIdx = new Map(existingChunks.map((c) => [c.chunkIndex, c]));

  let written = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    const chunkTextVal = chunks[i];
    const hash = sha256(`${doc.title}|${doc.url}|${chunkTextVal}`);
    const prev = existingByIdx.get(i);

    if (prev && prev.contentHash === hash && Array.isArray(prev.embedding) && prev.embedding.length > 0) {
      continue;
    }

    const embedding = await generateEmbedding(`${doc.title}\n${chunkTextVal}`);
    await KnowledgeChunk.findOneAndUpdate(
      { sourceType: doc.sourceType, sourceId: doc.sourceId, chunkIndex: i },
      {
        sourceType: doc.sourceType,
        sourceId: doc.sourceId,
        chunkIndex: i,
        title: doc.title,
        url: doc.url,
        text: chunkTextVal,
        contentHash: hash,
        embedding,
        metadata: doc.metadata || {},
      },
      { upsert: true, new: true }
    );
    written += 1;
  }

  await KnowledgeChunk.deleteMany({
    sourceType: doc.sourceType,
    sourceId: doc.sourceId,
    chunkIndex: { $gte: chunks.length },
  });

  return written;
}

export async function removeSourceRecord(sourceType, sourceId) {
  if (!sourceType || !sourceId) return;
  await KnowledgeChunk.deleteMany({ sourceType, sourceId: String(sourceId) });
}

export async function syncSourceRecord(sourceType, sourceId) {
  const settings = await WebsiteSettings.findOne({ key: 'global' }).lean();
  const excludedUrls = new Set(settings?.aiExcludedUrls || []);

  let extracted = null;
  if (sourceType === 'page') {
    const rec = await Page.findById(sourceId).lean();
    if (rec && rec.status === 'published') extracted = buildPageDoc(rec);
  } else if (sourceType === 'doctor') {
    const rec = await Doctor.findById(sourceId).lean();
    if (rec && rec.isActive !== false) extracted = buildDoctorDoc(rec);
  } else if (sourceType === 'specialty') {
    const rec = await Specialty.findById(sourceId).lean();
    if (rec && rec.isActive !== false) extracted = buildSpecialtyDoc(rec);
  } else if (sourceType === 'location') {
    const rec = await Location.findById(sourceId).lean();
    if (rec && rec.isActive !== false) extracted = buildLocationDoc(rec);
  } else if (sourceType === 'blog') {
    const rec = await BlogPost.findById(sourceId).lean();
    if (rec && rec.status === 'published') extracted = buildBlogDoc(rec);
  } else if (sourceType === 'condition') {
    const rec = await MasterData.findById(sourceId).lean();
    if (rec && rec.type === 'condition' && rec.isActive !== false) extracted = buildConditionDoc(rec);
  } else if (sourceType === 'faq') {
    const rec = await FAQ.findById(sourceId).lean();
    if (rec && rec.isActive !== false) extracted = buildFaqDoc(rec);
  } else if (sourceType === 'settings') {
    if (settings) extracted = buildSettingsDoc(settings);
  }

  if (!extracted) {
    await removeSourceRecord(sourceType, sourceId);
    return 0;
  }
  return upsertExtractedDoc(extracted, excludedUrls);
}

export async function syncAllWebsiteContent() {
  const [settings, pages, doctors, specialties, conditions, locations, blogs, faqs] = await Promise.all([
    WebsiteSettings.findOne({ key: 'global' }).lean(),
    Page.find({ status: 'published' }).lean(),
    Doctor.find({ isActive: { $ne: false } }).lean(),
    Specialty.find({ isActive: { $ne: false } }).lean(),
    MasterData.find({ type: 'condition', isActive: { $ne: false } }).lean(),
    Location.find({ isActive: { $ne: false } }).lean(),
    BlogPost.find({ status: 'published' }).lean(),
    FAQ.find({ isActive: { $ne: false } }).lean(),
  ]);

  const excludedUrls = new Set(settings?.aiExcludedUrls || []);
  const docs = [
    ...pages.map(buildPageDoc),
    ...doctors.map(buildDoctorDoc),
    ...specialties.map(buildSpecialtyDoc),
    ...conditions.map(buildConditionDoc),
    ...locations.map(buildLocationDoc),
    ...blogs.map(buildBlogDoc),
    ...faqs.map(buildFaqDoc),
    ...(settings ? [buildSettingsDoc(settings)] : []),
  ];

  const activeKeys = new Set(docs.map((d) => `${d.sourceType}:${d.sourceId}`));
  let updatedChunks = 0;

  for (const doc of docs) {
    updatedChunks += await upsertExtractedDoc(doc, excludedUrls);
  }

  // Delete chunks whose source records were removed or unpublished
  const existingPairs = await KnowledgeChunk.find({}, 'sourceType sourceId').lean();
  for (const row of existingPairs) {
    if (!activeKeys.has(`${row.sourceType}:${row.sourceId}`)) {
      await KnowledgeChunk.deleteMany({ sourceType: row.sourceType, sourceId: row.sourceId });
    }
  }

  await WebsiteSettings.findOneAndUpdate(
    { key: 'global' },
    { aiLastSyncedAt: new Date() },
    { upsert: true }
  );

  const totalChunks = await KnowledgeChunk.countDocuments();
  return { ok: true, documentsProcessed: docs.length, updatedChunks, totalChunks };
}
