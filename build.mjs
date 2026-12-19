// Validates the project, then assembles dist/ (generated, git-ignored).
import { readFileSync, existsSync, mkdirSync, copyFileSync, rmSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const site = ['index.html', 'styles.css', 'app.js', 'favicon.svg', 'speed-insights.js'];
const umd = 'node_modules/@supabase/supabase-js/dist/umd/supabase.js';
const speedInsights = 'node_modules/@vercel/speed-insights/dist/index.mjs';
const missing = [...site, umd, speedInsights].filter((f) => !existsSync(f));
if (missing.length) { console.error('Missing:', missing.join(', '), '(run npm install first)'); process.exit(1); }
try { new vm.Script(readFileSync('app.js', 'utf8')); } catch (e) { console.error('app.js syntax error:', e.message); process.exit(1); }
JSON.parse(readFileSync('vercel.json', 'utf8'));

const url = process.env.SUPABASE_URL || '', anonKey = process.env.SUPABASE_ANON_KEY || '';
if (!url || !anonKey) console.warn('Warning: SUPABASE_URL / SUPABASE_ANON_KEY not set. The site will show a setup notice.');
if (/service_role/i.test(anonKey)) { console.error('Refusing to build: that looks like a service_role key. Use the public anon key.'); process.exit(1); }

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
site.forEach((f) => copyFileSync(f, `dist/${f}`));
copyFileSync(umd, 'dist/supabase.js');
copyFileSync(speedInsights, 'dist/speed-insights-lib.js');
writeFileSync('dist/config.js', 'window.APP_CONFIG=' + JSON.stringify({ url, anonKey }).replace(/</g, '\\u003c') + ';\n');
console.log('Build OK: dist/ is ready.');
