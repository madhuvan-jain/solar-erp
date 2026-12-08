import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'docs', 'APP_MENU_GUIDES.md');
const rendererPath = path.join(root, 'scripts', 'make-guide-pdf.mjs');
const outputDir = path.join(root, 'public', 'guides');
const guideSlugs = new Map([
  ['Dashboard', 'dashboard'],
  ['CRM', 'crm'],
  ['Sales', 'sales'],
  ['Projects', 'projects'],
  ['Installation', 'installation'],
  ['Inventory', 'inventory'],
  ['Purchase', 'purchase'],
  ['Accounts', 'accounts'],
  ['Subsidy', 'subsidy'],
  ['Solar Loans', 'solar-loans'],
  ['Service', 'service'],
  ['Documents', 'documents'],
  ['Team', 'team'],
  ['Reports', 'reports'],
  ['Alerts', 'alerts'],
  ['Settings', 'settings'],
]);

const sections = readFileSync(sourcePath, 'utf8').replace(/\r\n/g, '\n').split(/^## /m).slice(1);
const guides = sections.map((section) => {
  const [title, ...body] = section.split('\n');
  const slug = guideSlugs.get(title.trim());
  if (!slug) throw new Error(`Unknown menu guide section: ${title}`);
  return { title: title.trim(), slug, body: body.join('\n').trim() };
});

if (guides.length !== guideSlugs.size || new Set(guides.map((guide) => guide.slug)).size !== guideSlugs.size) {
  throw new Error(`Expected ${guideSlugs.size} unique menu guides; found ${guides.length}.`);
}

mkdirSync(outputDir, { recursive: true });
const tempDir = mkdtempSync(path.join(tmpdir(), 'suryasetu-menu-guides-'));
try {
  for (const guide of guides) {
    const markdownPath = path.join(tempDir, `${guide.slug}.md`);
    const pdfPath = path.join(outputDir, `${guide.slug}.pdf`);
    writeFileSync(markdownPath, `# ${guide.title} guide\n\n${guide.body}\n`);
    const result = spawnSync(process.execPath, [rendererPath, markdownPath, pdfPath], {
      cwd: root,
      stdio: 'inherit',
    });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`Could not generate ${guide.title} PDF (exit code ${result.status}).`);
  }
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
