import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  'Track every lead from New to Won',
  'Convert a lead into a customer in one click',
  'Live dashboard with revenue in ₹',
  'Your data stays private to your account',
];

export default function Login() {
  const { user, loading, login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // already logged in (or just logged in): go to the dashboard
  if (!loading && user) {
    return <Navigate to="/" replace />;
  }

  function changeMode(next) {
    setMode(next);
    setError('');
    setConfirm('');
  }

  function fillDemo(name) {
    setMode('login');
    setUsername(name);
    setPassword('demo123');
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (mode === 'register' && password !== confirm) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(username, password);
      } else {
        await register(username, password);
      }
      // redirect to the dashboard happens automatically once `user` is set
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  const isLogin = mode === 'login';

  return (
    <div className="auth-page">
      {/* left: branding (hidden on small screens) */}
      <div className="auth-side">
        <div className="auth-side-inner">
          <div className="auth-logo">₹</div>
          <h1>SalesflowCRM</h1>
          <p className="auth-tagline">
            Manage customers, leads and sales in one simple place.
          </p>
          <ul className="auth-features">
            {FEATURES.map((f) => (
              <li key={f}>
                <span className="auth-tick">✓</span>
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* right: form */}
      <div className="auth-main">
        <div className="auth-card">
          <div className="auth-tabs">
            <button
              type="button"
              className={isLogin ? 'auth-tab active' : 'auth-tab'}
              onClick={() => changeMode('login')}
            >
              Log In
            </button>
            <button
              type="button"
              className={!isLogin ? 'auth-tab active' : 'auth-tab'}
              onClick={() => changeMode('register')}
            >
              Register
            </button>
          </div>

          <h2 className="auth-heading">{isLogin ? 'Welcome back' : 'Create your account'}</h2>
          <p className="auth-subtitle">
            {isLogin
              ? 'Log in to see your own customers and sales.'
              : 'Sign up to start tracking your own data.'}
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <label className="auth-field">
              <span>Username</span>
              <input
                className="auth-input"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoFocus
                required
              />
            </label>

            <label className="auth-field">
              <span>Password</span>
              <div className="auth-password">
                <input
                  className="auth-input"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  required
                />
                <button
                  type="button"
                  className="auth-toggle"
                  onClick={() => setShowPassword((s) => !s)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            {!isLogin && (
              <>
                <label className="auth-field">
                  <span>Confirm password</span>
                  <input
                    className="auth-input"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Type the password again"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                </label>
                <p className="auth-hint">
                  Username: 3 to 30 characters. Password: at least 6 characters.
                </p>
              </>
            )}

            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting ? 'Please wait...' : isLogin ? 'Log In' : 'Create Account'}
            </button>
          </form>

          <div className="auth-divider"><span>Try the demo</span></div>

          <div className="auth-demo-row">
            <button type="button" className="auth-demo-btn" onClick={() => fillDemo('demo1')}>
              Use demo1
            </button>
            <button type="button" className="auth-demo-btn" onClick={() => fillDemo('demo2')}>
              Use demo2
            </button>
          </div>
          <p className="auth-hint center">Demo password: demo123</p>
        </div>
      </div>
    </div>
  );
}