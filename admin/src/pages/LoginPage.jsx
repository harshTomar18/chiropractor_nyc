import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (forgotMode) {
        await api.post('/api/auth/forgot-password', { email });
        push('If that email exists, reset instructions were sent.');
        setForgotMode(false);
      } else {
        await login(email, password);
        push('Welcome back!');
        navigate('/');
      }
    } catch (err) {
      push(err.response?.data?.error || 'Authentication failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem',
        background: '#161412',
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="card"
        style={{ width: 'min(420px, 100%)', padding: '2rem' }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.45rem', marginBottom: '0.65rem' }}>
          <img
            src="/chiropractornyc.co-logo.png"
            alt="Chiropractor NYC"
            style={{ height: '94px', width: 'auto', display: 'block', objectFit: 'contain' }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Lock size={16} color="#1e4d3b" />
            <h1 style={{ fontSize: '1.15rem' }}>Admin CMS</h1>
          </div>
        </div>
        <p style={{ color: '#645f59', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
          {forgotMode
            ? 'Enter your admin email to receive a password reset token.'
            : 'Sign in with your administrator credentials.'}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="field">
            <label>Admin Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@chiropractor-nyc.co"
              required
            />
          </div>

          {!forgotMode && (
            <div className="field">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Please wait...' : forgotMode ? 'Send Reset Email' : 'Sign In'}
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setForgotMode((v) => !v)}
          >
            {forgotMode ? 'Back to Sign In' : 'Forgot Password?'}
          </button>
        </div>
      </form>
    </div>
  );
}
