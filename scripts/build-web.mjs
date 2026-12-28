/** Builds the web version into dist/. EXPO_BASE_URL is the sub-folder it is hosted in. */
import { execSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

const base = process.env.EXPO_BASE_URL || '', out = process.env.OUT_DIR || 'dist';
execSync('npx expo export --platform web --output-dir ' + out + (process.argv.includes('--clear') ? ' --clear' : ''), { stdio: 'inherit' });
writeFileSync(`${out}/index.html`, readFileSync(`${out}/index.html`, 'utf8').replaceAll('%BASE%', base));
copyFileSync(`${out}/index.html`, `${out}/404.html`); // direct links and refresh on GitHub Pages
writeFileSync(`${out}/.nojekyll`, '');
writeFileSync(`${out}/manifest.json`, JSON.stringify({
  name: 'Handshake', short_name: 'Handshake', lang: 'bn', start_url: `${base}/`, scope: `${base}/`, display: 'standalone', orientation: 'portrait',
  background_color: '#0b7567', theme_color: '#f7f8f8',
  icons: [192, 512].map((n) => ({ src: `${base}/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
}, null, 2));
console.log(`Web build ready in ${out}/ (base "${base}")`);
