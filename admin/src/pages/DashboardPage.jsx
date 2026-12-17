import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CalendarCheck,
  FileText,
  Image as ImageIcon,
  Layers,
  MapPin,
  MessageSquare,
  Stethoscope,
  TrendingUp,
} from 'lucide-react';
import api from '../services/api';
import './DashboardPage.css';

const STATUS_META = [
  { key: 'confirmed', label: 'Confirmed', color: '#1e4d3b' },
  { key: 'pending', label: 'Pending', color: '#d9a05b' },
  { key: 'completed', label: 'Completed', color: '#2b7a5b' },
  { key: 'cancelled', label: 'Cancelled', color: '#b42318' },
  { key: 'no-show', label: 'No-Show', color: '#8c857d' },
];

function MonthlyReportChart({ report, chartMode, visibleSeries }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  const maxVal = useMemo(() => {
    let m = 4;
    report.forEach((row) => {
      if (visibleSeries.appointments && row.appointments > m) m = row.appointments;
      if (visibleSeries.inquiries && row.inquiries > m) m = row.inquiries;
      if (visibleSeries.confirmed && row.confirmed > m) m = row.confirmed;
    });
    return Math.ceil(m * 1.15);
  }, [report, visibleSeries]);

  const width = 680;
  const height = 250;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const count = Math.max(report.length, 1);
  const colW = plotW / count;

  const yTicks = [0, Math.round(maxVal * 0.33), Math.round(maxVal * 0.66), maxVal];

  const getY = (val) => padT + plotH - (val / maxVal) * plotH;

  const buildPath = (key) =>
    report
      .map((row, idx) => {
        const x = padL + idx * colW + colW / 2;
        const y = getY(row[key] || 0);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');

  const buildArea = (key) => {
    if (!report.length) return '';
    const line = buildPath(key);
    const lastX = padL + (report.length - 1) * colW + colW / 2;
    const firstX = padL + colW / 2;
    const baseY = padT + plotH;
    return `${line} L ${lastX.toFixed(1)} ${baseY} L ${firstX.toFixed(1)} ${baseY} Z`;
  };

  const hovered = hoverIdx !== null ? report[hoverIdx] : null;

  return (
    <div className="dash-chart-wrap" onMouseLeave={() => setHoverIdx(null)}>
      {hovered && (
        <div className="dash-tooltip">
          <strong>{hovered.label}</strong>
          <div className="dash-tooltip__grid">
            <span><i style={{ background: '#1e4d3b' }} /> Appointments: <b>{hovered.appointments}</b></span>
            <span><i style={{ background: '#2f855a' }} /> Confirmed: <b>{hovered.confirmed}</b></span>
            <span><i style={{ background: '#d9a05b' }} /> Inquiries: <b>{hovered.inquiries}</b></span>
            <span><i style={{ background: '#645f59' }} /> Blogs: <b>{hovered.blogs}</b></span>
          </div>
        </div>
      )}

      <svg viewBox={`0 0 ${width} ${height}`} className="dash-svg" role="img" aria-label="Monthly report chart">
        <defs>
          <linearGradient id="apptGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e4d3b" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#1e4d3b" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="inqGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d9a05b" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#d9a05b" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {yTicks.map((t, i) => {
          const y = getY(t);
          return (
            <g key={i}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="rgba(26,24,22,0.08)" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#7a736b">
                {t}
              </text>
            </g>
          );
        })}

        {/* Hover highlight column */}
        {hoverIdx !== null && (
          <rect
            x={padL + hoverIdx * colW}
            y={padT}
            width={colW}
            height={plotH}
            fill="rgba(30,77,59,0.05)"
            rx={6}
          />
        )}

        {chartMode === 'bars' ? (
          report.map((row, idx) => {
            const cx = padL + idx * colW + colW / 2;
            const barW = Math.min(18, colW * 0.24);
            const activeSeries = [
              visibleSeries.appointments && { key: 'appointments', color: '#1e4d3b' },
              visibleSeries.confirmed && { key: 'confirmed', color: '#3b8d6e' },
              visibleSeries.inquiries && { key: 'inquiries', color: '#d9a05b' },
            ].filter(Boolean);

            const groupW = activeSeries.length * barW + Math.max(0, activeSeries.length - 1) * 3;
            const startX = cx - groupW / 2;

            return (
              <g key={row.key}>
                {activeSeries.map((ser, sIdx) => {
                  const val = row[ser.key] || 0;
                  const y = getY(val);
                  const h = Math.max(2, padT + plotH - y);
                  return (
                    <rect
                      key={ser.key}
                      x={startX + sIdx * (barW + 3)}
                      y={y}
                      width={barW}
                      height={h}
                      rx={4}
                      fill={ser.color}
                      opacity={hoverIdx === null || hoverIdx === idx ? 0.92 : 0.45}
                    />
                  );
                })}
              </g>
            );
          })
        ) : (
          <g>
            {visibleSeries.appointments && (
              <>
                <path d={buildArea('appointments')} fill="url(#apptGrad)" />
                <path d={buildPath('appointments')} fill="none" stroke="#1e4d3b" strokeWidth="2.5" strokeLinecap="round" />
              </>
            )}
            {visibleSeries.confirmed && (
              <path d={buildPath('confirmed')} fill="none" stroke="#3b8d6e" strokeWidth="2" strokeDasharray="4 3" />
            )}
            {visibleSeries.inquiries && (
              <>
                <path d={buildArea('inquiries')} fill="url(#inqGrad)" />
                <path d={buildPath('inquiries')} fill="none" stroke="#d9a05b" strokeWidth="2.4" strokeLinecap="round" />
              </>
            )}

            {report.map((row, idx) => {
              const cx = padL + idx * colW + colW / 2;
              return (
                <g key={row.key}>
                  {visibleSeries.appointments && (
                    <circle
                      cx={cx}
                      cy={getY(row.appointments || 0)}
                      r={hoverIdx === idx ? 5 : 3.5}
                      fill="#1e4d3b"
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                  )}
                  {visibleSeries.inquiries && (
                    <circle
                      cx={cx}
                      cy={getY(row.inquiries || 0)}
                      r={hoverIdx === idx ? 5 : 3.5}
                      fill="#d9a05b"
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* X Axis Labels + Hover Hitboxes */}
        {report.map((row, idx) => {
          const cx = padL + idx * colW + colW / 2;
          return (
            <g key={`x-${row.key}`}>
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight={hoverIdx === idx ? '700' : '500'}
                fill={hoverIdx === idx ? '#1e4d3b' : '#645f59'}
              >
                {row.shortLabel}
              </text>
              <rect
                x={padL + idx * colW}
                y={padT}
                width={colW}
                height={plotH + 24}
                fill="transparent"
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoverIdx(idx)}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function StatusDonutChart({ statusBreakdown }) {
  const [hoverKey, setHoverKey] = useState(null);

  const items = STATUS_META.map((m) => ({
    ...m,
    count: statusBreakdown?.[m.key] || 0,
  }));
  const total = items.reduce((acc, item) => acc + item.count, 0);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const activeItem = hoverKey ? items.find((i) => i.key === hoverKey) : null;

  return (
    <div className="dash-donut-wrap">
      <div className="dash-donut-svg-box">
        <svg viewBox="0 0 160 160" className="dash-donut-svg">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="rgba(26,24,22,0.08)" strokeWidth="18" />
          {total > 0 &&
            items.map((item) => {
              if (!item.count) return null;
              const segLen = (item.count / total) * circumference;
              const dashArray = `${segLen} ${circumference - segLen}`;
              const dashOffset = -offset;
              offset += segLen;
              const isHover = hoverKey === item.key;

              return (
                <circle
                  key={item.key}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={isHover ? 22 : 18}
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 80 80)"
                  style={{ cursor: 'pointer', transition: 'stroke-width 0.15s ease' }}
                  onMouseEnter={() => setHoverKey(item.key)}
                  onMouseLeave={() => setHoverKey(null)}
                />
              );
            })}
        </svg>
        <div className="dash-donut-center">
          <strong>{activeItem ? activeItem.count : total}</strong>
          <span>{activeItem ? activeItem.label : 'Total'}</span>
        </div>
      </div>

      <div className="dash-donut-legend">
        {items.map((item) => {
          const pct = total ? Math.round((item.count / total) * 100) : 0;
          return (
            <button
              key={item.key}
              type="button"
              className={`dash-legend-row ${hoverKey === item.key ? 'is-active' : ''}`}
              onMouseEnter={() => setHoverKey(item.key)}
              onMouseLeave={() => setHoverKey(null)}
            >
              <span className="dash-legend-left">
                <i style={{ background: item.color }} />
                {item.label}
              </span>
              <strong>
                {item.count} <small>({pct}%)</small>
              </strong>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [months, setMonths] = useState(6);
  const [chartMode, setChartMode] = useState('bars');
  const [visibleSeries, setVisibleSeries] = useState({
    appointments: true,
    confirmed: true,
    inquiries: true,
  });

  useEffect(() => {
    setLoading(true);
    api
      .get('/api/admin/dashboard', { params: { months } })
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [months]);

  const s = data?.stats || {};
  const report = data?.monthlyReport || [];
  const topLocations = data?.topLocations || [];
  const topConditions = data?.topConditions || [];

  const maxLoc = Math.max(1, ...topLocations.map((l) => l.count));
  const maxCond = Math.max(1, ...topConditions.map((c) => c.count));

  const toggleSeries = (key) => {
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="dash-page">
      <div className="page-header">
        <div>
          <h1>CMS &amp; Analytics Overview</h1>
          <p>Live monthly reports, booking trends, clinic demand, and CMS activity from MongoDB.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to="/appointments" className="btn btn-outline">
            Appointments
          </Link>
          <Link to="/pages" className="btn btn-primary">
            Manage Pages
          </Link>
        </div>
      </div>

      {/* KPI STRIP */}
      <div className="dash-kpi-grid">
        <Link to="/appointments" className="dash-kpi-card">
          <div className="dash-kpi-icon is-pine"><CalendarCheck size={18} /></div>
          <div>
            <span>Appointments</span>
            <strong>{s.totalAppointments ?? 0}</strong>
            <small>{s.pendingAppointments ?? 0} pending review</small>
          </div>
        </Link>

        <Link to="/inquiries" className="dash-kpi-card">
          <div className="dash-kpi-icon is-gold"><MessageSquare size={18} /></div>
          <div>
            <span>Patient Inquiries</span>
            <strong>{s.totalInquiries ?? 0}</strong>
            <small>Contact &amp; intake</small>
          </div>
        </Link>

        <Link to="/doctors" className="dash-kpi-card">
          <div className="dash-kpi-icon is-pine"><Stethoscope size={18} /></div>
          <div>
            <span>Active Doctors</span>
            <strong>{s.totalDoctors ?? 0}</strong>
            <small>Across {s.totalLocations ?? 0} clinics</small>
          </div>
        </Link>

        <Link to="/pages" className="dash-kpi-card">
          <div className="dash-kpi-icon is-ink"><Layers size={18} /></div>
          <div>
            <span>CMS Pages</span>
            <strong>{s.totalPages ?? 0}</strong>
            <small>{s.publishedPages ?? 0} live · {s.draftPages ?? 0} draft</small>
          </div>
        </Link>

        <Link to="/blogs" className="dash-kpi-card">
          <div className="dash-kpi-icon is-gold"><FileText size={18} /></div>
          <div>
            <span>Blog Articles</span>
            <strong>{s.totalBlogs ?? 0}</strong>
            <small>SEO knowledge base</small>
          </div>
        </Link>

        <Link to="/media" className="dash-kpi-card">
          <div className="dash-kpi-icon is-ink"><ImageIcon size={18} /></div>
          <div>
            <span>Media Assets</span>
            <strong>{s.totalMedia ?? 0}</strong>
            <small>WebP optimized</small>
          </div>
        </Link>
      </div>

      {/* MAIN INTERACTIVE CHARTS ROW */}
      <div className="dash-charts-grid">
        <div className="card dash-chart-card">
          <div className="dash-chart-head">
            <div>
              <h2>Monthly Appointments &amp; Inquiries Report</h2>
              <p>Hover any month to inspect bookings, confirmations, inquiries, and published articles.</p>
            </div>
            <div className="dash-controls">
              <div className="dash-pill-group">
                {[3, 6, 12].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`dash-pill ${months === m ? 'is-active' : ''}`}
                    onClick={() => setMonths(m)}
                  >
                    {m}M
                  </button>
                ))}
              </div>
              <div className="dash-pill-group">
                <button
                  type="button"
                  className={`dash-pill ${chartMode === 'bars' ? 'is-active' : ''}`}
                  onClick={() => setChartMode('bars')}
                  title="Grouped Bar Chart"
                >
                  <BarChart3 size={13} /> Bars
                </button>
                <button
                  type="button"
                  className={`dash-pill ${chartMode === 'line' ? 'is-active' : ''}`}
                  onClick={() => setChartMode('line')}
                  title="Trend Line Chart"
                >
                  <TrendingUp size={13} /> Trend
                </button>
              </div>
            </div>
          </div>

          <div className="dash-series-bar">
            <button
              type="button"
              className={`dash-series-toggle ${visibleSeries.appointments ? 'is-on' : ''}`}
              onClick={() => toggleSeries('appointments')}
            >
              <i style={{ background: '#1e4d3b' }} /> Total Appointments
            </button>
            <button
              type="button"
              className={`dash-series-toggle ${visibleSeries.confirmed ? 'is-on' : ''}`}
              onClick={() => toggleSeries('confirmed')}
            >
              <i style={{ background: '#3b8d6e' }} /> Confirmed
            </button>
            <button
              type="button"
              className={`dash-series-toggle ${visibleSeries.inquiries ? 'is-on' : ''}`}
              onClick={() => toggleSeries('inquiries')}
            >
              <i style={{ background: '#d9a05b' }} /> Inquiries
            </button>
          </div>

          {loading ? (
            <div className="dash-loading">Loading monthly analytics...</div>
          ) : (
            <MonthlyReportChart
              report={report}
              chartMode={chartMode}
              visibleSeries={visibleSeries}
            />
          )}
        </div>

        <div className="card dash-chart-card">
          <div className="dash-chart-head">
            <div>
              <h2>Appointment Status</h2>
              <p>Hover segments to inspect conversion.</p>
            </div>
          </div>
          <StatusDonutChart statusBreakdown={data?.statusBreakdown} />
        </div>
      </div>

      {/* CLINIC DEMAND & TOP CONDITIONS */}
      <div className="field-grid" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <h2 className="dash-subhead">
            <MapPin size={16} /> Top NYC Clinics by Bookings
          </h2>
          {topLocations.length === 0 ? (
            <p className="dash-empty">Clinic booking distribution will appear as appointments arrive.</p>
          ) : (
            <div className="dash-bars-list">
              {topLocations.map((loc) => (
                <div key={loc.name} className="dash-bar-row">
                  <div className="dash-bar-row__top">
                    <span>{loc.name}</span>
                    <strong>{loc.count}</strong>
                  </div>
                  <div className="dash-bar-track">
                    <div
                      className="dash-bar-fill is-pine"
                      style={{ width: `${Math.round((loc.count / maxLoc) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="dash-subhead">
            <Activity size={16} /> Most Requested Conditions
          </h2>
          {topConditions.length === 0 ? (
            <p className="dash-empty">Condition demand will appear as patients select conditions in booking forms.</p>
          ) : (
            <div className="dash-bars-list">
              {topConditions.map((cond) => (
                <div key={cond.name} className="dash-bar-row">
                  <div className="dash-bar-row__top">
                    <span>{cond.name}</span>
                    <strong>{cond.count}</strong>
                  </div>
                  <div className="dash-bar-track">
                    <div
                      className="dash-bar-fill is-gold"
                      style={{ width: `${Math.round((cond.count / maxCond) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RECENT TABLES */}
      <div className="field-grid">
        <div className="card">
          <h2 style={{ fontSize: '1.05rem', marginBottom: '0.85rem' }}>Recent Appointments</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Doctor / Clinic</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentAppointments || []).map((a) => (
                  <tr key={a._id}>
                    <td>
                      <strong>{a.name}</strong>
                      <div style={{ fontSize: '0.76rem', color: '#645f59' }}>{a.email}</div>
                    </td>
                    <td>{a.doctorName || a.locationName || 'General Evaluation'}</td>
                    <td>
                      <span className={`badge ${a.status === 'confirmed' ? 'badge-green' : 'badge-amber'}`}>
                        {a.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {!data?.recentAppointments?.length && (
                  <tr>
                    <td colSpan={3}>No appointments yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.05rem', marginBottom: '0.85rem' }}>Recent Admin Activity</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Summary</th>
                  <th>User</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentActivities || []).map((log) => (
                  <tr key={log._id}>
                    <td>
                      <span className="badge badge-gray">{log.module}</span>
                    </td>
                    <td>{log.summary || log.action}</td>
                    <td style={{ fontSize: '0.78rem' }}>{log.adminEmail}</td>
                  </tr>
                ))}
                {!data?.recentActivities?.length && (
                  <tr>
                    <td colSpan={3}>No recent activity.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
