import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, Code2, Users, Zap, CheckCircle2, LogIn, AlertCircle, Sparkles, BrainCircuit, Columns, Activity, Crown, Menu, X } from 'lucide-react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAppContext } from './context/AppContext';
import PricingModal from './components/PricingModal';
import { resolveAssetUrl } from './utils/assets';
import './Landing.css';

export default function Landing() {
  const navigate = useNavigate();
  const { login, register, user, error, setError, loading, isDemoMode } = useAppContext();
  const [showLogin, setShowLogin] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('client');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [perspective, setPerspective] = useState('dev');
  const [showPricing, setShowPricing] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [mobileMenuOpen]);

  // If already logged in, go to dashboard
  if (user) {
    return <Navigate to="/demo" replace />;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      if (isRegistering) {
        await register(name, email, password, role);
      } else {
        await login(email, password);
      }
      navigate('/demo');
    } catch {
      // error is set in context
    }
  };

  const quickLogin = async (role) => {
    try {
      if (role === 'dev') {
        await login('dev@whatdevsaid.io', 'dev123');
      } else {
        await login('client@whatdevsaid.io', 'client123');
      }
      navigate('/demo');
    } catch {
      // error handled in context
    }
  };

  return (
    <div className="landing-page" data-theme={perspective}>
      {/* Navigation */}
      <nav className="landing-nav" ref={navRef}>
        <div className="nav-content container">
          <div className="logo">
            <img src={resolveAssetUrl('/logofinal.png')} alt="WhatDevSaid Logo" className="logo-icon" style={{ height: '48px', width: 'auto' }} />
            <span>WhatDevSaid</span>
          </div>
          <div className="nav-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it Works</a>
            <a href="#pricing" onClick={(e) => { e.preventDefault(); setShowPricing(true); }}>Pricing Plan</a>
            <button className="btn-primary btn-sm" onClick={() => { setMobileMenuOpen(false); setShowLogin(true); }}>
              <LogIn size={14} /> Sign In
            </button>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(prev => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="landing-mobile-menu"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div id="landing-mobile-menu" className="mobile-nav-drawer">
            <a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How it Works</a>
            <a
              href="#pricing"
              onClick={(e) => {
                e.preventDefault();
                setMobileMenuOpen(false);
                setShowPricing(true);
              }}
            >
              Pricing Plan
            </a>
          </div>
        )}
      </nav>

      {/* Login / Register Modal */}
      {showLogin && (
        <div className="modal-overlay" onClick={() => { setShowLogin(false); setError(null); }}>
          <div className="login-modal" onClick={(e) => e.stopPropagation()}>
            <h2>{isRegistering ? 'Create an Account' : 'Sign In'}</h2>
            <p className="modal-subtitle">
              {isRegistering ? 'Join as a developer or a client.' : 'Enter your credentials or try a demo account.'}
            </p>

            {error && (
              <div className="error-banner">
                <AlertCircle size={16} /> {error}
              </div>
            )}

            <form onSubmit={handleLogin}>
              {isRegistering && (
                <>
                  <div className="form-group">
                    <label htmlFor="name">Full Name</label>
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Jane Doe"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="role">I am a...</label>
                    <select id="role" value={role} onChange={e => setRole(e.target.value)}>
                      <option value="client">Client</option>
                      <option value="dev">Developer</option>
                    </select>
                  </div>
                </>
              )}
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading ? 'Processing...' : (isRegistering ? 'Create Account' : 'Sign In')}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 'var(--space-lg)', fontSize: 'var(--text-sm)' }}>
              <button
                type="button"
                className="text-btn"
                onClick={() => { setIsRegistering(!isRegistering); setError(null); }}
                style={{ background: 'none', border: 'none', color: 'var(--color-brand)', cursor: 'pointer', textDecoration: 'underline' }}
              >
                {isRegistering ? 'Already have an account? Sign in' : 'Need an account? Register'}
              </button>
            </div>

            {!isRegistering && (
              <>
                <div className="divider"><span>Or try a demo account</span></div>

                <div className="demo-buttons">
                  <button className="demo-btn dev-demo" onClick={() => quickLogin('dev')} disabled={loading}>
                    <Code2 size={18} />
                    <div>
                      <strong>Developer</strong>
                      <small>dev@whatdevsaid.io</small>
                    </div>
                  </button>
                  <button className="demo-btn client-demo" onClick={() => quickLogin('client')} disabled={loading}>
                    <Users size={18} />
                    <div>
                      <strong>Client</strong>
                      <small>client@whatdevsaid.io</small>
                    </div>
                  </button>
                </div>
                {isDemoMode && (
                  <p className="demo-mode-note">
                    Interactive browser demo — changes save locally in your browser.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Hero Section */}
      <main className="hero-section container">
        <div className="hero-grid">

          {/* Left Text — asymmetric, no center alignment */}
          <div className="hero-content">
            <div className="perspective-toggle">
              <button 
                className={`toggle-btn ${perspective === 'dev' ? 'active dev' : ''}`}
                onClick={() => setPerspective('dev')}
              >
                I am a Developer
              </button>
              <button 
                className={`toggle-btn ${perspective === 'client' ? 'active client' : ''}`}
                onClick={() => setPerspective('client')}
              >
                I am a Client
              </button>
            </div>

            {perspective === 'dev' ? (
              <>
                <div className="badge">Save Time Explaining</div>
                <h1 className="hero-title">
                  Translate <span className="highlight-code">Code</span> into{' '}
                  Client <span className="highlight-confidence">Confidence.</span>
                </h1>
                <p className="hero-desc">
                  A simple project tracker that turns your technical updates into plain English automatically, so you can skip the status meetings and get back to building.
                </p>
              </>
            ) : (
              <>
                <div className="badge">Absolute Transparency</div>
                <h1 className="hero-title">
                  Ever wonder what your <span className="highlight-code">devs</span> are doing?
                </h1>
                <p className="hero-desc">
                  Follow a clear, jargon-free timeline of the project. See exactly what you're paying for as it happens, with zero confusing tech-speak.
                </p>
              </>
            )}

            <div className="hero-actions">
              <button className="btn-primary btn-lg" onClick={() => { setError(null); setShowLogin(true); }}>
                Get Started <ArrowRight size={16} />
              </button>
              <button className="btn-secondary btn-lg" onClick={() => { setError(null); setShowLogin(true); }}>
                <Code2 size={16} /> See Demo
              </button>
            </div>

            <div className="auto-proof">
              <div className="avatars">
                <div className="avatar a1"></div>
                <div className="avatar a2"></div>
                <div className="avatar a3"></div>
              </div>
              <p>Built for freelance devs and their clients</p>
            </div>
          </div>

          {/* Right Visual — translation card, no glow orb */}
          <div className="hero-graphic">
            <div className="translation-card">
              <div className="dev-side">
                <div className="side-header">
                  <Code2 size={14} /> Dev Input
                </div>
                <div className="code-snippet">
                  <code>git commit -m "refactored auth controller to use JWT instead of sessions for stateless scale"</code>
                </div>
              </div>

              <div className="translation-arrow">
                <Zap size={20} className="bolt" />
              </div>

              <div className="client-side">
                <div className="side-header">
                  <Users size={14} /> Client View
                </div>
                <div className="client-update">
                  <div className="update-icon"><CheckCircle2 size={18} /></div>
                  <div className="update-text">
                    <strong>Security Upgraded</strong>
                    <p>Improved the login system to run faster and support more simultaneous users safely.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* How it Works Section */}
      <section id="how-it-works" className="how-it-works-section">
        <div className="container">
          <div className="section-header text-center">
            <div className="badge">Workflow</div>
            <h2>How WhatDevSaid Works</h2>
            <p>Bridging the gap between technical execution and client expectation.</p>
          </div>

          <div className="steps-container">
            <div className="step-card">
              <div className="step-icon"><Code2 size={22} /></div>
              <h3>1. You Write Code</h3>
              <p>Use the developer dashboard to manage your sprint. Mark items as done when they're ready.</p>
            </div>

            <div className="step-connector">
              <ArrowRight size={18} />
            </div>

            <div className="step-card highlight-step">
              <div className="step-icon ai-glow"><Sparkles size={22} /></div>
              <h3>2. AI Translates</h3>
              <p>Our Groq-powered pipeline interprets technical commits into plain-English business value updates.</p>
            </div>

            <div className="step-connector">
              <ArrowRight size={18} />
            </div>

            <div className="step-card">
              <div className="step-icon"><Users size={22} /></div>
              <h3>3. Clients Stay Calm</h3>
              <p>Clients see a jargon-free timeline of progress. Fewer status meetings, more trust.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section — no card wrapping, border-top dividers */}
      <section id="features" className="features-section">
        <div className="container">
          <div className="section-header text-center">
            <div className="badge badge-magenta">Platform</div>
            <h2>Built for Freelancers</h2>
          </div>

          <div className="features-grid">
            <div className="feature-item">
              <Columns size={28} className="feature-icon" />
              <h4>Dual Dashboard</h4>
              <p>A high-density Kanban for developers and a beautiful timeline for clients. Everyone gets the view they need.</p>
            </div>
            <div className="feature-item">
              <BrainCircuit size={28} className="feature-icon" />
              <h4>Instant AI Translation</h4>
              <p>Powered by fast AI models on Groq with zero delay when transitioning task state.</p>
            </div>
            <div className="feature-item">
              <Activity size={28} className="feature-icon" />
              <h4>Real-time Clarity</h4>
              <p>Clients are notified of milestones in their timeline, neutralizing the "what's the status?" messages.</p>
            </div>
            <div className="feature-item">
              <CheckCircle2 size={28} className="feature-icon" />
              <h4>Zero-Config Sync</h4>
              <p>Just move a card to "Done" and WhatDevSaid handles the rest automatically. Your workflow stays pure.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="pricing-section">
        <div className="container">
          <div className="section-header text-center">
            <div className="badge">Pricing</div>
            <h2>Simple, Transparent Pricing</h2>
            <p>Start free. Upgrade when you need more power.</p>
          </div>

          <div className="pricing-cards-inline">
            {/* Basic */}
            <div className="pricing-inline-card">
              <div className="pricing-inline-header">
                <h3>Basic</h3>
                <p className="pricing-inline-desc">Perfect for solo freelancers.</p>
              </div>
              <div className="pricing-inline-price">
                <span className="pricing-inline-amount">฿0</span>
                <span className="pricing-inline-period">/mo</span>
              </div>
              <ul className="pricing-inline-features">
                <li><CheckCircle2 size={14} /> 1 Active Project</li>
                <li><CheckCircle2 size={14} /> 1 Guest Seat</li>
                <li><CheckCircle2 size={14} /> 20 AI Translations / Day</li>
              </ul>
              <button className="btn-secondary btn-lg pricing-inline-btn" onClick={() => { setError(null); setShowLogin(true); }}>
                Get Started Free
              </button>
            </div>

            {/* Pro */}
            <div className="pricing-inline-card pro-card">
              <div className="pricing-inline-rec">
                <Sparkles size={10} /> Recommended
              </div>
              <div className="pricing-inline-header">
                <h3>Pro</h3>
                <p className="pricing-inline-desc">For developers managing multiple clients.</p>
              </div>
              <div className="pricing-inline-price">
                <span className="pricing-inline-amount">฿289</span>
                <span className="pricing-inline-period">/mo</span>
              </div>
              <ul className="pricing-inline-features">
                <li><CheckCircle2 size={14} /> Unlimited Projects</li>
                <li><CheckCircle2 size={14} /> Unlimited Stakeholders</li>
                <li><CheckCircle2 size={14} /> Unlimited AI Translations</li>
              </ul>
              <button className="btn-primary btn-lg pricing-inline-btn" onClick={() => { setError(null); setShowLogin(true); }}>
                <Crown size={14} /> Upgrade to Pro
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Modal */}
      <PricingModal isOpen={showPricing} onClose={() => setShowPricing(false)} />

      {/* Footer */}
      <footer className="landing-footer">
        <div className="container flex-footer">
          <div className="logo">
            <img src={resolveAssetUrl('/logofinal.png')} alt="WhatDevSaid Logo" className="logo-icon" style={{ height: '36px', width: 'auto' }} />
            <span>WhatDevSaid</span>
          </div>
          <p className="copyright">&copy; 2026 WhatDevSaid. Built for autonomous development.</p>
        </div>
      </footer>
    </div>
  );
}
