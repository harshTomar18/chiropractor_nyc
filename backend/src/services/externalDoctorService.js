/**
 * Reusable Server-Side Google Places API Service for External Chiropractor Discovery.
 * Keeps GOOGLE_PLACES_API_KEY / GOOGLE_MAPS_API_KEY strictly on the backend
 * and caches search & place-details responses in MongoDB for 2 days (48h).
 */

import { getDBStatus } from '../config/db.js';
import GooglePlaceCache from '../models/GooglePlaceCache.js';

const PLACE_CACHE_TTL_MS = 2 * 24 * 60 * 60 * 1000; // 2 days

const NYC_BOROUGH_TERMS = [
  'Manhattan',
  'Brooklyn',
  'Queens',
  'Bronx',
  'Staten Island',
  'Westchester',
  'New York',
];

function getPlacesApiKey() {
  return (
    process.env.GOOGLE_PLACES_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    ''
  ).trim();
}

export function extractBoroughFromAddress(address = '') {
  const lower = String(address).toLowerCase();
  if (lower.includes('brooklyn')) return 'Brooklyn';
  if (lower.includes('queens') || lower.includes('flushing') || lower.includes('astoria') || lower.includes('jamaica') || lower.includes('long island city') || lower.includes('forest hills')) return 'Queens';
  if (lower.includes('bronx')) return 'Bronx';
  if (lower.includes('staten island')) return 'Staten Island';
  if (lower.includes('white plains') || lower.includes('yonkers') || lower.includes('westchester')) return 'Westchester';
  if (lower.includes('new york, ny') || lower.includes('manhattan')) return 'Manhattan';
  return 'New York Metro';
}

function normalizeNameAddrKey(name = '', address = '') {
  const n = String(name).toLowerCase().replace(/[^a-z0-9]/g, '');
  const a = String(address).toLowerCase().split(',')[0].replace(/[^a-z0-9]/g, '');
  return `${n}::${a}`;
}

async function readPlaceCache(cacheKey) {
  if (!getDBStatus().connected) return null;
  try {
    const doc = await GooglePlaceCache.findOne({
      cacheKey,
      expiresAt: { $gt: new Date() },
    }).lean();
    return doc ? doc.payload : null;
  } catch {
    return null;
  }
}

async function writePlaceCache(cacheKey, kind, payload) {
  if (!getDBStatus().connected || !payload) return;
  try {
    await GooglePlaceCache.findOneAndUpdate(
      { cacheKey },
      {
        $set: {
          cacheKey,
          kind,
          payload,
          expiresAt: new Date(Date.now() + PLACE_CACHE_TTL_MS),
        },
      },
      { upsert: true }
    );
  } catch {
    // Non-fatal cache write failure
  }
}

async function fetchPlaceDetails(placeId, apiKey) {
  const cacheKey = `details:${placeId}`;
  const cached = await readPlaceCache(cacheKey);
  if (cached) return cached;

  const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
    placeId
  )}&fields=place_id,name,formatted_address,formatted_phone_number,website,url,rating,user_ratings_total,photos&key=${encodeURIComponent(
    apiKey
  )}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.status !== 'OK' || !data.result) {
    return null;
  }
  await writePlaceCache(cacheKey, 'details', data.result);
  return data.result;
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Search Google Places for external chiropractors by location, ZIP code, or condition.
 */
export async function searchExternalChiropractors({
  location = '',
  zipCode = '',
  condition = '',
  specialty = 'chiropractor',
  limit = 5,
  pageToken = '',
  excludeNames = [],
} = {}) {
  const apiKey = getPlacesApiKey();
  if (!apiKey) {
    return {
      ok: false,
      error: 'Google Places API key is not configured on the server.',
      results: [],
      nextPageToken: null,
    };
  }

  const areaParts = [];
  if (zipCode) areaParts.push(String(zipCode).trim());
  if (location && location.toLowerCase() !== 'all' && location.toLowerCase() !== 'any') {
    areaParts.push(String(location).trim());
  }
  if (!areaParts.length) areaParts.push('New York City, NY');
  else if (!/ny|new york/i.test(areaParts.join(' '))) areaParts.push('NY');

  const specialtyTerm = specialty && specialty !== 'all' ? specialty.replace(/-/g, ' ') : 'chiropractor';
  const conditionTerm = condition ? String(condition).trim() : '';
  const queryText = [specialtyTerm, conditionTerm, 'in', areaParts.join(', ')]
    .filter(Boolean)
    .join(' ');

  const excludeKey = (excludeNames || [])
    .map((n) => String(n).toLowerCase().replace(/[^a-z0-9]/g, ''))
    .filter(Boolean)
    .sort()
    .join(',');
  const searchCacheKey = `search:${queryText.toLowerCase()}::limit=${limit}::page=${pageToken || 'first'}::excl=${excludeKey}`;
  const cachedSearch = await readPlaceCache(searchCacheKey);
  if (cachedSearch) {
    return { ...cachedSearch, cached: true };
  }

  try {
    const excludeSet = new Set(
      (excludeNames || []).map((n) => String(n).toLowerCase().replace(/[^a-z0-9]/g, ''))
    );

    const seenPlaceIds = new Set();
    const seenNameAddr = new Set();
    const uniqueCandidates = [];
    let currentToken = pageToken || '';
    let lastNextPageToken = null;
    const maxPages = limit > 20 ? 2 : 1;

    for (let page = 0; page < maxPages; page++) {
      let searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(
        queryText
      )}&key=${encodeURIComponent(apiKey)}`;
      if (currentToken) {
        if (page > 0) await delay(2000);
        searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?pagetoken=${encodeURIComponent(
          currentToken
        )}&key=${encodeURIComponent(apiKey)}`;
      }

      const upstream = await fetch(searchUrl);
      const data = await upstream.json();

      if (data.status === 'ZERO_RESULTS' && page === 0) {
        return { ok: true, results: [], nextPageToken: null, query: queryText };
      }

      if (data.status !== 'OK') {
        if (page === 0) {
          return {
            ok: false,
            error: data.error_message || `Google Places API returned status ${data.status}`,
            results: [],
            nextPageToken: null,
          };
        }
        break;
      }

      for (const item of data.results || []) {
        if (!item.place_id || seenPlaceIds.has(item.place_id)) continue;
        const addr = item.formatted_address || '';
        const key = normalizeNameAddrKey(item.name, addr);
        const cleanName = String(item.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (seenNameAddr.has(key) || excludeSet.has(cleanName)) continue;

        seenPlaceIds.add(item.place_id);
        seenNameAddr.add(key);
        uniqueCandidates.push(item);
        if (uniqueCandidates.length >= limit) break;
      }

      lastNextPageToken = data.next_page_token || null;
      if (!lastNextPageToken || uniqueCandidates.length >= limit) break;
      currentToken = lastNextPageToken;
    }

    // Fetch Place Details in parallel batches for phone, website, photo, and official Google Maps URL
    const detailed = [];
    const batchSize = 8;
    for (let i = 0; i < uniqueCandidates.length; i += batchSize) {
      const batch = uniqueCandidates.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(async (c) => {
          const details = await fetchPlaceDetails(c.place_id, apiKey).catch(() => null);
          const name = details?.name || c.name || '';
          const address = details?.formatted_address || c.formatted_address || '';
          const borough = extractBoroughFromAddress(address);
          const photoRef = details?.photos?.[0]?.photo_reference || c.photos?.[0]?.photo_reference || '';

          return {
            source: 'external_google_places',
            isRegistered: false,
            licenseStatus: 'unverified',
            placeId: details?.place_id || c.place_id,
            name,
            address,
            borough,
            phone: details?.formatted_phone_number || '',
            website: details?.website || '',
            image: photoRef ? `/api/public/place-photo?ref=${encodeURIComponent(photoRef)}` : '',
            rating: details?.rating ?? c.rating ?? null,
            reviewCount: details?.user_ratings_total ?? c.user_ratings_total ?? 0,
            googleMapsUrl:
              details?.url ||
              `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(c.place_id)}`,
            attribution: 'Powered by Google Places',
          };
        })
      );
      detailed.push(...batchResults);
    }

    const responsePayload = {
      ok: true,
      query: queryText,
      results: detailed,
      nextPageToken: lastNextPageToken,
    };
    await writePlaceCache(searchCacheKey, 'search', responsePayload);
    return responsePayload;
  } catch (err) {
    return {
      ok: false,
      error: err.message || 'External Google Places request failed.',
      results: [],
      nextPageToken: null,
    };
  }
}

export function isValidGooglePlaceId(placeId = '') {
  return typeof placeId === 'string' && /^[A-Za-z0-9_-]{10,120}$/.test(placeId.trim());
}

export function isKnownNycBorough(text = '') {
  const lower = String(text).toLowerCase();
  return NYC_BOROUGH_TERMS.find((b) => lower.includes(b.toLowerCase())) || '';
}
