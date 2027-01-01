// Stamps local script and stylesheet URLs with a hash of the file (?v=1a2b3c4d). Browsers keep
// versioned files for 30 days (functions/_middleware.js), so run this after changing any .js or .css.
//   node tools/version-assets.mjs          write
//   node tools/version-assets.mjs --check  fail if a URL is out of date
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', 'blueprint', 'blueprint-dist', 'balatrolator-module', 'functions', 'tests', 'tools', 'docs', 'admin']);

function locate(url, dir) {
  if (/^(?:[a-z]+:)?\/\//i.test(url) || url.includes('$')) return null;
  const found = (url.startsWith('/') ? [url.slice(1)] : [path.join(dir, url), url.replace(/^(?:\.\.?\/)+/, '')])
    .map((file) => path.join(root, file))
    .find((file) => file.startsWith(root) && fs.existsSync(file));
  return found ?? null;
}

const hash = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 8);

// `file` is relative to the site root. Scripts are stamped only where they already carry a version.
export function stampAssets(text, file) {
  const html = file.endsWith('.html');
  const base = html ? text.match(/<base href="([^"]*)"/)?.[1] ?? '' : '';
  const dir = base.startsWith('/') ? '' : path.join(path.dirname(file), base);
  const pattern = html
    ? /((?:src|href)=")([^"?#]+\.(?:js|mjs|css))(?:\?v=[^"]*)?(")/g
    : /(['"])((?:[\w./-]+)\.(?:js|mjs|css))\?v=[\w.-]+(['"])/g;
  const stamped = (whole, before, url, after) => {
    const target = locate(url, dir);
    return target ? `${before}${url}?v=${hash(target)}${after}` : whole;
  };
  return text
    .replace(pattern, stamped)
    .replace(html ? /$^/ : /(href=")((?:[\w./-]+)\.css)\?v=[\w.-]+(")/g, stamped);
}

function* siteFiles(dir = root) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (item.name.startsWith('.') || (dir === root && SKIP.has(item.name))) continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) yield* siteFiles(full);
    else if (/\.(?:html|js|mjs)$/.test(item.name)) yield path.relative(root, full);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const files = [...siteFiles()];
  const stale = new Set();
  // A script that names another versioned script changes its own hash, so repeat until stable.
  for (let pass = 0, changed = true; changed && pass < 10; pass += 1) {
    changed = false;
    for (const file of files) {
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      const text = stampAssets(source, file);
      if (text === source) continue;
      stale.add(file);
      if (check) continue;
      fs.writeFileSync(path.join(root, file), text);
      changed = true;
    }
  }
  console.log(check ? [...stale].join('\n') || 'Asset versions are up to date.' : `Updated ${stale.size} file(s).`);
  if (check && stale.size) process.exitCode = 1;
}
