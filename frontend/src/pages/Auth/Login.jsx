import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Eye,
  EyeOff,
  Layers,
  Lock,
  LogIn,
  Mail,
  MessageCircle,
  Users,
} from 'lucide-react';
import { useAuth, DEMO_ACCOUNTS } from '../../context/AuthContext';
import { ContactAdminModal } from '../../components/common/ContactAdminModal';
import './Login.css';

const REMEMBERED_EMAIL_KEY = 'gu_remembered_email';

const FEATURES = [
  {
    icon: Users,
    title: 'Communities',
    desc: 'Join interest & academic groups',
  },
  {
    icon: MessageCircle,
    title: 'Discussions',
    desc: 'Ask, share and solve together',
  },
  {
    icon: Calendar,
    title: 'Events',
    desc: 'Discover and participate',
  },
  {
    icon: Layers,
    title: 'Resources',
    desc: 'Notes, projects and more',
  },
];

export const LoginPage = () => {
  const { login, loginWithGoogle, switchPersona } = useAuth();
  const navigate = useNavigate();
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  const googleBtnRef = useRef(null);
  const [googleReady, setGoogleReady] = useState(false);

  const savedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
  const [email, setEmail] = useState(savedEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(Boolean(savedEmail));
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [showContactAdmin, setShowContactAdmin] = useState(false);
  const [contactDefaultType, setContactDefaultType] = useState('password_reset');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setErrorCode('');
    setNotice('');

    if (rememberMe) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
    } else {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    }

    try {
      const res = await login(email, password);
      if (res.success) {
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Login failed');
      setErrorCode(err.code || '');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setError('');
    setNotice('');
    setContactDefaultType('password_reset');
    setShowContactAdmin(true);
  };

  useEffect(() => {
    if (!googleClientId) return undefined;

    let cancelled = false;
    const initGoogleButton = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) {
        return false;
      }

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        hd: 'geetauniversity.edu.in',
        callback: async (response) => {
          if (!response?.credential) return;
          setLoading(true);
          setError('');
          setErrorCode('');
          setNotice('');
          try {
            const res = await loginWithGoogle(response.credential);
            if (res.success) {
              navigate('/');
            }
          } catch (err) {
            setError(err.message || 'Google sign-in failed');
            setErrorCode(err.code || '');
          } finally {
            setLoading(false);
          }
        },
      });

      googleBtnRef.current.innerHTML = '';
      const width = Math.min(Math.max(googleBtnRef.current.offsetWidth || 340, 220), 400);
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width,
      });
      setGoogleReady(true);
      return true;
    };

    if (initGoogleButton()) return undefined;

    const timer = window.setInterval(() => {
      if (initGoogleButton()) {
        window.clearInterval(timer);
      }
    }, 250);

    const stopTimer = window.setTimeout(() => window.clearInterval(timer), 8000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.clearTimeout(stopTimer);
    };
  }, [googleClientId, loginWithGoogle, navigate]);

  const handleGoogleLogin = () => {
    setError('');
    setNotice(
      googleClientId
        ? 'Google Sign-In is still loading. Refresh the page and try again.'
        : 'Google Sign-In needs VITE_GOOGLE_CLIENT_ID configured in the frontend environment.'
    );
  };

  return (
    <div className="login-page">
      {/* Left Brand & Campus Showcase */}
      <section className="login-hero" aria-label="Geeta University Discussion Forum overview">
        <div className="login-hero-top">
          <div className="login-brand">
            <span className="login-brand-crest-wrap">
              <img
                src="/geeta-logo.png"
                alt="Geeta University Crest"
                className="login-brand-crest-img"
              />
            </span>

            <div className="login-brand-title">
              <span className="login-brand-geeta">GEETA</span>
              <span className="login-brand-university">UNIVERSITY</span>
            </div>
          </div>

          <div className="login-forum-tag">
            <span className="login-forum-line" aria-hidden="true" />
            <span>Discussion Forum</span>
          </div>

          <h1 className="login-headline">
            <span>Connect</span>
            <span className="login-headline-dot" aria-hidden="true" />
            <span>Discuss</span>
            <span className="login-headline-dot" aria-hidden="true" />
            <span>Learn</span>
            <span className="login-headline-dot" aria-hidden="true" />
            <span>Build</span>
          </h1>

          <p className="login-subtitle">
            A unified community for students, faculty and university clubs to collaborate,
            share knowledge and grow together.
          </p>
        </div>

        <div className="login-campus-wrap">
          <div className="login-campus-photo-box">
            <img
              src="/campus-hero.jpg"
              alt="Geeta University Campus"
              className="login-campus-photo"
            />
            <div className="login-campus-fade-top" />
          </div>

          <div className="login-bottom-wave">
            <svg
              className="login-bottom-wave-svg"
              viewBox="0 0 1200 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0,45 C260,0 440,85 720,42 C940,8 1090,32 1200,52 L1200,100 L0,100 Z"
                fill="rgba(4, 71, 32, 0.96)"
              />
            </svg>

            <div className="login-features-grid">
              {FEATURES.map(({ icon: FeatureIcon, title, desc }) => (
                <div className="login-feature-item" key={title}>
                  <FeatureIcon className="login-feature-icon" size={24} strokeWidth={1.8} />
                  <div className="login-feature-title">{title}</div>
                  <div className="login-feature-desc">{desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Organic S-curve ribbon edge separating left hero from right panel */}
        <svg
          className="login-curve-divider"
          viewBox="0 0 120 900"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M28,0 C75,180 112,260 46,470 C-14,660 72,790 102,900 L120,900 L120,0 Z"
            fill="#16a34a"
            opacity="0.72"
          />
          <path
            d="M46,0 C92,190 124,270 60,475 C2,665 82,795 110,900 L120,900 L120,0 Z"
            fill="#f8faf9"
          />
        </svg>
      </section>

      {/* Right Login Card Panel */}
      <main className="login-form-panel">
        <div className="login-card">
          <div className="login-card-header">
            <div className="gu-card-lockup" aria-label="Geeta University, Panipat, Delhi NCR, India">
              <img
                src="/geeta-logo.png"
                alt="Geeta University Official Crest"
                className="gu-card-lockup-shield"
              />
              <div className="gu-card-lockup-text">
                <span className="gu-card-lockup-geeta">GEETA</span>
                <span className="gu-card-lockup-uni">UNIVERSITY</span>
                <span className="gu-card-lockup-meta">Panipat, Delhi NCR, INDIA</span>
                <span className="gu-card-lockup-tagline">POWERING EDUCATION. EMPOWERING MINDS.</span>
              </div>
            </div>
            <h2 className="login-card-title">Welcome Back</h2>
            <p className="login-card-subtitle">
              Sign in to your Geeta University Discussion Forum
            </p>
          </div>

          {error && (
            <div className="login-alert login-alert-error" role="alert">
              {error}
            </div>
          )}

          {errorCode === 'EMAIL_NOT_VERIFIED' && (
            <div className="login-verify-link">
              <Link to={`/verify-email?email=${encodeURIComponent(email.trim())}`}>
                Verify or resend university email
              </Link>
            </div>
          )}

          {notice && (
            <div className="login-alert login-alert-info" role="status">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="login-field">
              <label className="login-label" htmlFor="login-email">
                University Email
              </label>
              <div className="login-input-wrap">
                <span className="login-input-icon" aria-hidden="true">
                  <Mail size={17} />
                </span>
                <input
                  id="login-email"
                  type="email"
                  className="login-input"
                  placeholder="Enter your university email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="login-field">
              <label className="login-label" htmlFor="login-password">
                Password
              </label>
              <div className="login-input-wrap">
                <span className="login-input-icon" aria-hidden="true">
                  <Lock size={17} />
                </span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="login-input"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="login-options-row">
              <label className="login-remember">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="login-forgot-btn"
                onClick={handleForgotPassword}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="login-submit-btn"
              disabled={loading}
            >
              <LogIn size={18} aria-hidden="true" />
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
            </button>
          </form>

          <div className="login-divider">
            <span>or continue with @geetauniversity.edu.in</span>
          </div>

          {googleClientId ? (
            <div className="login-google-slot">
              <div ref={googleBtnRef} className="login-google-gis" />
              {!googleReady && (
                <button
                  type="button"
                  className="login-google-btn"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                >
                  <span>Loading Google Sign-In...</span>
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              className="login-google-btn"
              onClick={handleGoogleLogin}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Google (@geetauniversity.edu.in)</span>
            </button>
          )}

          <div className="login-card-footer">
            New to the forum?
            <Link to="/register" className="login-create-link">
              Create an Account
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <div style={{ marginTop: '6px' }}>
              <button
                type="button"
                className="login-forgot-btn"
                onClick={() => {
                  setContactDefaultType('other');
                  setShowContactAdmin(true);
                }}
              >
                Having trouble signing in? Contact Platform Admin
              </button>
            </div>
          </div>

          <ContactAdminModal
            isOpen={showContactAdmin}
            onClose={() => setShowContactAdmin(false)}
            defaultType={contactDefaultType}
            defaultEmail={email}
          />

          {import.meta.env.DEV && (
            <details className="login-dev-box">
              <summary className="login-dev-summary">
                Dev Quick Login (Demo Accounts)
              </summary>
              <div className="login-dev-list">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    className="login-dev-btn"
                    onClick={async () => {
                      await switchPersona(account.email);
                      navigate('/');
                    }}
                  >
                    Sign in as {account.name} ({account.title})
                  </button>
                ))}
              </div>
            </details>
          )}
        </div>
      </main>
    </div>
  );
};
