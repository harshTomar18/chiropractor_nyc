import KnowledgeChunk from '../models/KnowledgeChunk.js';
import { cleanText, generateEmbedding } from './knowledgeIngestionService.js';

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

export const CONDITION_SYNONYMS = {
  migraine: ['migrane', 'migran', 'migrain', 'headache', 'headaches', 'sar dard', 'cervicogenic'],
  sciatica: ['siatica', 'sciatika', 'syatica', 'nerve pain', 'leg pain', 'radiating', 'tingling'],
  'lower back pain': ['lower back', 'low back', 'lumbar', 'kamar dard', 'backache', 'back pain', 'back hurting'],
  'neck pain': ['neck', 'nek', 'cervical', 'gardan', 'stiff neck', 'neck stiffness'],
  'herniated disc': ['herniated', 'slip disc', 'slipped disc', 'bulging disc', 'disc bulge', 'decompression'],
  whiplash: ['wiplash', 'car accident', 'auto accident', 'no-fault', 'pip', 'crash'],
  'workers comp': ['workers comp', 'work injury', 'job injury', 'wcb', 'workplace'],
  shoulder: ['sholder', 'rotator cuff', 'frozen shoulder'],
  knee: ['nee', 'patellofemoral', 'meniscus'],
};

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'and', 'a', 'an', 'for', 'to', 'of', 'in', 'with',
  'do', 'you', 'have', 'any', 'what', 'about', 'can', 'i', 'me', 'my', 'your', 'are',
  'there', 'this', 'that', 'they', 'how', 'where', 'who', 'please', 'tell',
]);

function expandQueryTokens(query = '') {
  const words = cleanText(query)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

  const expanded = new Set(words);
  const lowerQuery = cleanText(query).toLowerCase();

  for (const [canonical, variants] of Object.entries(CONDITION_SYNONYMS)) {
    const matched = variants.some((v) => {
      if (lowerQuery.includes(v)) return true;
      if (v.includes(' ')) return false;
      return words.some((w) => w.length >= 4 && Math.abs(w.length - v.length) <= 2 && levenshtein(w, v) <= 1);
    });
    if (matched) {
      canonical.split(/\s+/).forEach((t) => expanded.add(t));
      variants.forEach((v) => v.split(/\s+/).forEach((t) => expanded.add(t)));
    }
  }
  return Array.from(expanded);
}

function cosineSimilarity(a = [], b = []) {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom ? dot / denom : 0;
}

export async function retrieveWebsiteKnowledge({
  query = '',
  historyText = '',
  location = '',
  specialty = '',
  excludedUrls = [],
  topK = 6,
}) {
  const combinedQuery = cleanText(`${query} ${historyText ? historyText.slice(-300) : ''}`);
  if (!combinedQuery) {
    return { chunks: [], sources: [], confidence: 0, hasSufficientEvidence: false };
  }

  const filter = excludedUrls?.length ? { url: { $nin: excludedUrls } } : {};
  const allChunks = await KnowledgeChunk.find(filter).lean();
  if (!allChunks.length) {
    return { chunks: [], sources: [], confidence: 0, hasSufficientEvidence: false };
  }

  const queryEmbedding = await generateEmbedding(query || combinedQuery);
  const tokens = expandQueryTokens(combinedQuery);
  const locLower = String(location || '').toLowerCase().trim();
  const specLower = String(specialty || '').toLowerCase().trim();

  const scored = allChunks.map((chunk) => {
    const titleLower = String(chunk.title || '').toLowerCase();
    const textLower = String(chunk.text || '').toLowerCase();
    const boroughLower = String(chunk.metadata?.borough || '').toLowerCase();
    const chunkSpecLower = String(chunk.metadata?.specialty || '').toLowerCase();

    const semantic = queryEmbedding.length && chunk.embedding?.length
      ? Math.max(0, cosineSimilarity(queryEmbedding, chunk.embedding))
      : 0;

    let keywordHits = 0;
    let titleHits = 0;
    for (const tok of tokens) {
      if (titleLower.includes(tok)) titleHits += 1;
      if (textLower.includes(tok)) keywordHits += 1;
    }

    const keywordScore = tokens.length
      ? Math.min(1, (keywordHits + titleHits * 1.5) / Math.max(2, tokens.length))
      : 0;

    let metadataBoost = 0;
    if (locLower && locLower !== 'all' && (boroughLower.includes(locLower) || textLower.includes(locLower))) {
      metadataBoost += 0.18;
    }
    if (specLower && specLower !== 'all' && (chunkSpecLower.includes(specLower) || textLower.includes(specLower))) {
      metadataBoost += 0.15;
    }

    const score = semantic > 0
      ? semantic * 0.62 + keywordScore * 0.28 + metadataBoost
      : keywordScore * 0.85 + metadataBoost;

    return { ...chunk, score, keywordHits, titleHits };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, topK).filter((c) => c.score >= 0.14 || c.keywordHits > 0);
  const maxScore = top[0]?.score || 0;

  const sourceMap = new Map();
  top.forEach((c) => {
    if (c.url && !sourceMap.has(c.url)) {
      sourceMap.set(c.url, {
        title: c.title,
        url: c.url,
        sourceType: c.sourceType,
      });
    }
  });

  return {
    chunks: top.map((c) => ({
      sourceType: c.sourceType,
      sourceId: c.sourceId,
      title: c.title,
      url: c.url,
      text: c.text,
      score: Number(c.score.toFixed(3)),
    })),
    sources: Array.from(sourceMap.values()).slice(0, 5),
    confidence: Number(maxScore.toFixed(3)),
    hasSufficientEvidence: top.length > 0 && maxScore >= 0.25,
  };
}
