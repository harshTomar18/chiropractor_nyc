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

export function hybridChatWithAI({ history, preferredLocation = 'all', blogPost = null, conversationId = '' }) {
  return request('/api/ai/hybrid-chat', {
    method: 'POST',
    body: JSON.stringify({ history, preferredLocation, blogPost, conversationId }),
  });
}

export async function streamHybridChatWithAI({
  history,
  preferredLocation = 'all',
  blogPost = null,
  conversationId = '',
  onStatus,
  onChunk,
}) {
  const res = await fetch(`${API_BASE}/api/ai/hybrid-chat-stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ history, preferredLocation, blogPost, conversationId }),
  });
  if (!res.ok || !res.body) {
    throw new Error(`Stream failed (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalData = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() || '';

    for (const evt of events) {
      const lines = evt.split('\n');
      const eventLine = lines.find((l) => l.startsWith('event:'));
      const dataLine = lines.find((l) => l.startsWith('data:'));
      if (!dataLine) continue;
      const eventName = eventLine ? eventLine.slice(6).trim() : 'message';
      const payload = JSON.parse(dataLine.slice(5).trim());
      if (eventName === 'status' && onStatus) onStatus(payload.step);
      if (eventName === 'chunk' && onChunk) onChunk(payload.text);
      if (eventName === 'done') finalData = payload;
      if (eventName === 'error') throw new Error(payload.error || 'Stream error');
    }
  }
  return finalData;
}

export function fetchAiConversation(conversationId) {
  return request(`/api/ai/conversation/${encodeURIComponent(conversationId)}`);
}

export function clearAiConversation(conversationId) {
  return request(`/api/ai/conversation/${encodeURIComponent(conversationId)}`, {
    method: 'DELETE',
  });
}

export function trackDoctorCallClick({ doctorId, doctorName = '', contactPhone = '' }) {
  const sourcePage =
    typeof window !== 'undefined' ? `${window.location.pathname || ''}${window.location.search || ''}` : '/';
  return request('/api/public/doctor-call-click', {
    method: 'POST',
    body: JSON.stringify({ doctorId, doctorName, contactPhone, sourcePage }),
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
