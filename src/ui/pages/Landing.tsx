import { useEffect, useState } from 'react';
import { BRAND } from '../../config/brand';
import { DEFAULT_PLANS, planValue, type Plan } from '../../lib/subscription';
import type { Backend } from '../../lib/store/types';
import { BrandLogo } from '../components/BrandLogo';
import { isNativeApp } from '../../lib/nativeSave';

const apkHref = isNativeApp() ? `${BRAND.website}/downloads/SuryaSetu-1.2.3.apk` : './downloads/SuryaSetu-1.2.3.apk';

function demoHref() {
  const url = new URL(window.location.href);
  url.searchParams.set('demo', '1');
  url.hash = '/';
  return url.href;
}

export function LandingPage({ onStart, onSignIn, notice, planBackend }: {
  onStart: () => void; onSignIn: () => void; notice?: string; planBackend?: Pick<Backend, 'plans'>
}) {
  const [plans, setPlans] = useState<Plan[]>(() => planBackend?.plans ? [] : DEFAULT_PLANS);
  const [plansLoading, setPlansLoading] = useState(() => Boolean(planBackend?.plans));
  const [plansError, setPlansError] = useState('');

  useEffect(() => {
    if (!planBackend?.plans) return;
    let active = true;
    setPlansLoading(true);
    void planBackend.plans().then((rows) => {
      if (!active) return;
      if (!rows.length) {
        setPlans([]);
        setPlansError('Plan prices are temporarily unavailable. Please check back soon.');
        return;
      }
      setPlans(rows);
      setPlansError('');
    }).catch(() => {
      if (!active) return;
      setPlans([]);
      setPlansError('Plan prices could not be loaded. Please try again later.');
    }).finally(() => {
      if (active) setPlansLoading(false);
    });
    return () => { active = false; };
  }, [planBackend]);

  const monthly = plans.find((plan) => plan.months === 1);
  const bestMonths = Math.max(0, ...plans.map((plan) => plan.months));
  const formatRupees = (rupees: number) => `₹${rupees.toLocaleString('en-IN')}`;
  const formatPrice = (paise: number) => formatRupees(paise / 100);

  return (
    <main className="landing">
      <header className="landing-nav">
        <a className="landing-brand" href="#/" aria-label={`${BRAND.name} home`}>
          <BrandLogo size={36} />
          <span>{BRAND.name}</span>
        </a>
        <button className="btn" type="button" onClick={onSignIn}>Sign in</button>
      </header>

      <section className="landing-hero">
        <div className="landing-copy">
          <span className="landing-eyebrow">Solar business, end to end</span>
          <h1>Run your solar business from first lead to final payment.</h1>
          <p>Keep your team, projects, stock, customer documents and accounts connected in one simple workspace.</p>
          <div className="landing-actions">
            <button className="btn primary landing-cta" type="button" onClick={onStart}>Start your free trial now</button>
            <a className="btn landing-cta" href={demoHref()}>Explore the demo</a>
          </div>
          <p className="landing-trial-note">15 days free · No card needed · Start online or explore the demo first</p>
          <div className="landing-download">
            <a className="btn" href={apkHref} download={!isNativeApp() || undefined} target={isNativeApp() ? '_blank' : undefined} rel="noreferrer">
              <span aria-hidden="true">↓</span> Download Android app
            </a>
            <span className="muted small">Android APK · Install from your downloads</span>
          </div>
          {notice && <div className="banner warn landing-notice" role="status">{notice}</div>}
        </div>
        <div className="landing-orbit" aria-hidden="true">
          <div className="landing-sun" />
          <div className="landing-panel panel-one" />
          <div className="landing-panel panel-two" />
          <div className="landing-panel panel-three" />
        </div>
      </section>

      <section className="landing-features" aria-label="What you can manage">
        <article><span>01</span><h2>Find and win work</h2><p>Track leads, surveys, quotations and customer follow-ups.</p></article>
        <article><span>02</span><h2>Deliver projects</h2><p>Coordinate installations, inventory, vendors and service visits.</p></article>
        <article><span>03</span><h2>Stay in control</h2><p>Manage invoices, payments, documents and business reports.</p></article>
      </section>

      <section className="landing-pricing" aria-labelledby="landing-pricing-title">
        <div className="landing-pricing-head">
          <span className="landing-eyebrow">Straightforward pricing</span>
          <h2 id="landing-pricing-title">Plans for your solar business</h2>
          <p>Start with 15 days free. One plan covers your whole team, with no automatic renewal.</p>
        </div>
        {plansLoading ? (
          <p className="landing-pricing-message" role="status">Loading current plans…</p>
        ) : plansError ? (
          <p className="landing-pricing-message" role="status">{plansError}</p>
        ) : (
          <div className="landing-plan-grid">
            {plans.map((plan) => {
              const value = planValue(plan, monthly);
              const best = plan.months === bestMonths && plan.months > 1;
              return (
                <article className={`landing-plan${best ? ' best' : ''}`} key={plan.id}>
                  {best && <span className="landing-plan-tag">Best value</span>}
                  <h3>{plan.label}</h3>
                  <p className="landing-plan-price">{formatPrice(plan.amountPaise)}</p>
                  <p className="landing-plan-period">
                    {plan.months === 1 ? 'billed monthly' : `${formatRupees(value.perMonth)} per month`}
                  </p>
                  {value.saving > 0 && <p className="landing-plan-saving">Save {formatRupees(value.saving)} vs monthly</p>}
                </article>
              );
            })}
          </div>
        )}
        {!plansLoading && !plansError && (
          <div className="landing-pricing-action">
            <button className="btn primary" type="button" onClick={onStart}>Start your 15-day free trial</button>
            <p>No card needed. Choose a plan later in Subscription settings.</p>
          </div>
        )}
        <a className="landing-pricing-details" href="./pricing.html">View pricing, cancellation and refund details</a>
      </section>

      <footer className="landing-footer">
        <span>{BRAND.name} · Built for solar teams</span>
        <span className="landing-links">
          <a href="./privacy.html" target="_blank" rel="noreferrer">Privacy</a>
          <a href="./terms.html" target="_blank" rel="noreferrer">Terms</a>
          <a href="./grievance.html" target="_blank" rel="noreferrer">Contact</a>
          <a href={apkHref} target={isNativeApp() ? '_blank' : undefined} rel="noreferrer">Android app</a>
        </span>
      </footer>
    </main>
  );
}

export function CloudSetupRequired() {
  const [online, setOnline] = useState(() => navigator.onLine);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const wentOnline = () => setOnline(true);
    const wentOffline = () => setOnline(false);
    window.addEventListener('online', wentOnline);
    window.addEventListener('offline', wentOffline);
    return () => {
      window.removeEventListener('online', wentOnline);
      window.removeEventListener('offline', wentOffline);
    };
  }, []);

  if (!online) {
    return (
      <main className="auth"><section className="card center cloud-required">
        <h1>Internet connection required</h1>
        <p className="muted">Connect to the internet to use {BRAND.name}. Business data is only available from the shared cloud.</p>
      </section></main>
    );
  }

  return (
    <LandingPage
      onStart={() => setNotice('Online sign-up is not set up yet. The website administrator must connect the shared cloud database and enable account verification before anyone can sign up.')}
      onSignIn={() => setNotice('Online sign-in is not set up yet. The website administrator must connect the shared cloud database before accounts can be used.')}
      notice={notice}
    />
  );
}
