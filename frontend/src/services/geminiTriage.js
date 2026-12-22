import {
  BLOG_POSTS,
  DOCTORS,
  INSURANCE_DATA,
  LOCATIONS,
  NETWORK_STATS,
  SITE_PAGES,
  SPECIALTIES,
} from '../data/healthcareData';
import { generateAIContent, hybridChatWithAI, streamHybridChatWithAI } from './api';
import { locationPath } from '../utils/locationUrl';

const VALID_REGIONS = new Set([
  'head',
  'neck',
  'spine',
  'back',
  'shoulders',
  'arms',
  'hips',
  'knees',
  'legs',
]);

/**
 * Deterministic fallback if the Gemini API is unreachable or rate-limited.
 */
function localFallbackTriage(question, preferredLocation) {
  const q = question.toLowerCase();

  let regionId = 'spine';
  let specialtySlug = 'chiropractor';

  if (q.includes('workers comp') || q.includes('work injury') || q.includes('workplace')) {
    regionId = 'back';
    specialtySlug = 'workers-comp-doctor';
  } else if (q.includes('accident') || q.includes('car') || q.includes('whiplash') || q.includes('no-fault') || q.includes('pip')) {
    regionId = 'neck';
    specialtySlug = 'accident-doctor-no-fault-pip';
  } else if (q.includes('mri') || q.includes('x-ray') || q.includes('xray') || q.includes('scan') || q.includes('imaging')) {
    regionId = 'spine';
    specialtySlug = 'imaging-centre';
  } else if (q.includes('nerve') || q.includes('numb') || q.includes('migraine') || q.includes('concussion') || q.includes('headache')) {
    regionId = 'head';
    specialtySlug = 'neurologist';
  } else if (q.includes('knee') || q.includes('shoulder') || q.includes('fracture') || q.includes('tear') || q.includes('meniscus')) {
    regionId = q.includes('knee') ? 'knees' : 'shoulders';
    specialtySlug = 'orthopedic';
  } else if (q.includes('rehab') || q.includes('stretch') || q.includes('mobility') || q.includes('therapy') || q.includes('leg')) {
    regionId = 'legs';
    specialtySlug = 'physical-therapy';
  } else if (q.includes('pain') || q.includes('spasm')) {
    regionId = 'back';
    specialtySlug = 'pain-management';
  }

  const ranked = [...DOCTORS].sort((a, b) => {
    const aSpec = a.specialtySlug === specialtySlug ? 2 : 0;
    const bSpec = b.specialtySlug === specialtySlug ? 2 : 0;
    const aLoc = preferredLocation !== 'all' && a.locationSlug === preferredLocation ? 2 : 0;
    const bLoc = preferredLocation !== 'all' && b.locationSlug === preferredLocation ? 2 : 0;
    return bSpec + bLoc - (aSpec + aLoc);
  });

  const specObj = SPECIALTIES.find((s) => s.slug === specialtySlug);

  return {
    summary: `Based on your description, this commonly involves ${specObj?.name || 'musculoskeletal'} biomechanics. An in-person orthopedic evaluation can pinpoint the exact joint, disc, or soft-tissue driver.`,
    regionId,
    specialtySlug,
    nextSteps: [
      'Avoid movements that sharply reproduce radiating pain or numbness.',
      'Request an appointment with a licensed chiropractor for an in-person evaluation.',
    ],
    doctors: ranked.slice(0, 5),
    source: 'local',
  };
}

/**
 * Calls Gemini 2.5 Flash to analyze patient symptoms, highlight the matching
 * anatomical region, and rank the nearest & best-fit NYC specialists.
 */
export async function analyzeSymptomsWithGemini({ question, preferredLocation = 'all' }) {
  const locationLabel =
    preferredLocation === 'all'
      ? 'Any NYC Clinic'
      : LOCATIONS.find((l) => l.slug === preferredLocation)?.name || preferredLocation;

  const doctorCatalog = DOCTORS.map((d) => ({
    id: d.id,
    name: d.name,
    specialty: d.specialty,
    specialtySlug: d.specialtySlug,
    location: d.location,
    locationSlug: d.locationSlug,
    nextAvailable: d.nextAvailable,
  }));

  const prompt = `You are the clinical triage assistant for Chiropractor NYC (Manhattan & Brooklyn musculoskeletal clinics).
Patient question: "${question}"
Patient preferred NYC area: "${locationLabel}"

Available doctors JSON:
${JSON.stringify(doctorCatalog)}

Respond ONLY with valid JSON matching this exact schema:
{
  "summary": "2-3 concise, medically responsible sentences explaining likely biomechanical factors (educational guidance, not a formal diagnosis).",
  "regionId": "one of: head, neck, spine, back, shoulders, arms, hips, knees, legs",
  "specialtySlug": "one of: pain-management, physical-therapy, orthopedic, chiropractor, neurologist, internal-medicine, imaging-centre, primary-care, accident-doctor-no-fault-pip, workers-comp-doctor",
  "recommendedDoctorIds": ["top 5 doctor ids from Available doctors JSON, ordered by specialty match AND nearest preferred NYC area"],
  "nextSteps": ["2 short actionable steps"]
}`;

  try {
    const { data } = await generateAIContent(
      {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
        },
      },
      { mode: 'triage', question, preferredLocation }
    );

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return localFallbackTriage(question, preferredLocation);
    }

    const parsed = JSON.parse(rawText);
    const regionId = VALID_REGIONS.has(parsed.regionId) ? parsed.regionId : 'spine';
    const matchedDoctors = (parsed.recommendedDoctorIds || [])
      .map((id) => DOCTORS.find((d) => d.id === id))
      .filter(Boolean);

    const rankedIds = new Set(matchedDoctors.map((d) => d.id));
    const fallbackDoctors = localFallbackTriage(question, preferredLocation).doctors.filter(
      (d) => !rankedIds.has(d.id)
    );
    const doctors = [...matchedDoctors, ...fallbackDoctors].slice(0, 5);

    return {
      summary: parsed.summary,
      regionId,
      specialtySlug: parsed.specialtySlug || 'spine-care',
      nextSteps: Array.isArray(parsed.nextSteps) ? parsed.nextSteps.slice(0, 3) : [],
      doctors,
      source: 'gemini',
    };
  } catch {
    return localFallbackTriage(question, preferredLocation);
  }
}

/**
 * Checks whether the user is explicitly asking for a doctor, specialist,
 * recommendation, or appointment booking.
 */
function isDoctorRequest(text, prevBotText = '') {
  const q = (text || '').toLowerCase();
  if (
    /\b(doctor|doctors|dr\.?|specialist|specialists|chiropractor|chiropractors|recommend|suggest|who should|who can|book|appointment|schedule|visit|nearest|closest|available)\b/.test(
      q
    )
  ) {
    return true;
  }
  const offeredDoctor = /\b(specialist|doctor|recommend)\b/i.test(prevBotText);
  return offeredDoctor && /\b(yes|yeah|sure|please|ok|okay)\b/.test(q);
}

/**
 * Multi-turn conversational Gemini 2.5 Flash chatbot for /assistant.
 * Maintains conversation history and ONLY surfaces doctor cards when explicitly requested.
 */
export async function chatWithGemini({ history, preferredLocation = 'all', blogPost = null, catalog = null }) {
  const activeDoctors = catalog?.doctors?.length ? catalog.doctors : DOCTORS;
  const activeLocations = catalog?.locations?.length ? catalog.locations : LOCATIONS;
  const activeSpecialties = catalog?.specialties?.length ? catalog.specialties : SPECIALTIES;
  const activeBlogs = catalog?.blogs?.length ? catalog.blogs : BLOG_POSTS;
  const activeConditions = (catalog?.conditions || []).map((c) => (typeof c === 'string' ? c : c.name)).filter(Boolean);
  const activeFaqs = (catalog?.faqs || []).slice(0, 12).map((f) => ({ q: f.question, a: f.answer }));
  const activeInsurance = (catalog?.insurance || []).map((i) => i.name).filter(Boolean);
  const settings = catalog?.settings || {};
  const customSystemPrompt = catalog?.customSystemPrompt || '';

  const lastUserMsg =
    [...history].reverse().find((m) => m.role === 'user')?.text || '';
  const prevBotMsg =
    [...history].reverse().find((m) => m.role === 'model')?.text || '';
  const userWantsDoctors = blogPost ? false : isDoctorRequest(lastUserMsg, prevBotMsg);

  // Detect borough or clinic mentioned in the user message
  const qLower = lastUserMsg.toLowerCase();
  const mentionedLoc =
    activeLocations.find(
      (l) =>
        qLower.includes((l.name || '').toLowerCase()) ||
        qLower.includes((l.borough || '').toLowerCase()) ||
        qLower.includes((l.slug || '').replace(/-/g, ' '))
    ) ||
    (preferredLocation !== 'all' ? activeLocations.find((l) => l.slug === preferredLocation) : null);

  const matchDoctorsFromCatalog = (queryText) => {
    const q = queryText.toLowerCase();
    return [...activeDoctors]
      .map((doc) => {
        let score = doc.featured ? 1 : 0;
        const docText = [
          doc.specialty,
          doc.role,
          doc.bio,
          ...(doc.conditionsTreated || []),
          ...(doc.procedures || []),
        ]
          .join(' ')
          .toLowerCase();

        // Condition / symptom keyword match
        q.split(/[^a-z0-9]+/)
          .filter((w) => w.length >= 4 && !['with', 'near', 'doctor', 'clinic', 'want', 'need', 'find', 'please', 'pain'].includes(w))
          .forEach((w) => {
            if (docText.includes(w)) score += 3;
          });

        // Exact location / borough match
        if (mentionedLoc) {
          const docLoc = activeLocations.find((l) => l.slug === doc.locationSlug);
          const docBorough = (doc.borough || docLoc?.borough || doc.location || '').toLowerCase();
          if (
            doc.locationSlug === mentionedLoc.slug ||
            (mentionedLoc.borough && docBorough === mentionedLoc.borough.toLowerCase())
          ) {
            score += 8;
          }
        }
        return { doc, score };
      })
      .sort((a, b) => b.score - a.score)
      .map((x) => x.doc);
  };

  const buildFallback = () => {
    if (blogPost) {
      return {
        reply: `Quick Summary — ${blogPost.title}:\n${blogPost.intro || blogPost.excerpt || ''}\n\n${
          blogPost.highlights?.length ? `Key Takeaways:\n• ${blogPost.highlights.join('\n• ')}\n\n` : ''
        }Let me know if you have any follow-up questions or want a specialist recommendation!`,
        doctors: [],
        clinics: [],
      };
    }
    const q = lastUserMsg.toLowerCase();
    if (!userWantsDoctors) {
      if (/\b(hi|hello|hey|good morning|good evening)\b/.test(q) && q.length < 40) {
        return {
          reply:
            "Hello! I'm here to help with any questions about back, neck, joint, or sports-related discomfort, as well as our NYC clinic hours and locations. How are you feeling today?",
          doctors: [],
          clinics: [],
        };
      }
      if (q.includes('not feeling well') || q.includes('not feling well') || q.includes('unwell') || q.includes('sick') || q.includes('fever')) {
        return {
          reply:
            "I'm sorry you're not feeling well today. Could you share what you're experiencing—such as neck/back pain, headache, or joint stiffness? (Note: if you have a fever, nausea, or general illness, a primary care physician or urgent care is the best first step.)",
          doctors: [],
          clinics: [],
        };
      }
      if (q.includes('insurance') || q.includes('workers comp') || q.includes('no-fault') || q.includes('pip') || q.includes('ppo') || q.includes('billing')) {
        return {
          reply:
            'We accept NY Workers’ Compensation, No-Fault Auto Injury (PIP), major PPO plans, and HSA/FSA accounts with pre-visit benefit verification and direct carrier billing.',
          doctors: [],
          clinics: [],
          links: [{ label: 'Insurance & Workers’ Comp', to: '/insurance' }],
        };
      }
      if (mentionedLoc && (q.includes('hour') || q.includes('open') || q.includes('address') || q.includes('location') || q.includes('clinic'))) {
        return {
          reply: `Our ${mentionedLoc.name} clinic (${mentionedLoc.borough}) is located at ${mentionedLoc.address}. Hours: ${mentionedLoc.hours || 'Mon–Fri 8:30 AM – 6:00 PM'}.`,
          doctors: [],
          clinics: [mentionedLoc],
          links: [{ label: `${mentionedLoc.name} Clinic`, to: locationPath(mentionedLoc.slug) }],
        };
      }
      if (q.includes('blog') || q.includes('article') || q.includes('guide')) {
        return {
          reply:
            'Our Clinical Journal covers neck injuries, sciatica vs. lumbar strain, workplace injury documentation, shoulder care, physical therapy, and No-Fault/Workers’ Comp billing.',
          doctors: [],
          clinics: [],
          links: [{ label: 'Explore Clinical Blogs', to: '/blogs' }],
        };
      }
      const fallback = localFallbackTriage(lastUserMsg, preferredLocation);
      return {
        reply: `${fallback.summary}\n\nHelpful next steps:\n• ${fallback.nextSteps.join('\n• ')}\n\nIf you'd like me to recommend a specialist near you, just ask!`,
        doctors: [],
        clinics: mentionedLoc ? [mentionedLoc] : [],
      };
    }

    const rankedDocs = matchDoctorsFromCatalog(lastUserMsg).slice(0, 3);
    const exactLocMatch = mentionedLoc
      ? rankedDocs.some((d) => {
          const dLoc = activeLocations.find((l) => l.slug === d.locationSlug);
          const b = (d.borough || dLoc?.borough || '').toLowerCase();
          return d.locationSlug === mentionedLoc.slug || (mentionedLoc.borough && b === mentionedLoc.borough.toLowerCase());
        })
      : true;

    const replyText =
      mentionedLoc && !exactLocMatch
        ? `We have a clinic in ${mentionedLoc.name} (${mentionedLoc.address}), and our nearest available specialists across our NYC network are listed below:`
        : `Here are the best-matching board-certified specialists for your request${mentionedLoc ? ` near ${mentionedLoc.name}` : ''}:`;

    return {
      reply: replyText,
      doctors: rankedDocs,
      clinics: mentionedLoc ? [mentionedLoc] : [],
      links: mentionedLoc ? [{ label: `${mentionedLoc.name} Clinic`, to: locationPath(mentionedLoc.slug) }] : [],
    };
  };

  const locationLabel =
    preferredLocation === 'all'
      ? 'Any NYC Clinic'
      : activeLocations.find((l) => l.slug === preferredLocation)?.name || preferredLocation;

  const siteKnowledge = {
    website: {
      name: settings.siteName || 'Chiropractor NYC',
      phone: settings.phone || '(212) 555-0142',
      email:
        settings.email && settings.email !== 'care@chiropractor-nyc.co'
          ? settings.email
          : 'info@chiropractornyc.co',
      businessHours: settings.businessHours || '',
    },
    pages: SITE_PAGES,
    networkStats: NETWORK_STATS,
    clinics: activeLocations.map((l) => ({
      name: l.name,
      slug: l.slug,
      borough: l.borough,
      address: l.address,
      phone: l.phone,
      hours: l.hours,
      transit: l.transit,
      highlights: l.highlights,
    })),
    specialties: activeSpecialties.map((s) => ({
      name: s.name,
      slug: s.slug,
      category: s.category,
      tagline: s.tagline,
      conditions: s.conditions,
      duration: s.duration,
    })),
    masterConditions: activeConditions,
    doctors: activeDoctors.map((d) => ({
      id: d.id,
      name: d.name,
      role: d.role,
      specialty: d.specialty,
      specialtySlug: d.specialtySlug,
      location: d.location,
      locationSlug: d.locationSlug,
      borough: d.borough || activeLocations.find((l) => l.slug === d.locationSlug)?.borough || '',
      conditionsTreated: d.conditionsTreated || [],
      procedures: d.procedures || [],
      acceptedInsurance: d.acceptedInsurance || [],
      languages: d.languages || [],
      rating: d.rating,
      experience: d.experienceYears ? `${d.experienceYears}+ Years` : d.experience,
      nextAvailable: d.nextAvailable,
    })),
    insurance: activeInsurance.length ? activeInsurance : INSURANCE_DATA,
    faqs: activeFaqs,
    blogs: activeBlogs.map((b) => ({
      slug: b.slug,
      category: b.category,
      title: b.title,
      excerpt: b.excerpt,
      conditions: b.conditions || [],
    })),
  };

  const blogContext = blogPost
    ? `\nArticle to Summarize: ${JSON.stringify({
        title: blogPost.title,
        category: blogPost.category,
        intro: blogPost.intro || blogPost.excerpt,
        highlights: blogPost.highlights || [],
      })}\nIf summarizing this article, give a crisp 2-sentence overview followed by 3 short bullet takeaways, keep "showDoctors": false, and invite follow-up questions.`
    : '';

  const customDirective = customSystemPrompt
    ? `\nADMIN CUSTOM INSTRUCTIONS:\n${customSystemPrompt}\n`
    : '';

  const systemInstruction = `You are the Chiropractor NYC AI Care Assistant, trained on the live MongoDB website knowledge base.
Your job is to have a natural, accurate, medically responsible conversation that directly answers the patient's exact question using Site Knowledge.
${customDirective}
STRICT RULES:
1. Answer the user's actual question directly and empathetically using ONLY real data from Site Knowledge.
   - If they greet you or say "I am not feeling well today", respond warmly, ask clarifying questions about their specific symptoms, and advise primary care if they have systemic symptoms like fever.
   - If they ask about symptoms or conditions (including Master Conditions), explain common musculoskeletal causes without diagnosing, and you may include a matching filter link like "/doctors?conditions=Sciatica" when helpful.
   - If they ask about clinic locations, hours, transit, FAQs, insurance/Workers' Comp, No-Fault/PIP, or blog articles, answer accurately using Site Knowledge and include 1-2 relevant "recommendedLinks" and "recommendedLocationSlugs" when a specific clinic/borough is discussed.
2. NEVER attach doctor recommendations unless the user EXPLICITLY asks for a doctor, specialist, recommendation, or appointment booking (or says "yes" when offered).
   - If they did NOT ask for a doctor, set "showDoctors": false and "recommendedDoctorIds": [].
   - When they explicitly ask for a doctor in a specific borough/clinic (e.g. Staten Island, Queens, Tribeca, Midtown), FIRST check doctors whose "locationSlug" or "borough" matches. If no doctor is directly stationed at that exact borough in Site Knowledge, state that transparently, include that clinic's slug in "recommendedLocationSlugs", and recommend the closest 1-3 matching doctors by specialty.
3. Keep replies concise (2-4 sentences), clear, and free of emojis.

Site Knowledge: ${JSON.stringify(siteKnowledge)}${blogContext}

Respond ONLY with valid JSON matching this schema:
{
  "reply": "Your direct, helpful conversational response.",
  "showDoctors": false,
  "recommendedDoctorIds": [],
  "recommendedLocationSlugs": [],
  "recommendedLinks": [{"label": "Link Label", "to": "/valid-route"}]
}`;

  const contents = history.map((msg) => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.text }],
  }));

  try {
    const { data } = await generateAIContent(
      {
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.35,
          responseMimeType: 'application/json',
        },
      },
      { mode: 'chat', question: lastUserMsg, preferredLocation }
    );

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return buildFallback();
    }

    const parsed = JSON.parse(rawText);
    const shouldShowDoctors = Boolean(parsed.showDoctors) && userWantsDoctors;
    const doctors = shouldShowDoctors
      ? (parsed.recommendedDoctorIds || [])
          .map((id) => activeDoctors.find((d) => d.id === id))
          .filter(Boolean)
          .slice(0, 3)
      : [];

    const clinics = Array.isArray(parsed.recommendedLocationSlugs)
      ? parsed.recommendedLocationSlugs
          .map((slug) => activeLocations.find((l) => l.slug === slug))
          .filter(Boolean)
          .slice(0, 2)
      : [];

    const links = Array.isArray(parsed.recommendedLinks)
      ? parsed.recommendedLinks
          .filter((l) => l && typeof l.label === 'string' && typeof l.to === 'string' && l.to.startsWith('/'))
          .slice(0, 3)
      : [];

    return {
      reply: parsed.reply || 'How can I help you today?',
      doctors,
      clinics,
      links,
    };
  } catch {
    return buildFallback();
  }
}


/**
 * Hybrid AI-Powered Doctor Discovery client wrapper.
 * Executes Gemini 2.5 Flash tool calling + MongoDB + Google Places on the backend.
 */
export async function hybridChatWithGemini({
  history,
  preferredLocation = 'all',
  blogPost = null,
  catalog = null,
  conversationId = '',
  onStatus,
  onChunk,
}) {
  try {
    let res = null;
    if (onChunk && typeof ReadableStream !== 'undefined') {
      try {
        res = await streamHybridChatWithAI({
          history,
          preferredLocation,
          blogPost,
          conversationId,
          onStatus,
          onChunk,
        });
      } catch {
        res = null;
      }
    }
    if (!res) {
      res = await hybridChatWithAI({ history, preferredLocation, blogPost, conversationId });
    }
    return {
      conversationId: res.conversationId || conversationId,
      reply: res.message || res.reply || 'How can I help you today?',
      doctors: res.internalDoctors || [],
      internalDoctors: res.internalDoctors || [],
      externalDoctors: [],
      showDoctors: Boolean(res.showDoctors),
      showExternalDoctors: false,
      recommendedLocationSlugs: res.recommendedLocationSlugs || [],
      links: res.recommendedLinks || [],
      sources: res.sources || [],
      searchParams: res.searchParams || {},
      suggestedQuestions: res.suggestedQuestions || [],
      intent: res.intent || 'general_guidance',
    };
  } catch {
    const fallback = await chatWithGemini({ history, preferredLocation, blogPost, catalog });
    return {
      ...fallback,
      conversationId,
      internalDoctors: fallback.doctors || [],
      externalDoctors: [],
      showDoctors: Boolean(fallback.doctors?.length),
      showExternalDoctors: false,
      recommendedLocationSlugs: [],
      sources: [],
      suggestedQuestions: [],
    };
  }
}
