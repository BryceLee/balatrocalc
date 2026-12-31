import fs from 'node:fs/promises';
import path from 'node:path';

// One navigation for every page. Run after adding a page or generating localized pages:
//   node tools/sync-site-nav.mjs          rewrite pages
//   node tools/sync-site-nav.mjs --check  list pages that drifted, exit 1
// Localized destinations and page-specific extra links are kept.
const NAV = [
  ['/', 'calculator'],
  ['/balatro-hand-levels', 'hand levels'],
  ['/balatro-seeds', 'seeds'],
  ['/balatro-seed-analyzer', 'Seed Analyzer'],
  ['/balatro-save-editor', 'Save Editor'],
  ['/balatro-mod-manager', 'Mod Manager'],
  ['/balatro-ai-assistant', 'AI Advisor'],
  ['/blog/', 'guides'],
  ['/support', 'support'],
  ['/feedback/', 'feedback'],
];
const ALIASES = {
  calculator: '/', 'hand levels': '/balatro-hand-levels', seeds: '/balatro-seeds',
  analyzer: '/balatro-seed-analyzer', 'Seed Analyzer': '/balatro-seed-analyzer',
  'Balatro Save Editor': '/balatro-save-editor', 'Save Editor': '/balatro-save-editor',
  'Balatro Mod Manager': '/balatro-mod-manager', 'Mod Manager': '/balatro-mod-manager',
  'AI Advisor': '/balatro-ai-assistant', blog: '/blog/', guides: '/blog/',
  support: '/support', feedback: '/feedback/',
};
// Guide pages that used to link to siblings from the nav; the guides hub lists them.
const RETIRED = new Set(['decks', 'jokers', 'builds', 'about', 'contact']);
const GUIDE_PAGES = new Set(['/balatro-jokers', '/balatro-builds', '/balatro-high-card-build', '/balatro-max-hand-size', '/balatro-save-locations', '/how-to-install-balatro-mods']);
const ignored = new Set(['.git', 'node_modules', 'blueprint', 'blueprint-dist', 'balatrolator-module', 'admin', 'tests', 'i18n', 'solitaire']);
const check = process.argv.includes('--check');

function activeKey(file) {
  const route = `/${file.split(path.sep).join('/')}`.replace(/^\/[a-z]{2}(-[a-z]{2})?\//, '/').replace(/index\.html$/, '').replace(/\.html$/, '');
  if (route.startsWith('/blog/') || route.startsWith('/jokers/') || GUIDE_PAGES.has(route)) return '/blog/';
  return NAV.some(([key]) => key === route) ? route : '';
}

export function syncNav(html, file) {
  const match = html.match(/(<nav id="topNav"[^>]*>)([\s\S]*?)(<\/nav>)/);
  if (!match) return html;
  const links = [...match[2].matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)]
    .map(([tag, href, label]) => ({ tag, href, label: label.trim() }));
  const rest = match[2].match(/<div class="language-switcher">[\s\S]*<\/div>/)?.[0];
  const indent = match[2].match(/\n([ \t]*)<a/)?.[1] ?? '    ';
  const active = activeKey(file);
  // Translated homepages: labels belong to tools/localize-ui.mjs and i18n/ui/.
  if (!links.some(({ label }) => label === 'calculator')) return html;
  const byKey = new Map(links.filter(({ label }) => ALIASES[label]).map((link) => [ALIASES[link.label], link]));
  const extras = links.filter(({ label }) => !ALIASES[label] && !RETIRED.has(label));
  const lines = NAV.map(([key, label]) => {
    const classes = ['nav-link'];
    if (key === active) classes.push('nav-link--active');
    if (/[A-Z]/.test(label)) classes.push('nav-link--proper-case');
    if (key === '/feedback/') classes.push('nav-link--feedback');
    return `<a href="${byKey.get(key)?.href ?? key}" class="${classes.join(' ')}">${label}</a>`;
  });
  lines.splice(NAV.length - 2, 0, ...extras.map(({ tag }) => tag));
  if (rest) lines.push(rest);
  const end = match[2].match(/\n([ \t]*)$/)?.[1] ?? '  ';
  return html.replace(match[0], () => `${match[1]}\n${lines.map((line) => indent + line).join('\n')}\n${end}${match[3]}`);
}

const drifted = [];
async function walk(dir) {
  for (const item of await fs.readdir(dir, { withFileTypes: true })) {
    if (item.name.startsWith('.') || ignored.has(item.name)) continue;
    const file = path.join(dir, item.name);
    if (item.isDirectory()) { await walk(file); continue; }
    if (!file.endsWith('.html')) continue;
    const source = await fs.readFile(file, 'utf8');
    const html = syncNav(source, file);
    if (html === source) continue;
    drifted.push(file);
    if (!check) await fs.writeFile(file, html);
  }
}
await walk('.');
console.log(check ? drifted.join('\n') || 'Navigation is in sync.' : `Updated ${drifted.length} pages.`);
if (check && drifted.length) process.exitCode = 1;
