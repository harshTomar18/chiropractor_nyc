import { Router } from 'express';
import { getDBStatus } from '../config/db.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { publicFormLimiter } from '../middleware/rateLimit.js';
import AiLog from '../models/AiLog.js';
import BlogPost from '../models/BlogPost.js';
import FAQ from '../models/FAQ.js';
import Location from '../models/Location.js';
import MasterData from '../models/MasterData.js';
import Specialty from '../models/Specialty.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import { searchExternalChiropractors } from '../services/externalDoctorService.js';
import {
  checkAppointmentAvailability,
  getDoctorDetails,
  runHybridDoctorDiscovery,
  searchConditions,
  searchInternalDoctors,
  searchLocations,
} from '../services/hybridDoctorSearchService.js';

const router = Router();

const GEMINI_TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'searchInternalDoctors',
        description:
          'Search Chiropractor NYC registered doctors in MongoDB by borough/location, ZIP code, condition, specialty, or accepted insurance. Always call this first for doctor discovery.',
        parameters: {
          type: 'OBJECT',
          properties: {
            location: { type: 'STRING', description: 'NYC borough or neighborhood, e.g. Queens, Brooklyn, Manhattan, Midtown, Bronx, Staten Island' },
            zipCode: { type: 'STRING', description: '5-digit ZIP code, e.g. 11375' },
            condition: { type: 'STRING', description: 'Pain or condition, e.g. sciatica, herniated disc, neck pain' },
            specialty: { type: 'STRING', description: 'Specialty name or slug, e.g. chiropractor, orthopedic, pain-management' },
            insurance: { type: 'STRING', description: 'Insurance carrier, e.g. Aetna, Cigna, No-Fault, Workers Comp' },
          },
        },
      },
      {
        name: 'searchExternalDoctors',
        description:
          'Search external chiropractor business listings via Google Places API when internal registered doctors are insufficient or the user explicitly asks for additional external chiropractors.',
        parameters: {
          type: 'OBJECT',
          properties: {
            location: { type: 'STRING', description: 'NYC borough, city, or neighborhood' },
            zipCode: { type: 'STRING', description: '5-digit ZIP code' },
            condition: { type: 'STRING', description: 'Condition or symptom focus' },
            specialty: { type: 'STRING', description: 'Specialty term, defaults to chiropractor' },
          },
        },
      },
      {
        name: 'getDoctorDetails',
        description: 'Get full profile details of a registered internal doctor by slug ID.',
        parameters: {
          type: 'OBJECT',
          properties: {
            doctorId: { type: 'STRING', description: 'Registered doctor slug ID, e.g. dr-julian-mercer' },
          },
          required: ['doctorId'],
        },
      },
      {
        name: 'searchLocations',
        description: 'Search Chiropractor NYC clinic locations and boroughs.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: { type: 'STRING', description: 'Borough or neighborhood name' },
          },
        },
      },
      {
        name: 'searchConditions',
        description: 'Search master conditions and clinical specialties treated at Chiropractor NYC.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: { type: 'STRING', description: 'Condition or symptom keyword' },
          },
        },
      },
      {
        name: 'checkAppointmentAvailability',
        description: 'Check if a registered internal doctor has an open evaluation slot (note: admin still confirms final appointment).',
        parameters: {
          type: 'OBJECT',
          properties: {
            doctorId: { type: 'STRING', description: 'Registered doctor slug ID' },
            preferredDate: { type: 'STRING', description: 'YYYY-MM-DD' },
            preferredTime: { type: 'STRING', description: 'e.g. 10:30 AM' },
          },
        },
      },
    ],
  },
];

async function executeTool(name, args = {}) {
  switch (name) {
    case 'searchInternalDoctors':
      return { doctors: await searchInternalDoctors(args) };
    case 'searchExternalDoctors':
      return await searchExternalChiropractors({ ...args, limit: 4 });
    case 'getDoctorDetails':
      return { doctor: await getDoctorDetails(args) };
    case 'searchLocations':
      return { locations: await searchLocations(args) };
    case 'searchConditions':
      return await searchConditions(args);
    case 'checkAppointmentAvailability':
      return await checkAppointmentAvailability(args);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

function levenshtein(a = '', b = '') {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

const CONDITION_ALIASES = [
  { canonical: 'migraine', variants: ['migraine', 'migrane', 'migran', 'migrain', 'mygraine', 'headache', 'headaches', 'sar dard', 'sir dard', 'cluster headache'] },
  { canonical: 'sciatica', variants: ['sciatica', 'siatica', 'sciatika', 'syatica', 'leg nerve pain', 'nerve pain'] },
  { canonical: 'herniated disc', variants: ['herniated disc', 'herniated', 'slip disc', 'slipped disc', 'bulging disc', 'disc bulge'] },
  { canonical: 'lower back pain', variants: ['lower back', 'low back', 'lumbar', 'kamar dard', 'backpain', 'back pain', 'back ache'] },
  { canonical: 'neck pain', variants: ['neck pain', 'nek pain', 'cervical', 'gardan', 'stiff neck', 'neck stiffness'] },
  { canonical: 'whiplash', variants: ['whiplash', 'wiplash', 'car accident', 'rear end', 'auto accident'] },
  { canonical: 'shoulder pain', variants: ['shoulder', 'sholder', 'rotator cuff', 'frozen shoulder'] },
  { canonical: 'knee pain', variants: ['knee', 'nee pain', 'ghutna', 'meniscus'] },
  { canonical: 'carpal tunnel', variants: ['carpal tunnel', 'wrist pain', 'numbness hand'] },
  { canonical: 'scoliosis', variants: ['scoliosis', 'skoliosis', 'curved spine'] },
];

function fuzzyMatchTerm(text = '', term = '') {
  const cleanText = String(text).toLowerCase();
  const cleanTerm = String(term).toLowerCase().trim();
  if (!cleanTerm) return false;
  if (cleanText.includes(cleanTerm)) return true;
  if (cleanTerm.includes(' ')) return false;
  const words = cleanText.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
  const maxDist = cleanTerm.length >= 7 ? 2 : 1;
  return words.some((w) => Math.abs(w.length - cleanTerm.length) <= maxDist && levenshtein(w, cleanTerm) <= maxDist);
}

function matchConditionWithTypos(text = '') {
  for (const entry of CONDITION_ALIASES) {
    if (entry.variants.some((v) => fuzzyMatchTerm(text, v))) {
      return entry.canonical;
    }
  }
  return '';
}

function matchTrainingKnowledge(text = '', knowledgeList = []) {
  if (!Array.isArray(knowledgeList) || knowledgeList.length === 0) return null;
  for (const item of knowledgeList) {
    const terms = [
      item.topic,
      item.relatedCondition,
      ...String(item.keywords || '').split(','),
    ]
      .map((t) => String(t || '').trim())
      .filter(Boolean);
    if (terms.some((t) => fuzzyMatchTerm(text, t))) {
      return item;
    }
  }
  return null;
}

function extractSearchHints(text = '', preferredLocation = 'all', fullUserText = '', prevModelText = '') {
  const lower = String(text).toLowerCase();
  const contextLower = String(fullUserText || text).toLowerCase();
  const zipMatch = String(fullUserText || text).match(/\b(\d{5})\b/);
  const boroughTerms = ['manhattan', 'brooklyn', 'queens', 'bronx', 'staten island', 'westchester', 'midtown', 'tribeca', 'williamsburg', 'upper east side', 'astoria'];
  const foundLoc =
    boroughTerms.find((b) => fuzzyMatchTerm(lower, b)) ||
    boroughTerms.find((b) => fuzzyMatchTerm(contextLower, b)) ||
    (preferredLocation !== 'all' ? preferredLocation.replace(/-/g, ' ') : '');

  const insuranceTerms = ['aetna', 'cigna', 'bluecross', 'unitedhealthcare', 'medicare', 'no-fault', 'pip', 'workers comp'];
  const foundIns =
    insuranceTerms.find((ins) => fuzzyMatchTerm(lower, ins)) ||
    insuranceTerms.find((ins) => fuzzyMatchTerm(contextLower, ins)) ||
    '';

  const foundCond = matchConditionWithTypos(lower) || matchConditionWithTypos(contextLower);

  const explicitDoctorAsk = /\b(doctor|doctors|chiropractor|chiropractors|specialist|specialists|find|recommend|near|book|appointment|available|who treats|accepts|show me)\b/i.test(
    lower
  );
  const offeredDoctorsPreviously = /\b(find|show|match|recommend|connect).*(chiropractor|specialist|doctor)/i.test(
    String(prevModelText || '').toLowerCase()
  );
  const userConfirmed = /\b(yes|yeah|yep|sure|ok|okay|please|go ahead|do it|haan|ha)\b/i.test(lower);
  const wantsDoctors = explicitDoctorAsk || (offeredDoctorsPreviously && userConfirmed);

  return {
    wantsDoctors,
    location: foundLoc,
    zipCode: zipMatch ? zipMatch[1] : '',
    insurance: foundIns,
    condition: foundCond,
    includeExternal: /\b(other|external|more|additional|outside|google)\b/i.test(lower),
  };
}

function safeParseJson(raw = '') {
  try {
    return JSON.parse(raw);
  } catch {
    const match = String(raw).match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

router.post('/generate', publicFormLimiter, async (req, res, next) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    if (!apiKey) {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY is not configured on the backend.',
      });
    }

    const { payload, meta } = req.body || {};
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({
        ok: false,
        error: 'Request payload is required.',
      });
    }

    if (getDBStatus().connected && meta?.question) {
      AiLog.create({
        mode: meta.mode || 'chat',
        question: String(meta.question).slice(0, 1000),
        preferredLocation: meta.preferredLocation || 'all',
        recommendedSpecialty: meta.recommendedSpecialty || '',
      }).catch(() => {});
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        ok: false,
        error: data?.error?.message || 'Gemini API request failed.',
      });
    }

    return res.json({ ok: true, data });
  } catch (err) {
    return next(err);
  }
});

/**
 * Hybrid AI-Powered Doctor Discovery Endpoint
 * Runs Gemini 2.5 Flash function calling + backend MongoDB & Google Places retrieval.
 */
router.post('/hybrid-chat', publicFormLimiter, async (req, res, next) => {
  try {
    const { history = [], preferredLocation = 'all', blogPost = null } = req.body || {};
    if (!Array.isArray(history) || history.length === 0) {
      return res.status(400).json({ ok: false, error: 'Conversation history is required.' });
    }

    const sanitizedHistory = history
      .filter((m) => m && typeof m.text === 'string' && m.text.trim())
      .slice(-12)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: String(m.text).trim().slice(0, 1500),
      }));

    const lastUserText = [...sanitizedHistory].reverse().find((m) => m.role === 'user')?.text || '';
    const allUserText = sanitizedHistory.filter((m) => m.role === 'user').map((m) => m.text).join(' ');
    const prevModelText = [...sanitizedHistory].reverse().find((m) => m.role === 'model')?.text || '';
    const hints = extractSearchHints(lastUserText, preferredLocation, allUserText, prevModelText);

    if (getDBStatus().connected && lastUserText) {
      AiLog.create({
        mode: 'hybrid_chat',
        question: lastUserText.slice(0, 1000),
        preferredLocation,
        recommendedSpecialty: hints.condition || '',
      }).catch(() => {});
    }

    const [settings, locations, specialties, conditions, faqs, blogs] = getDBStatus().connected
      ? await Promise.all([
          WebsiteSettings.findOne({ key: 'global' }).lean(),
          Location.find({ isActive: true }).sort({ order: 1 }).select('name slug borough address hours phone').lean(),
          Specialty.find({ isActive: true }).sort({ order: 1 }).select('name slug tagline').lean(),
          MasterData.find({ type: 'condition', isActive: true }).sort({ order: 1 }).select('name slug').lean(),
          FAQ.find({ isActive: true }).sort({ order: 1 }).limit(8).select('question answer').lean(),
          BlogPost.find({ status: 'published' }).sort({ publishedAt: -1 }).limit(8).select('title slug category excerpt').lean(),
        ])
      : [null, [], [], [], [], []];

    const matchedKnowledge = matchTrainingKnowledge(allUserText, settings?.aiTrainingKnowledge || []);
    if (!hints.condition && matchedKnowledge?.relatedCondition) {
      hints.condition = matchedKnowledge.relatedCondition;
    }

    const collectedInternal = new Map();
    const collectedExternal = new Map();
    const collectedLocations = new Set();

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    const buildDeterministicResponse = async (customMsg = '') => {
      let internalDoctors = Array.from(collectedInternal.values());
      let externalDoctors = Array.from(collectedExternal.values());
      let externalError = '';

      if (hints.wantsDoctors && internalDoctors.length === 0 && externalDoctors.length === 0) {
        const hybrid = await runHybridDoctorDiscovery({
          location: hints.location,
          zipCode: hints.zipCode,
          condition: hints.condition,
          insurance: hints.insurance,
          includeExternal: hints.includeExternal,
        });
        internalDoctors = hybrid.internalDoctors;
        externalDoctors = hybrid.externalDoctors;
        externalError = hybrid.externalError;
      }

      let message = customMsg;
      if (!message) {
        if (blogPost) {
          message = `Summary of "${blogPost.title}": ${blogPost.intro || blogPost.excerpt || ''}`;
        } else if (!hints.wantsDoctors && matchedKnowledge?.guidance) {
          message = `${matchedKnowledge.guidance} Would you like me to find matching chiropractors${
            hints.location ? ` in ${hints.location}` : ''
          } for ${matchedKnowledge.relatedCondition || matchedKnowledge.topic || 'this'}?`;
        } else if (!hints.wantsDoctors && hints.condition) {
          message = `I understand you are dealing with ${hints.condition}. Chiropractic evaluations often look at spinal alignment, nerve compression, and joint mobility to address the root cause safely. How long have you been experiencing these symptoms, and would you like me to find matching chiropractors${hints.location ? ` in ${hints.location}` : ''} for you?`;
        } else if (!hints.wantsDoctors) {
          message =
            'Tell me a bit more about what you are experiencing (where the pain or stiffness is, how long it has lasted, and your preferred NYC borough). Once I understand your needs, I can share guidance and ask if you would like me to find matching chiropractors.';
        } else if (internalDoctors.length > 0 && externalDoctors.length > 0) {
          message = `I found ${internalDoctors.length} registered Chiropractor NYC specialist(s) and ${externalDoctors.length} additional chiropractic listing(s) near ${
            hints.location || hints.zipCode || 'New York'
          }.`;
        } else if (internalDoctors.length > 0) {
          message = `I found ${internalDoctors.length} registered Chiropractor NYC specialist(s) matching your criteria.`;
        } else if (externalDoctors.length > 0) {
          message = `We do not currently have a registered Chiropractor NYC specialist directly matching ${
            hints.location || hints.zipCode || 'that exact request'
          }, so I searched additional nearby chiropractic listings for you below.`;
        } else {
          message =
            externalError
              ? 'We could not find matching registered doctors for that exact search, and external Google Places lookup is temporarily unavailable. Please try a nearby NYC borough or contact our care desk.'
              : 'I could not find matching chiropractors in our registered directory or external listings for that exact query. Try broadening your borough or condition.';
        }
      }

      return {
        ok: true,
        message,
        reply: message,
        showDoctors: hints.wantsDoctors && (internalDoctors.length > 0 || externalDoctors.length > 0),
        showExternalDoctors: hints.wantsDoctors && externalDoctors.length > 0,
        internalDoctors: internalDoctors.slice(0, 4),
        externalDoctors: externalDoctors.slice(0, 4),
        recommendedLocationSlugs: Array.from(collectedLocations).slice(0, 2),
        recommendedLinks: [],
        searchParams: {
          location: hints.location || '',
          zipCode: hints.zipCode || '',
          condition: hints.condition || '',
          insurance: hints.insurance || '',
        },
        intent: hints.wantsDoctors ? 'doctor_search' : 'general_guidance',
        suggestedQuestions: !hints.wantsDoctors && hints.condition
          ? [
              `Yes, find chiropractors for ${hints.condition}`,
              'What happens during an initial chiropractic evaluation?',
              'Which NYC clinics accept my insurance?',
            ]
          : [
              'Find a chiropractor in Queens who treats sciatica',
              'Which specialists accept Aetna or No-Fault insurance?',
              'Show chiropractors near ZIP code 10022',
            ],
      };
    };

    if (!apiKey) {
      return res.json(await buildDeterministicResponse());
    }

    const systemInstruction = `You are the Chiropractor NYC Hybrid AI Care & Discovery Assistant.
${settings?.aiSystemPrompt ? `ADMIN CUSTOM INSTRUCTIONS:\n${settings.aiSystemPrompt}\n` : ''}
CRITICAL RULES:
1. NEVER fabricate doctors, addresses, ratings, phone numbers, credentials, or availability.
2. UNDERSTAND SPELLING MISTAKES, PHONETICS & CASUAL LANGUAGE:
   - Patients often misspell medical terms or type casually/phonetically (e.g., "migrane" -> migraine/headaches, "siatica" -> sciatica, "nek pain" -> neck pain, "kamar dard" -> lower back pain, "wiplash" -> whiplash).
   - Always infer the intended condition or question naturally without correcting the user rudely, and check the Admin Custom Knowledge Base below for tailored guidance.
3. LISTEN FIRST (Conversational Triage):
   - When the user describes symptoms, pain, an injury, or a health concern WITHOUT explicitly asking to see/find/book a doctor yet:
     * DO NOT call "searchInternalDoctors" or "searchExternalDoctors" yet, and set "showDoctors": false.
     * Empathetically acknowledge their problem, briefly explain educational possibilities or how chiropractic care helps (never diagnose), and ask 1-2 brief clarifying questions if helpful (e.g. duration, severity, or preferred NYC borough).
     * End by asking if they want you to find matching chiropractors (e.g., "Would you like me to find matching chiropractors for you?") and include "Yes, find matching chiropractors" in "suggestedQuestions".
3. SHOW DOCTORS ONLY WHEN REQUESTED OR CONFIRMED:
   - Call "searchInternalDoctors" FIRST ONLY when the user explicitly asks to find/show/recommend/book a chiropractor/doctor/specialist, OR confirms "yes/sure/please/show me" after you offered to find doctors (carrying over their symptom, borough, ZIP, and insurance context from earlier turns).
   - If "searchInternalDoctors" returns fewer than 2 doctors OR the user asks for additional/external options, call "searchExternalDoctors".
   - If a specific borough has 0 internal doctors, explicitly explain that before presenting external listings.
4. Distinguish registered Chiropractor NYC doctors (internalDoctors) from external Google Places listings (externalDoctors). Never call external listings "verified Chiropractor NYC members".
5. NEVER confirm an appointment directly. All internal bookings and external inquiries go to our admin team for review.
6. Remember prior conversation context (borough, condition, insurance) across turns.
7. After tool calls finish, respond ONLY with valid JSON matching this schema:
{
  "message": "Clear, helpful 2-4 sentence response (no emojis).",
  "showDoctors": true,
  "internalDoctorIds": ["exact id strings from searchInternalDoctors"],
  "externalPlaceIds": ["exact placeId strings from searchExternalDoctors"],
  "recommendedLocationSlugs": ["exact location slug strings"],
  "recommendedLinks": [{"label": "Link Label", "to": "/valid-route"}],
  "intent": "doctor_search | clinic_info | symptom_guidance | blog_summary",
  "suggestedQuestions": ["2-3 short follow-up questions"]
}

Website Context:
- Admin Custom Knowledge Base: ${JSON.stringify(settings?.aiTrainingKnowledge || [])}
- Locations: ${JSON.stringify(locations)}
- Specialties: ${JSON.stringify(specialties)}
- Conditions: ${JSON.stringify(conditions.slice(0, 20))}
- FAQs: ${JSON.stringify(faqs)}
- Blogs: ${JSON.stringify(blogs)}
${blogPost ? `- Article to Summarize: ${JSON.stringify(blogPost)}` : ''}
- Preferred Location Filter: ${preferredLocation}`;

    const geminiContents = sanitizedHistory.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    let finalRawText = '';

    // Up to 3 tool-calling turns
    for (let step = 0; step < 3; step++) {
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: geminiContents,
          tools: GEMINI_TOOLS,
          generationConfig: {
            temperature: 0.3,
          },
        }),
      });

      const data = await upstream.json();
      if (!upstream.ok || !data?.candidates?.[0]?.content) {
        return res.json(await buildDeterministicResponse());
      }

      const modelContent = data.candidates[0].content;
      const parts = modelContent.parts || [];
      const functionCalls = parts.filter((p) => p.functionCall);

      if (functionCalls.length === 0) {
        finalRawText = parts.map((p) => p.text || '').join('').trim();
        break;
      }

      geminiContents.push(modelContent);
      const functionResponses = [];

      for (const fcPart of functionCalls) {
        const { name, args } = fcPart.functionCall;
        const result = await executeTool(name, args || {});

        if (Array.isArray(result?.doctors)) {
          result.doctors.forEach((d) => collectedInternal.set(d.id, d));
        }
        if (result?.doctor?.id) {
          collectedInternal.set(result.doctor.id, result.doctor);
        }
        if (Array.isArray(result?.results)) {
          result.results.forEach((ext) => collectedExternal.set(ext.placeId, ext));
        }
        if (Array.isArray(result?.locations)) {
          result.locations.forEach((l) => collectedLocations.add(l.slug));
        }

        functionResponses.push({
          functionResponse: {
            name,
            response: result,
          },
        });
      }

      geminiContents.push({ role: 'user', parts: functionResponses });
    }

    const parsed = safeParseJson(finalRawText);
    if (!parsed || typeof parsed.message !== 'string') {
      return res.json(await buildDeterministicResponse());
    }

    // Never trust AI-invented IDs: resolve strictly against retrieved records
    const resolvedInternal = (Array.isArray(parsed.internalDoctorIds) ? parsed.internalDoctorIds : [])
      .map((id) => collectedInternal.get(id))
      .filter(Boolean);
    const finalInternal =
      resolvedInternal.length > 0
        ? resolvedInternal
        : Array.from(collectedInternal.values());

    const resolvedExternal = (Array.isArray(parsed.externalPlaceIds) ? parsed.externalPlaceIds : [])
      .map((pid) => collectedExternal.get(pid))
      .filter(Boolean);
    const finalExternal =
      resolvedExternal.length > 0
        ? resolvedExternal
        : Array.from(collectedExternal.values());

    const validLocSlugs = new Set(locations.map((l) => l.slug));
    const resolvedLocSlugs = (Array.isArray(parsed.recommendedLocationSlugs) ? parsed.recommendedLocationSlugs : [])
      .filter((s) => validLocSlugs.has(s))
      .slice(0, 2);

    const resolvedLinks = (Array.isArray(parsed.recommendedLinks) ? parsed.recommendedLinks : [])
      .filter((l) => l && typeof l.label === 'string' && typeof l.to === 'string' && l.to.startsWith('/'))
      .slice(0, 3);

    const showDoctors = Boolean(parsed.showDoctors) && (finalInternal.length > 0 || finalExternal.length > 0);

    return res.json({
      ok: true,
      message: parsed.message,
      reply: parsed.message,
      showDoctors,
      showExternalDoctors: showDoctors && finalExternal.length > 0,
      internalDoctors: showDoctors ? finalInternal.slice(0, 4) : [],
      externalDoctors: showDoctors ? finalExternal.slice(0, 4) : [],
      recommendedLocationSlugs: resolvedLocSlugs.length ? resolvedLocSlugs : Array.from(collectedLocations).slice(0, 2),
      recommendedLinks: resolvedLinks,
      searchParams: {
        location: hints.location || '',
        zipCode: hints.zipCode || '',
        condition: hints.condition || '',
        insurance: hints.insurance || '',
      },
      intent: parsed.intent || (showDoctors ? 'doctor_search' : 'general_guidance'),
      suggestedQuestions: Array.isArray(parsed.suggestedQuestions) ? parsed.suggestedQuestions.slice(0, 3) : [],
    });
  } catch (err) {
    return next(err);
  }
});

export const adminAiLogsRouter = Router();
adminAiLogsRouter.use(requireAuth);

adminAiLogsRouter.get('/', requirePermission('settings', 'read'), async (_req, res, next) => {
  try {
    const logs = await AiLog.find().sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ ok: true, logs });
  } catch (err) {
    return next(err);
  }
});

adminAiLogsRouter.delete('/:id', requirePermission('settings', 'update'), async (req, res, next) => {
  try {
    await AiLog.findByIdAndDelete(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
