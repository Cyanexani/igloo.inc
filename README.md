# Igloo Inc. — standalone replica (original runtime, offline)

An offline copy of igloo.inc that runs the site's **own** runtime: the two production
ES modules captured by REA (`App3D-d68cb154.js` — the whole three.js r165 build,
GLSL shaders, post-processing, Svelte UI — and its entry `index-2e130bc1.js`),
plus every asset they load. Nothing in the scene is a redraw: the intro camera,
igloo materialise/wind/ground-glow shaders, LUT/bloom/chromatic aberration,
SDF data-texture text, the project cubes and detail scenes, audio, routing —
all of it is the original code, with only the small patches listed under Fidelity notes
(local fonts, `/igloo.inc` subpath base, GitHub links in the end section).

The runtime, shaders and assets in `assets/` are Igloo Inc.'s work, reproduced
unmodified for study and offline reference. This repo is not affiliated with
igloo.inc.

## Live

https://cyanexani.github.io/igloo.inc/ — GitHub Pages, branch `main`, root.
`tools/patch-pages.ps1` is what makes the subpath work: asset and worker URLs
go through the runtime's own `relativePath`/`absolutePath` (set to `igloo.inc`
when the page is under `/igloo.inc`), the history router gets `base: "/igloo.inc"`,
and `404.html` (a copy of `index.html`) resolves deep links. The same files still
work at the root locally. That script also replaces the end-section social links
(LinkedIn / X / Medium / igloo.inc handles) with a single GitHub link to this repo.

## Run

The original resolves its paths from the site root (`/assets/...`, worker URLs),
so serve **this folder itself** as the root, from the repo root:

```
node tools/static-server.mjs
# -> http://127.0.0.1:53111/
```

The static server has an SPA fallback, so the site's own routes work as deep links:

- `http://127.0.0.1:53111/portfolio/pudgy-penguins`
- `http://127.0.0.1:53111/portfolio/overpass`

Opening `index.html` via `file://` will not work (module scripts need HTTP).

## Files

| Path | What it is |
|---|---|
| `index.html` | Minimal shell: loads `assets/index-2e130bc1.js` from the root or from `/igloo.inc/`; the entry creates `#app`, injects the site CSS and ASCII loader, mounts `App3D` |
| `404.html` | Copy of `index.html` so GitHub Pages resolves deep links like `/igloo.inc/portfolio/overpass` (Pages answers 404, the router still opens the project) |
| `assets/App3D-d68cb154.js` | Original runtime with the subpath/link patches from `tools/patch-pages.ps1` |
| `assets/index-2e130bc1.js` | Original entry; only the two `IBMPlexMono-*` @font-face URLs point at `/assets/fonts/` instead of `https://www.igloo.inc/` |
| `assets/` | Site assets in the site's own layout: Draco meshes, KTX2/EXR textures, volume textures, MSDF font JSON + data texture, OGG audio, workers, draco/basis decoders |
| `assets/fonts/IBMPlexMono-{Medium,Regular}.woff2` | DOM fonts for the patched @font-face, from the vendored latin subsets |
| `procedural.html` + `app.js` + `vendor/` | The earlier hand-written rebuild, kept as a fallback (three.js r165 vendored) — not used by `index.html` |

## Tools

- `tools/static-server.mjs [port] [root]` — static server with SPA fallback
- `tools/fetch-igloo-assets.ps1` — re-downloads the assets from igloo.inc (skips ones already on disk)

## Fidelity notes

- Original GLSL, post-processing, SDF text, sound toggle, scroll timeline, cube
  gallery, project detail scenes and history routing are the real code.
- Patched: font-face URLs (offline); asset/worker/router base for the `/igloo.inc`
  subpath; and the end-section links (IG/X/LinkedIn/Medium) replaced by a single
  GitHub link. External links inside the project panels are the original ones.
- The original HTML document head (title/meta/favicon) was not part of the REA
  capture, so `index.html` is a minimal shell with the same background colour.
