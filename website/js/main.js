import * as THREE from "three";

/* =========================================================
   Immersive 3D Portfolio — scroll-driven WebGL background
   Plain JS + Three.js (no build step)
   ========================================================= */

const canvas = document.querySelector("#webgl");
const loaderEl = document.querySelector("#loader");
const loaderFill = document.querySelector("#loader-fill");
const loaderPct = document.querySelector("#loader-pct");

/* ---------- Renderer / Scene / Camera ---------- */
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: "high-performance",
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x07070b, 0.06);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 0, 9);

/* ---------- Lights ---------- */
scene.add(new THREE.AmbientLight(0x404060, 1.2));

const keyLight = new THREE.PointLight(0x7b5cff, 60, 40);
keyLight.position.set(6, 6, 8);
scene.add(keyLight);

const rimLight = new THREE.PointLight(0x00e0c6, 50, 40);
rimLight.position.set(-7, -4, 6);
scene.add(rimLight);

/* ---------- Central morphing object ---------- */
const geo = new THREE.IcosahedronGeometry(2.1, 6);
// store original positions for vertex displacement
const basePositions = geo.attributes.position.array.slice();

const mat = new THREE.MeshStandardMaterial({
  color: 0x141420,
  metalness: 0.65,
  roughness: 0.25,
  flatShading: false,
  emissive: 0x120a2e,
  emissiveIntensity: 0.6,
});
const blob = new THREE.Mesh(geo, mat);
scene.add(blob);

// Wireframe overlay for a "designed" look
const wire = new THREE.Mesh(
  geo.clone(),
  new THREE.MeshBasicMaterial({
    color: 0x7b5cff,
    wireframe: true,
    transparent: true,
    opacity: 0.12,
  })
);
blob.add(wire);

/* ---------- Particle starfield ---------- */
const PARTICLES = 1400;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(PARTICLES * 3);
for (let i = 0; i < PARTICLES; i++) {
  const r = 8 + Math.random() * 22;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  pPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  pPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
  pPos[i * 3 + 2] = r * Math.cos(phi);
}
pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
const particles = new THREE.Points(
  pGeo,
  new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.035,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  })
);
scene.add(particles);

/* ---------- Simplex-ish noise (cheap value noise) ---------- */
function noise3(x, y, z) {
  return (
    Math.sin(x * 1.7 + y * 0.3) *
    Math.cos(y * 1.3 + z * 0.7) *
    Math.sin(z * 1.1 + x * 0.5)
  );
}

/* ---------- Scroll state ---------- */
let scrollProgress = 0; // 0..1 across the whole page
const railFill = document.querySelector("#rail-fill");

function updateScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  scrollProgress = max > 0 ? window.scrollY / max : 0;
  railFill.style.width = (scrollProgress * 100).toFixed(2) + "%";
}
window.addEventListener("scroll", updateScroll, { passive: true });
updateScroll();

/* ---------- Pointer parallax ---------- */
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener("pointermove", (e) => {
  pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
  pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
});

/* ---------- Camera "stops" along the scroll journey ---------- */
// Each section nudges the camera + blob to a new framing.
const stops = [
  { camZ: 9.0, camX: 0.0, camY: 0.0, scale: 1.0, hue: 0x7b5cff },
  { camZ: 7.0, camX: 1.6, camY: 0.4, scale: 1.15, hue: 0x6f5bff },
  { camZ: 8.0, camX: -1.8, camY: -0.3, scale: 0.9, hue: 0x00e0c6 },
  { camZ: 6.0, camX: 0.8, camY: 0.8, scale: 1.25, hue: 0x9b5cff },
  { camZ: 10.0, camX: 0.0, camY: -0.4, scale: 1.0, hue: 0x00e0c6 },
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}
function sampleStops(p) {
  const seg = p * (stops.length - 1);
  const i = Math.min(Math.floor(seg), stops.length - 2);
  const t = seg - i;
  const a = stops[i];
  const b = stops[i + 1];
  // smoothstep easing
  const e = t * t * (3 - 2 * t);
  return {
    camZ: lerp(a.camZ, b.camZ, e),
    camX: lerp(a.camX, b.camX, e),
    camY: lerp(a.camY, b.camY, e),
    scale: lerp(a.scale, b.scale, e),
  };
}

/* ---------- Animate ---------- */
const clock = new THREE.Clock();

function animate() {
  const t = clock.getElapsedTime();

  // Vertex displacement: living, breathing blob
  const pos = geo.attributes.position.array;
  const amp = 0.28 + scrollProgress * 0.35;
  for (let i = 0; i < pos.length; i += 3) {
    const bx = basePositions[i];
    const by = basePositions[i + 1];
    const bz = basePositions[i + 2];
    const n = noise3(bx + t * 0.4, by + t * 0.3, bz + t * 0.35);
    const len = Math.sqrt(bx * bx + by * by + bz * bz) || 1;
    const d = 1 + (n * amp) / 2.1;
    pos[i] = bx * d;
    pos[i + 1] = by * d;
    pos[i + 2] = bz * d;
  }
  geo.attributes.position.needsUpdate = true;
  geo.computeVertexNormals();

  // Rotation
  blob.rotation.y = t * 0.15 + scrollProgress * Math.PI * 1.5;
  blob.rotation.x = t * 0.08;
  particles.rotation.y = t * 0.02;
  particles.rotation.x = -t * 0.015;

  // Scroll-driven camera framing
  const s = sampleStops(scrollProgress);
  blob.scale.setScalar(s.scale);

  // Smooth pointer parallax
  pointer.x += (pointer.tx - pointer.x) * 0.05;
  pointer.y += (pointer.ty - pointer.y) * 0.05;

  camera.position.x += (s.camX + pointer.x * 0.8 - camera.position.x) * 0.06;
  camera.position.y += (-s.camY - pointer.y * 0.6 - camera.position.y) * 0.06;
  camera.position.z += (s.camZ - camera.position.z) * 0.06;
  camera.lookAt(0, 0, 0);

  // Lights drift
  keyLight.position.x = Math.sin(t * 0.4) * 7;
  keyLight.position.y = Math.cos(t * 0.3) * 6;
  rimLight.position.x = Math.cos(t * 0.35) * -7;

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

/* ---------- Resize ---------- */
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

/* ---------- Fake-but-real asset loading sequence ---------- */
// Warm up a render, then reveal. Gives a smooth perceived load.
let progress = 0;
const fakeLoad = setInterval(() => {
  progress = Math.min(100, progress + Math.random() * 18 + 6);
  loaderFill.style.width = progress + "%";
  loaderPct.textContent = Math.round(progress) + "%";
  if (progress >= 100) {
    clearInterval(fakeLoad);
    setTimeout(() => {
      loaderEl.classList.add("is-hidden");
      revealContent();
    }, 350);
  }
}, 160);

animate();

/* ---------- Scroll-reveal for DOM content ---------- */
function revealContent() {
  const fades = document.querySelectorAll("[data-fade]");
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          // stagger children within a section
          const siblings = [...entry.target.parentElement.querySelectorAll("[data-fade]")];
          const idx = siblings.indexOf(entry.target);
          entry.target.style.transitionDelay = Math.min(idx, 6) * 0.08 + "s";
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  fades.forEach((el) => io.observe(el));
}

/* ---------- Card cursor-follow glow ---------- */
document.querySelectorAll(".card").forEach((card) => {
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
    card.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
  });
});

/* ---------- Footer year ---------- */
const yearEl = document.querySelector("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();
