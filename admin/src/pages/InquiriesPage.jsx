import { useEffect, useState } from 'react';
import { Download, Trash2, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function InquiriesPage() {
  const { push } = useToast();
  const [inquiries, setInquiries] = useState([]);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = () => {
    api.get('/api/admin/inquiries', { params: { status, search } }).then((res) => {
      const next = res.data.inquiries || [];
      setInquiries(next);
      setSelectedIds((prev) => prev.filter((id) => next.some((item) => item._id === id)));
    });
  };

  useEffect(() => {
    load();
  }, [status, search]);

  const handleSave = async (e) => {
    e.preventDefault();
    await api.patch(`/api/admin/inquiries/${selected._id}`, {
      status: selected.status,
      adminNotes: selected.adminNotes,
    });
    push('Inquiry updated.');
    setSelected(null);
    load();
  };

  const allSelected = inquiries.length > 0 && inquiries.every((i) => selectedIds.includes(i._id));

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : inquiries.map((i) => i._id));
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDeleteOne = async (inq) => {
    if (!window.confirm(`Delete inquiry from ${inq.name}?`)) return;
    try {
      await api.delete(`/api/admin/inquiries/${inq._id}`);
      push('Inquiry deleted.');
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Delete failed.', 'error');
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length || busy) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected inquiry(ies)?`)) return;
    setBusy(true);
    try {
      const { data } = await api.post('/api/admin/inquiries/bulk-delete', { ids: selectedIds });
      push(`Deleted ${data.deletedCount || selectedIds.length} inquiry(ies).`);
      setSelectedIds([]);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Bulk delete failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!inquiries.length || busy) return;
    if (!window.confirm('Delete ALL inquiries permanently? This cannot be undone.')) return;
    setBusy(true);
    try {
      const { data } = await api.delete('/api/admin/inquiries/all');
      push(`Deleted all ${data.deletedCount || 0} inquiries.`);
      setSelectedIds([]);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Delete all failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Patient Inquiries</h1>
          <p>Manage contact form submissions, clinic questions, and coordinator notes.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <a href="/api/admin/inquiries/export/csv" className="btn btn-outline">
            <Download size={14} /> Export CSV
          </a>
          {inquiries.length > 0 && (
            <button
              type="button"
              className="btn btn-danger"
              disabled={busy}
              onClick={handleDeleteAll}
            >
              <Trash2 size={14} /> Delete All Inquiries
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input placeholder="Search inquiries..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ minWidth: 260 }} />
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="reviewed">Reviewed</option>
              <option value="in-progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
          {selectedIds.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="badge badge-amber">{selectedIds.length} selected</span>
              <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={handleBulkDelete}>
                <Trash2 size={13} /> Delete Selected ({selectedIds.length})
              </button>
            </div>
          )}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 38 }}>
                  <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} aria-label="Select all inquiries" />
                </th>
                <th>Patient</th>
                <th>Clinic</th>
                <th>Message</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {inquiries.map((inq) => (
                <tr key={inq._id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(inq._id)}
                      onChange={() => toggleSelectOne(inq._id)}
                      aria-label={`Select inquiry from ${inq.name}`}
                    />
                  </td>
                  <td><strong>{inq.name}</strong><div style={{ fontSize: '0.75rem', color: '#645f59' }}>{inq.email}</div></td>
                  <td>{inq.clinicSlug}</td>
                  <td style={{ maxWidth: 320 }}>{inq.message}</td>
                  <td><span className="badge badge-amber">{inq.status}</span></td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelected(inq)}>Manage</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteOne(inq)} aria-label={`Delete inquiry from ${inq.name}`}>
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
              {!inquiries.length && <tr><td colSpan={6}>No inquiries found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="modal-backdrop">
          <form className="modal-card" style={{ maxWidth: 500 }} onSubmit={handleSave}>
            <div className="modal-header-row">
              <h2>Inquiry from {selected.name}</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ marginBottom: '1rem', fontSize: '0.88rem', color: '#645f59' }}>{selected.message}</p>
            <div className="field-grid">
              <div className="field full">
                <label>Status</label>
                <select value={selected.status} onChange={(e) => setSelected({ ...selected, status: e.target.value })}>
                  <option value="new">New</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="in-progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
              <div className="field full">
                <label>Admin Notes</label>
                <textarea rows={3} value={selected.adminNotes || ''} onChange={(e) => setSelected({ ...selected, adminNotes: e.target.value })} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <button type="button" className="btn btn-outline" onClick={() => setSelected(null)}>Close</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
