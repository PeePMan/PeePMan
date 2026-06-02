# Immersive 3D Portfolio

A fully immersive, scroll-driven personal portfolio built with plain
**HTML / CSS / JavaScript** and **[Three.js](https://threejs.org/)** — no
build step, no framework, no bundler.

## Features

- **Scroll-driven 3D camera** — the WebGL scene reframes itself as you scroll
  through each section (hero → intro → work → about → contact).
- **Living geometry** — a central icosahedron is displaced every frame by
  noise, so it breathes and morphs in real time, with a wireframe overlay.
- **Particle starfield** with subtle drift and depth fog.
- **Pointer parallax** — the camera gently follows the cursor.
- **Cursor-follow card glows**, scroll-reveal text, a top progress rail, and a
  loading sequence.
- **Responsive** and respects `prefers-reduced-motion`.

## Run it locally

ES modules + import maps require the files to be served over HTTP (opening
`index.html` directly via `file://` will be blocked by the browser). Any static
server works:

```bash
cd website
python3 -m http.server 8000
# then open http://localhost:8000
```

or

```bash
npx serve website
```

## Structure

```
website/
├── index.html      # markup + import map (Three.js via CDN)
├── css/style.css   # all styling + animations
├── js/main.js      # Three.js scene, scroll logic, interactions
└── README.md
```

## Customizing

- **Content:** edit the sections in `index.html` (projects, about, contact).
- **Colors:** tweak the CSS variables at the top of `css/style.css`
  (`--accent`, `--accent-2`, `--bg`).
- **3D feel:** in `js/main.js`, adjust the `stops` array (camera framing per
  section), particle count (`PARTICLES`), or the displacement `amp`.

## Hosting

Because it's fully static, deploy the `website/` folder to GitHub Pages,
Netlify, Vercel, Cloudflare Pages, or any static host as-is.
