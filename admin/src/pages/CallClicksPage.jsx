import { useEffect, useState } from 'react';
import { PhoneCall, RefreshCw } from 'lucide-react';
import api from '../services/api';

export default function CallClicksPage() {
  const [doctors, setDoctors] = useState([]);
  const [logs, setLogs] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState('all');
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

  const totalClicks = doctors.reduce((sum, d) => sum + (d.callClicks || 0), 0);

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <h1>Doctor Call Clicks</h1>
          <p>Track how many patients clicked the Call Doctor icon and completed the call-connect form.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => load(selectedDoctor)}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
        <div className="card" style={{ padding: '1rem' }}>
          <span style={{ fontSize: '0.74rem', color: '#645f59', textTransform: 'uppercase' }}>Total Call Clicks</span>
          <div style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: 4, color: '#1e4d3b', display: 'flex', alignItems: 'center', gap: 8 }}>
            <PhoneCall size={20} /> {totalClicks}
          </div>
        </div>
        {doctors
          .filter((d) => (d.callClicks || 0) > 0)
          .slice(0, 5)
          .map((d) => (
            <div key={d.id} className="card" style={{ padding: '1rem' }}>
              <span style={{ fontSize: '0.74rem', color: '#645f59' }}>{d.specialty} · {d.location}</span>
              <div style={{ fontWeight: 700, marginTop: 2 }}>{d.name}</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 4, color: '#1e4d3b' }}>
                {d.callClicks || 0} clicks
              </div>
            </div>
          ))}
      </div>

      <div className="card table-wrap">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ fontSize: '1.05rem', margin: 0 }}>Call Click Logs ({logs.length})</h2>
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

        <table>
          <thead>
            <tr>
              <th>Doctor</th>
              <th>Doctor Phone</th>
              <th>Patient</th>
              <th>Form Submitted</th>
              <th>Source Page</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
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
            {!loading && logs.length === 0 && (
              <tr>
                <td colSpan={6}>No doctor call clicks recorded yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
