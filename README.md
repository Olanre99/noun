# noun — saved capture of the NOUN student portal

An offline capture of the **National Open University of Nigeria** student portal
(`www.nouonline.nou.edu.ng`), taken with a browser "save all sources" tool. The
tool swept in browser-extension code alongside the actual page, and dumped every
inlined image as a base64 text blob; this folder separates those three things.

## Layout

```
noun/
├── README.md
├── build.mjs                 ← generates dist/ from site/ + assets/ for deploy
├── vercel.json               ← build, routing and cache headers
├── site/                     ← the captured website (paths preserved verbatim)
│   └── www.nouonline.nou.edu.ng/
│       ├── appl/
│       │   ├── js_file_1.js
│       │   └── styless.css
│       └── rs/
│           ├── welcome_student.html   ← entry point (~1 MB)
│           ├── ag-scripts.js
│           └── bamboo/
│               ├── floating_pprogress.css
│               ├── rs_1.css
│               ├── rs_side_menu.css
│               └── std_m_js.js
├── assets/
│   └── images/               ← images decoded out of the page's data: URIs
│       ├── MANIFEST.md        (name ↔ original blob, sizes)
│       ├── logo-noun.png, icon-*.png, badge-*.png, student-profile-photo.jpg
│       └── raw/               (the original base64 .txt blobs, untouched)
└── browser-artifacts/        ← NOT part of the site; extension code the capture caught
    ├── adblock-plus/          eyeo webext-ad-filtering-solution sources
    └── wasm/4886ec22.wat      WebAssembly text dump
```

## Notes

- **`site/` is unmodified.** Every file and relative path inside it is exactly as
  captured, so `rs/welcome_student.html` still resolves `../appl/styless.css`,
  `./bamboo/*.css` and `./bamboo/std_m_js.js` correctly. Open that file to view
  the page. Do not restructure inside `site/` — it will break those references.
- **Three known gaps in the capture** (pre-existing, not caused by this reorg):
  - The page requests `../appl/img/home.png` 9 times; the tool never saved it.
    That image is the one sitting in `assets/images/icon-home.png`, and
    `build.mjs` puts it back.
  - It also requests `../appl/img/submenu_icon.png` 29 times, as the bullet
    image on submenu `<li>`s. That one is nowhere in the repo. A
    `list-style-image` that 404s falls back to `disc`, which is what the page
    already renders, so `build.mjs` asks for `disc` outright rather than paying
    for 29 failed requests. Drop the real icon at
    `assets/images/submenu-icon.png` and the build will use it instead.
  - `rs/ag-scripts.js` (54 KB) is saved but never referenced by the HTML.
- **Extensions were corrected to match actual file contents.** Three images the
  capture declared as `image/jpg` were really PNG; four `.html` files under
  `browser-artifacts/adblock-plus/webpack/` were really JavaScript; the `wasm`
  dump was really WebAssembly text. `MANIFEST.md` records the image mapping.
- **`browser-artifacts/` can be deleted** with no effect on the site — it is
  ad-blocker code that happened to be running in the tab during capture.
- **Contains personal data — settle this before deploying.** This is a
  post-login page and it carries one named student's record in the clear: full
  name, matriculation number, student number, programme, level, study centre,
  eWallet balance and passport photo. The matric number is also in five hidden
  form inputs, so redacting only the visible block at
  `rs/welcome_student.html:1533-1570` (and its wide-screen twin at 2271-2308)
  would not be enough. Deploying publishes all of it at a public URL. The
  `noindex` header and `robots.txt` keep it out of search results but do
  nothing to make the URL private — Vercel's Deployment Protection is the
  control that actually does that.

## Deploying (Vercel)

`vercel.json` runs `node build.mjs` and serves `dist/`. Nothing under `site/` is
touched; every change happens on the way into `dist/`:

- **The 29 inlined `data:` images are written out** to `dist/img/` as
  content-addressed files (`icon-home.df8a901c.png`) and served `immutable` for
  a year. The page drops from 1.15 MB to 133 KB — **776 KB to 14 KB over the
  wire**, since base64 barely compresses and had to be re-sent on every load.
- **Extensions are sniffed from the bytes**, not taken from what the capture
  declared, so the PNGs it mislabelled `image/jpg` get the right
  `Content-Type`.
- **Both never-captured images are dealt with**, instead of 38 requests per
  load resolving to 404s (see Notes).
- **`/` rewrites to `/rs/welcome_student.html`**, giving the deployment a real
  entry point without moving the file out of its captured path.
- **Asset references are rewritten root-absolute.** Serving the page at `/`
  changes what its own relative references resolve to: `./bamboo/rs_1.css`
  becomes `/bamboo/rs_1.css` rather than `/rs/bamboo/rs_1.css`. That silently
  404s three stylesheets and `std_m_js.js` — the grid layout goes with them and
  the calendar collapses into a single stacked column. `../appl/` and
  `./bamboo/` are made absolute so the page renders the same at `/` and at its
  captured path.
- **The build fails if any reference cannot be resolved** from the deployed
  URL, which is what keeps the above from happening again.
- **`browser-artifacts/` and `assets/images/raw/` are excluded** from the
  upload via `.vercelignore`.

```sh
node build.mjs          # writes dist/
npx serve dist          # then open /rs/welcome_student.html
```

The `/` rewrite is Vercel-side, so it only works on a real deployment — locally,
open the full path. `dist/` is gitignored.
