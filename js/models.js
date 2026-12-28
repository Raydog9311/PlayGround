import * as THREE from '../vendor/three/three.module.min.js';

// ---------------------------------------------------------------------------
// Shared geometry, toon shading helpers and cached materials
// ---------------------------------------------------------------------------
function makeGradientMap() {
  const data = new Uint8Array([92, 92, 92, 255, 152, 152, 152, 255, 214, 214, 214, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
export const toonGradient = makeGradientMap();

const G = {
  sphere: new THREE.SphereGeometry(1, 18, 13),
  sphereLow: new THREE.SphereGeometry(1, 10, 8),
  ico: new THREE.IcosahedronGeometry(1, 1),
  ico0: new THREE.IcosahedronGeometry(1, 0),
  octa: new THREE.OctahedronGeometry(1, 0),
  cone: new THREE.ConeGeometry(1, 1, 10),
  coneLow: new THREE.ConeGeometry(1, 1, 6),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  cylLow: new THREE.CylinderGeometry(1, 0.82, 1, 8),
  box: new THREE.BoxGeometry(1, 1, 1),
  capsule: new THREE.CapsuleGeometry(1, 1, 6, 10),
  torus: new THREE.TorusGeometry(1, 0.18, 8, 18),
  torusThin: new THREE.TorusGeometry(1, 0.085, 8, 22),
};
export { G as GEO };

const toonCache = new Map();
export function toon(color, opts = {}) {
  const key = `t:${color}:${opts.emissive || 0}:${opts.emissiveIntensity || 0}:${opts.side || 0}:${opts.transparent ? 1 : 0}:${opts.opacity ?? 1}`;
  if (toonCache.has(key)) return toonCache.get(key);
  const m = new THREE.MeshToonMaterial({
    color,
    gradientMap: toonGradient,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
  });
  toonCache.set(key, m);
  return m;
}

const stdCache = new Map();
export function standard(color, opts = {}) {
  const key = `s:${color}:${opts.roughness ?? 0.6}:${opts.metalness ?? 0}:${opts.emissive ?? 0}:${opts.emissiveIntensity ?? 0}:${opts.side || 0}:${opts.flatShading ? 1 : 0}`;
  if (stdCache.has(key)) return stdCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.6,
    metalness: opts.metalness ?? 0,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
    flatShading: !!opts.flatShading,
  });
  stdCache.set(key, m);
  return m;
}

export function basic(color, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, ...opts });
}

function addMesh(parent, geo, mat, pos = [0, 0, 0], scl = [1, 1, 1], rot = [0, 0, 0], shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scl[0], scl[1], scl[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  if (shadow) m.castShadow = true;
  parent.add(m);
  return m;
}

function group(parent, pos = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  if (parent) parent.add(g);
  return g;
}

// ---------------------------------------------------------------------------
// Butterfly
// ---------------------------------------------------------------------------
const butterflyWingGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0.08);
  s.bezierCurveTo(0.20, 0.46, 0.62, 0.52, 0.66, 0.18);
  s.bezierCurveTo(0.69, -0.02, 0.44, -0.10, 0.28, -0.04);
  s.bezierCurveTo(0.46, -0.28, 0.30, -0.56, 0.11, -0.42);
  s.quadraticCurveTo(0.05, -0.30, 0, -0.10);
  s.closePath();
  const g = new THREE.ShapeGeometry(s, 8);
  g.rotateX(-Math.PI / 2);
  return g;
})();

export function createButterfly(color, scale = 1, glow = true) {
  const root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.55,
    roughness: 0.4,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const darkMat = toon(0x2b1b55);
  const body = addMesh(root, G.sphereLow, darkMat, [0, 0, 0], [0.06, 0.06, 0.26]);
  addMesh(root, G.sphereLow, darkMat, [0, 0.02, 0.26], [0.085, 0.08, 0.085]);
  // Curled antennae
  addMesh(root, G.cylLow, darkMat, [0.07, 0.16, 0.34], [0.012, 0.24, 0.012], [0.6, 0, -0.45]);
  addMesh(root, G.cylLow, darkMat, [-0.07, 0.16, 0.34], [0.012, 0.24, 0.012], [0.6, 0, 0.45]);
  const wings = [];
  for (const s of [-1, 1]) {
    const pivot = group(root, [0, 0, 0]);
    const w = new THREE.Mesh(butterflyWingGeo, mat);
    w.scale.set(s * 0.95, 1, 0.95);
    w.position.set(s * 0.03, 0, 0);
    w.castShadow = false;
    pivot.add(w);
    wings.push({ pivot, s });
  }
  let glowSprite = null;
  if (glow) {
    const spriteMat = new THREE.SpriteMaterial({
      map: butterflyGlowTex(),
      color,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    glowSprite = new THREE.Sprite(spriteMat);
    glowSprite.scale.set(1.75, 1.75, 1);
    root.add(glowSprite);
  }
  root.scale.setScalar(scale);
  return {
    group: root, body, wings, mat, glowSprite,
    setColor(hex) {
      mat.color.set(hex);
      mat.emissive.set(hex);
      if (glowSprite) glowSprite.material.color.set(hex);
    },
    animate(t, speed = 1, amount = 1) {
      const flap = Math.sin(t * 13 * speed) * 0.62 * amount;
      for (const w of wings) w.pivot.rotation.z = w.s * (0.16 + flap);
      root.rotation.z = Math.sin(t * 2.1) * 0.08;
    },
  };
}

let _butterflyGlowTex = null;
function butterflyGlowTex() {
  if (_butterflyGlowTex) return _butterflyGlowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.38)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  _butterflyGlowTex = new THREE.CanvasTexture(c);
  return _butterflyGlowTex;
}

// ---------------------------------------------------------------------------
// Dragon (player and baby dragons)
// ---------------------------------------------------------------------------
const wingShapeGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.22, 0.58, 0.62, 0.86);
  s.quadraticCurveTo(1.02, 1.10, 1.58, 1.00);
  s.quadraticCurveTo(1.38, 0.70, 1.66, 0.42);
  s.quadraticCurveTo(1.28, 0.48, 1.22, 0.24);
  s.quadraticCurveTo(1.14, 0.08, 1.34, -0.10);
  s.quadraticCurveTo(0.95, 0.02, 0.76, -0.16);
  s.quadraticCurveTo(0.62, -0.30, 0.64, -0.42);
  s.quadraticCurveTo(0.32, -0.28, 0, 0);
  return new THREE.ShapeGeometry(s, 9);
})();

const PALETTES = {
  ember: {
    body: 0x7b4be8, light: 0x9a6cff, belly: 0xffe2a6, wing: 0xff6fb6,
    wingInner: 0xffa6d2, horn: 0xffe7ad, eye: 0x24133f, spike: 0xffd166,
  },
  aqua: { body: 0x3f9df2, light: 0x66bdff, belly: 0xfff0c2, wing: 0x54e5ff, wingInner: 0xb4f6ff, horn: 0xfff2c8, eye: 0x15294a, spike: 0xffe27a },
  pink: { body: 0xf06aae, light: 0xff8fc8, belly: 0xfff0d0, wing: 0xffc0e2, wingInner: 0xffe0f0, horn: 0xfff0c0, eye: 0x3d1740, spike: 0xffe27a },
  lime: { body: 0x62c758, light: 0x88dd72, belly: 0xfff2c0, wing: 0xd9f26a, wingInner: 0xf2ffb4, horn: 0xfff0c0, eye: 0x1d351d, spike: 0xffd166 },
  gold: { body: 0xf5ae3d, light: 0xffc65c, belly: 0xfff5d6, wing: 0xff7d6a, wingInner: 0xffb6a0, horn: 0xfff6d8, eye: 0x3d2411, spike: 0xfff1b8 },
  coral: { body: 0xff7f62, light: 0xff9f86, belly: 0xfff1d8, wing: 0xffcf5c, wingInner: 0xffeba6, horn: 0xfff0cc, eye: 0x3a1614, spike: 0xffe27a },
};

export function createDragon(paletteName = 'ember', opts = {}) {
  const pal = PALETTES[paletteName] || paletteName;
  const baby = !!opts.baby;
  const S = opts.scale ?? (baby ? 0.52 : 1);
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const matBody = toon(pal.body);
  const matLight = toon(pal.light);
  const matBelly = toon(pal.belly);
  const matWing = toon(pal.wing, { side: THREE.DoubleSide, emissive: pal.wing, emissiveIntensity: 0.16 });
  const matWingInner = toon(pal.wingInner, { side: THREE.DoubleSide, emissive: pal.wingInner, emissiveIntensity: 0.22 });
  const matHorn = toon(pal.horn, { emissive: 0x59401a, emissiveIntensity: 0.15 });
  const matSpike = toon(pal.spike, { emissive: pal.spike, emissiveIntensity: 0.12 });
  const matEyeW = toon(0xffffff, { emissive: 0x777777, emissiveIntensity: 0.3 });
  const matPupil = toon(pal.eye, { emissive: 0x000000 });
  const matMouth = toon(0x4a1f6b);
  const matCheek = toon(0xff8fca, { transparent: true, opacity: 0.75 });
  const matClaw = toon(0xfff2ce);

  const parts = { wings: [], tailSegs: [], legs: [], arms: [], eyes: [] };

  // Torso
  addMesh(rig, G.sphere, matBody, [0, 1.05, 0], [0.72, 0.86, 0.95]);
  addMesh(rig, G.sphere, matBody, [0, 0.84, -0.12], [0.76, 0.62, 0.8]);
  addMesh(rig, G.sphere, matBelly, [0, 1.0, 0.55], [0.5, 0.63, 0.46]);

  if (!baby) {
    // Dorsal ridge
    addMesh(rig, G.coneLow, matSpike, [0, 1.82, -0.26], [0.14, 0.36, 0.10], [-0.9, 0, 0]);
    addMesh(rig, G.coneLow, matSpike, [0, 1.56, -0.58], [0.14, 0.36, 0.10], [-0.95, 0, 0]);
    addMesh(rig, G.coneLow, matSpike, [0, 1.22, -0.8], [0.12, 0.3, 0.09], [-1.0, 0, 0]);
  }

  // Head
  const head = group(rig, [0, 1.97, 0.24]);
  parts.head = head;
  addMesh(head, G.sphere, matBody, [0, 0.02, 0], [0.74, 0.68, 0.7]);
  addMesh(head, G.sphere, matLight, [0, -0.15, 0.62], [0.43, 0.3, 0.4]);
  const jaw = group(head, [0, -0.33, 0.38]);
  parts.jaw = jaw;
  addMesh(jaw, G.sphere, matBelly, [0, 0, 0.26], [0.34, 0.14, 0.3]);
  // nostrils
  addMesh(head, G.sphereLow, matMouth, [0.14, -0.05, 0.985], [0.055, 0.04, 0.04]);
  addMesh(head, G.sphereLow, matMouth, [-0.14, -0.05, 0.985], [0.055, 0.04, 0.04]);
  // smile corners
  addMesh(head, G.sphereLow, matMouth, [0.31, -0.26, 0.82], [0.05, 0.035, 0.045]);
  addMesh(head, G.sphereLow, matMouth, [-0.31, -0.26, 0.82], [0.05, 0.035, 0.045]);
  // eyes
  for (const s of [-1, 1]) {
    const ew = addMesh(head, G.sphere, matEyeW, [0.3 * s, 0.15, 0.585], [0.21, 0.255, 0.115], [0, 0.12 * s, 0]);
    const ep = addMesh(head, G.sphere, matPupil, [0.292 * s, 0.145, 0.672], [0.11, 0.16, 0.065], [0, 0.08 * s, 0]);
    const eh = addMesh(head, G.sphereLow, matEyeW, [0.262 * s, 0.215, 0.722], [0.042, 0.05, 0.03], [0, 0, 0], false);
    const eh2 = addMesh(head, G.sphereLow, matEyeW, [0.33 * s, 0.09, 0.727], [0.022, 0.026, 0.02], [0, 0, 0], false);
    addMesh(head, G.sphereLow, matBody, [0.3 * s, 0.44, 0.57], [0.19, 0.055, 0.07], [0.15, 0, 0.22 * s]);
    if (!baby) {
      addMesh(head, G.sphereLow, matCheek, [0.47 * s, -0.18, 0.5], [0.14, 0.085, 0.09], [0, 0.3 * s, 0], false);
    }
    parts.eyes.push({ meshes: [ew, ep, eh, eh2], baseY: [ew.scale.y, ep.scale.y, eh.scale.y, eh2.scale.y] });
  }
  // Horns
  addMesh(head, G.cone, matHorn, [0.33, 0.59, -0.03], [0.15, 0.62, 0.15], [-0.46, 0, -0.27]);
  addMesh(head, G.cone, matHorn, [-0.33, 0.59, -0.03], [0.15, 0.62, 0.15], [-0.46, 0, 0.27]);
  // Ear fins
  addMesh(head, G.cone, matWing, [0.69, 0.07, 0.02], [0.14, 0.34, 0.26], [0.18, 0, -1.16]);
  addMesh(head, G.cone, matWing, [-0.69, 0.07, 0.02], [0.14, 0.34, 0.26], [0.18, 0, 1.16]);
  // Tiny head crest
  addMesh(head, G.coneLow, matSpike, [0, 0.69, 0.12], [0.09, 0.23, 0.08], [-0.25, 0, 0]);
  // Mouth anchor for fire
  const mouth = new THREE.Object3D();
  mouth.position.set(0, -0.2, 1.02);
  head.add(mouth);
  parts.mouth = mouth;

  // Wings
  for (const s of [-1, 1]) {
    const pivot = group(rig, [0.33 * s, 1.55, -0.3]);
    const outer = new THREE.Mesh(wingShapeGeo, matWing);
    outer.scale.set(s * 0.82, 0.82, 1);
    outer.castShadow = true;
    pivot.add(outer);
    if (!baby) {
      const inner = new THREE.Mesh(wingShapeGeo, matWingInner);
      inner.scale.set(s * 0.62, 0.6, 1);
      inner.position.set(s * 0.02, 0.01, 0.012);
      pivot.add(inner);
    }
    pivot.rotation.y = -s * 0.95;
    pivot.rotation.z = s * 0.46;
    parts.wings.push({ pivot, s });
  }

  // Arms (player only)
  if (!baby) {
    for (const s of [-1, 1]) {
      const arm = group(rig, [0.62 * s, 1.28, 0.22]);
      addMesh(arm, G.sphere, matBody, [0.06 * s, -0.2, 0.06], [0.17, 0.31, 0.2], [-0.3, 0, 0.38 * s]);
      addMesh(arm, G.coneLow, matClaw, [0.16 * s, -0.45, 0.1], [0.055, 0.14, 0.055], [2.8, 0, 0], false);
      parts.arms.push({ pivot: arm, s });
    }
  }

  // Legs
  for (const s of [-1, 1]) {
    const leg = group(rig, [0.37 * s, 0.64, 0.04]);
    addMesh(leg, G.sphere, matBody, [0, -0.2, 0], [0.3, 0.37, 0.34]);
    addMesh(leg, G.sphere, matLight, [0, -0.48, 0.14], [0.31, 0.2, 0.42]);
    addMesh(leg, G.sphereLow, matClaw, [0, -0.57, 0.5], [0.22, 0.09, 0.13], [0, 0, 0], false);
    parts.legs.push({ pivot: leg, s });
  }

  // Tail chain
  const tailRoot = group(rig, [0, 0.93, -0.7]);
  tailRoot.rotation.x = 0.18;
  parts.tailRoot = tailRoot;
  const segRestX = [0.0, -0.06, -0.02, 0.10, 0.2, 0.28];
  let parent = tailRoot;
  const segCount = baby ? 4 : 6;
  for (let i = 0; i < segCount; i++) {
    const g = group(parent, [0, 0, i === 0 ? 0 : -0.29]);
    const r = 0.25 * (1 - i / (segCount + 1.5)) + 0.055;
    addMesh(g, G.sphere, i % 2 === 0 ? matBody : matLight, [0, 0, -0.15], [r, r * 0.95, 0.25]);
    if (!baby && i >= 2) {
      addMesh(g, G.coneLow, matSpike, [0, r + 0.06, -0.15], [0.085, 0.23, 0.07], [-0.75, 0, 0]);
    }
    g.rotation.x = segRestX[Math.min(i, segRestX.length - 1)];
    parts.tailSegs.push({ group: g, restX: g.rotation.x });
    parent = g;
  }
  addMesh(parent, G.octa, matWing, [0, 0.02, -0.42], [0.25, 0.31, 0.34], [0.35, 0.78, 0]);

  root.scale.setScalar(S);
  return {
    root, rig, parts, palette: pal, baby, scaleBase: S,
    _t: Math.random() * 5, _phase: Math.random() * 4, _spread: 0, _blink: 2 + Math.random() * 3,
    _lean: 0, _time: 0,
  };
}

export function animateDragon(d, dt, t, pose = {}) {
  const p = {
    mode: 'idle', move: 0, grounded: true, vy: 0, firing: false, turn: 0, ...pose,
  };
  const { rig, parts } = d;
  const k = 1 - Math.exp(-dt * 12);
  let run = p.move;
  if (p.mode === 'glide') run = Math.min(1, run + 0.2);
  const speedPhase = p.grounded ? 5.5 + run * 7.5 : 3;
  d._phase += dt * speedPhase;
  const ph = d._phase;

  // Lean and bob
  let targetLean = 0;
  if (p.mode === 'charge') targetLean = 0.46;
  else if (p.mode === 'glide') targetLean = 0.32;
  else if (p.mode === 'fire') targetLean = 0.12;
  else if (!p.grounded) targetLean = -0.03 + THREE.MathUtils.clamp(-p.vy * 0.012, -0.1, 0.15);
  else targetLean = run * 0.11;
  d._lean += (targetLean - d._lean) * k;
  rig.rotation.x = d._lean;
  rig.rotation.z = THREE.MathUtils.lerp(rig.rotation.z, THREE.MathUtils.clamp(-(p.turn || 0) * 0.16, -0.2, 0.2), k);

  let bobBase = 0;
  if (p.grounded) bobBase = run > 0.08 ? Math.abs(Math.sin(ph)) * 0.075 * run : Math.sin(t * 2.3) * 0.025;
  else bobBase = Math.sin(t * 3.2) * 0.025;
  rig.position.y = THREE.MathUtils.lerp(rig.position.y, bobBase, k);

  // Head and jaw
  let headTiltX = -0.02;
  if (p.mode === 'fire') headTiltX = -0.16;
  else if (p.mode === 'glide') headTiltX = -0.24;
  else if (p.mode === 'charge') headTiltX = -0.25;
  parts.head.rotation.x = THREE.MathUtils.lerp(parts.head.rotation.x, headTiltX, k);
  parts.head.rotation.z = Math.sin(t * 1.6) * 0.035 + (p.turn || 0) * 0.12;
  parts.head.rotation.y = Math.sin(t * 0.9) * 0.05;
  const jawTarget = p.firing || p.mode === 'fire' ? 0.55 : 0.02;
  parts.jaw.rotation.x = THREE.MathUtils.lerp(parts.jaw.rotation.x, jawTarget, 1 - Math.exp(-dt * 18));

  // Legs
  for (const leg of parts.legs) {
    let target;
    if (!p.grounded) {
      if (p.mode === 'glide') target = 0.35 * leg.s + Math.sin(t * 3) * 0.08;
      else target = -0.35 * leg.s + 0.25;
    } else if (run > 0.08) {
      target = Math.sin(ph + (leg.s > 0 ? 0 : Math.PI)) * 0.8 * run;
    } else {
      target = 0;
    }
    leg.pivot.rotation.x = THREE.MathUtils.lerp(leg.pivot.rotation.x, target, k);
  }

  // Arms
  for (const arm of parts.arms) {
    let target = 0.1 + Math.sin(t * 2.1 + arm.s) * 0.05;
    if (p.mode === 'charge') target = 0.95;
    else if (!p.grounded) target = p.mode === 'glide' ? 0.55 : -0.25;
    else if (run > 0.08) target = Math.sin(ph + (arm.s > 0 ? Math.PI : 0)) * 0.55 * run;
    if (p.firing) target = -0.35;
    arm.pivot.rotation.x = THREE.MathUtils.lerp(arm.pivot.rotation.x, target, k);
  }

  // Wings
  let spreadT = 0.04, flapAmp = 0.04, flapSpeed = 3.5;
  if (p.mode === 'glide') { spreadT = 1.0; flapAmp = 0.16; flapSpeed = 5.2; }
  else if (p.mode === 'charge') { spreadT = -0.08; flapAmp = 0.02; flapSpeed = 10; }
  else if (!p.grounded) { spreadT = 0.55; flapAmp = 0.36; flapSpeed = 13; }
  else if (run > 0.12) { spreadT = 0.18; flapAmp = 0.12; flapSpeed = 10; }
  d._spread += (spreadT - d._spread) * (1 - Math.exp(-dt * 10));
  const flap = Math.sin(t * flapSpeed) * flapAmp;
  for (const w of parts.wings) {
    const { pivot, s } = w;
    const targetY = -s * (1.0 - d._spread * 0.88 - flap * 0.25);
    const targetZ = s * (0.45 + d._spread * 0.28 + flap);
    pivot.rotation.y = THREE.MathUtils.lerp(pivot.rotation.y, targetY, k);
    pivot.rotation.z = THREE.MathUtils.lerp(pivot.rotation.z, targetZ, k);
  }

  // Tail
  parts.tailRoot.rotation.y = Math.sin(t * 1.9) * 0.18 + Math.sin(ph * 0.5) * 0.12 * run - (p.turn || 0) * 0.25;
  parts.tailRoot.rotation.x = 0.18 + (p.mode === 'charge' ? -0.18 : 0) + (p.mode === 'glide' ? 0.1 : 0);
  const n = parts.tailSegs.length;
  for (let i = 0; i < n; i++) {
    const seg = parts.tailSegs[i];
    seg.group.rotation.y = Math.sin(t * 2.5 - i * 0.6) * (0.07 + 0.13 * run) * (0.5 + i * 0.13);
    seg.group.rotation.x = seg.restX + (p.mode === 'glide' ? 0.06 : 0) * (i / n);
  }

  // Blink
  d._blink -= dt;
  if (d._blink < -0.13) d._blink = 2.2 + Math.random() * 3.2;
  const blink = d._blink < 0 ? 0.12 : 1;
  for (const e of parts.eyes) {
    for (let j = 0; j < e.meshes.length; j++) e.meshes[j].scale.y = e.baseY[j] * blink;
  }
}

// ---------------------------------------------------------------------------
// Cage
// ---------------------------------------------------------------------------
export function createCage() {
  const group = new THREE.Group();
  const goldMat = standard(0xffc84a, { roughness: 0.32, metalness: 0.55, emissive: 0x5a3400, emissiveIntensity: 0.25 });
  const stoneMat = toon(0x8f86ad, { flatShading: true });
  const stoneDark = toon(0x675d8a, { flatShading: true });
  // stepped stone base
  addMesh(group, G.cylLow, stoneDark, [0, 0.14, 0], [1.45, 0.28, 1.45]);
  addMesh(group, G.cylLow, stoneMat, [0, 0.38, 0], [1.25, 0.24, 1.25]);
  // bars
  const barGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.65, 6);
  const bars = new THREE.InstancedMesh(barGeo, goldMat, 10);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.04, 1.82, Math.sin(a) * 1.04);
    dummy.updateMatrix();
    bars.setMatrixAt(i, dummy.matrix);
  }
  bars.castShadow = true;
  group.add(bars);
  // rings
  const ringGeo = new THREE.TorusGeometry(1.04, 0.075, 8, 28);
  addMesh(group, ringGeo, goldMat, [0, 0.55, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  addMesh(group, ringGeo, goldMat, [0, 3.12, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  // wire dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.04, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffd35e, wireframe: true, transparent: true, opacity: 0.85 })
  );
  dome.position.y = 3.12;
  dome.scale.y = 0.62;
  group.add(dome);
  // finial
  addMesh(group, G.torusThin, goldMat, [0, 3.95, 0], [0.3, 0.3, 0.3], [Math.PI / 2, 0, 0]);
  // little lock plate at front
  addMesh(group, G.box, goldMat, [0, 1.35, 1.08], [0.34, 0.4, 0.1]);
  addMesh(group, G.sphereLow, toon(0x3a235f), [0, 1.38, 1.14], [0.07, 0.1, 0.04]);
  return { group, bars, dome, goldMat };
}

// ---------------------------------------------------------------------------
// Sheep enemy
// ---------------------------------------------------------------------------
export function createSheep() {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);
  const woolA = toon(0xfbf6ea);
  const woolB = toon(0xeee6d4);
  const dark = toon(0x3c2c52);
  const horn = toon(0xe7b56a, { emissive: 0x4a2e0c, emissiveIntensity: 0.1 });
  const white = toon(0xffffff, { emissive: 0x777777, emissiveIntensity: 0.3 });
  const pink = toon(0xff8fb5);
  const partList = [];
  const body = group(rig, [0, 0, 0]);
  // fluffy cloud body
  const puffs = [
    [0, 1.08, -0.05, 0.74, 0.66, 0.86, woolA],
    [-0.36, 1.25, 0.2, 0.5, 0.48, 0.55, woolB],
    [0.36, 1.22, -0.02, 0.5, 0.46, 0.52, woolA],
    [0.05, 1.42, -0.3, 0.5, 0.44, 0.52, woolA],
    [-0.1, 0.95, 0.42, 0.46, 0.42, 0.46, woolB],
    [0.04, 1.05, -0.6, 0.48, 0.44, 0.42, woolB],
    [-0.3, 0.98, -0.35, 0.42, 0.42, 0.46, woolA],
  ];
  for (const [x, y, z, sx, sy, sz, mat] of puffs) {
    addMesh(body, G.ico, mat, [x, y, z], [sx, sy, sz]);
  }
  // Head
  const head = group(rig, [0, 1.15, 0.78]);
  addMesh(head, G.sphere, dark, [0, 0, 0.08], [0.4, 0.38, 0.36]);
  addMesh(head, G.ico, woolA, [0, 0.34, -0.04], [0.28, 0.22, 0.26]);
  addMesh(head, G.ico, woolA, [0.16, 0.3, 0.12], [0.2, 0.18, 0.2]);
  addMesh(head, G.sphere, dark, [0, -0.08, 0.4], [0.23, 0.18, 0.16]);
  addMesh(head, G.sphereLow, pink, [0, -0.01, 0.56], [0.075, 0.05, 0.04]);
  for (const s of [-1, 1]) {
    addMesh(head, G.sphereLow, white, [0.19 * s, 0.12, 0.37], [0.095, 0.105, 0.055], [0, 0.35 * s, 0]);
    addMesh(head, G.sphereLow, toon(0x1b122e), [0.182 * s, 0.115, 0.415], [0.048, 0.058, 0.03]);
    addMesh(head, G.sphere, dark, [0.42 * s, 0.06, -0.02], [0.18, 0.09, 0.12], [0, 0, 0.35 * s]);
    // curly horn
    addMesh(head, new THREE.TorusGeometry(0.16, 0.06, 6, 12, Math.PI * 1.45), horn, [0.3 * s, 0.33, 0.02], [1, 1, 1], [0.2, 0.4 * s, -0.55 * s]);
  }
  // Legs
  const legs = [];
  const legMat = toon(0x3c2c52);
  for (const [x, z] of [[-0.33, 0.35], [0.33, 0.35], [-0.33, -0.38], [0.33, -0.38]]) {
    const leg = group(rig, [x, 0.66, z]);
    addMesh(leg, G.cyl, legMat, [0, -0.33, 0], [0.1, 0.7, 0.1]);
    addMesh(leg, G.sphereLow, dark, [0, -0.66, 0.03], [0.14, 0.09, 0.16]);
    legs.push(leg);
  }
  return {
    root, rig, body, head, legs, _phase: Math.random() * 4,
    animate(dt, t, move, mood = 0) {
      this._phase += dt * (3 + move * 12);
      const ph = this._phase;
      const hop = move > 0.05 ? Math.abs(Math.sin(ph)) * 0.12 * move : 0;
      rig.position.y = hop + Math.sin(t * 2.2) * 0.025;
      rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, mood > 0 ? 0.14 : 0, 1 - Math.exp(-dt * 8));
      head.position.y = 1.15 + Math.sin(t * 2.5 + 0.6) * 0.035 + (mood > 0 ? -0.05 : 0);
      head.rotation.x = Math.sin(t * 1.9) * 0.06 + (mood > 0 ? 0.1 : 0);
      head.rotation.z = Math.sin(t * 1.3) * 0.07;
      body.scale.y = 1 + Math.sin(t * 2.2 + 1) * 0.02 + (mood > 0 ? 0.04 : 0);
      legs.forEach((leg, i) => {
        leg.rotation.x = move > 0.03 ? Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.65 * move : 0;
      });
    },
  };
}

// ---------------------------------------------------------------------------
// Knight enemy
// ---------------------------------------------------------------------------
export function createKnight(team = 0) {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);
  const silver = standard(0xd7deee, { roughness: 0.32, metalness: 0.55, emissive: 0x1a2233, emissiveIntensity: 0.2 });
  const silverToon = toon(0xcbd5e8, { emissive: 0x2a3448, emissiveIntensity: 0.15 });
  const darkSteel = toon(0x59617c);
  const dark = toon(0x2a2040);
  const teamColor = [0x2aa9c9, 0x8a5bd6, 0xd94b8f][team % 3];
  const cloth = toon(teamColor);
  const gold = standard(0xffcb52, { roughness: 0.35, metalness: 0.5, emissive: 0x533200, emissiveIntensity: 0.2 });
  const plume = toon(teamColor, { emissive: teamColor, emissiveIntensity: 0.15 });

  // Legs and boots
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = group(rig, [0.24 * s, 0.62, 0]);
    addMesh(leg, G.cyl, darkSteel, [0, -0.26, 0], [0.17, 0.5, 0.19]);
    addMesh(leg, G.sphereLow, silverToon, [0, -0.52, 0.08], [0.22, 0.15, 0.3]);
    legs.push(leg);
  }
  // Tunic skirt and chest armour
  addMesh(rig, G.cylLow, cloth, [0, 0.76, 0], [0.48, 0.5, 0.4]);
  addMesh(rig, G.sphere, silverToon, [0, 1.14, 0], [0.54, 0.56, 0.43]);
  addMesh(rig, G.cyl, gold, [0, 0.92, 0], [0.5, 0.1, 0.42]);
  addMesh(rig, G.sphereLow, gold, [0, 1.24, 0.43], [0.15, 0.18, 0.06]);
  // shoulder pads
  addMesh(rig, G.sphere, silverToon, [0.58, 1.36, 0], [0.25, 0.22, 0.28]);
  addMesh(rig, G.sphere, silverToon, [-0.58, 1.36, 0], [0.25, 0.22, 0.28]);
  // Head / helmet
  const head = group(rig, [0, 1.82, 0.02]);
  addMesh(head, G.sphere, silverToon, [0, 0, 0], [0.4, 0.42, 0.4]);
  addMesh(head, G.cyl, silverToon, [0, -0.08, 0], [0.42, 0.36, 0.4]);
  addMesh(head, G.box, dark, [0, 0.02, 0.36], [0.5, 0.085, 0.12]);
  addMesh(head, G.box, dark, [0, -0.05, 0.375], [0.075, 0.2, 0.1]);
  addMesh(head, G.cyl, gold, [0, 0.13, 0], [0.43, 0.075, 0.41]);
  // plume
  addMesh(head, G.sphere, plume, [0, 0.6, -0.06], [0.16, 0.2, 0.26]);
  addMesh(head, G.sphere, plume, [0, 0.56, -0.28], [0.13, 0.17, 0.25], [0.4, 0, 0]);
  addMesh(head, G.sphereLow, plume, [0, 0.46, -0.48], [0.1, 0.13, 0.2], [0.65, 0, 0]);
  // Shield arm (left)
  const shieldGroup = group(rig, [-0.62, 1.08, 0.18]);
  addMesh(shieldGroup, G.cyl, cloth, [0, 0, 0.05], [0.46, 0.11, 0.46], [Math.PI / 2, 0, 0]);
  addMesh(shieldGroup, G.torusThin, gold, [0, 0, 0.13], [0.46, 0.46, 0.46]);
  addMesh(shieldGroup, G.octa, gold, [0, 0, 0.17], [0.14, 0.18, 0.06], [0, 0, 0]);
  addMesh(shieldGroup, G.sphereLow, dark, [-0.03, 0.3, -0.02], [0.2, 0.2, 0.2]);
  // Sword arm (right)
  const swordArm = group(rig, [0.6, 1.18, 0.12]);
  addMesh(swordArm, G.sphereLow, silverToon, [0.04, -0.2, 0.05], [0.19, 0.22, 0.2]);
  const sword = group(swordArm, [0.1, -0.35, 0.12]);
  addMesh(sword, G.box, darkSteel, [0, -0.05, 0], [0.46, 0.09, 0.1]);
  addMesh(sword, G.box, gold, [0, 0.04, 0], [0.1, 0.22, 0.12]);
  addMesh(sword, G.box, standard(0xeef3ff, { roughness: 0.2, metalness: 0.7, emissive: 0x3a4a66, emissiveIntensity: 0.25 }), [0, 0.65, 0], [0.13, 0.95, 0.055]);
  sword.rotation.z = -0.25;
  sword.rotation.x = -0.25;
  return {
    root, rig, head, legs, shieldGroup, swordArm, sword, _phase: Math.random() * 4,
    animate(dt, t, move, mood = 0) {
      this._phase += dt * (3 + move * 11);
      const ph = this._phase;
      rig.position.y = (move > 0.04 ? Math.abs(Math.sin(ph)) * 0.06 * move : 0) + Math.sin(t * 2.1) * 0.015;
      rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, 0.08 * move + (mood > 0 ? 0.14 : 0), 1 - Math.exp(-dt * 8));
      legs[0].rotation.x = move > 0.03 ? Math.sin(ph) * 0.62 * move : 0;
      legs[1].rotation.x = move > 0.03 ? -Math.sin(ph) * 0.62 * move : 0;
      head.rotation.x = Math.sin(t * 1.7) * 0.04 + (mood > 0 ? 0.12 : 0);
      head.rotation.y = Math.sin(t * 1.1) * 0.07;
      this.swordArm.rotation.x = Math.sin(t * 2.4) * 0.08 + (mood > 0 ? Math.sin(t * 7) * 0.18 : 0);
      this.shieldGroup.rotation.z = Math.sin(t * 1.8) * 0.05;
      this.shieldGroup.position.y = 1.08 + Math.sin(ph) * 0.025 * (move > 0.04 ? 1 : 0);
    },
  };
}

export function disposeObject(obj) {
  // Kept for completeness; all model resources are shared/cached.
  if (obj && obj.parent) obj.parent.remove(obj);
}
