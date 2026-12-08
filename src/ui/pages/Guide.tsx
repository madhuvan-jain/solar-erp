import { Browser } from '@capacitor/browser';
import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../lib/store';
import { canRead } from '../../lib/rbac';
import { MODULES, getEntity } from '../../modules/registry';
import { BRAND } from '../../config/brand';
import { isNativeApp } from '../../lib/nativeSave';
import { useFeedback } from '../components/feedback';

function demoHref() {
  const url = new URL(window.location.href);
  url.searchParams.set('demo', '1');
  url.hash = '/';
  return url.href;
}

export function GuidePage() {
  const store = useStore();
  const { toast } = useFeedback();
  const modules = MODULES.filter((m) => canRead(store.user, m.key));
  const openGuide = (slug: string, title: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isNativeApp()) return;
    event.preventDefault();
    void Browser.open({ url: `${BRAND.website}/guides/${slug}.pdf` }).catch((error: unknown) => {
      const detail = error instanceof Error ? `: ${error.message}` : '';
      toast(`Could not open the ${title} PDF guide${detail}`, true);
    });
  };
  const guideLink = (slug: string, title: string, description: string) => (
    <a key={slug} className="guide-module" href={`${import.meta.env.BASE_URL}guides/${slug}.pdf`}
      target="_blank" rel="noreferrer" onClick={openGuide(slug, title)}>
      <strong>{title}</strong><span>{description}</span><small>Open PDF guide →</small>
    </a>
  );

  return (
    <div className="guide-page">
      <header className="page-head"><div><h1>SuryaSetu guide</h1><p className="muted">A practical guide to your solar business workspace.</p></div></header>

      <section className="card guide-intro">
        <h2>One flow from enquiry to after-sales</h2>
        <p>SuryaSetu keeps customer relationships, proposals, project delivery, inventory, accounts and service connected. Open a menu guide below to see why each area exists, what it does, and how to use its workflow.</p>
        <div className="btn-row">
          <a className="btn primary" href={demoHref()}>Open safe demo workspace</a>
        </div>
        <p className="muted small">The demo runs in a separate on-device workspace. Its sample records and test changes never enter your cloud business.</p>
      </section>

      <section className="card">
        <h2>Recommended workflow</h2>
        <ol className="guide-steps">
          <li><strong>Capture and qualify:</strong> add an enquiry in CRM, record calls or visits, and set a follow-up.</li>
          <li><strong>Survey and propose:</strong> complete a site survey, prepare a quotation, and track whether it is accepted.</li>
          <li><strong>Deliver:</strong> convert won work into a project, assign tasks and milestones, schedule installation, and record commissioning.</li>
          <li><strong>Manage materials and money:</strong> maintain products and stock, record purchases, issue GST invoices, and match payments and expenses.</li>
          <li><strong>Support the system:</strong> track subsidy or loan applications, warranties, service tickets, and annual maintenance contracts.</li>
          <li><strong>Review:</strong> use the dashboard, alerts and reports to see due work, collections, sales and operational performance.</li>
        </ol>
      </section>

      <section className="card">
        <h2>App menu PDF guides</h2>
        <div className="guide-modules">
          {guideLink('dashboard', 'Dashboard', 'Business KPIs, charts, sales map and configurable sections.')}
          {modules.map((m) => {
            const slug = m.key === 'finance' ? 'accounts' : m.key === 'loans' ? 'solar-loans' : m.key === 'staff' ? 'team' : m.key;
            return guideLink(slug, m.label, `${m.desc}. Includes ${m.entities.map((k) => getEntity(k)?.plural || k).join(', ')}.`);
          })}
          {guideLink('reports', 'Reports', 'Review sales, GST, cash flow, leads and operating activity.')}
          {guideLink('alerts', 'Alerts', 'See overdue and due-soon items that need attention.')}
          {guideLink('settings', 'Settings', 'Configure company details, documents, team access, preferences, backup and data.')}
        </div>
      </section>

      <section className="card">
        <h2>Everyday tips</h2>
        <ul className="plain-list">
          <li>Use global search to find a customer, phone number, lead, invoice or document number.</li>
          <li>Set the company profile and GST details before creating quotations or invoices; they appear on printed documents.</li>
          <li>Use user roles and access settings to give each team member only the modules they need.</li>
          <li>Make regular backups in <Link to="/settings?tab=data">Settings → Backup & data</Link>. Cloud records are shared with your business; device demo records stay on this device.</li>
          <li>To end a demo, open <Link to="/settings?tab=data">Settings → Backup & data</Link> in the demo workspace and choose <strong>Remove demo data</strong>. It restores the demo workspace’s earlier contents and does not delete client or cloud records.</li>
          <li>Account, password, subscription, alerts and appearance options are available from Settings.</li>
        </ul>
      </section>
    </div>
  );
}
