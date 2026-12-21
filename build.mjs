#!/usr/bin/env node
// Builds dist/ — a deploy-ready copy of the captured site.
//
// site/ stays exactly as the capture left it; everything here happens on the
// way out:
//   1. Each inlined `data:` image is written as its own content-addressed file
//      under dist/img/ and the reference rewritten. The capture had stuffed all
//      29 of them into the HTML, so the browser re-downloaded every icon on
//      every page load and could cache none of them.
//   2. Extensions come from the bytes, not from what the capture declared —
//      it labelled several PNGs as image/jpg, which would have had Vercel
//      serving them under the wrong Content-Type.
//   3. The two images the capture never saved are handled, rather than left
//      to 404 on 38 requests per page load.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'site', 'www.nouonline.nou.edu.ng');
const out = join(root, 'dist');
const page = join(out, 'rs', 'welcome_student.html');

const sniff = (buf) => {
  if (buf.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
  if (buf.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return 'jpg';
  if (buf.subarray(0, 6).toString('latin1').startsWith('GIF8')) return 'gif';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' &&
      buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return 'bin';
};

// Each blob inlined in the captured page (keyed by the sha256 of its original
// bytes) has a counterpart in assets/images/. That file is what gets served, so
// swapping an image is just replacing the file in assets/images/ — site/ never
// has to be touched. It also lends its name: /img/icon-home.a1b2c3d4.png beats
// /img/a1b2c3d4.png when you are staring at a network panel.
const assetFor = {
  '0086ec16b14d5ae0d4093460105340b19f838d7af52f7f844dc327e81cb12eae': 'logo-noun.png',
  '729a3bb0c9dce9cb75e63116a11092aabaff74882f886a948d2800e2446e6a10': 'student-profile-photo.jpg',
  'a97d472ed920c6bb782e56d70577b26ad2522b15450f4b6647d8b46bd5145f05': 'badge-app-store.png',
  'e5b10dd41486394a3fa0612a21fdc9d8f2b2213ca0d25dceb47e6f87543e164b': 'badge-google-play.png',
  'aeaa96eb97552f9135e90adb0678a8c64e6cf695f9ba1e4444cb400b16077f8a': 'icon-calendar.png',
  'f1752d74ed33cde783744f63e2e954220fd2ab796630288ae6609447bd97d8ee': 'icon-refresh.png',
  'fbabb634ef5225b99b254547ca54bc5946acf7f653d242cddb0c5089eb2e2527': 'icon-logout.png',
  'b913e43e07a8cd09cd716901fcffa2ed7a5dcd16caece6167421e6dae0bc880c': 'icon-support.png',
  'f9df7c9235a371770887c8adad7e4749d176e994231145f228183f50c5e94aa1': 'icon-info.png',
  'df8a901cbd20485a1254691142165a86a05c7dd5e30ba670e9f08b6d983bc12d': 'icon-home.png',
  '93ab04c1942a2f1d82ccca9f0f02d07cf5df7fefc71df32a3f6875f43f152518': 'icon-menu.png',
  '049fc2e752b0f978d984ff5e1450da6daa6f1378c7bf808cebee5dce88ed305d': 'icon-mail.png',
};

await rm(out, { recursive: true, force: true });
await cp(src, out, { recursive: true });
await mkdir(join(out, 'img'), { recursive: true });

const before = (await readFile(page)).length;
let html = await readFile(page, 'utf8');

const writes = new Map(); // sha -> [path, bytes], so identical images are written once
const urls = new Map();   // sha -> public url
let extracted = 0;
html = html.replaceAll(/data:image\/[a-z]+;base64,([A-Za-z0-9+/=]+)/g, (_m, b64) => {
  extracted++;
  const original = Buffer.from(b64, 'base64');
  const asset = assetFor[createHash('sha256').update(original).digest('hex')];
  const assetPath = asset && join(root, 'assets', 'images', asset);
  const bytes = assetPath && existsSync(assetPath) ? readFileSync(assetPath) : original;
  const sha = createHash('sha256').update(bytes).digest('hex');
  if (!urls.has(sha)) {
    const name = asset ? asset.replace(/\.[^.]+$/, '') : 'img';
    const file = `${name}.${sha.slice(0, 8)}.${sniff(bytes)}`;
    writes.set(sha, [join(out, 'img', file), bytes]);
    urls.set(sha, `/img/${file}`);
  }
  return urls.get(sha);
});

// The page is served at "/" via a rewrite, so its own relative references
// resolve against "/" and not against /rs/. "../appl/x" survives that by luck
// (browsers clamp ".." at the root) but "./bamboo/x" does not: it becomes
// /bamboo/x, and that is where three stylesheets and std_m_js.js went missing
// on the first deploy, taking the grid layout with them. Root-absolute
// references render the same at either URL.
html = html.replaceAll('"../appl/', '"/appl/').replaceAll("'../appl/", "'/appl/");
html = html.replaceAll('"./bamboo/', '"/rs/bamboo/').replaceAll("'./bamboo/", "'/rs/bamboo/");

// The favicon's declared type came from the capture and disagrees with its bytes.
html = html.replace('<link rel="icon" type="image/ico"', '<link rel="icon" type="image/png"');

// Two images the page asks for were never saved by the capture. home.png is
// one of the blobs that did get decoded, so it can simply be put back.
await mkdir(join(out, 'appl', 'img'), { recursive: true });
await cp(join(root, 'assets', 'images', 'icon-home.png'), join(out, 'appl', 'img', 'home.png'));

// submenu_icon.png is the bullet image on 29 <li>s and exists nowhere in the
// repo. A list-style-image that 404s falls back to `disc` — which is what the
// page already renders today — so ask for `disc` outright and lose 29 failed
// requests per load. Drop the real icon at assets/images/submenu-icon.png and
// the build serves that instead.
const bullet = join(root, 'assets', 'images', 'submenu-icon.png');
const bulletRef = /list-style: inside url\('[^']*submenu_icon\.png'\)/g;
let bullets = 0;
if (existsSync(bullet)) {
  await cp(bullet, join(out, 'appl', 'img', 'submenu_icon.png'));
} else {
  bullets = (html.match(bulletRef) ?? []).length;
  html = html.replace(bulletRef, 'list-style: inside disc');
}

await Promise.all([...writes.values()].map(([p, b]) => writeFile(p, b)));
await writeFile(page, html);

await writeFile(join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');

// Resolve every reference the way a browser at "/" would, and fail the build if
// one of them has nowhere to land. This is the check the first deploy needed.
const refs = new Set();
for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) refs.add(m[1]);
for (const m of html.matchAll(/url\('([^']+)'\)/g)) refs.add(m[1]);
const missing = [];
for (const ref of refs) {
  if (/^(https?:|data:|mailto:|#)/.test(ref)) continue;
  const path = decodeURIComponent(new URL(ref, 'https://deploy/').pathname);
  if (!existsSync(join(out, path))) missing.push(`${ref}  ->  ${path}`);
}
if (missing.length) {
  console.error('Unresolvable references when served at the deployed URL:');
  for (const m of missing) console.error('  ' + m);
  process.exit(1);
}

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log(`html   ${kb(before)} -> ${kb(Buffer.byteLength(html))}`);
console.log(`images ${extracted} references -> ${writes.size} unique files in dist/img/`);
console.log(`fixed  appl/img/home.png restored (9 broken references)`);
console.log(`checked ${refs.size} references, all resolve at "/"`);
console.log(bullets
  ? `fixed  submenu_icon.png absent; ${bullets} bullets fall back to disc`
  : `fixed  submenu_icon.png supplied from assets/images/submenu-icon.png`);
