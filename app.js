/* Igloo Inc. — standalone replica
 * Scene built from the site's own runtime assets (draco meshes + KTX2 lightmaps,
 * fetched into ./assets), with this project's own three.js renderer, DOM overlay,
 * scroll timeline and audio wiring.
 */
import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';

/* ------------------------------------------------------------------ config */

const COLORS = {
  bg: '#A0A5B1',
  sky1: '#d1d6e3',
  sky2: '#afb6c7',
  skyIntro: '#b3bac9',
  outline: '#a7b2d6',
  title: '#3C3C54',
  projTitle: '#c6cfdd',
  projText: '#aeb7c4',
};

const PROJECTS = [
  {
    key: 'pudgy',
    slug: 'pudgy-penguins',
    obj: 'cube3',
    inner: 'pudgy',
    innerTex: 'pudgy_color.ktx2',
    title: 'PORTFOLIO_CO_01 Pudgy Penguins',
    date: '01/02/2020',
    temp: '0°C',
    summary: [
      'Pudgy Penguins, a creative venture founded in 2021, quickly gained attention for its unique IP and engaging community. In 2022, the company was acquired by Igloo Inc., a strategic move aimed at expanding its reach and capabilities. The acquisition by Igloo Inc. was part of a broader vision to transform and reposition Pudgy Penguins as a next-generation entertainment company and the face of Web3 worldwide.',
      'We believe in a future where intellectual property, digital collectibles, and communities are born and thrive on the blockchain. Since our acquisition, Pudgy Penguins has leveraged its onchain origins to create a new model for consumer brands, shifting from a brand-and-consumer approach to a brand-and-participant model. Our business strategy focuses on expanding a vast range of content mediums, products, and experiences, driving people onchain into the new era of the internet. By harnessing the power of our vibrant community and the rich and whimsical universe of Pudgy Penguins, we\u2019re revolutionizing the way IP is created and experienced.',
    ],
    discover: [
      ['X', 'https://x.com/pudgypenguins'],
      ['IG', 'https://instagram.com/pudgypenguins'],
      ['LI', 'https://www.linkedin.com/company/pudgy-penguins'],
      ['TK', 'https://www.tiktok.com/@pudgypenguins'],
    ],
    visit: [['website', 'https://www.pudgypenguins.com']],
  },
  {
    key: 'overpass',
    slug: 'overpass',
    obj: 'cube1',
    inner: 'overpass_logo',
    innerTex: 'overpass_logo_color.ktx2',
    title: 'PORTFOLIO_CO_02 Overpass',
    date: '06/01/2023',
    temp: '-3°C',
    summary: [
      'OverpassIP was established as a solution to a significant licensing challenge faced by Pudgy Penguins, marking its inception with a crucial breakthrough in NFT licensing. The company empowers NFT holders by allowing them to submit their digital assets for potential licensing opportunities, offering a platform where collections can significantly amplify their growth and engagement. By participating in OverpassIP, collections open up a realm of possibilities for their brands, bringing their holders along for the ride through expansive licensing avenues.',
      'Moreover, brands seeking to enhance their initiatives can access a curated pool of NFTs on OverpassIP, selecting the intellectual property that best aligns with their strategic goals. This innovative approach not only facilitates dynamic partnerships between NFT creators and brands but also pioneers new frontiers in the utilization of digital assets within the broader market.',
    ],
    discover: [['X', 'https://twitter.com/OverpassIP']],
    visit: [['website', 'https://www.overpassip.com']],
  },
];

/* ------------------------------------------------------------------ utils */

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const GALLERY = { z: 58, spacing: 5.75, camZ: 72.5, baseY: 92 };
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutPow2 = (t) => 1 - (1 - t) * (1 - t);
const easeInOutPow1 = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* ------------------------------------------------------------------ dom */

const $ = (s) => document.querySelector(s);
const canvas = $('#scene');
const loaderEl = $('#loader');
const loaderText = loaderEl.querySelector('.ascii');
const ui = $('#ui');
const markersSvg = $('#markers');
const cueEl = $('#cue');
const panelEl = $('#panel');
const panelBody = $('#panel-body');
const soundBtn = $('#sound');

function setLoaderAscii(step) {
  const enter = ['-', '-', '-', '-', '-', '=', '=', '=', '+', '+'];
  let s = '';
  for (let i = 0; i < 10; i++) {
    const n = step - (9 - i);
    s += n < 0 ? '-' : enter[Math.floor(n / 1.9) % enter.length];
  }
  loaderText.textContent = s;
}
let loaderStep = 0;
const loaderTimer = setInterval(() => { loaderStep++; setLoaderAscii(loaderStep); }, 95);
setLoaderAscii(0);

/* ---------------------------------------------------------------- renderer */

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 2000);

const size = { w: 1, h: 1, aspect: 1 };

/* -------------------------------------------------------------- sky dome */

const skyUniforms = {
  uColor1: { value: new THREE.Color(COLORS.sky1) },
  uColor2: { value: new THREE.Color(COLORS.sky2) },
  uIntroColor: { value: new THREE.Color(COLORS.skyIntro) },
  uProgress: { value: 0 },
  resolution: { value: new THREE.Vector2(1, 1) },
};
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(800, 12, 12),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: skyUniforms,
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vPos;
      void main() {
        vUv = uv; vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor1; uniform vec3 uColor2; uniform vec3 uIntroColor;
      uniform float uProgress; uniform vec2 resolution;
      void main() {
        vec2 screenUv = gl_FragCoord.xy / resolution;
        float grad = (screenUv.x + screenUv.y) * 0.5;
        grad = pow(grad, 2.0);
        vec3 color = mix(uColor2, uColor1, grad);
        color = mix(uIntroColor, color, uProgress);
        gl_FragColor = vec4(color, 1.0);
      }`,
  })
);
sky.frustumCulled = false;
sky.renderOrder = -99;
sky.matrixAutoUpdate = false;
sky.scale.x = -1;
sky.rotation.x = (16 * Math.PI) / 180;
sky.rotation.z = (-16 * Math.PI) / 180;
sky.updateMatrixWorld(true);
scene.add(sky);

/* --------------------------------------------------------------- assets */

const ASSET_BASE = './assets/';
const manager = new THREE.LoadingManager();
const draco = new DRACOLoader().setDecoderPath(ASSET_BASE + 'libs/draco/');
const ktx2 = new KTX2Loader().setTranscoderPath(ASSET_BASE + 'libs/basis/').detectSupport(renderer);

const geoCache = new Map();
function geo(name) {
  if (!geoCache.has(name)) geoCache.set(name, draco.loadAsync(ASSET_BASE + 'geometries/' + name));
  return geoCache.get(name);
}
const texCache = new Map();
function tex(name, srgb = true) {
  if (!texCache.has(name)) {
    texCache.set(name, ktx2.loadAsync(ASSET_BASE + 'images/' + name).then((t) => {
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }));
  }
  return texCache.get(name);
}

/* the world: built from the real meshes + baked lightmaps */
const WORLD = {
  ready: false,
  igloo: null, iglooMat: null,
  outline: null, outlineMat: null,
  cage: null, cageMat: null,
  ground: null, groundMat: null,
  snowMat: null,
};

async function buildWorld() {
  // environment for the glass cubes (the site's own EXR studio map)
  try {
    const exr = await new EXRLoader().loadAsync(ASSET_BASE + 'images/cubes_env.exr');
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromEquirectangular(exr).texture;
    scene.environment = env;
    WORLD.env = env;
    pmrem.dispose();
  } catch (e) { console.warn('env failed', e); }

  const [iglooGeo, groundGeo, mountainGeo, outlineGeo, cageGeo] = await Promise.all([
    geo('igloo.drc'), geo('ground.drc'), geo('mountain.drc'), geo('igloo/igloo_outline.drc'), geo('igloo/igloo_cage.drc'),
  ]);

  // ground
  WORLD.groundMat = new THREE.MeshBasicMaterial({ map: await tex('igloo/ground_color.ktx2') });
  const ground = new THREE.Mesh(groundGeo, WORLD.groundMat);
  ground.name = 'ground';
  ground.renderOrder = 0;
  scene.add(ground);
  WORLD.ground = ground;

  // mountains: five instances with the site's transforms
  const mountainMat = new THREE.MeshBasicMaterial({ map: await tex('igloo/mountain_color.ktx2') });
  const deg = Math.PI / 180;
  const MOUNTAINS = [
    { p: [59.53, -1, -11.84], s: [4, 3.14, 4], r: [4.1 * deg, -42.8 * deg, 5 * deg] },
    { p: [1, -2.21, -23], s: [2, 2, 2], r: [3.5 * deg, 30 * deg, 0] },
    { p: [75, 0, -90], s: [8, 8, 8], r: [3.2 * deg, -16.7 * deg, -2.6 * deg] },
    { p: [250, 11.33, -133], s: [10, 10, 10], r: [13.2 * deg, 20 * deg, 5 * deg] },
    { p: [-25.22, -1.59, -53.05], s: [2.5, 2.5, 2.5], r: [3.5 * deg, 25 * deg, 0] },
  ];
  MOUNTAINS.forEach((m, i) => {
    const mesh = new THREE.Mesh(mountainGeo, mountainMat);
    mesh.position.set(...m.p);
    mesh.scale.set(...m.s);
    mesh.rotation.set(...m.r);
    mesh.name = 'mountain' + (i + 1);
    mesh.renderOrder = 1;
    scene.add(mesh);
  });

  // igloo (draco mesh, baked colour map) — materialised during the intro
  WORLD.iglooMat = new THREE.MeshBasicMaterial({ map: await tex('igloo/igloo_color.ktx2'), transparent: true, opacity: 0 });
  const igloo = new THREE.Mesh(iglooGeo, WORLD.iglooMat);
  igloo.name = 'igloo';
  igloo.renderOrder = 2;
  scene.add(igloo);
  WORLD.igloo = igloo;

  // ghost cage seen during the intro
  WORLD.cageMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(COLORS.outline), transparent: true, opacity: 0, wireframe: true,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false,
  });
  const cage = new THREE.Mesh(cageGeo, WORLD.cageMat);
  cage.name = 'igloo_cage';
  cage.renderOrder = 998;
  scene.add(cage);
  WORLD.cage = cage;

  // glowing outline drawn over the igloo, visible on the way in (scroll 0..0.35)
  WORLD.outlineMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(COLORS.outline), transparent: true, opacity: 0.3,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false,
  });
  const outline = new THREE.LineSegments(outlineGeo, WORLD.outlineMat);
  outline.name = 'igloo_outline';
  outline.frustumCulled = false;
  outline.renderOrder = 999;
  scene.add(outline);
  WORLD.outline = outline;

  WORLD.ready = true;
}

/* ---------------------------------------------------------- snow particles */

const SNOW = { count: 1400, points: null, pos: null, seed: [] };
{
  const N = SNOW.count;
  const arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    arr[i * 3] = (Math.random() - 0.5) * 52;
    arr[i * 3 + 1] = Math.random() * 17 - 0.5;
    arr[i * 3 + 2] = (Math.random() - 0.5) * 52;
    SNOW.seed.push({ fall: 0.35 + Math.random() * 0.85, sway: 0.2 + Math.random() * 0.6, phase: Math.random() * 100, x0: arr[i * 3] });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const c = cv.getContext('2d');
  const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gr; c.fillRect(0, 0, 32, 32);
  const mat = new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(cv), size: 0.09, sizeAttenuation: true, transparent: true,
    depthWrite: false, opacity: 0, color: 0xffffff, alphaTest: 0.02, fog: false,
  });
  SNOW.points = new THREE.Points(g, mat);
  SNOW.pos = arr;
  SNOW.points.frustumCulled = false;
  scene.add(SNOW.points);
  WORLD.snowMat = mat;
}

/* ---------------------------------------------------------- project cubes */

const cubes = [];
async function buildCubes() {
  const env = WORLD.env || null;
  for (const def of PROJECTS) {
    try {
      const [g, innerG, rough, normal, innerTex] = await Promise.all([
        geo(`cubes/${def.obj}.drc`), geo(`${def.inner}.drc`),
        tex(`cubes/${def.obj}_roughness.ktx2`, false), tex(`cubes/${def.obj}_normal.ktx2`, false),
        tex(`cubes/${def.innerTex}`),
      ]);
      g.computeBoundingBox();
      const bb = g.boundingBox;
      const bbSize = new THREE.Vector3(); bb.getSize(bbSize);
      const bbCenter = new THREE.Vector3(); bb.getCenter(bbCenter);
      const s = 1; // native mesh scale — the site's own transforms place these at world size
      // recentre so the cube spins around its middle
      g.translate(-bbCenter.x, -bbCenter.y, -bbCenter.z);
      if (g.attributes.normal === undefined) g.computeVertexNormals();

      innerG.computeBoundingBox();
      const ib = innerG.boundingBox;
      const iSize = new THREE.Vector3(); ib.getSize(iSize);
      const iCenter = new THREE.Vector3(); ib.getCenter(iCenter);
      innerG.translate(-iCenter.x, -iCenter.y, -iCenter.z);
      // emblem sized to sit inside the glass, filling about 80% of its tightest axis
      const is = 0.8 * Math.min(bbSize.x / iSize.x, bbSize.y / iSize.y, bbSize.z / iSize.z);

      const grp = new THREE.Group();
      // frosted-glass cube: transmission lets the opaque emblem inside show through
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#f2f6fb'), roughness: 0.55, metalness: 0.0,
        roughnessMap: rough, normalMap: normal,
        transmission: 0.96, thickness: 0.55, ior: 1.45,
        envMap: env, envMapIntensity: 1.0, transparent: false,
      });
      const body = new THREE.Mesh(g, bodyMat);
      body.userData.baseScale = s;
      body.scale.setScalar(s);
      grp.add(body);

      const innerMat = new THREE.MeshBasicMaterial({ map: innerTex });
      const inner = new THREE.Mesh(innerG, innerMat);
      inner.scale.setScalar(is);
      body.add(inner);
      inner.userData.baseOpacity = 1;

      grp.visible = false;
      grp.position.set(0, GALLERY.baseY - GALLERY.spacing * (PROJECTS.indexOf(def) + 1), GALLERY.z);
      scene.add(grp);
      cubes.push({ def, group: grp, body, inner, hovered: false });
    } catch (e) {
      console.warn('cube failed', def.key, e);
    }
  }
}

/* --------------------------------------------------------------- markers */

const MARKER_DEFS = [
  { p: [-1.5, 1.15, 1.8], n: '30' },
  { p: [-0.35, 2.45, 1.6], n: '47' },
  { p: [0.9, 1.05, 2.1], n: '23' },
  { p: [1.85, 1.55, 1.3], n: '42' },
  { p: [1.95, 2.35, 0.45], n: '55' },
];
const MARKER_LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [1, 4]];
const markers = [];
const linkEls = [];
const SVGNS = 'http://www.w3.org/2000/svg';
{
  for (const [a, b] of MARKER_LINKS) {
    const l = document.createElementNS(SVGNS, 'line');
    l.setAttribute('class', 'link');
    markersSvg.appendChild(l);
    linkEls.push({ a, b, el: l });
  }
  MARKER_DEFS.forEach((m, i) => {
    const g = document.createElementNS(SVGNS, 'g');
    const l1 = document.createElementNS(SVGNS, 'line');
    const l2 = document.createElementNS(SVGNS, 'line');
    const tx = document.createElementNS(SVGNS, 'text');
    tx.textContent = m.n;
    tx.setAttribute('dx', '1.1em');
    tx.setAttribute('dy', '0.35em');
    g.append(l1, l2, tx);
    markersSvg.appendChild(g);
    markers.push({ vec: new THREE.Vector3(...m.p), g, l1, l2, tx, next: 1.5 + i * 0.7, node: i });
  });
}

/* ------------------------------------------------------------------ audio */

let audio = null;
let audioOn = false;
const audioBuffers = new Map();

async function loadSound(ctx, name) {
  if (!audioBuffers.has(name)) {
    audioBuffers.set(name, fetch(ASSET_BASE + 'audio/' + name)
      .then((r) => r.arrayBuffer())
      .then((ab) => ctx.decodeAudioData(ab)));
  }
  return audioBuffers.get(name);
}

async function initAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  const loops = {};
  const startLoop = async (name, gainValue, destGain) => {
    try {
      const buf = await loadSound(ctx, name);
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const g = ctx.createGain(); g.gain.value = 1;
      src.connect(g).connect(destGain); src.start();
      loops[name] = g;
    } catch (e) { console.warn('sound failed', name, e); }
  };
  await startLoop('wind.ogg', 1, master);
  await startLoop('igloo.ogg', 1, master);
  if (loops['wind.ogg']) loops['wind.ogg'].gain.value = 0.4;
  if (loops['igloo.ogg']) loops['igloo.ogg'].gain.value = 0.25;
  const oneShot = async (name, vol = 0.5) => {
    try {
      const buf = await loadSound(ctx, name);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const g = ctx.createGain(); g.gain.value = vol;
      src.connect(g).connect(ctx.destination); src.start();
    } catch (e) { /* ignore */ }
  };
  return { ctx, master, loops, oneShot };
}

function setSound(on) {
  if (on && !audio) audio = initAudio();
  audioOn = on;
  soundBtn.classList.toggle('on', on);
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.querySelector('span').textContent = on ? 'Sound: On' : 'Sound: Off';
  trigScramble(soundBtn.querySelector('span'), 520);
  if (!audio) return;
  audio.then((a) => {
    if (!a) return;
    a.ctx.resume();
    const t = a.ctx.currentTime;
    a.master.gain.cancelScheduledValues(t);
    a.master.gain.setTargetAtTime(on ? 0.5 : 0, t, 0.18);
    if (on) a.oneShot('ui-short.ogg', 0.35);
  });
}
soundBtn.addEventListener('click', () => setSound(!audioOn));

/* ---------------------------------------------------------------- scramble */

const POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/\\|<>{}[]=+-_~^?!*#%@&';
const scrambleEls = [...document.querySelectorAll('[data-scramble]')];
function trigScramble(el, dur = 900) {
  if (!el || el._busy) return;
  const node = el.firstChild;
  if (!node || node.nodeType !== 3) return;
  if (el._orig === undefined) el._orig = node.nodeValue;
  const orig = el._orig;
  const chars = [...orig];
  const t0 = performance.now();
  el._busy = true;
  const step = (now) => {
    const k = clamp((now - t0) / dur);
    let out = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === '\n' || ch === ' ' || ch === '\u00a0') { out += ch; continue; }
      const revealAt = (i / Math.max(1, chars.length - 1)) * 0.78;
      out += k > revealAt + 0.2 ? ch : POOL[(Math.random() * POOL.length) | 0];
    }
    node.nodeValue = out;
    if (k < 1) requestAnimationFrame(step);
    else { node.nodeValue = orig; el._busy = false; }
  };
  requestAnimationFrame(step);
}
let nextScramble = 2.2;
function scrambleTick(t, dt) {
  if (!ui.classList.contains('show')) return;
  nextScramble -= dt;
  if (nextScramble <= 0) {
    nextScramble = 2.2 + Math.random() * 2.6;
    const candidates = scrambleEls.filter((e) => !e._busy && !e.closest('#panel'));
    if (candidates.length) trigScramble(candidates[(Math.random() * candidates.length) | 0], 700 + Math.random() * 700);
  }
}

/* ------------------------------------------------------------------ panel */

let panelOpen = false;
let activeCube = null;
function openPanel(cube) {
  const p = cube.def;
  panelBody.textContent = '';
  const h1 = document.createElement('h1'); h1.textContent = p.title;
  const meta = document.createElement('div'); meta.className = 'meta';
  for (const [k, v] of [['DATE', p.date], ['TEMP', p.temp]]) {
    const s = document.createElement('span'); const b = document.createElement('b'); b.textContent = k + ' '; s.append(b, document.createTextNode(v)); meta.appendChild(s);
  }
  panelBody.append(h1, meta);
  const h3 = document.createElement('h3'); h3.textContent = '////// Summary'; panelBody.appendChild(h3);
  for (const para of p.summary) { const el = document.createElement('p'); el.className = 'body'; el.textContent = para; panelBody.appendChild(el); }
  const mk = (title, list) => {
    const t = document.createElement('h3'); t.textContent = title; panelBody.appendChild(t);
    const wrap = document.createElement('div'); wrap.className = 'tags';
    for (const [name, href] of list) {
      const a = document.createElement('a'); a.textContent = name; a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      wrap.appendChild(a);
    }
    panelBody.appendChild(wrap);
  };
  mk('/// Discover', p.discover);
  mk('/// Visit', p.visit);

  panelEl.hidden = false;
  requestAnimationFrame(() => { panelEl.classList.add('open'); });
  panelOpen = true;
  activeCube = cube;
  panelBody.scrollTop = 0;
  document.body.style.cursor = '';
  cueEl.classList.remove('show');
  trigScramble(h1, 700);
  try { history.pushState({ project: p.key }, '', '#portfolio/' + p.slug); } catch (e) { /* file:// */ }
}
function closePanel() {
  if (!panelOpen) return;
  panelOpen = false;
  activeCube = null;
  panelEl.classList.remove('open');
  setTimeout(() => { if (!panelOpen) panelEl.hidden = true; }, 750);
  try { history.pushState({}, '', location.pathname + location.search); } catch (e) { /* file:// */ }
}
$('#panel-close').addEventListener('click', closePanel);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

/* --------------------------------------------------------------- controls */

const S_LANDING = 0.495;
const S_MIN = 0.02, S_MAX = 2;
let targetP = S_LANDING, progress = S_LANDING;
let introDone = false, canScroll = false;

// deep link: ?p=<scroll 0..2> starts at a given point of the scroll journey
{
  const qp = new URLSearchParams(location.search).get('p');
  if (qp !== null && isFinite(parseFloat(qp))) { targetP = progress = clamp(parseFloat(qp), S_MIN, S_MAX); }
  window.__igloo = { setProgress: (p) => { targetP = progress = clamp(p, S_MIN, S_MAX); } };
}
const pointer = new THREE.Vector2(0, 0);
const pointerTarget = new THREE.Vector2(0, 0);
const scrollBy = (d) => { targetP = clamp(targetP + d, S_MIN, S_MAX); };

window.addEventListener('wheel', (e) => {
  if (!canScroll || panelOpen) return;
  scrollBy(e.deltaY * 0.00055);
}, { passive: true });

let touchY = null;
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') touchY = e.clientY; });
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  pointerTarget.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
  if (touchY !== null && canScroll && !panelOpen) {
    scrollBy((touchY - e.clientY) * 0.0022);
    touchY = e.clientY;
  }
});
const endTouch = () => { touchY = null; };
canvas.addEventListener('pointerup', endTouch);
canvas.addEventListener('pointercancel', endTouch);
canvas.addEventListener('pointerleave', () => { pointerTarget.set(0, 0); });

window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && hoverCube && !panelOpen) { openPanel(hoverCube); return; }
  if (!canScroll || panelOpen) return;
  if (e.key === 'ArrowDown') scrollBy(0.04);
  else if (e.key === 'ArrowUp') scrollBy(-0.04);
  else if (e.key === 'PageDown' || e.key === ' ') scrollBy(0.16);
  else if (e.key === 'PageUp') scrollBy(-0.16);
  else if (e.key === 'Home') targetP = S_LANDING;
  else if (e.key === 'End') targetP = S_MAX;
});

const raycaster = new THREE.Raycaster();
let hoverCube = null;
function pickCube() {
  if (panelOpen || !canScroll) return null;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(cubes.filter((c) => c.group.visible).map((c) => c.body), false);
  if (!hits.length) return null;
  const hit = hits[0].object;
  return cubes.find((c) => c.body === hit) || null;
}
canvas.addEventListener('click', () => {
  if (hoverCube) {
    if (audio) audio.then((a) => a && a.oneShot('click-project.ogg', 0.5));
    openPanel(hoverCube);
  }
});

/* ----------------------------------------------------------- camera & loop */

const introPos = new THREE.Vector3(-14, 21, 14);
const introTarget = new THREE.Vector3(0, 0.5, 0);
const TL_DURATION = 21;
function timelinePose(p, pos, tgt) {
  const time = clamp(p) * TL_DURATION;
  const e1 = easeOutPow2(clamp(time / 14));
  pos.set(-13.25, lerp(11.5, 2.5, e1), 13.25);
  tgt.set(0, lerp(15, 1, e1), 0);
  const e2 = easeInOutPow1(clamp((time - 7) / 14));
  pos.x = lerp(-13.25, -15.25, e2);
  pos.z = lerp(13.25, 23.25, e2);
}
function galleryPose(pB, pos, tgt) {
  // pB 0..1 pans from the first cube (Pudgy) down to the second (Overpass)
  const ty = lerp(GALLERY.baseY - GALLERY.spacing, GALLERY.baseY - GALLERY.spacing * 2, clamp(pB));
  pos.set(0.55, ty + 1.55, GALLERY.camZ);
  tgt.set(0, ty, GALLERY.z);
}

const tlPos = new THREE.Vector3();
const tlTarget = new THREE.Vector3();
const gPos = new THREE.Vector3();
const gTarget = new THREE.Vector3();
const scenePos = new THREE.Vector3();
const sceneTarget = new THREE.Vector3();
const basePos = new THREE.Vector3();
const baseTarget = new THREE.Vector3();
const lookAt = new THREE.Vector3();
const proj = new THREE.Vector3();
const _v = new THREE.Vector3();

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  size.w = w; size.h = h; size.aspect = w / h;
  renderer.setSize(w, h, false);
  skyUniforms.resolution.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
  camera.aspect = size.aspect;
  camera.zoom = Math.min(1, size.aspect * 1.25);
  camera.updateProjectionMatrix();
  markersSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
let t = 0;
let introWeight = 0;
let uiShown = false;
let booted = false;

function showUi() {
  if (uiShown) return;
  uiShown = true;
  ui.classList.add('show');
  const delays = { brand: 0, manifestoH: 0.15, manifestoP: 0.32, hintP: 0.5, sound: 0.68 };
  const brand = ui.querySelector('.brand');
  const mh = ui.querySelector('.manifesto h2');
  const mp = ui.querySelector('.manifesto p');
  const hp = ui.querySelector('.hint p');
  brand.style.transitionDelay = delays.brand + 's';
  mh.style.transitionDelay = delays.manifestoH + 's';
  mp.style.transitionDelay = delays.manifestoP + 's';
  hp.style.transitionDelay = delays.hintP + 's';
  soundBtn.style.transitionDelay = delays.sound + 's';
  setTimeout(() => {
    markersSvg.classList.add('show');
    canScroll = true;
    trigScramble(mp, 1100);
    trigScramble(brand.querySelector('.gap'), 900);
  }, 1200);
}

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;

  if (!booted && t > 0.9) {
    booted = true;
    loaderEl.classList.add('gone');
    clearInterval(loaderTimer);
    setTimeout(() => { loaderEl.style.display = 'none'; }, 900);
  }
  if (booted && t > 1.1) introDone = true;

  if (canScroll && !panelOpen) progress += (targetP - progress) * (1 - Math.exp(-dt * 6));
  pointer.lerp(pointerTarget, 1 - Math.exp(-dt * 4));

  // --- intro choreography (cage ghost -> igloo materialises -> outline fades)
  if (WORLD.ready) {
    const reveal = smoothstep(1.3, 4.6, t);
    WORLD.iglooMat.opacity = reveal;
    WORLD.igloo.visible = reveal > 0.001;
    const cin = clamp(t / 0.25);
    const cout = clamp((t - 1.6) / 2.4);
    WORLD.cageMat.opacity = cin * 0.5 * (1 - cout);
    WORLD.cage.visible = WORLD.cageMat.opacity > 0.002;
    // outline: fading as you scroll into the igloo
    const oa = clamp(1 - progress / 0.34);
    WORLD.outlineMat.opacity = 0.55 * oa * smoothstep(0.2, 1.2, t);
    WORLD.outline.visible = WORLD.outlineMat.opacity > 0.002;
  }
  skyUniforms.uProgress.value = clamp((t - 1.4) / 3.0);
  SNOW.points.material.opacity = clamp((t - 2.0) / 4.0) * 0.9;

  // --- camera
  introWeight = easeInOutCubic(clamp((t - 2.0) / 5.5));
  timelinePose(progress, tlPos, tlTarget);
  galleryPose(clamp(progress - 1), gPos, gTarget);
  const galMix = smoothstep(0.86, 1.0, progress);
  scenePos.lerpVectors(tlPos, gPos, galMix);
  sceneTarget.lerpVectors(tlTarget, gTarget, galMix);
  basePos.lerpVectors(introPos, scenePos, introWeight);
  baseTarget.lerpVectors(introTarget, sceneTarget, introWeight);
  camera.basePosition = basePos;
  camera.baseTarget = baseTarget;

  const shake = 0.01;
  lookAt.copy(baseTarget).add(_v.set(pointer.x * 0.35, pointer.y * 0.22, 0));
  camera.position.set(
    basePos.x + pointer.x * 0.07 + Math.sin(t * 0.9) * shake,
    basePos.y + pointer.y * 0.025 + Math.sin(t * 1.3 + 1.7) * shake,
    basePos.z + Math.cos(t * 0.7) * shake
  );
  camera.lookAt(lookAt);

  if (t >= 4.5) showUi();

  for (const m of markers) {
    m.next -= dt;
    if (m.next <= 0) {
      m.next = 2.2 + Math.random() * 2.4;
      m.tx.textContent = String(10 + Math.floor(Math.random() * 90));
    }
  }
  updateMarkers();

  // --- snow drift
  {
    const p = SNOW.pos;
    for (let i = 0; i < SNOW.count; i++) {
      const s = SNOW.seed[i];
      let y = p[i * 3 + 1] - s.fall * dt;
      if (y < -0.6) y += 17.5;
      p[i * 3 + 1] = y;
      p[i * 3] = s.x0 + Math.sin(t * s.sway + s.phase) * 0.55 + pointer.x * -0.3;
    }
    SNOW.points.geometry.attributes.position.needsUpdate = true;
    SNOW.points.position.set(camera.position.x * 0.5, camera.position.y - 6, camera.position.z - 17);
  }

  // --- project gallery
  hoverCube = pickCube();
  if (hoverCube) document.body.style.cursor = 'pointer';
  else if (!panelOpen) document.body.style.cursor = '';
  const galK = smoothstep(0.9, 1.04, progress);
  cubes.forEach((c, i) => {
    c.group.visible = galK > 0.01;
    if (!c.group.visible) return;
    const baseY = GALLERY.baseY - GALLERY.spacing * (i + 1);
    c.group.position.set(0, baseY + Math.sin(t * 0.8 + i * 2.1) * 0.05, GALLERY.z);
    c.group.rotation.set(0.05, Math.sin(t * 0.33 + i * 1.7) * 0.12, 0.03);
    const hov = hoverCube === c && !panelOpen;
    c.hovered = hov;
    const targetScale = galK * (hov ? 1.14 : 1.0) * c.body.userData.baseScale;
    c.body.scale.setScalar(lerp(c.body.scale.x, targetScale, 1 - Math.exp(-dt * 9)));
    c.inner.material.opacity = hov ? 1 : 0.85;
  });
  ui.classList.toggle('dim', progress > 1.06 || panelOpen);

  if (hoverCube && !panelOpen) {
    proj.copy(hoverCube.group.position).add(_v.set(0, -0.95, 0)).project(camera);
    cueEl.style.left = ((proj.x * 0.5 + 0.5) * size.w).toFixed(1) + 'px';
    cueEl.style.top = ((-proj.y * 0.5 + 0.5) * size.h).toFixed(1) + 'px';
    cueEl.classList.add('show');
  } else {
    cueEl.classList.remove('show');
  }

  if (audio && audioOn) {
    const wv = lerp(0.12, 0.5, clamp(progress * 1.6)) * lerp(1, 0.35, clamp((progress - 0.7) / 0.3));
    audio.then((a) => { if (a && a.loops['wind.ogg']) a.loops['wind.ogg'].gain.setTargetAtTime(wv, a.ctx.currentTime, 0.4); });
  }

  scrambleTick(t, dt);
  renderer.render(scene, camera);
}

function updateMarkers() {
  const mv = markersSvg.classList.contains('show')
    ? smoothstep(0.08, 0.2, progress) * (1 - smoothstep(0.78, 0.9, progress))
    : 0;
  markersSvg.style.opacity = mv.toFixed(3);
  if (mv < 0.01) return;
  const w = size.w, h = size.h;
  const pts = [];
  for (const m of markers) {
    proj.copy(m.vec).project(camera);
    const x = (proj.x * 0.5 + 0.5) * w;
    const y = (-proj.y * 0.5 + 0.5) * h;
    const behind = proj.z > 1;
    pts.push({ x, y, behind });
    const s = 5;
    m.l1.setAttribute('x1', x - s); m.l1.setAttribute('y1', y);
    m.l1.setAttribute('x2', x + s); m.l1.setAttribute('y2', y);
    m.l2.setAttribute('x1', x); m.l2.setAttribute('y1', y - s);
    m.l2.setAttribute('x2', x); m.l2.setAttribute('y2', y + s);
    m.tx.setAttribute('x', x); m.tx.setAttribute('y', y);
    m.g.style.opacity = behind ? '0' : '1';
  }
  for (const l of linkEls) {
    const a = pts[l.a], b = pts[l.b];
    l.el.setAttribute('x1', a.x); l.el.setAttribute('y1', a.y);
    l.el.setAttribute('x2', b.x); l.el.setAttribute('y2', b.y);
    l.el.style.opacity = a.behind || b.behind ? '0' : '';
  }
}

/* ---------------------------------------------------------------- boot */

(async () => {
  frame(); // start the loop right away (loader ASCII keeps moving)
  try {
    await buildWorld();
    await buildCubes();
  } catch (e) {
    console.error('asset load failed', e);
  }
  WORLD.ready = true;
})();

// deep link: #portfolio/<slug> opens that project (mirrors the site's /portfolio/<slug> route)
function projectFromHash() {
  const m = /^#portfolio\/([\w-]+)/.exec(location.hash);
  if (!m) return null;
  return cubes.find((c) => c.def.slug === m[1]) || null;
}
function openFromHash() {
  const c = projectFromHash();
  if (!c || panelOpen) return;
  targetP = progress = clamp(1 + Math.max(0, cubes.indexOf(c)), 1, S_MAX);
  openPanel(c);
}
function syncHash() {
  const c = projectFromHash();
  if (c && !panelOpen) openFromHash();
  else if (!c && panelOpen) closePanel();
}
window.addEventListener('hashchange', syncHash);
window.addEventListener('popstate', syncHash);
setTimeout(openFromHash, 5200);

