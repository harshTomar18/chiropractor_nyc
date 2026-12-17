const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function withSourceMetadata(payload) {
  if (typeof window === 'undefined') return payload;
  const currentPath = `${window.location.pathname || ''}${window.location.search || ''}`;
  return {
    ...payload,
    sourcePage: payload?.sourcePage || currentPath,
    sourceUrl: payload?.sourceUrl || window.location.href || '',
  };
}

export function createAppointment(payload) {
  return request('/api/appointments', {
    method: 'POST',
    body: JSON.stringify(withSourceMetadata(payload)),
  });
}

export function createInquiry(payload) {
  return request('/api/inquiries', {
    method: 'POST',
    body: JSON.stringify(withSourceMetadata(payload)),
  });
}

export function generateAIContent(payload, meta = null) {
  return request('/api/ai/generate', {
    method: 'POST',
    body: JSON.stringify({ payload, meta }),
  });
}

export function hybridChatWithAI({ history, preferredLocation = 'all', blogPost = null }) {
  return request('/api/ai/hybrid-chat', {
    method: 'POST',
    body: JSON.stringify({ history, preferredLocation, blogPost }),
  });
}

export function fetchHybridDoctors(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '' && v !== 'all') {
      qs.set(k, String(v).trim());
    }
  });
  return request(`/api/public/hybrid-doctors?${qs.toString()}`);
}
