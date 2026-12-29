import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Eye,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const TAG_PATTERNS = [
  /\bGTM-[A-Z0-9]{4,}\b/gi,
  /\bGT-[A-Z0-9]{4,}\b/gi,
  /\bG-[A-Z0-9]{6,}\b/gi,
  /\bAW-\d{6,}\b/gi,
  /\bDC-\d{6,}\b/gi,
  /\bUA-\d{4,}-\d+\b/gi,
];

function detectTagIds(code = '') {
  const input = String(code || '');
  const found = [];
  const seen = new Set();
  for (const pattern of TAG_PATTERNS) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(input)) !== null) {
      const id = match[0].toUpperCase();
      if (!seen.has(id)) {
        seen.add(id);
        found.push(id);
      }
    }
  }
  return found;
}

function formatPlacementLabel(placement = 'HEAD') {
  if (placement === 'BODY_START') return 'BODY START';
  if (placement === 'BODY_END') return 'BODY END';
  return 'HEAD';
}

function buildGtmHeadSnippet(rawId = '') {
  const id = String(rawId || '').trim().toUpperCase();
  return `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${id}');</script>
<!-- End Google Tag Manager -->`;
}

function buildGtmBodySnippet(rawId = '') {
  const id = String(rawId || '').trim().toUpperCase();
  return `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${id}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`;
}

const EMPTY_FORM = {
  _id: null,
  name: '',
  placement: 'HEAD',
  status: 'published',
  targetingMode: 'all',
  targetingPathsText: '',
  scriptCode: '',
  note: '',
  isActive: true,
  order: 0,
};

export default function TrackingScriptsPage() {
  const { push } = useToast();
  const [scripts, setScripts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [placementFilter, setPlacementFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [quickOpen, setQuickOpen] = useState(false);
  const [quickGtmId, setQuickGtmId] = useState('');
  const [quickNote, setQuickNote] = useState('');
  const [quickStatus, setQuickStatus] = useState('published');
  const [quickSaving, setQuickSaving] = useState(false);

  const [viewing, setViewing] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/tracking-scripts');
      setScripts(res.data.scripts || []);
    } catch (err) {
      push(err.response?.data?.error || 'Failed to load tracking scripts.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scripts.filter((s) => {
      if (placementFilter !== 'ALL' && s.placement !== placementFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (!q) return true;
      const idsText = (s.detectedIds || []).join(' ').toLowerCase();
      return (
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.note || '').toLowerCase().includes(q) ||
        idsText.includes(q)
      );
    });
  }, [scripts, search, placementFilter, statusFilter]);

  const liveDetectedIds = useMemo(
    () => detectTagIds(form.scriptCode),
    [form.scriptCode]
  );

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (script) => {
    setForm({
      _id: script._id,
      name: script.name || '',
      placement: script.placement || 'HEAD',
      status: script.status || 'published',
      targetingMode: script.targeting?.mode === 'specific' ? 'specific' : 'all',
      targetingPathsText: (script.targeting?.paths || []).join('\n'),
      scriptCode: script.scriptCode || '',
      note: script.note || '',
      isActive: script.isActive !== false,
      order: script.order ?? 0,
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const paths =
        form.targetingMode === 'specific'
          ? form.targetingPathsText
              .split(/[\n,]+/)
              .map((p) => p.trim())
              .filter(Boolean)
          : [];

      const payload = {
        name: form.name.trim(),
        placement: form.placement,
        status: form.status,
        targeting: {
          mode: form.targetingMode,
          paths,
        },
        scriptCode: form.scriptCode,
        note: form.note.trim(),
        isActive: form.isActive,
        order: Number(form.order) || 0,
      };

      if (form._id) {
        await api.put(`/api/admin/tracking-scripts/${form._id}`, payload);
        push(`Updated "${payload.name}".`);
      } else {
        await api.post('/api/admin/tracking-scripts', payload);
        push(`Added "${payload.name}".`);
      }
      setFormOpen(false);
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Failed to save script.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickGtm = async (e) => {
    e.preventDefault();
    if (quickSaving) return;
    setQuickSaving(true);
    try {
      const id = quickGtmId.trim().toUpperCase();
      await api.post('/api/admin/tracking-scripts/quick-gtm', {
        gtmId: id,
        status: quickStatus,
        note: quickNote.trim(),
        isActive: true,
      });
      push(`Added Google Tag Manager Head & Body tags for ${id}.`);
      setQuickOpen(false);
      setQuickGtmId('');
      setQuickNote('');
      setQuickStatus('published');
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Failed to add GTM tags.', 'error');
    } finally {
      setQuickSaving(false);
    }
  };

  const handleToggle = async (script) => {
    if (togglingId) return;
    const nextVal = !script.isActive;
    setTogglingId(script._id);
    setScripts((prev) =>
      prev.map((item) => (item._id === script._id ? { ...item, isActive: nextVal } : item))
    );
    try {
      const res = await api.patch(`/api/admin/tracking-scripts/${script._id}/toggle`, {
        isActive: nextVal,
      });
      const updated = res.data?.script;
      if (updated) {
        setScripts((prev) =>
          prev.map((item) => (item._id === script._id ? updated : item))
        );
      }
      push(`${script.name} ${nextVal ? 'activated' : 'paused'}.`);
    } catch (err) {
      setScripts((prev) =>
        prev.map((item) => (item._id === script._id ? { ...item, isActive: !nextVal } : item))
      );
      push(err.response?.data?.error || 'Failed to update script status.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (script) => {
    if (!window.confirm(`Delete "${script.name}"? This will immediately stop injecting it on the live site.`)) {
      return;
    }
    try {
      await api.delete(`/api/admin/tracking-scripts/${script._id}`);
      setScripts((prev) => prev.filter((item) => item._id !== script._id));
      push(`Deleted "${script.name}".`);
    } catch (err) {
      push(err.response?.data?.error || 'Failed to delete script.', 'error');
    }
  };

  const handleCopy = async (code, id) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      push('Could not copy to clipboard.', 'error');
    }
  };

  const activeCount = scripts.filter((s) => s.isActive && s.status === 'published').length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>GTM &amp; Tracking Scripts</h1>
          <p>
            Manage dynamic Google Tag Manager, GA4, Microsoft Clarity, and schema snippets injected on the live site.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={() => setQuickOpen(true)}>
            <Sparkles size={15} /> Quick Add GTM
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={15} /> Add Script
          </button>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', marginBottom: '1.25rem' }}>
        <div className="stat-card">
          <span>Total Scripts</span>
          <strong>{scripts.length}</strong>
        </div>
        <div className="stat-card">
          <span>Live &amp; Active</span>
          <strong>{activeCount}</strong>
        </div>
        <div className="stat-card">
          <span>Draft / Paused</span>
          <strong>{scripts.length - activeCount}</strong>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="tag-table-toolbar">
          <div className="tag-search-wrap">
            <Search size={15} className="tag-search-icon" />
            <input
              type="text"
              placeholder="Search by name, GTM ID, or note..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <select
              value={placementFilter}
              onChange={(e) => setPlacementFilter(e.target.value)}
              aria-label="Filter by placement"
            >
              <option value="ALL">All Placements</option>
              <option value="HEAD">Head</option>
              <option value="BODY_START">Body Start</option>
              <option value="BODY_END">Body End</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="ALL">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Status</th>
                <th>Script Name</th>
                <th>Placement</th>
                <th>Detected Tag IDs</th>
                <th>Targeting</th>
                <th>Active</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--muted)' }}>
                    Loading tracking scripts...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--muted)' }}>
                    {scripts.length === 0
                      ? 'No GTM tags or scripts yet. Click "Quick Add GTM" or "Add Script" to get started.'
                      : 'No scripts match your current search or filters.'}
                  </td>
                </tr>
              ) : (
                filtered.map((script) => {
                  const isPublished = script.status === 'published';
                  const hasDetected = Array.isArray(script.detectedIds) && script.detectedIds.length > 0;
                  const targetingLabel =
                    script.targeting?.mode === 'specific'
                      ? `${script.targeting.paths?.length || 0} Page${script.targeting.paths?.length === 1 ? '' : 's'}`
                      : 'All Pages';

                  return (
                    <tr key={script._id}>
                      <td>
                        <span className={`tag-status-pill ${isPublished ? 'is-published' : 'is-draft'}`}>
                          {isPublished ? 'PUBLISHED' : 'DRAFT'}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{script.name}</div>
                        {script.note ? (
                          <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: 2 }}>
                            {script.note}
                          </div>
                        ) : null}
                      </td>
                      <td>
                        <span className="tag-placement-pill">
                          {formatPlacementLabel(script.placement)}
                        </span>
                      </td>
                      <td>
                        {hasDetected ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {script.detectedIds.map((id) => (
                              <span key={id} className="tag-id-chip">
                                {id}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                            Custom Snippet
                          </span>
                        )}
                      </td>
                      <td title={script.targeting?.mode === 'specific' ? (script.targeting.paths || []).join(', ') : 'All Pages'}>
                        <span style={{ fontWeight: 500, fontSize: '0.84rem' }}>{targetingLabel}</span>
                        {script.targeting?.mode === 'specific' && script.targeting.paths?.length > 0 && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--muted)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {script.targeting.paths.join(', ')}
                          </div>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(script.isActive)}
                          aria-label={`Toggle ${script.name}`}
                          className={`tag-switch ${script.isActive ? 'is-on' : ''}`}
                          onClick={() => handleToggle(script)}
                          disabled={togglingId === script._id}
                        >
                          <span className="tag-switch__thumb" />
                        </button>
                      </td>
                      <td>
                        <div className="tag-actions">
                          <button
                            type="button"
                            className="tag-icon-btn"
                            title="View snippet"
                            aria-label={`View ${script.name}`}
                            onClick={() => setViewing(script)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            className="tag-icon-btn"
                            title="Edit script"
                            aria-label={`Edit ${script.name}`}
                            onClick={() => openEdit(script)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="tag-icon-btn is-danger"
                            title="Delete script"
                            aria-label={`Delete ${script.name}`}
                            onClick={() => handleDelete(script)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Add GTM Modal */}
      {quickOpen && (
        <div className="modal-backdrop">
          <form className="modal-card" style={{ maxWidth: 520 }} onSubmit={handleQuickGtm}>
            <div className="modal-header-row">
              <div>
                <h2>Quick Add Google Tag Manager</h2>
                <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: 2 }}>
                  Enter your GTM Container ID to automatically create both the Head and Body (noscript) tags.
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setQuickOpen(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="field-grid">
              <div className="field full">
                <label>GTM Container ID</label>
                <input
                  value={quickGtmId}
                  onChange={(e) => setQuickGtmId(e.target.value.toUpperCase())}
                  placeholder="GTM-5RBWJ3Z9"
                  required
                  autoFocus
                  style={{ fontFamily: 'monospace', letterSpacing: '0.03em' }}
                />
              </div>
              <div className="field full">
                <label>Status</label>
                <select value={quickStatus} onChange={(e) => setQuickStatus(e.target.value)}>
                  <option value="published">Published (Live immediately)</option>
                  <option value="draft">Draft (Save without injecting)</option>
                </select>
              </div>
              <div className="field full">
                <label>Note (Optional)</label>
                <input
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  placeholder="e.g. Main marketing GTM container"
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => setQuickOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={quickSaving}>
                <Sparkles size={14} /> {quickSaving ? 'Adding...' : 'Create GTM Head & Body'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Script Modal */}
      {formOpen && (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleSave}>
            <div className="modal-header-row">
              <div>
                <h2>{form._id ? 'Edit Tracking Script' : 'Add Tracking Script'}</h2>
                <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: 2 }}>
                  Paste any GTM, GA4, Microsoft Clarity, Meta Pixel, or JSON-LD snippet.
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setFormOpen(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="field-grid">
              <div className="field full">
                <label>Script Name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Google Tag Manager (Head)"
                  required
                />
              </div>

              <div className="field">
                <label>Placement</label>
                <select
                  value={form.placement}
                  onChange={(e) => setForm({ ...form, placement: e.target.value })}
                >
                  <option value="HEAD">HEAD (Inside &lt;head&gt;)</option>
                  <option value="BODY_START">BODY_START (Right after &lt;body&gt;)</option>
                  <option value="BODY_END">BODY_END (Before &lt;/body&gt;)</option>
                </select>
              </div>

              <div className="field">
                <label>Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>

              <div className="field">
                <label>Targeting</label>
                <select
                  value={form.targetingMode}
                  onChange={(e) => setForm({ ...form, targetingMode: e.target.value })}
                >
                  <option value="all">All Pages</option>
                  <option value="specific">Specific Pages</option>
                </select>
              </div>

              <div className="field">
                <label>Load Order</label>
                <input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: e.target.value })}
                  min={0}
                />
              </div>

              {form.targetingMode === 'specific' && (
                <div className="field full">
                  <label>Target Paths (one per line or comma-separated)</label>
                  <textarea
                    rows={3}
                    value={form.targetingPathsText}
                    onChange={(e) => setForm({ ...form, targetingPathsText: e.target.value })}
                    placeholder={'/book\n/contact\n/doctors/*'}
                    style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}
                  />
                </div>
              )}

              <div className="field full">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <label style={{ margin: 0 }}>Code Snippet (HTML / &lt;script&gt; / &lt;noscript&gt;)</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        const entered = window.prompt('Enter GTM Container ID (e.g. GTM-5RBWJ3Z9):');
                        if (!entered) return;
                        const clean = entered.trim().toUpperCase();
                        setForm({
                          ...form,
                          name: form.name || 'Google Tag Manager (Head)',
                          placement: 'HEAD',
                          scriptCode: buildGtmHeadSnippet(clean),
                        });
                      }}
                    >
                      <Code2 size={12} /> Insert GTM Head
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        const entered = window.prompt('Enter GTM Container ID (e.g. GTM-5RBWJ3Z9):');
                        if (!entered) return;
                        const clean = entered.trim().toUpperCase();
                        setForm({
                          ...form,
                          name: form.name || 'Google Tag Manager (Body)',
                          placement: 'BODY_START',
                          scriptCode: buildGtmBodySnippet(clean),
                        });
                      }}
                    >
                      <Code2 size={12} /> Insert GTM Body
                    </button>
                  </div>
                </div>
                <textarea
                  rows={8}
                  value={form.scriptCode}
                  onChange={(e) => setForm({ ...form, scriptCode: e.target.value })}
                  placeholder="<!-- Paste your <script>...</script> or <noscript>...</noscript> tag here -->"
                  required
                  style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.82rem', lineHeight: 1.5 }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Detected Tag IDs:</span>
                  {liveDetectedIds.length > 0 ? (
                    liveDetectedIds.map((id) => (
                      <span key={id} className="tag-id-chip">
                        {id}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Custom Snippet</span>
                  )}
                </div>
              </div>

              <div className="field full">
                <label>Admin Note (Optional)</label>
                <input
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="Internal reference note (never shown publicly)"
                />
              </div>

              <div className="field full">
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', textTransform: 'none', fontSize: '0.86rem', color: 'var(--ink)' }}>
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    style={{ width: 16, height: 16 }}
                  />
                  Active (inject on live site when status is Published)
                </label>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => setFormOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : form._id ? 'Save Changes' : 'Add Script'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Snippet Modal */}
      {viewing && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header-row">
              <div>
                <h2>{viewing.name}</h2>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
                  <span className={`tag-status-pill ${viewing.status === 'published' ? 'is-published' : 'is-draft'}`}>
                    {viewing.status === 'published' ? 'PUBLISHED' : 'DRAFT'}
                  </span>
                  <span className="tag-placement-pill">{formatPlacementLabel(viewing.placement)}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                    {viewing.isActive ? 'Active' : 'Paused'}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                    · {viewing.targeting?.mode === 'specific'
                      ? `Pages: ${(viewing.targeting.paths || []).join(', ')}`
                      : 'All Pages'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setViewing(null)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {viewing.detectedIds?.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: '0.85rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--muted)' }}>Detected IDs:</span>
                {viewing.detectedIds.map((id) => (
                  <span key={id} className="tag-id-chip">{id}</span>
                ))}
              </div>
            )}

            {viewing.note && (
              <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: '0.85rem' }}>
                <strong>Note:</strong> {viewing.note}
              </p>
            )}

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ position: 'absolute', top: 10, right: 10 }}
                onClick={() => handleCopy(viewing.scriptCode, viewing._id)}
              >
                {copiedId === viewing._id ? <Check size={13} /> : <Copy size={13} />}
                {copiedId === viewing._id ? 'Copied' : 'Copy'}
              </button>
              <pre className="tag-code-preview">{viewing.scriptCode}</pre>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.1rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  const target = viewing;
                  setViewing(null);
                  openEdit(target);
                }}
              >
                <Pencil size={14} /> Edit
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setViewing(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
