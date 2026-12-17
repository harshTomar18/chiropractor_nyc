import { useEffect, useState } from 'react';
import { Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function AiManagerPage() {
  const { push } = useToast();
  const [settings, setSettings] = useState(null);
  const [logs, setLogs] = useState([]);

  const load = () => {
    api.get('/api/admin/settings').then((r) => setSettings(r.data.settings));
    api.get('/api/admin/ai-logs').then((r) => setLogs(r.data.logs || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const saveAiConfig = async (e) => {
    e.preventDefault();
    await api.put('/api/admin/settings', settings);
    push('AI Assistant configuration saved.');
  };

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <h1>AI Clinical Assistant Manager</h1>
          <p>Customize AI welcome message, suggested patient prompts, system instructions, and review queries.</p>
        </div>
      </div>

      {settings && (
        <form className="card" onSubmit={saveAiConfig}>
          <h2 style={{ fontSize: '1.05rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={16} color="#1e4d3b" /> Assistant Prompts &amp; Instructions
          </h2>

          <div className="field-grid">
            <div className="field full">
              <label>Welcome Message</label>
              <input
                value={settings.aiWelcomeMessage || ''}
                onChange={(e) => setSettings({ ...settings, aiWelcomeMessage: e.target.value })}
              />
            </div>

            <div className="field full">
              <label>Custom System Instructions (Optional override/append)</label>
              <textarea
                rows={3}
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
          </div>

          <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            <Save size={15} /> Save AI Configuration
          </button>
        </form>
      )}

      <div className="card table-wrap">
        <h2 style={{ fontSize: '1.05rem', marginBottom: '0.85rem' }}>Recent AI Patient Queries ({logs.length})</h2>
        <table>
          <thead>
            <tr>
              <th>Mode</th>
              <th>Question</th>
              <th>Preferred Location</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l._id}>
                <td><span className="badge badge-green">{l.mode}</span></td>
                <td>{l.question}</td>
                <td>{l.preferredLocation}</td>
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
                <td colSpan={5}>No AI queries logged yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
