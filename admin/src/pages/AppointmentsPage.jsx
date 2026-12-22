import { useEffect, useState } from 'react';
import { Download, ExternalLink, Mail, MapPin, Phone, Trash2, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const STATUSES = [
  'pending',
  'confirmed',
  'cancelled',
  'completed',
  'no-show',
  'pending_admin_review',
  'contacted',
  'follow_up_required',
  'accepted',
  'rejected',
  'closed',
];

function formatStatusLabel(s = '') {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function AppointmentsPage() {
  const { push } = useToast();
  const [appointments, setAppointments] = useState([]);
  const [doctorType, setDoctorType] = useState('all');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [followUpNote, setFollowUpNote] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = () => {
    api
      .get('/api/admin/appointments', { params: { status, doctorType, search } })
      .then((res) => {
        const next = res.data.appointments || [];
        setAppointments(next);
        setSelectedIds((prev) => prev.filter((id) => next.some((item) => item._id === id)));
      });
  };

  useEffect(() => {
    load();
  }, [status, doctorType, search]);

  const openManage = (row) => {
    setSelected({ ...row });
    setFollowUpNote('');
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/api/admin/appointments/${selected._id}`, {
        status: selected.status,
        adminNotes: selected.adminNotes,
        preferredDate: selected.preferredDate,
        preferredTime: selected.preferredTime,
        followUpNote: followUpNote.trim(),
      });
      push('Inquiry / appointment updated.');
      setSelected(null);
      setFollowUpNote('');
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Update failed.', 'error');
    }
  };

  const allSelected = appointments.length > 0 && appointments.every((a) => selectedIds.includes(a._id));

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : appointments.map((a) => a._id));
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDeleteOne = async (a) => {
    if (!window.confirm(`Delete request from ${a.name}?`)) return;
    try {
      await api.delete(`/api/admin/appointments/${a._id}`);
      push('Request deleted.');
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Delete failed.', 'error');
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length || busy) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected request(s)?`)) return;
    setBusy(true);
    try {
      const { data } = await api.post('/api/admin/appointments/bulk-delete', { ids: selectedIds });
      push(`Deleted ${data.deletedCount || selectedIds.length} request(s).`);
      setSelectedIds([]);
      load();
    } catch (err) {
      push(err.response?.data?.error || 'Bulk delete failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!appointments.length || busy) return;
    if (!window.confirm('Delete ALL appointments and inquiries permanently? This cannot be undone.')) return;
    setBusy(true);
    try {
      const { data } = await api.delete('/api/admin/appointments/all');
      push(`Deleted all ${data.deletedCount || 0} requests.`);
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
          <h1>Appointments &amp; External Inquiries</h1>
          <p>Review internal doctor bookings and external Google Places provider inquiries in one place.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <a href="/api/admin/appointments/export/csv" className="btn btn-outline">
            <Download size={14} /> Export CSV
          </a>
          {appointments.length > 0 && (
            <button
              type="button"
              className="btn btn-danger"
              disabled={busy}
              onClick={handleDeleteAll}
            >
              <Trash2 size={14} /> Delete All
            </button>
          )}
        </div>
      </div>

      <div className="loc-tabs-bar">
        {[
          { id: 'all', label: 'All Requests' },
          { id: 'internal', label: 'Registered Doctors' },
          { id: 'external', label: 'External Provider Inquiries' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`loc-tab-pill ${doctorType === t.id ? 'is-active' : ''}`}
            onClick={() => setDoctorType(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input
              placeholder="Search patient, email, phone, or provider..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ minWidth: 260 }}
            />
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {formatStatusLabel(s)}
                </option>
              ))}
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
                  <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} aria-label="Select all requests" />
                </th>
                <th>Patient</th>
                <th>Contact</th>
                <th>Provider</th>
                <th>Source / Type</th>
                <th>Date / Time</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => {
                const isExternal = a.doctorType === 'external' || a.source === 'external_google_places';
                return (
                  <tr key={a._id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(a._id)}
                        onChange={() => toggleSelectOne(a._id)}
                        aria-label={`Select request from ${a.name}`}
                      />
                    </td>
                    <td>
                      <strong>{a.name}</strong>
                      <div style={{ fontSize: '0.72rem', color: '#645f59' }}>
                        {a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}
                      </div>
                    </td>
                    <td>
                      {a.phone}
                      <div style={{ fontSize: '0.75rem', color: '#645f59' }}>{a.email}</div>
                    </td>
                    <td>
                      <strong>{isExternal ? a.externalDoctorName : a.doctorName || 'Any Specialist'}</strong>
                      <div style={{ fontSize: '0.75rem', color: '#645f59' }}>
                        {isExternal ? a.externalDoctorAddress : a.locationName}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${isExternal ? 'badge-amber' : 'badge-green'}`}>
                        {isExternal ? 'External Doctor' : 'Registered Doctor'}
                      </span>
                      <div style={{ fontSize: '0.72rem', color: '#645f59', marginTop: 3 }}>
                        {isExternal ? 'Google Places' : a.source || 'Direct Booking'}
                      </div>
                    </td>
                    <td>
                      {a.preferredDate || '—'} {a.preferredTime}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          a.status === 'confirmed' || a.status === 'accepted'
                            ? 'badge-green'
                            : a.status === 'cancelled' || a.status === 'rejected'
                              ? 'badge-red'
                              : 'badge-amber'
                        }`}
                      >
                        {formatStatusLabel(a.status)}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openManage(a)}>
                        Manage
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteOne(a)}
                        aria-label={`Delete request from ${a.name}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!appointments.length && (
                <tr>
                  <td colSpan={8}>No appointments or inquiries found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="modal-backdrop">
          <form
            className="modal-card"
            style={{ maxWidth: 640 }}
            onSubmit={handleUpdate}
          >
            <div className="modal-header-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0 }}>
                  {selected.doctorType === 'external' ? 'External Inquiry' : 'Appointment'}: {selected.name}
                </h2>
                <span className={`badge ${selected.doctorType === 'external' ? 'badge-amber' : 'badge-green'}`}>
                  {selected.source || selected.doctorType}
                </span>
              </div>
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

            {selected.doctorType === 'external' && (
              <div
                style={{
                  padding: '0.75rem',
                  borderRadius: 10,
                  background: '#faf8f4',
                  border: '1px solid rgba(26,24,22,0.1)',
                  marginBottom: '0.9rem',
                  fontSize: '0.82rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <strong>{selected.externalDoctorName}</strong>
                {selected.externalDoctorAddress && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#645f59' }}>
                    <MapPin size={13} /> {selected.externalDoctorAddress}
                  </span>
                )}
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 2 }}>
                  {selected.externalPlaceId && (
                    <span style={{ color: '#645f59' }}>Place ID: {selected.externalPlaceId}</span>
                  )}
                  {selected.externalDoctorPhone && (
                    <a href={`tel:${selected.externalDoctorPhone}`} style={{ color: '#1e4d3b', fontWeight: 600 }}>
                      <Phone size={12} /> {selected.externalDoctorPhone}
                    </a>
                  )}
                  {selected.externalGoogleMapsUrl && (
                    <a href={selected.externalGoogleMapsUrl} target="_blank" rel="noreferrer" style={{ color: '#1e4d3b', fontWeight: 600 }}>
                      Google Maps <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: '0.85rem', fontSize: '0.82rem' }}>
              <a href={`mailto:${selected.email}`} style={{ color: '#1e4d3b', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Mail size={13} /> {selected.email}
              </a>
              <a href={`tel:${selected.phone}`} style={{ color: '#1e4d3b', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Phone size={13} /> {selected.phone}
              </a>
            </div>

            {selected.message && (
              <p style={{ fontSize: '0.82rem', background: '#f6f4ef', padding: '0.6rem 0.75rem', borderRadius: 8, marginBottom: '0.85rem' }}>
                <strong>Patient Note:</strong> {selected.message}
              </p>
            )}

            <div className="field-grid">
              <div className="field">
                <label>Status</label>
                <select value={selected.status} onChange={(e) => setSelected({ ...selected, status: e.target.value })}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {formatStatusLabel(s)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Preferred Date</label>
                <input
                  type="date"
                  value={selected.preferredDate || ''}
                  onChange={(e) => setSelected({ ...selected, preferredDate: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Preferred Time</label>
                <input
                  value={selected.preferredTime || ''}
                  onChange={(e) => setSelected({ ...selected, preferredTime: e.target.value })}
                  placeholder="10:30 AM"
                />
              </div>
              <div className="field full">
                <label>Internal Admin Notes</label>
                <textarea
                  rows={2}
                  value={selected.adminNotes || ''}
                  onChange={(e) => setSelected({ ...selected, adminNotes: e.target.value })}
                />
              </div>
              <div className="field full">
                <label>Record Follow-Up Activity (Optional)</label>
                <input
                  value={followUpNote}
                  onChange={(e) => setFollowUpNote(e.target.value)}
                  placeholder="e.g. Called patient and verified preferred slot..."
                />
              </div>
            </div>

            {Array.isArray(selected.followUpLog) && selected.followUpLog.length > 0 && (
              <div style={{ marginTop: '0.85rem', borderTop: '1px solid rgba(26,24,22,0.1)', paddingTop: '0.65rem' }}>
                <strong style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>Follow-up History</strong>
                <div style={{ maxHeight: 110, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {selected.followUpLog.map((entry, idx) => (
                    <div key={idx} style={{ fontSize: '0.75rem', color: '#645f59' }}>
                      <strong>{entry.by || 'Admin'}</strong> ({entry.at ? new Date(entry.at).toLocaleString() : ''}): {entry.note}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <button type="button" className="btn btn-outline" onClick={() => setSelected(null)}>
                Close
              </button>
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
