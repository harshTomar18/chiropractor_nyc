import { useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Database,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function AiManagerPage() {
  const { push } = useToast();
  const [activeTab, setActiveTab] = useState('config');
  const [settings, setSettings] = useState(null);
  const [overview, setOverview] = useState(null);
  const [chunks, setChunks] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [onlyUnanswered, setOnlyUnanswered] = useState(false);
  const [logs, setLogs] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [reindexingId, setReindexingId] = useState('');

  const load = async () => {
    const [settingsRes, logsRes, ovRes, chunksRes, convRes] = await Promise.all([
      api.get('/api/admin/settings'),
      api.get('/api/admin/ai-logs').catch(() => ({ data: { logs: [] } })),
      api.get('/api/admin/ai/overview').catch(() => ({ data: { overview: null } })),
      api.get('/api/admin/ai/chunks').catch(() => ({ data: { items: [] } })),
      api
        .get(`/api/admin/ai/conversations${onlyUnanswered ? '?unanswered=true' : ''}`)
        .catch(() => ({ data: { conversations: [] } })),
    ]);
    setSettings(settingsRes.data.settings);
    setLogs(logsRes.data.logs || []);
    setOverview(ovRes.data.overview || null);
    setChunks(chunksRes.data.items || []);
    setConversations(convRes.data.conversations || []);
  };

  useEffect(() => {
    load();
  }, [onlyUnanswered]);

  const saveAiConfig = async (e) => {
    e.preventDefault();
    await api.put('/api/admin/settings', settings);
    push('AI Assistant configuration saved.');
    load();
  };

  const handleSyncAll = async () => {
    setSyncing(true);
    try {
      const { data } = await api.post('/api/admin/ai/sync');
      push(`Synced ${data.documentsProcessed} documents (${data.totalChunks} total chunks).`);
      await load();
    } catch (err) {
      push(err.message || 'Sync failed.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleReindex = async (sourceType, sourceId) => {
    const key = `${sourceType}:${sourceId}`;
    setReindexingId(key);
    try {
      await api.post('/api/admin/ai/reindex', { sourceType, sourceId });
      push('Page/source re-indexed.');
      await load();
    } catch {
      push('Failed to re-index.', 'error');
    } finally {
      setReindexingId('');
    }
  };

  const handleToggleExclude = async (url, currentlyExcluded) => {
    try {
      await api.post('/api/admin/ai/exclude', { url, excluded: !currentlyExcluded });
      push(!currentlyExcluded ? `Excluded ${url} from AI.` : `Included ${url} in AI.`);
      await load();
    } catch {
      push('Failed to update exclusion.', 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <h1>Website Knowledge AI Manager</h1>
          <p>Control AI status, system prompt, RAG knowledge indexing, page exclusions, and chat analytics.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSyncAll}
            disabled={syncing}
          >
            <RefreshCw size={15} className={syncing ? 'spin' : ''} />
            {syncing ? 'Syncing Website...' : 'Sync All Website Content'}
          </button>
        </div>
      </div>

      {overview && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.9rem' }}>
          <div className="card" style={{ padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#645f59', textTransform: 'uppercase' }}>AI Status</span>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 4, color: overview.aiEnabled ? '#1e4d3b' : '#b91c1c' }}>
              {overview.aiEnabled ? 'Active (Website-Only)' : 'Disabled'}
            </div>
          </div>
          <div className="card" style={{ padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#645f59', textTransform: 'uppercase' }}>Indexed Chunks</span>
            <div style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 4 }}>{overview.totalChunks}</div>
          </div>
          <div className="card" style={{ padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#645f59', textTransform: 'uppercase' }}>Conversations</span>
            <div style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 4 }}>{overview.totalConversations}</div>
          </div>
          <div className="card" style={{ padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#645f59', textTransform: 'uppercase' }}>Unanswered Queries</span>
            <div style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 4, color: overview.unansweredCount > 0 ? '#b45309' : '#1e4d3b' }}>
              {overview.unansweredCount}
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn ${activeTab === 'config' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('config')}
        >
          <Sparkles size={14} /> Prompts &amp; Training
        </button>
        <button
          type="button"
          className={`btn ${activeTab === 'knowledge' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('knowledge')}
        >
          <Database size={14} /> Knowledge Base ({chunks.length})
        </button>
        <button
          type="button"
          className={`btn ${activeTab === 'history' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('history')}
        >
          <MessageSquare size={14} /> Chat History &amp; Queries ({conversations.length})
        </button>
      </div>

      {activeTab === 'config' && settings && (
        <form className="card" onSubmit={saveAiConfig}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: 12 }}>
            <h2 style={{ fontSize: '1.05rem', margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={16} color="#1e4d3b" /> Assistant Prompts &amp; Instructions
            </h2>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.aiEnabled !== false}
                onChange={(e) => setSettings({ ...settings, aiEnabled: e.target.checked })}
              />
              Enable Website AI Assistant
            </label>
          </div>

          <div className="field-grid">
            <div className="field full">
              <label>Welcome Message</label>
              <input
                value={settings.aiWelcomeMessage || ''}
                onChange={(e) => setSettings({ ...settings, aiWelcomeMessage: e.target.value })}
              />
            </div>

            <div className="field full">
              <label>Custom System Instructions</label>
              <textarea
                rows={4}
                value={settings.aiSystemPrompt || ''}
                onChange={(e) => setSettings({ ...settings, aiSystemPrompt: e.target.value })}
                placeholder="Additional clinical guidance or tone rules for Gemini..."
              />
            </div>

            <div className="field full">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label>Suggested Quick Prompts</label>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      aiSuggestedPrompts: [...(settings.aiSuggestedPrompts || []), ''],
                    })
                  }
                >
                  <Plus size={13} /> Add Prompt
                </button>
              </div>
              <div style={{ display: 'grid', gap: 8 }}>
                {(settings.aiSuggestedPrompts || []).map((p, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8 }}>
                    <input
                      value={p}
                      onChange={(e) => {
                        const next = [...(settings.aiSuggestedPrompts || [])];
                        next[idx] = e.target.value;
                        setSettings({ ...settings, aiSuggestedPrompts: next });
                      }}
                      style={{ flex: 1 }}
                    />
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          aiSuggestedPrompts: (settings.aiSuggestedPrompts || []).filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="field full" style={{ marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid #e6e2da' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div>
                  <label style={{ display: 'block', marginBottom: 2 }}>Custom AI Knowledge &amp; Training Data (Typo &amp; Synonym Aware)</label>
                  <span style={{ fontSize: '0.78rem', color: '#645f59' }}>
                    Teach the chatbot how to understand specific symptoms, misspellings (e.g. &quot;migrane, sar dard&quot;), and what guidance to reply with.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      aiTrainingKnowledge: [
                        ...(settings.aiTrainingKnowledge || []),
                        { topic: '', keywords: '', relatedCondition: '', guidance: '' },
                      ],
                    })
                  }
                >
                  <Plus size={13} /> Add Training Entry
                </button>
              </div>

              <div style={{ display: 'grid', gap: 12 }}>
                {(settings.aiTrainingKnowledge || []).map((entry, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: '1px solid #e6e2da',
                      borderRadius: 10,
                      padding: '0.85rem',
                      background: '#faf8f4',
                      display: 'grid',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'center' }}>
                      <input
                        placeholder="Topic (e.g. Migraine & Headaches)"
                        value={entry.topic || ''}
                        onChange={(e) => {
                          const next = [...(settings.aiTrainingKnowledge || [])];
                          next[idx] = { ...next[idx], topic: e.target.value };
                          setSettings({ ...settings, aiTrainingKnowledge: next });
                        }}
                      />
                      <input
                        placeholder="Related Condition (e.g. migraine, headache)"
                        value={entry.relatedCondition || ''}
                        onChange={(e) => {
                          const next = [...(settings.aiTrainingKnowledge || [])];
                          next[idx] = { ...next[idx], relatedCondition: e.target.value };
                          setSettings({ ...settings, aiTrainingKnowledge: next });
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        title="Remove entry"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            aiTrainingKnowledge: (settings.aiTrainingKnowledge || []).filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      placeholder="Keywords, Synonyms & Misspellings (comma-separated)"
                      value={entry.keywords || ''}
                      onChange={(e) => {
                        const next = [...(settings.aiTrainingKnowledge || [])];
                        next[idx] = { ...next[idx], keywords: e.target.value };
                        setSettings({ ...settings, aiTrainingKnowledge: next });
                      }}
                    />
                    <textarea
                      rows={2}
                      placeholder="AI Guidance / Answer"
                      value={entry.guidance || ''}
                      onChange={(e) => {
                        const next = [...(settings.aiTrainingKnowledge || [])];
                        next[idx] = { ...next[idx], guidance: e.target.value };
                        setSettings({ ...settings, aiTrainingKnowledge: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            <Save size={15} /> Save AI Configuration
          </button>
        </form>
      )}

      {activeTab === 'knowledge' && (
        <div className="card table-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', margin: 0 }}>Indexed Website Knowledge Sources</h2>
              <span style={{ fontSize: '0.78rem', color: '#645f59' }}>
                Last Full Sync: {overview?.lastSyncedAt ? new Date(overview.lastSyncedAt).toLocaleString() : 'Never'}
              </span>
            </div>
            {overview?.byType?.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {overview.byType.map((t) => (
                  <span key={t.sourceType} className="badge badge-green">
                    {t.sourceType}: {t.documents} docs ({t.chunks} chunks)
                  </span>
                ))}
              </div>
            )}
          </div>

          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Title</th>
                <th>Route / URL</th>
                <th>Chunks</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {chunks.map((item) => {
                const key = `${item.sourceType}:${item.sourceId}`;
                return (
                  <tr key={key}>
                    <td><span className="badge badge-green">{item.sourceType}</span></td>
                    <td>{item.title}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{item.url}</td>
                    <td>{item.chunks}</td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={reindexingId === key}
                        onClick={() => handleReindex(item.sourceType, item.sourceId)}
                      >
                        <RefreshCw size={12} /> {reindexingId === key ? 'Indexing...' : 'Re-index'}
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${item.excluded ? 'btn-primary' : 'btn-danger'}`}
                        onClick={() => handleToggleExclude(item.url, item.excluded)}
                      >
                        {item.excluded ? <CheckCircle2 size={12} /> : <Ban size={12} />}
                        {item.excluded ? 'Include' : 'Exclude'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!chunks.length && (
                <tr>
                  <td colSpan={5}>No website content indexed yet. Click &quot;Sync All Website Content&quot; above.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'history' && (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <h2 style={{ fontSize: '1.05rem', margin: 0 }}>Multi-Turn Chat Conversations ({conversations.length})</h2>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={onlyUnanswered}
                  onChange={(e) => setOnlyUnanswered(e.target.checked)}
                />
                Show Only Unanswered Queries
              </label>
            </div>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {conversations.map((conv) => (
                <details
                  key={conv.conversationId}
                  style={{ border: '1px solid #e6e2da', borderRadius: 10, padding: '0.75rem 1rem', background: '#faf8f4' }}
                >
                  <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem', display: 'flex', justifyContent: 'space-between' }}>
                    <span>
                      {conv.messages?.[0]?.text?.slice(0, 80) || conv.conversationId} ({conv.messages?.length || 0} msgs)
                    </span>
                    <span style={{ color: conv.hasUnanswered ? '#b45309' : '#1e4d3b' }}>
                      {conv.hasUnanswered ? 'Contains Unanswered' : conv.lastIntent} · {new Date(conv.updatedAt).toLocaleString()}
                    </span>
                  </summary>
                  <div style={{ marginTop: '0.75rem', display: 'grid', gap: '0.5rem' }}>
                    {(conv.messages || []).map((m, i) => (
                      <div key={i} style={{ fontSize: '0.83rem', padding: '0.5rem 0.7rem', borderRadius: 8, background: m.role === 'user' ? '#fff' : '#eef5f1' }}>
                        <strong>{m.role === 'user' ? 'Visitor' : 'AI'}:</strong> {m.text}
                        {m.sources?.length > 0 && (
                          <div style={{ fontSize: '0.74rem', color: '#1e4d3b', marginTop: 4 }}>
                            Sources: {m.sources.map((s) => `${s.title} (${s.url})`).join(' · ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </details>
              ))}
              {!conversations.length && <p style={{ margin: 0, fontSize: '0.85rem', color: '#645f59' }}>No conversations recorded yet.</p>}
            </div>
          </div>

          <div className="card table-wrap">
            <h2 style={{ fontSize: '1.05rem', marginBottom: '0.85rem' }}>Recent AI Query Logs ({logs.length})</h2>
            <table>
              <thead>
                <tr>
                  <th>Mode</th>
                  <th>Question</th>
                  <th>Status</th>
                  <th>Sources</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l._id}>
                    <td><span className="badge badge-green">{l.mode}</span></td>
                    <td>{l.question}</td>
                    <td>
                      <span className={`badge ${l.unanswered ? 'badge-amber' : 'badge-green'}`}>
                        {l.unanswered ? 'Unanswered' : 'Answered'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.76rem' }}>
                      {(l.sources || []).map((s) => s.url).join(', ') || '—'}
                    </td>
                    <td style={{ fontSize: '0.78rem', color: '#645f59' }}>{new Date(l.createdAt).toLocaleString()}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={async () => {
                          await api.delete(`/api/admin/ai-logs/${l._id}`);
                          load();
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
                {!logs.length && (
                  <tr>
                    <td colSpan={6}>No AI queries logged yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
