import { useEffect, useState } from 'react';
import { LocalBackend } from '../lib/store/local';
import { Store } from '../lib/store/store';
import { DEMO_ROOT } from '../lib/store/workspace';
import { demoState, keepBeforeDemo, prepareDemo, setDemoState, type DemoFile } from '../lib/demo';
import { todayIso } from '../lib/format';
import type { AppUser, Role } from '../lib/store';
import { uid } from '../lib/format';
import { App } from './App';

const DEMO_EMAIL = 'sample-workspace@suryasetu.invalid';
const DEMO_PASSWORD = 'SuryaSetu-Demo-Only-2026';
let demoWorkspace: Promise<LocalBackend> | null = null;

async function openDemoWorkspace(): Promise<LocalBackend> {
  const backend = new LocalBackend(DEMO_ROOT);
  await backend.prepare();
  let user: AppUser;
  if (await backend.needsSetup()) {
    user = (await backend.setupAdmin('Demo Administrator', DEMO_EMAIL, DEMO_PASSWORD, '9876543210')).user;
  } else {
    user = await backend.signIn(DEMO_EMAIL, DEMO_PASSWORD);
  }

  const store = new Store(backend);
  store.user = user;
  await store.load();
  if (!demoState()) {
    const response = await fetch(new URL('demo/demo-data.json', document.baseURI).href, { cache: 'no-store' });
    if (!response.ok) throw new Error('Demo data could not be downloaded. Check your internet connection and try again.');
    const file = (await response.json()) as DemoFile;
    const mine = new Map(store.users.map((u) => [u.email.toLowerCase(), u.id]));
    const idMap: Record<string, string> = {};
    for (const sample of file.users) idMap[sample.id] = mine.get(sample.email.toLowerCase()) || uid();
    const data = prepareDemo(file, user.id, todayIso(), idMap);
    await keepBeforeDemo(store.exportAll(), backend.counters?.());
    const userIds: string[] = [];
    for (const sample of file.users) {
      if (mine.has(sample.email.toLowerCase())) continue;
      const phone = sample.phone && !store.users.some((u) => u.phone === sample.phone)
        ? sample.phone
        : `+9170000${String(Math.floor(Math.random() * 1e5)).padStart(5, '0')}`;
      const password = Array.from(crypto.getRandomValues(new Uint8Array(18)), (byte) => byte.toString(16).padStart(2, '0')).join('');
      await backend.saveUser({
        id: idMap[sample.id], name: sample.name, phone, email: sample.email,
        role: sample.role as Role, active: true,
      }, password);
      userIds.push(idMap[sample.id]);
      mine.set(sample.email.toLowerCase(), idMap[sample.id]);
    }
    await store.replaceAll(data, { keepCounters: false });
    await store.refreshUsers();
    await setDemoState({ loadedAt: new Date().toISOString(), userIds, hasBefore: true });
  }
  return backend;
}

function getDemoWorkspace() {
  if (!demoWorkspace) {
    demoWorkspace = openDemoWorkspace().catch((error: unknown) => {
      demoWorkspace = null;
      throw error;
    });
  }
  return demoWorkspace;
}

export function DemoLauncher() {
  const [backend, setBackend] = useState<LocalBackend | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    getDemoWorkspace().then((ready) => {
      if (active) setBackend(ready);
    }).catch((e: unknown) => {
      if (active) setError(e instanceof Error ? e.message : 'The demo workspace could not be opened.');
    });
    return () => { active = false; };
  }, [retry]);

  if (backend) return <App backend={backend} />;
  return <main className="auth"><section className="card center demo-launcher">
    {error ? <>
      <h1>Could not open the demo</h1>
      <p className="muted" role="alert">{error}</p>
      <button className="btn primary" type="button" onClick={() => { setBackend(null); setError(''); setRetry((n) => n + 1); }}>Try again</button>
    </> : <>
      <h1>Preparing your demo workspace</h1>
      <p className="muted" role="status">Creating a separate local sample workspace. Your business data is not changed.</p>
    </>}
    <a className="link-btn" href={`${window.location.pathname}${window.location.hash || '#/'}`}>Return to SuryaSetu</a>
  </section></main>;
}
