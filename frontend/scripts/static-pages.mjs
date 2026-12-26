/**
 * Runs after `vite build`: writes dist/<address>/index.html for every public page, with its own title, description,
 * SEO tags and text (inside <noscript>), so search engines and link previews do not depend on running the app.
 * The app starts from these files exactly as from index.html. Source: static-pages.json, from `php artisan content:snapshot`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pages = JSON.parse(readFileSync(join(root, 'static-pages.json'), 'utf8'));
const index = readFileSync(join(root, 'dist/index.html'), 'utf8');

function replaceOnce(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`index.html no longer contains ${pattern}`);
  return html.replace(pattern, () => value);
}

for (const page of pages) {
  let html = replaceOnce(index, /<html[^>]*>/, `<html lang="${page.locale}" dir="${page.dir}">`);
  html = replaceOnce(html, /\s*<title>[\s\S]*?<\/title>/, '');
  html = replaceOnce(html, /\s*<meta name="description"[^>]*>/, '');
  html = replaceOnce(html, /<!--app-head-->/, page.head);
  html = replaceOnce(html, /<noscript>([\s\S]*?)<\/noscript>/, `<noscript>\n${page.body}\n</noscript>`);
  const file = join(root, 'dist', page.path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
console.log(`${pages.length} static pages written.`);
