import { useEffect, useState } from 'react';
import { CheckCircle2, MousePointerClick, Percent, PhoneCall, RefreshCw } from 'lucide-react';
import api from '../services/api';

export default function CallClicksPage() {
  const [doctors, setDoctors] = useState([]);
  const [logs, setLogs] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async (docId = selectedDoctor) => {
    setLoading(true);
    try {
      const qs = docId && docId !== 'all' ? `?doctorId=${encodeURIComponent(docId)}` : '';
      const { data } = await api.get(`/api/admin/doctors/call-clicks${qs}`);
      setDoctors(data.doctors || []);
      setLogs(data.logs || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(selectedDoctor);
  }, [selectedDoctor]);

  const totalClicks = logs.length;
  const submittedCount = logs.filter((l) => l.formSubmitted).length;
  const dropOffCount = totalClicks - submittedCount;
  const conversionRate = totalClicks > 0 ? Math.round((submittedCount / totalClicks) * 100) : 0;

  const visibleLogs = logs.filter((l) => {
    if (statusFilter === 'submitted') return l.formSubmitted;
    if (statusFilter === 'clicked_only') return !l.formSubmitted;
    return true;
  });

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <h1>Call &amp; Lead Conversion Dashboard</h1>
          <p>Track patient call clicks, completed booking leads, and direct-dial conversions.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => load(selectedDoctor)}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.9rem' }}>
        <div className="card" style={{ padding: '1.05rem' }}>
          <span style={{ fontSize: '0.74rem', color: '#645f59', textTransform: 'uppercase' }}>Total Call Clicks</span>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 6, color: '#1e4d3b', display: 'flex', alignItems: 'center', gap: 8 }}>
            <PhoneCall size={20} /> {totalClicks}
          </div>
        </div>

        <div className="card" style={{ padding: '1.05rem' }}>
          <span style={{ fontSize: '0.74rem', color: '#645f59', textTransform: 'uppercase' }}>Completed Leads (Dialed)</span>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 6, color: '#15803d', display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={20} /> {submittedCount}
          </div>
        </div>

        <div className="card" style={{ padding: '1.05rem' }}>
          <span style={{ fontSize: '0.74rem', color: '#645f59', textTransform: 'uppercase' }}>Clicked Only (No Form)</span>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 6, color: '#b45309', display: 'flex', alignItems: 'center', gap: 8 }}>
            <MousePointerClick size={20} /> {dropOffCount}
          </div>
        </div>

        <div className="card" style={{ padding: '1.05rem' }}>
          <span style={{ fontSize: '0.74rem', color: '#645f59', textTransform: 'uppercase' }}>Lead Conversion Rate</span>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 6, color: '#1a1816', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Percent size={20} /> {conversionRate}%
          </div>
        </div>
      </div>

      <div className="card table-wrap">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ fontSize: '1.05rem', margin: 0 }}>Call Lead Activity ({visibleLogs.length})</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ minWidth: 170 }}
            >
              <option value="all">All Statuses</option>
              <option value="submitted">Submitted &amp; Dialed</option>
              <option value="clicked_only">Clicked Only</option>
            </select>
            <select
              value={selectedDoctor}
              onChange={(e) => setSelectedDoctor(e.target.value)}
              style={{ minWidth: 220 }}
            >
              <option value="all">All Doctors</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.callClicks || 0})
                </option>
              ))}
            </select>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Doctor</th>
              <th>Doctor Phone</th>
              <th>Patient Lead</th>
              <th>Lead Status</th>
              <th>Source Page</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {visibleLogs.map((l) => (
              <tr key={l._id}>
                <td><strong>{l.doctorName || l.doctorId}</strong></td>
                <td>{l.contactPhone || '—'}</td>
                <td>
                  {l.patientName ? (
                    <div>
                      <strong>{l.patientName}</strong>
                      <div style={{ fontSize: '0.76rem', color: '#645f59' }}>
                        {l.patientPhone} {l.patientEmail ? `· ${l.patientEmail}` : ''}
                      </div>
                    </div>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  <span className={`badge ${l.formSubmitted ? 'badge-green' : 'badge-amber'}`}>
                    {l.formSubmitted ? 'Submitted & Dialed' : 'Clicked Only'}
                  </span>
                </td>
                <td style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{l.sourcePage || '/'}</td>
                <td style={{ fontSize: '0.78rem', color: '#645f59' }}>{new Date(l.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {!loading && visibleLogs.length === 0 && (
              <tr>
                <td colSpan={6}>No call clicks matching the current filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
