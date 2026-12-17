import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function InquiriesPage() {
  const { push } = useToast();
  const [inquiries, setInquiries] = useState([]);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const load = () => {
    api.get('/api/admin/inquiries', { params: { status, search } }).then((res) => setInquiries(res.data.inquiries || []));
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

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Patient Inquiries</h1>
          <p>Manage contact form submissions, clinic questions, and coordinator notes.</p>
        </div>
        <a href="/api/admin/inquiries/export/csv" className="btn btn-outline">
          <Download size={14} /> Export CSV
        </a>
      </div>

      <div className="card">
        <div className="toolbar">
          <input placeholder="Search inquiries..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ minWidth: 260 }} />
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="reviewed">Reviewed</option>
            <option value="in-progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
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
                  <td><strong>{inq.name}</strong><div style={{ fontSize: '0.75rem', color: '#645f59' }}>{inq.email}</div></td>
                  <td>{inq.clinicSlug}</td>
                  <td style={{ maxWidth: 320 }}>{inq.message}</td>
                  <td><span className="badge badge-amber">{inq.status}</span></td>
                  <td><button type="button" className="btn btn-outline btn-sm" onClick={() => setSelected(inq)}>Manage</button></td>
                </tr>
              ))}
              {!inquiries.length && <tr><td colSpan={5}>No inquiries found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <form className="modal-card" style={{ maxWidth: 500 }} onSubmit={handleSave} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '1rem' }}>Inquiry from {selected.name}</h2>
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
