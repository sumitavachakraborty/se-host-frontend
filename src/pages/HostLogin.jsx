// Host sign-in / sign-up. Without this the host app had no way to obtain a
// token, so every authenticated page silently fell back to sample data.

import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Banner from '../components/Banner.jsx';
import Icon from '../components/Icon.jsx';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../lib/AuthContext.jsx';
import { ApiError } from '../lib/api.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

function Field({ label, type = 'text', value, onChange, error, placeholder, autoComplete, autoFocus, hint }) {
  const id = `host-${label.toLowerCase().replace(/[^a-z]+/g, '-')}`;
  return (
    <div style={{ marginBottom: 18 }}>
      <label htmlFor={id} className="host-field-label">{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        aria-invalid={Boolean(error)}
        className={`host-field-input${error ? ' invalid' : ''}`}
      />
      {error ? (
        <div role="alert" className="host-field-error">⚠ {error}</div>
      ) : hint ? (
        <div className="host-field-hint">{hint}</div>
      ) : null}
    </div>
  );
}

export default function HostLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, signup } = useAuth();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [banner, setBanner] = useState(null);
  const [loading, setLoading] = useState(false);

  const returnTo = location.state?.from || '/';

  function validate() {
    const errors = {};
    if (mode === 'signup') {
      if (!name.trim()) errors.name = 'Tell us your name';
      else if (name.trim().length < 2) errors.name = 'That name looks too short';
    }
    if (!email.trim()) errors.email = 'Enter your email address';
    else if (!EMAIL_RE.test(email.trim())) errors.email = "That doesn't look like a valid email address";

    if (!password) errors.password = mode === 'signup' ? 'Choose a password' : 'Enter your password';
    else if (mode === 'signup' && password.length < MIN_PASSWORD) errors.password = `Use at least ${MIN_PASSWORD} characters`;
    else if (mode === 'signup' && /^\d+$/.test(password)) errors.password = 'Mix in some letters, not just numbers';

    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBanner(null);

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setBanner({ tone: 'warning', title: 'Check the highlighted fields' });
      return;
    }

    setLoading(true);
    try {
      const user =
        mode === 'signup'
          ? await signup({ name: name.trim(), email: email.trim(), password })
          : await login(email.trim(), password);

      if (user.role !== 'host' && user.role !== 'admin') {
        setBanner({
          tone: 'warning',
          title: 'That account is a traveller account',
          text: 'Sign in with a host account, or create one here to start listing.',
        });
        setLoading(false);
        return;
      }

      navigate(returnTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fields || {});
        setBanner({
          tone: 'error',
          title: mode === 'signup' ? "We couldn't create your account" : 'Sign-in failed',
          text: err.message,
        });
      } else {
        setBanner({ tone: 'error', title: 'Something went wrong', text: 'Please try again in a moment.' });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app host-auth-page">
      <div className="host-auth-card">
        <div style={{ marginBottom: 18 }}><Logo /></div>
        <h1 className="display host-auth-title">
          {mode === 'signup' ? 'Start hosting.' : 'Welcome back.'}
        </h1>
        <p className="host-auth-sub">
          {mode === 'signup'
            ? 'Create a host account to list your places, take bookings and get paid.'
            : 'Sign in to manage your listings, earnings and guest messages.'}
        </p>

        {banner && <Banner tone={banner.tone} title={banner.title} onDismiss={() => setBanner(null)}>{banner.text}</Banner>}

        <form onSubmit={handleSubmit} noValidate>
          {mode === 'signup' && (
            <Field
              label="Full name"
              value={name}
              onChange={(v) => { setName(v); setFieldErrors((f) => ({ ...f, name: undefined })); }}
              error={fieldErrors.name}
              placeholder="Mara Linden"
              autoComplete="name"
              autoFocus
            />
          )}

          <Field
            label="Email address"
            type="email"
            value={email}
            onChange={(v) => { setEmail(v); setFieldErrors((f) => ({ ...f, email: undefined })); }}
            error={fieldErrors.email}
            placeholder="you@example.com"
            autoComplete="email"
            autoFocus={mode === 'login'}
          />

          <Field
            label="Password"
            type="password"
            value={password}
            onChange={(v) => { setPassword(v); setFieldErrors((f) => ({ ...f, password: undefined })); }}
            error={fieldErrors.password}
            placeholder="••••••••"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            hint={mode === 'signup' ? `At least ${MIN_PASSWORD} characters` : undefined}
          />

          <button type="submit" className="btn-primary host-auth-submit" disabled={loading}>
            {loading
              ? mode === 'signup' ? 'Creating…' : 'Signing in…'
              : mode === 'signup' ? 'Create host account' : 'Sign in'}
            {!loading && <Icon.ArrowRight size={15} />}
          </button>
        </form>

        <div className="host-auth-switch">
          {mode === 'signup' ? (
            <>Already hosting? <button onClick={() => { setMode('login'); setBanner(null); setFieldErrors({}); }}>Sign in</button></>
          ) : (
            <>New here? <button onClick={() => { setMode('signup'); setBanner(null); setFieldErrors({}); }}>Create a host account</button></>
          )}
        </div>

        {mode === 'login' && (
          <div className="host-auth-demo">
            <div className="mono" style={{ marginBottom: 8 }}>Demo host</div>
            <button
              type="button"
              onClick={() => { setEmail('aarti@stayandeat.test'); setPassword('password'); setFieldErrors({}); }}
            >
              aarti@stayandeat.test / password
            </button>
          </div>
        )}

        <a
          className="host-auth-back"
          href={import.meta.env.VITE_TRAVELLER_APP_URL || 'http://localhost:3000'}
        >
          ← Back to stay and eat
        </a>
      </div>
    </div>
  );
}
