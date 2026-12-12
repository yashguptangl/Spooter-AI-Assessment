import React, { useEffect } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  CloudRainWind,
  Route,
  Clock,
  Layers,
  Database,
  Sun,
  Moon,
  Facebook,
  Instagram,
  Linkedin,
} from 'lucide-react';
import SpotterLogo from './SpotterLogo';

const FEATURES = [
  {
    icon: Route,
    title: '3 Alternative Routes',
    desc: 'Generates 3 distinct driving corridors via OSRM so dispatchers can compare safety vs. travel time.',
  },
  {
    icon: Clock,
    title: 'ETA-Synced Forecasts',
    desc: 'Samples weather every 10, 25, or 50 miles using the truck’s exact estimated arrival time at each checkpoint.',
  },
  {
    icon: ShieldCheck,
    title: 'Load-Weight Risk Rules',
    desc: 'Automatically escalates wind risk for heavy loads (>30,000 lb and >40,000 lb) to prevent rollovers.',
  },
  {
    icon: CloudRainWind,
    title: '0–48h Corridor Heatmap',
    desc: 'Interactive forecast slider with Play/Pause animation to visualize storms crossing your route.',
  },
  {
    icon: Layers,
    title: 'Live Trip Timeline',
    desc: 'Step-by-step checkpoint timeline highlighting severe weather zones, wind, rain, snow, and ETAs.',
  },
  {
    icon: Database,
    title: 'PostgreSQL / Supabase Ready',
    desc: 'Persists analyzed trips to a real PostgreSQL database via Django ORM for fleet audit history.',
  },
];

export default function LandingPage({ onLaunchApp, theme, setTheme }) {
  useEffect(() => {
    const revealItems = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      revealItems.forEach((item) => item.classList.add('is-visible'));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }),
      { threshold: 0.12, rootMargin: '0px 0px -40px' }
    );
    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="landing-shell">
      {/* Header */}
      <header className="landing-header">
        <div className="landing-brand" aria-label="Spotter.ai home">
          <SpotterLogo />
        </div>
        <nav className="landing-nav">
          <a href="#features">Features</a>
          <a href="#rules">Risk Rules</a>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          <button type="button" className="btn-cta-sm" onClick={onLaunchApp}>
            Launch Planner <ArrowRight size={15} />
          </button>
        </nav>
      </header>

      {/* Hero */}
      <section className="landing-hero fade-up">
        <div className="hero-badge">Weather-Aware Fleet Intelligence</div>
        <h1>
          Route Trucks Around Severe Weather,{' '}
          <span className="gradient-accent">Before They Depart.</span>
        </h1>
        <p className="hero-sub">
          Compare 3 real-time routes, evaluate wind, rain, and snow at every checkpoint’s
          exact ETA, apply load-weight safety rules, and explore a 0–48 hour corridor
          weather heatmap.
        </p>
        <div className="hero-actions">
          <button type="button" className="btn-cta-lg" onClick={onLaunchApp}>
            Open Route Planner <ArrowRight size={18} />
          </button>
          <a href="#features" className="btn-secondary-lg">
            Explore Features
          </a>
        </div>

        <div className="hero-metrics">
          <div className="metric-pill"><strong>3</strong> Alternative Corridors</div>
          <div className="metric-pill"><strong>10 / 25 / 50 mi</strong> Checkpoints</div>
          <div className="metric-pill"><strong>0–48h</strong> Forecast Heatmap</div>
          <div className="metric-pill"><strong>Live</strong> OSRM + Open-Meteo</div>
        </div>
      </section>

      {/* How It Works */}
      <section className="landing-section fade-up-delay scroll-reveal" data-reveal>
        <h2 className="section-title">How Spotter Protects Every Load</h2>
        <div className="steps-grid">
          <div className="step-card scroll-reveal" data-reveal>
            <span className="step-num">01</span>
            <h3>Enter Trip &amp; Load</h3>
            <p>Set origin (with GPS or autocomplete), destination, departure time, and truck weight in lb, kg, or tons.</p>
          </div>
          <div className="step-card scroll-reveal" data-reveal>
            <span className="step-num">02</span>
            <h3>Analyze Weather at ETA</h3>
            <p>We sample every 10, 25, or 50 miles and fetch Open-Meteo forecasts for the exact hour your truck arrives.</p>
          </div>
          <div className="step-card scroll-reveal" data-reveal>
            <span className="step-num">03</span>
            <h3>Dispatch the Safest Route</h3>
            <p>Routes are ranked by fewest No Travel &amp; Severe miles, lowest average risk, and shortest travel time.</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="landing-section scroll-reveal" data-reveal>
        <h2 className="section-title">Built for Modern Fleet Dispatch</h2>
        <div className="features-grid">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="feature-card scroll-reveal" data-reveal>
                <div className="feature-icon">
                  <Icon size={20} />
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Risk Rules Summary */}
      <section id="rules" className="landing-section scroll-reveal" data-reveal>
        <h2 className="section-title">Exact Weather &amp; Load-Weight Rules</h2>
        <div className="rules-grid">
          <div className="rule-box scroll-reveal" data-reveal>
            <h4>Wind Thresholds</h4>
            <p>&lt;25 mph Low • 25–34 Moderate • 35–44 High • 45–54 Severe • ≥55 No Travel</p>
          </div>
          <div className="rule-box scroll-reveal" data-reveal>
            <h4>Rain &amp; Snow</h4>
            <p>Rain &gt;1.00 in/hr or Snow &gt;3.0 in/hr triggers No Travel automatically.</p>
          </div>
          <div className="rule-box scroll-reveal" data-reveal>
            <h4>Heavy Load Escalation</h4>
            <p>45–54 mph + &gt;30,000 lb → No Travel • 35–44 mph + &gt;40,000 lb → Severe</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer scroll-reveal" data-reveal>
        <div className="footer-grid">
          <div className="footer-brand-col">
            <SpotterLogo size={26} />
            <p className="footer-tagline">
              AI-powered tools for modern freight brokers, carriers &amp; drivers.
            </p>
            <div className="footer-socials">
              <a
                href="https://www.facebook.com/spotterai/"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="social-btn"
              >
                <Facebook size={16} />
              </a>
              <a
                href="https://www.instagram.com/spotter.ai/"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="social-btn"
              >
                <Instagram size={16} />
              </a>
              <a
                href="https://www.linkedin.com/company/spotter-labs/"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="social-btn"
              >
                <Linkedin size={16} />
              </a>
            </div>
          </div>

          <div className="footer-col">
            <h4>Product</h4>
            <a href="#features">Features</a>
            <a href="#rules">Risk &amp; Load Rules</a>
            <button type="button" className="footer-link-btn" onClick={onLaunchApp}>
              Route Planner
            </button>
          </div>

          <div className="footer-col">
            <h4>Legal</h4>
            <a href="https://spotter.ai/privacy-policy" target="_blank" rel="noreferrer">
              Privacy Policy
            </a>
            <a href="https://spotter.ai/terms-and-services" target="_blank" rel="noreferrer">
              Terms of Service
            </a>
            <a href="https://spotter.ai/ccpa" target="_blank" rel="noreferrer">
              CCPA
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 spotter.ai. All rights reserved.</span>
          <span>251 Little Falls Dr, Wilmington, DE 19808</span>
        </div>
      </footer>
    </div>
  );
}
