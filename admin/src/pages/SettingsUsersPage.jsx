import { useEffect, useState } from 'react';
import { Mail, Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function SettingsUsersPage() {
  const { user } = useAuth();
  const { push } = useToast();
  const [tab, setTab] = useState('settings');
  const [settings, setSettings] = useState(null);
  const [testEmail, setTestEmail] = useState('');
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'editor' });

  const load = () => {
    api.get('/api/admin/settings').then((r) => setSettings(r.data.settings));
    api.get('/api/admin/users').then((r) => setUsers(r.data.users || [])).catch(() => {});
  };

  useEffect(() => { load(); }, []);

  const saveSettings = async (e) => {
    e.preventDefault();
    await api.put('/api/admin/settings', settings);
    push('Website settings saved.');
  };

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <h1>Website Settings &amp; RBAC Users</h1>
          <p>Global clinic contact info, navigation, default SEO, and admin permissions.</p>
        </div>
      </div>

      <div className="loc-tabs-bar" style={{ marginBottom: 0 }}>
        <button type="button" className={`loc-tab-pill ${tab === 'settings' ? 'is-active' : ''}`} onClick={() => setTab('settings')}>
          Global Site Settings
        </button>
        <button type="button" className={`loc-tab-pill ${tab === 'menus' ? 'is-active' : ''}`} onClick={() => setTab('menus')}>
          Header &amp; Footer Menus
        </button>
        {user?.role === 'super_admin' && (
          <button type="button" className={`loc-tab-pill ${tab === 'users' ? 'is-active' : ''}`} onClick={() => setTab('users')}>
            Admin Users &amp; RBAC ({users.length})
          </button>
        )}
      </div>

      {tab === 'settings' && settings && (
        <form className="card" onSubmit={saveSettings}>
          <h2 style={{ fontSize: '1.05rem', marginBottom: '1rem' }}>Global Site Settings</h2>
          <div className="field-grid">
            <div className="field"><label>Website Name</label><input value={settings.siteName || ''} onChange={(e) => setSettings({ ...settings, siteName: e.target.value })} /></div>
            <div className="field"><label>Canonical Site URL</label><input value={settings.siteUrl || ''} onChange={(e) => setSettings({ ...settings, siteUrl: e.target.value })} /></div>
            <div className="field"><label>Phone</label><input value={settings.phone || ''} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} /></div>
            <div className="field"><label>Email</label><input value={settings.email || ''} onChange={(e) => setSettings({ ...settings, email: e.target.value })} /></div>
            <div className="field full"><label>Business Address</label><input value={settings.address || ''} onChange={(e) => setSettings({ ...settings, address: e.target.value })} /></div>
            <div className="field"><label>Business Hours</label><input value={settings.businessHours || ''} onChange={(e) => setSettings({ ...settings, businessHours: e.target.value })} /></div>
            <div className="field"><label>GA4 Measurement ID</label><input value={settings.analyticsIds?.ga4 || ''} onChange={(e) => setSettings({ ...settings, analyticsIds: { ...(settings.analyticsIds || {}), ga4: e.target.value } })} /></div>
            <div className="field full"><label>Custom robots.txt (optional)</label><textarea rows={3} value={settings.robotsTxtCustom || ''} onChange={(e) => setSettings({ ...settings, robotsTxtCustom: e.target.value })} /></div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: '1rem' }}>
            <button type="submit" className="btn btn-primary"><Save size={15} /> Save Settings</button>
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="Test email recipient..."
              style={{ padding: '0.5rem 0.75rem', borderRadius: 8, border: '1px solid rgba(26,24,22,0.12)' }}
            />
            <button
              type="button"
              className="btn btn-outline"
              onClick={async () => {
                try {
                  const res = await api.post('/api/admin/settings/test-email', { to: testEmail || user?.email });
                  push(res.data.message || 'Test email sent.');
                } catch (err) {
                  push(err.response?.data?.error || 'SMTP test failed.', 'error');
                }
              }}
            >
              <Mail size={14} /> Test SMTP Email
            </button>
          </div>
        </form>
      )}

      {tab === 'menus' && settings && (
        <form className="card" onSubmit={saveSettings}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.05rem' }}>Header Navigation Links</h2>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                setSettings({
                  ...settings,
                  headerMenus: [...(settings.headerMenus || []), { label: '', url: '/' }],
                })
              }
            >
              <Plus size={13} /> Add Header Link
            </button>
          </div>
          <div style={{ display: 'grid', gap: 8, marginBottom: '1.5rem' }}>
            {(settings.headerMenus || []).map((item, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 8 }}>
                <input
                  value={item.label}
                  onChange={(e) => {
                    const next = [...(settings.headerMenus || [])];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setSettings({ ...settings, headerMenus: next });
                  }}
                  placeholder="Label (e.g. Doctors)"
                  style={{ flex: 1, padding: '0.45rem 0.7rem', borderRadius: 8, border: '1px solid rgba(26,24,22,0.12)' }}
                />
                <input
                  value={item.url}
                  onChange={(e) => {
                    const next = [...(settings.headerMenus || [])];
                    next[idx] = { ...next[idx], url: e.target.value };
                    setSettings({ ...settings, headerMenus: next });
                  }}
                  placeholder="URL (e.g. /doctors)"
                  style={{ flex: 1, padding: '0.45rem 0.7rem', borderRadius: 8, border: '1px solid rgba(26,24,22,0.12)' }}
                />
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      headerMenus: (settings.headerMenus || []).filter((_, i) => i !== idx),
                    })
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.05rem' }}>Footer Company Links</h2>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                setSettings({
                  ...settings,
                  footerMenus: {
                    ...(settings.footerMenus || {}),
                    company: [...(settings.footerMenus?.company || []), { label: '', url: '/' }],
                  },
                })
              }
            >
              <Plus size={13} /> Add Footer Link
            </button>
          </div>
          <div style={{ display: 'grid', gap: 8, marginBottom: '1.25rem' }}>
            {(settings.footerMenus?.company || []).map((item, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 8 }}>
                <input
                  value={item.label}
                  onChange={(e) => {
                    const next = [...(settings.footerMenus?.company || [])];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setSettings({
                      ...settings,
                      footerMenus: { ...(settings.footerMenus || {}), company: next },
                    });
                  }}
                  style={{ flex: 1, padding: '0.45rem 0.7rem', borderRadius: 8, border: '1px solid rgba(26,24,22,0.12)' }}
                />
                <input
                  value={item.url}
                  onChange={(e) => {
                    const next = [...(settings.footerMenus?.company || [])];
                    next[idx] = { ...next[idx], url: e.target.value };
                    setSettings({
                      ...settings,
                      footerMenus: { ...(settings.footerMenus || {}), company: next },
                    });
                  }}
                  style={{ flex: 1, padding: '0.45rem 0.7rem', borderRadius: 8, border: '1px solid rgba(26,24,22,0.12)' }}
                />
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      footerMenus: {
                        ...(settings.footerMenus || {}),
                        company: (settings.footerMenus?.company || []).filter((_, i) => i !== idx),
                      },
                    })
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>

          <button type="submit" className="btn btn-primary"><Save size={15} /> Save Navigation Menus</button>
        </form>
      )}

      {tab === 'users' && user?.role === 'super_admin' && (
        <div className="card">
          <h2 style={{ fontSize: '1.05rem', marginBottom: '1rem' }}>Admin Users &amp; RBAC</h2>
          <form
            className="field-grid"
            style={{ marginBottom: '1.25rem' }}
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.post('/api/admin/users', newUser);
                setNewUser({ name: '', email: '', password: '', role: 'editor' });
                push('Admin user created.');
                load();
              } catch (err) {
                push(err.response?.data?.error || 'Could not create user.', 'error');
              }
            }}
          >
            <div className="field"><label>Name</label><input value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} required /></div>
            <div className="field"><label>Email</label><input type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} required /></div>
            <div className="field"><label>Password (min 8)</label><input type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} required minLength={8} /></div>
            <div className="field"><label>Role</label>
              <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
                <option value="admin">Admin</option>
                <option value="editor">Editor</option>
                <option value="seo_manager">SEO Manager</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Add User</button></div>
          </form>

          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Action</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td><span className="badge badge-green">{u.role}</span></td>
                    <td>
                      <button type="button" className="btn btn-danger btn-sm" onClick={async () => { await api.delete(`/api/admin/users/${u._id}`); load(); }}>
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
