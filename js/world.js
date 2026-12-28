import * as THREE from '../vendor/three/three.module.min.js';
import {
  WORLD, RIVER, PATHS, terrainHeight, riverDist, pathDist, castleEllipse, clamp, lerp, smoothstep,
} from './terrain.js';
import { LAYOUT } from './layout.js';
import { toon, standard, GEO as G } from './models.js';
import { makeGlowTexture } from './fx.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(0xE1BE12);
const rr = (a, b) => a + rand() * (b - a);
const pick = (arr) => arr[Math.floor(rand() * arr.length) % arr.length];

function addMesh(parent, geo, mat, pos = [0, 0, 0], scl = [1, 1, 1], rot = [0, 0, 0], cast = true, receive = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scl[0], scl[1], scl[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function makeCanvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz || 1;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1);
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function curveFrom(points) {
  return new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.32);
}

// ---------------------------------------------------------------------------
// Canvas textures for castle, signs and flags
// ---------------------------------------------------------------------------
function archPath(ctx, x, y, w, h) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function makeWindowTexture() {
  return makeCanvasTexture(128, 208, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // outer cream stone trim
    archPath(ctx, 7, 8, 114, 186);
    ctx.fillStyle = '#f8e7c4';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#c19162';
    ctx.stroke();
    // inner glowing arch
    archPath(ctx, 23, 27, 82, 153);
    const g = ctx.createLinearGradient(0, 27, 0, 180);
    g.addColorStop(0, '#fff7bf');
    g.addColorStop(0.45, '#ffd56b');
    g.addColorStop(1, '#ff9f45');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#7e4d2d';
    ctx.stroke();
    // mullions
    ctx.strokeStyle = '#7e4d2d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 28); ctx.lineTo(64, 180);
    ctx.moveTo(24, 96); ctx.lineTo(104, 96);
    ctx.moveTo(24, 140); ctx.lineTo(104, 140);
    ctx.stroke();
    // highlight reflection
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(36, 70); ctx.lineTo(48, 48);
    ctx.stroke();
    // flower box
    ctx.fillStyle = '#8a5238';
    ctx.fillRect(14, 190, 100, 13);
    ctx.fillStyle = '#ff8fc6';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(23 + i * 14, 188 - (i % 2) * 4, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe36e';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(30 + i * 14, 184 - (i % 2) * 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function makeDoorTexture() {
  return makeCanvasTexture(160, 248, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    archPath(ctx, 4, 4, 152, 240);
    ctx.fillStyle = '#f2ddb8';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#b88152';
    ctx.stroke();
    ctx.save();
    archPath(ctx, 19, 20, 122, 222);
    ctx.clip();
    // wood
    ctx.fillStyle = '#6f3f2c';
    ctx.fillRect(19, 20, 122, 222);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#7c4832' : '#663827';
      ctx.fillRect(21 + i * 24.4, 20, 23, 222);
      ctx.fillStyle = 'rgba(40,16,8,0.35)';
      ctx.fillRect(21 + i * 24.4 + 21, 20, 3, 222);
    }
    // curved iron bands
    ctx.strokeStyle = '#3c2a33';
    ctx.lineWidth = 10;
    for (const yy of [78, 156, 218]) {
      ctx.beginPath();
      ctx.moveTo(18, yy + 10);
      ctx.quadraticCurveTo(80, yy - 9, 142, yy + 10);
      ctx.stroke();
      ctx.fillStyle = '#ffd05a';
      for (const xx of [32, 56, 80, 104, 128]) {
        ctx.beginPath();
        ctx.arc(xx, yy + 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    // ring handle
    ctx.strokeStyle = '#ffd15c';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(80, 147, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd15c';
    ctx.beginPath();
    ctx.arc(80, 128, 7, 0, Math.PI * 2);
    ctx.fill();
  });
}

function makeFlagTexture(a, b, glyph = 'star') {
  return makeCanvasTexture(192, 112, (ctx, w, h) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = b;
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillRect(0, 0, 10, h);
    if (glyph === 'star') {
      ctx.fillStyle = b;
      ctx.beginPath();
      const cx = 96, cy = 46, R = 26, r = 11;
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? R : r;
        ctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      // crown emblem
      ctx.fillStyle = b;
      ctx.beginPath();
      ctx.moveTo(64, 62); ctx.lineTo(56, 30); ctx.lineTo(78, 48); ctx.lineTo(96, 22);
      ctx.lineTo(114, 48); ctx.lineTo(136, 30); ctx.lineTo(128, 62); ctx.closePath();
      ctx.fill();
      ctx.fillRect(62, 66, 68, 8);
    }
  });
}

function makeSignTexture(lines) {
  return makeCanvasTexture(512, 184, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const r = 26;
    ctx.beginPath();
    ctx.moveTo(r, 6); ctx.lineTo(w - r, 6); ctx.quadraticCurveTo(w - 6, 6, w - 6, r);
    ctx.lineTo(w - 6, h - r); ctx.quadraticCurveTo(w - 6, h - 6, w - r, h - 6);
    ctx.lineTo(r, h - 6); ctx.quadraticCurveTo(6, h - 6, 6, h - r);
    ctx.lineTo(6, r); ctx.quadraticCurveTo(6, 6, r, 6);
    ctx.closePath();
    ctx.fillStyle = '#9c6a44';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#6f452b';
    ctx.stroke();
    ctx.fillStyle = '#ffe8ba';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const n = lines.length;
    let fontSize = 44;
    const maxWidth = w - 96;
    ctx.font = `700 ${fontSize}px Fredoka, Nunito, sans-serif`;
    while (fontSize > 20 && lines.some((line) => ctx.measureText(line).width > maxWidth)) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px Fredoka, Nunito, sans-serif`;
    }
    lines.forEach((line, i) => {
      const y = h / 2 + (i - (n - 1) / 2) * (fontSize + 8);
      ctx.fillText(line, w / 2, y + 2);
    });
    ctx.fillStyle = '#ffd15c';
    ctx.beginPath(); ctx.arc(32, 32, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w - 32, 32, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(32, h - 32, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w - 32, h - 32, 7, 0, Math.PI * 2); ctx.fill();
  });
}

function makeGlowDiscTexture() {
  return makeCanvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

// ---------------------------------------------------------------------------
// Sky, lights, terrain, paths
// ---------------------------------------------------------------------------
function buildSky(scene) {
  const sunDir = new THREE.Vector3(0.2, 0.43, -0.88).normalize();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x2572d8) },
      uMid: { value: new THREE.Color(0x4dabec) },
      uHorizon: { value: new THREE.Color(0xaed8f2) },
      uWarm: { value: new THREE.Color(0xe9cba2) },
      uSunDir: { value: sunDir },
      uSunCol: { value: new THREE.Color(0xffedb4) },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDir = normalize(wp.xyz - cameraPosition);
        vec4 p = projectionMatrix * viewMatrix * wp;
        gl_Position = p.xyww;
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHorizon; uniform vec3 uWarm;
      uniform vec3 uSunDir; uniform vec3 uSunCol;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.25, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
        col = mix(col, uTop, smoothstep(0.22, 0.82, h));
        float hz = smoothstep(0.3, 0.0, abs(h - 0.02));
        col = mix(col, uWarm, hz * 0.16);
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        float sunAmount = pow(sd, 420.0) * 0.55 + pow(sd, 64.0) * 0.16 + pow(sd, 10.0) * 0.04;
        col = mix(col, uSunCol, clamp(sunAmount, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 18), skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -20;
  scene.add(sky);

  // A subtle sun halo (kept faint so facing the sun never blooms out)
  const glowTex = makeGlowDiscTexture();
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffe8b0, transparent: true, opacity: 0.09,
    depthWrite: false, depthTest: true, blending: THREE.NormalBlending, fog: false,
  }));
  sunSprite.position.copy(sunDir).multiplyScalar(360);
  sunSprite.scale.set(30, 30, 1);
  sunSprite.renderOrder = -18;
  scene.add(sunSprite);

  scene.fog = new THREE.Fog(0xa4cfe8, 74, 230);
  scene.background = new THREE.Color(0x5aa9dd);
  return { sky, sunDir };
}

function buildTerrain(scene) {
  const size = 236, seg = 168;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cDeep = new THREE.Color(0x55b964);
  const cGrass = new THREE.Color(0x72cb5a);
  const cBright = new THREE.Color(0x9adf60);
  const cWarm = new THREE.Color(0xc6dd68);
  const cSand = new THREE.Color(0xefd99a);
  const cRock = new THREE.Color(0x8c84a8);
  const cLush = new THREE.Color(0x86d765);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);

    const w1 = Math.sin(x * 0.075 + 0.6) * Math.cos(z * 0.061 - 0.4);
    const w2 = Math.sin(x * 0.16 - 1.2) * Math.sin(z * 0.14 + 0.5);
    tmp.copy(cDeep).lerp(cGrass, smoothstep(-0.65, 0.35, w1));
    tmp.lerp(cBright, smoothstep(0.0, 0.85, w1 * 0.6 + w2 * 0.4));
    const patch = smoothstep(0.25, 0.85, Math.sin(x * 0.11 + 1.7) * Math.cos(z * 0.1 + 0.9) + 0.15);
    tmp.lerp(cWarm, patch * 0.34);

    // lawn on castle plateau
    const e = castleEllipse(x, z);
    if (e < 1.36) tmp.lerp(cLush, (1 - smoothstep(0.7, 1.36, e)) * 0.5);

    // sandy banks along river and pool
    const rd = riverDist(x, z);
    const poolD = Math.hypot(x - WORLD.pool.x, z - WORLD.pool.z);
    const bank = Math.max(1 - smoothstep(6.6, 10.3, rd), 1 - smoothstep(8.6, 12.2, poolD));
    if (h < 1.35) tmp.lerp(cSand, clamp(bank, 0, 1) * 0.92);

    // rocky mountain rim
    if (h > 6.8 && e > 1.38) tmp.lerp(cRock, smoothstep(6.8, 17.5, h) * 0.82);
    // deep water bed
    if (h < 0.18) tmp.copy(cDeep).lerp(new THREE.Color(0x3b9d86), 0.55).lerp(cSand, 0.25);

    const n = 0.94 + 0.06 * Math.sin(x * 0.9 + z * 0.7);
    colors[i * 3] = tmp.r * n; colors[i * 3 + 1] = tmp.g * n; colors[i * 3 + 2] = tmp.b * n;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);

  // warm horizon plain under the far mountain ring
  const plain = new THREE.Mesh(
    new THREE.CircleGeometry(420, 48),
    new THREE.MeshLambertMaterial({ color: 0x7fc46f })
  );
  plain.rotation.x = -Math.PI / 2;
  plain.position.y = -4.2;
  plain.receiveShadow = false;
  scene.add(plain);
  return mesh;
}

function buildRibbon(points, width, opts = {}) {
  const curve = opts.curve || curveFrom(points);
  const n = opts.segments ?? Math.max(24, points.length * 12);
  const pos = [], col = [], uv = [], idx = [];
  const base = new THREE.Color(opts.color ?? 0xecd9a6);
  const alt = new THREE.Color(opts.colorAlt ?? 0xe0c993);
  const tmp = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const nx = -tan.z, nz = tan.x;
    const w = (opts.widthFn ? opts.widthFn(t) : width) * 0.5;
    for (const s of [-1, 1]) {
      const x = p.x + nx * w * s, z = p.z + nz * w * s;
      let y;
      if (opts.flatY != null) y = opts.flatY;
      else if (opts.yFn) y = opts.yFn(x, z, t);
      else {
        const edge = Math.abs(s);
        y = terrainHeight(x, z) + (opts.offset ?? 0.085) - edge * (opts.edgeDrop ?? 0.035);
      }
      pos.push(x, y, z);
      uv.push(s * 0.5 + 0.5, t * (opts.uvScale ?? 10));
      const band = Math.floor(t * (opts.bands ?? 24)) % 2 === 0 ? 0.55 : 0.98;
      tmp.copy(base).lerp(alt, band);
      col.push(tmp.r, tmp.g, tmp.b);
    }
    if (i < n) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildPaths(scene) {
  const mat = new THREE.MeshLambertMaterial({
    vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const meshes = [];
  const widths = [2.7, 2.0, 2.0, 1.75, 1.75];
  PATHS.forEach((p, i) => {
    const geo = buildRibbon(p, widths[i] ?? 2.0, { segments: Math.max(30, p.length * 13), offset: 0.09, color: i === 0 ? 0xefdcab : 0xe6d09d });
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    scene.add(m);
    meshes.push(m);
  });
  // short courtyard approach to the keep door
  const keepPath = buildRibbon([[0, -37], [0, -42.5], [0, -48.1]], 2.5, { segments: 16, offset: 0.095, color: 0xefdcab });
  const km = new THREE.Mesh(keepPath, mat);
  km.receiveShadow = true;
  scene.add(km);
  meshes.push(km);

  // Castle courtyard plaza
  const plazaGroup = new THREE.Group();
  const py = WORLD.castle.top + 0.045;
  plazaGroup.position.set(0, py, -38.5);
  const disc = addMesh(plazaGroup, new THREE.CircleGeometry(6.7, 44), new THREE.MeshLambertMaterial({ color: 0xe4d3b4 }), [0, 0, 0], [1, 1, 1], [-Math.PI / 2, 0, 0], false, true);
  const ringMat = new THREE.MeshLambertMaterial({ color: 0xc6b089, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  addMesh(plazaGroup, new THREE.RingGeometry(4.6, 4.95, 44), ringMat, [0, 0.015, 0], [1, 1, 1], [-Math.PI / 2, 0, 0], false, false);
  addMesh(plazaGroup, new THREE.RingGeometry(1.7, 1.95, 32), ringMat, [0, 0.018, 0], [1, 1, 1], [-Math.PI / 2, 0, 0], false, false);
  const starGeo = new THREE.CircleGeometry(1.05, 8);
  const star = addMesh(plazaGroup, starGeo, standard(0xf2c45a, { roughness: 0.5, metalness: 0.25 }), [0, 0.02, 0], [1, 1, 1], [-Math.PI / 2, 0, Math.PI / 8], false, false);
  star.receiveShadow = false;
  scene.add(plazaGroup);
  return { meshes, plazaGroup };
}

// ---------------------------------------------------------------------------
// Water: river, pool, waterfall and upper pond
// ---------------------------------------------------------------------------
function makeWaterMaterial(mode) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uMode: { value: mode },
      uShallow: { value: new THREE.Color(0x62d8e4) },
      uDeep: { value: new THREE.Color(0x1b8fd0) },
      uFoam: { value: new THREE.Color(0xd6f3fc) },
    },
    vertexShader: /* glsl */`
      uniform float uTime;
      uniform float uMode;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec3 p = position;
        if (uMode < 0.5) {
          p.y += sin(uv.y * 5.0 + uTime * 1.4) * 0.035 + sin(uv.x * 8.0 - uTime * 1.1) * 0.02;
        }
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform float uMode;
      uniform vec3 uShallow; uniform vec3 uDeep; uniform vec3 uFoam;
      varying vec2 vUv; varying vec3 vWorld;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), u.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
      }
      void main() {
        float t = uTime;
        float across = abs(vUv.x - 0.5) * 2.0;
        float n1 = noise(vec2(vUv.x * 7.0 + t * 0.25, vUv.y * 9.0 - t * 0.9));
        float n2 = noise(vec2(vUv.x * 16.0 - t * 0.3, vUv.y * 18.0 - t * 1.5));
        float wave = 0.5 + 0.5 * sin(vUv.y * 24.0 - t * 2.2 + sin(vUv.x * 14.0 + t * 0.6) * 1.6);
        vec3 col = mix(uDeep, uShallow, smoothstep(0.1, 0.85, across * 0.8 + n1 * 0.35));
        float streaks = smoothstep(0.62, 0.9, n1 * 0.6 + n2 * 0.5 + wave * 0.22);
        col = mix(col, uFoam, streaks * (0.13 + across * 0.16));
        float sparkle = pow(max(0.0, sin(vUv.x * 60.0 + t * 2.0 + n1 * 9.0) * sin(vUv.y * 44.0 - t * 2.4 + n2 * 8.0)), 12.0);
        col += uFoam * sparkle * 0.14;
        float edgeFoam;
        if (uMode > 0.5) {
          float r = length(vUv - 0.5) * 2.0;
          edgeFoam = smoothstep(0.72, 0.98, r + (n1 - 0.5) * 0.16);
          col = mix(uDeep, uShallow, smoothstep(0.1, 0.75, r * 0.8 + n1 * 0.3));
        } else {
          edgeFoam = smoothstep(0.68, 0.99, across + (n1 - 0.5) * 0.22);
        }
        col = mix(col, uFoam, edgeFoam * 0.48);
        float alpha = mix(0.86, 0.96, edgeFoam);
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

function makeWaterfallMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(0x2fa2d8) },
      uLight: { value: new THREE.Color(0x7fd8ee) },
      uFoam: { value: new THREE.Color(0xd4f2fb) },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform vec3 uDeep; uniform vec3 uLight; uniform vec3 uFoam;
      varying vec2 vUv;
      float hash(float n) { return fract(sin(n) * 43758.5453); }
      float hash2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash2(i), hash2(i + vec2(1,0)), u.x), mix(hash2(i + vec2(0,1)), hash2(i + vec2(1,1)), u.x), u.y);
      }
      void main() {
        float x = vUv.x, y = vUv.y;
        float t = uTime;
        float lane = floor(x * 17.0);
        float speed = 1.5 + hash(lane) * 1.4;
        float n = noise(vec2(x * 11.0 + sin(y * 9.0 - t * 3.0) * 0.2, y * 7.0 - t * speed));
        float n2 = noise(vec2(x * 26.0, y * 16.0 - t * 3.6));
        float ribbons = 0.5 + 0.5 * sin(x * 34.0 + sin(y * 13.0 - t * 3.4) * 1.2 + hash(lane) * 5.0);
        float foam = smoothstep(0.3, 0.78, n * 0.58 + n2 * 0.34 + ribbons * 0.3 + y * 0.22);
        vec3 col = mix(uDeep, uLight, clamp(y * 0.55 + n * 0.45, 0.0, 1.0));
        col = mix(col, uFoam, foam * 0.56);
        float edge = smoothstep(0.0, 0.08, x) * smoothstep(1.0, 0.92, x);
        float alpha = mix(0.8, 0.95, foam) * edge;
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

function buildWater(scene) {
  const riverMat = makeWaterMaterial(0);
  const poolMat = makeWaterMaterial(1);
  const fallMat = makeWaterfallMaterial();
  const waterY = WORLD.waterY;

  // River ribbon
  const riverPts = RIVER.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const riverCurve = new THREE.CatmullRomCurve3(riverPts, false, 'catmullrom', 0.3);
  const riverGeo = buildRibbon(null, 12.2, {
    curve: riverCurve, segments: 150, flatY: waterY + 0.02, edgeDrop: 0,
  });
  // re-map uv.y to follow arc length & keep u across the ribbon
  const river = new THREE.Mesh(riverGeo, riverMat);
  river.renderOrder = 2;
  river.frustumCulled = false;
  scene.add(river);

  // Pool disk
  const poolGeo = new THREE.PlaneGeometry(16.6, 16.6, 22, 22);
  poolGeo.rotateX(-Math.PI / 2);
  const pool = new THREE.Mesh(poolGeo, poolMat);
  pool.position.set(WORLD.pool.x, waterY + 0.025, WORLD.pool.z);
  pool.renderOrder = 2;
  scene.add(pool);

  // Upper pond on top of the waterfall mesa
  const upperY = 14.36;
  const upperGeo = buildRibbon([[35, -118], [35, -106], [35.2, -96], [35, -89], [35, -84.25]], 5.8, {
    segments: 30, flatY: upperY, edgeDrop: 0, uvScale: 10,
  });
  const upper = new THREE.Mesh(upperGeo, riverMat);
  upper.renderOrder = 2;
  scene.add(upper);

  // Waterfall sheet (curved down the cliff)
  const fallW = WORLD.waterfall.width;
  const rows = 22, cols = 8;
  const fpos = [], fuv = [], fidx = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const y = lerp(14.36, 0.46, Math.pow(v, 1.06));
    const z = lerp(-84.1, -78.25, Math.pow(v, 1.7));
    const w = fallW * (0.9 + 0.25 * Math.sin(v * Math.PI * 0.5));
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const x = 35 + (u - 0.5) * w;
      const bulge = Math.sin(u * Math.PI) * (0.22 + 0.35 * v);
      fpos.push(x, y, z + bulge);
      fuv.push(u, v);
    }
    if (r < rows) {
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1;
        fidx.push(a, d, b, b, d, e);
      }
    }
  }
  const fallGeo = new THREE.BufferGeometry();
  fallGeo.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3));
  fallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2));
  fallGeo.setIndex(fidx);
  fallGeo.computeVertexNormals();
  const fall = new THREE.Mesh(fallGeo, fallMat);
  fall.renderOrder = 3;
  scene.add(fall);

  // Foam rings and faint mist at the base of the falls
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xd8f4fc, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide,
  });
  const foam1 = addMesh(scene, new THREE.RingGeometry(1.4, 3.6, 36), foamMat, [35, waterY + 0.07, -77.4], [1, 1, 1], [-Math.PI / 2, 0, 0], false, false);
  const foam2 = addMesh(scene, new THREE.RingGeometry(2.6, 4.7, 36), foamMat.clone(), [35, waterY + 0.065, -77.2], [1, 1, 1], [-Math.PI / 2, 0, 0], false, false);
  foam2.material.opacity = 0.1;
  foam1.renderOrder = 4; foam2.renderOrder = 4;
  const glowTex = makeGlowDiscTexture();
  const mistSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xe9f9ff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.NormalBlending,
  }));
  mistSprite.position.set(35, 1.9, -77.4);
  mistSprite.scale.set(7.5, 4.2, 1);
  scene.add(mistSprite);

  // Little foam strips where river bends around rocks
  const foamMatXZ = new THREE.MeshBasicMaterial({ color: 0xe9fdff, transparent: true, opacity: 0.3, depthWrite: false });

  return {
    riverMat, poolMat, fallMat, river, pool, upper, fall, foam1, foam2, mistSprite,
    update(dt, t) {
      riverMat.uniforms.uTime.value = t;
      poolMat.uniforms.uTime.value = t;
      fallMat.uniforms.uTime.value = t;
      const p1 = 1 + Math.sin(t * 2.3) * 0.07;
      foam1.scale.set(p1, p1, 1);
      const p2 = 1 + Math.sin(t * 1.8 + 1.2) * 0.09;
      foam2.scale.set(p2, p2, 1);
      foam2.material.opacity = 0.08 + 0.04 * Math.sin(t * 2.0 + 0.6);
      mistSprite.material.opacity = 0.12 + 0.035 * Math.sin(t * 1.7);
      mistSprite.scale.set(7.2 + Math.sin(t * 1.1) * 0.5, 4.0 + Math.sin(t * 1.4) * 0.35, 1);
    },
  };
}

// ---------------------------------------------------------------------------
// Waterfall mesa, mountains, clouds
// ---------------------------------------------------------------------------
function buildWaterfallCliff(scene, colliders) {
  const mesa = addMesh(scene, new THREE.CylinderGeometry(14.5, 19.6, 14.0, 10, 1, false), toon(0x8d80ac, { flatShading: true }),
    [35, 7.0, -98.5], [1, 1, 1], [0, 0.31, 0], true, true);
  mesa.receiveShadow = true;
  // grassy cap
  addMesh(scene, new THREE.CylinderGeometry(14.9, 15.1, 0.55, 10), toon(0x7dd064, { flatShading: true }),
    [35, 14.1, -98.5], [1, 1, 1], [0, 0.31, 0], true, true);
  // chunky buttress rocks flanking the falls
  const rocks = [
    [24.4, 3.1, -81.4, 4.1, 6.4, 3.6, 0x8c7fac],
    [26.6, 1.2, -78.8, 2.6, 2.2, 2.4, 0x998cb8],
    [45.2, 3.4, -81.2, 4.3, 7.0, 3.7, 0x8275a2],
    [43.0, 1.3, -78.7, 2.5, 2.2, 2.5, 0x9d90bb],
    [19.0, 1.4, -80.5, 3.0, 2.6, 3.2, 0x8c81a8],
    [51.4, 1.5, -80.8, 3.2, 2.8, 3.2, 0x887ca4],
  ];
  for (const [x, y, z, sx, sy, sz, col] of rocks) {
    addMesh(scene, new THREE.DodecahedronGeometry(1, 0), toon(col, { flatShading: true }), [x, y, z], [sx, sy, sz], [rr(-0.2, 0.2), rr(0, 2), rr(-0.15, 0.15)]);
  }
  // a few tiny pines on the mesa top for the skyline
  for (const [x, z, s] of [[24.2, -93, 0.95], [45.8, -94, 1.05], [41.0, -101, 0.8]]) {
    addMesh(scene, new THREE.CylinderGeometry(0.18, 0.26, 2.0, 6), toon(0x7b5139), [x, 14.3 + 0.9, z], [s, s, s]);
    addMesh(scene, new THREE.ConeGeometry(1.3, 2.6, 7), toon(0x44a95c, { flatShading: true }), [x, 14.3 + 2.5 * s, z], [s, s, s]);
    addMesh(scene, new THREE.ConeGeometry(0.95, 2.0, 7), toon(0x55bb65, { flatShading: true }), [x, 14.3 + 3.7 * s, z], [s, s, s]);
  }
  // small pool-edge boulders
  const poolRocks = [[25.3, -64.8, 1.3], [44.6, -65.6, 1.5], [45.2, -72.8, 1.15], [23.5, -71.7, 1.05], [32.0, -60.6, 0.75], [38.4, -60.0, 0.7]];
  for (const [x, z, s] of poolRocks) {
    const y = Math.max(terrainHeight(x, z), 0.1) + s * 0.45;
    addMesh(scene, new THREE.DodecahedronGeometry(1, 0), toon(pick([0x9b91b9, 0x8b80a7, 0xb0a5c6]), { flatShading: true }),
      [x, y, z], [s * 1.15, s * 0.85, s], [rr(0, 1), rr(0, 3), rr(0, 1)]);
  }
  colliders.push({ type: 'box', x: 35, z: -98.4, hx: 19.7, hz: 19.3, top: 22, camTop: 28, tag: 'cliff' });
  colliders.push({ type: 'circle', x: 24.4, z: -81.2, r: 3.8, top: 10, camTop: 10, tag: 'rock' });
  colliders.push({ type: 'circle', x: 45.2, z: -81.0, r: 4.0, top: 11, camTop: 11, tag: 'rock' });
}

function buildMountains(scene) {
  const count = 26;
  const geo = new THREE.ConeGeometry(1, 1, 7, 2);
  // Slightly rough silhouette via vertex jitter
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < 0.45) {
      const a = Math.atan2(pos.getZ(i), pos.getX(i));
      const k = 0.9 + 0.14 * Math.sin(a * 5.0 + y * 9.0);
      pos.setX(i, pos.getX(i) * k);
      pos.setZ(i, pos.getZ(i) * k);
    }
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const capInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), new THREE.MeshLambertMaterial({ color: 0xf7fbff, flatShading: true }), 16);
  const dummy = new THREE.Object3D();
  const palette = [0x6f8cc9, 0x7d99d6, 0x6585bd, 0x7b94c8, 0x6f9bb8, 0x749fbd];
  let caps = 0;
  const r2 = mulberry32(9127);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (r2() - 0.5) * 0.18;
    const rad = 152 + r2() * 52;
    const h = 36 + r2() * 56;
    const w = 22 + r2() * 24;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    dummy.position.set(x, -5 + h / 2, z);
    dummy.scale.set(w, h, w);
    dummy.rotation.set(0, r2() * 6.28, 0);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, new THREE.Color(palette[Math.floor(r2() * palette.length)]));
    if (h > 58 && caps < 16) {
      const ch = h * 0.26;
      dummy.position.set(x, -5 + h - ch / 2 + 0.5, z);
      dummy.scale.set(w * 0.26, ch, w * 0.26);
      dummy.rotation.set(0, r2() * 6.28, 0);
      dummy.updateMatrix();
      capInst.setMatrixAt(caps++, dummy.matrix);
    }
  }
  capInst.count = caps;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  inst.frustumCulled = false;
  capInst.frustumCulled = false;
  scene.add(inst, capInst);
}

function buildClouds(scene) {
  const clusterCenters = [
    [-80, 46, -120, 1.35], [-20, 54, -160, 1.5], [55, 44, -130, 1.25], [118, 52, -70, 1.5],
    [128, 42, 25, 1.15], [85, 58, 120, 1.4], [5, 48, 150, 1.3], [-78, 56, 120, 1.45],
    [-132, 44, 25, 1.2], [-142, 50, -60, 1.35], [-45, 66, -170, 1.7], [42, 68, 168, 1.6],
  ];
  const puffs = [];
  const r2 = mulberry32(4451);
  for (const [cx, cy, cz, sc] of clusterCenters) {
    const n = 4 + Math.floor(r2() * 2);
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2);
      puffs.push({
        cx, cy, cz,
        ox: off * 8.2 * sc + (r2() - 0.5) * 2.5,
        oy: (r2() - 0.5) * 2.2 + (i === 1 || i === n - 2 ? 2.0 : 0),
        oz: (r2() - 0.5) * 4.0,
        sx: (6.0 + r2() * 3.6 + (i === 0 ? 1.5 : 0)) * sc,
        sy: (2.8 + r2() * 1.3) * sc,
        sz: (4.2 + r2() * 2.2) * sc,
        drift: 0.35 + r2() * 0.4,
      });
    }
  }
  const geo = new THREE.SphereGeometry(1, 10, 7);
  const mat = new THREE.MeshLambertMaterial({ color: 0xe9f3ff, emissive: 0x9cbbe3, emissiveIntensity: 0.18, fog: false });
  const inst = new THREE.InstancedMesh(geo, mat, puffs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < puffs.length; i++) {
    inst.setColorAt(i, new THREE.Color(i % 4 === 0 ? 0xfff8ef : 0xffffff));
  }
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.frustumCulled = false;
  scene.add(inst);
  function update(dt, t) {
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const x = p.cx + p.ox + Math.sin(t * 0.035 * p.drift + i) * 16;
      dummy.position.set(x, p.cy + p.oy + Math.sin(t * 0.15 + i) * 0.4, p.cz + p.oz);
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }
  update(0, 0);
  return { inst, update };
}

// End of part 1 — remaining builders are appended below.

// ---------------------------------------------------------------------------
// Cinderstone Keep — cream stone castle with purple & pink fairy-tale towers
// ---------------------------------------------------------------------------
function buildCastle(scene, colliders) {
  const castle = new THREE.Group();
  const CZ = -45;
  castle.position.set(WORLD.castle.x, WORLD.castle.top, CZ);
  scene.add(castle);

  const flags = [];
  const merlons = [];
  const windowMatrices = [];
  const dummy = new THREE.Object3D();

  const wallMat = toon(0xf4e8d3);
  const wallShade = toon(0xe9dabf);
  const trimMat = toon(0xd9c6a8);
  const plinthMat = toon(0xc9b7a2);
  const purpleRoof = toon(0x8a55d8, { flatShading: true });
  const pinkRoof = toon(0xf05fa3, { flatShading: true });
  const tealRoof = toon(0x22b3c7, { flatShading: true });
  const gold = standard(0xffcc52, { roughness: 0.32, metalness: 0.52, emissive: 0x573400, emissiveIntensity: 0.22 });
  const flagPole = toon(0xffe2a0, { emissive: 0x4a3210, emissiveIntensity: 0.1 });
  const darkWood = toon(0x6e402c);

  const windowTex = makeWindowTexture();
  const windowMat = new THREE.MeshBasicMaterial({
    map: windowTex, transparent: true, alphaTest: 0.03, depthWrite: false, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  const doorTex = makeDoorTexture();
  const doorMat = new THREE.MeshBasicMaterial({
    map: doorTex, transparent: true, alphaTest: 0.03, depthWrite: false, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });

  function addWindowLocal(x, y, z, ry, w) {
    windowMatrices.push({ x, y, z, ry, w });
  }

  function addMerlonLine(x1, z1, x2, z2, y, alongX, spacing = 1.78) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(1, Math.round(len / spacing));
    const step = len / n;
    const dx = (x2 - x1) / len, dz = (z2 - z1) / len;
    for (let i = 0; i < n; i++) {
      const d = (i + 0.5) * step;
      merlons.push({
        x: x1 + dx * d, z: z1 + dz * d, y: y + 0.42,
        sx: alongX ? 0.92 : 0.78, sz: alongX ? 0.78 : 0.92,
      });
    }
  }

  function addCollider(local) {
    if (local.type === 'box') {
      colliders.push({
        type: 'box', x: WORLD.castle.x + local.x, z: CZ + local.z,
        hx: local.hx, hz: local.hz, top: WORLD.castle.top + local.top,
        camTop: WORLD.castle.top + (local.camTop ?? local.top), tag: local.tag || 'castle',
      });
    } else {
      colliders.push({
        type: 'circle', x: WORLD.castle.x + local.x, z: CZ + local.z, r: local.r,
        top: WORLD.castle.top + local.top, camTop: WORLD.castle.top + (local.camTop ?? local.top), tag: local.tag || 'castle',
      });
    }
  }

  function addFlag(parent, x, y, z, colorA, colorB, glyph = 'star', scale = 1) {
    // pole
    const poleH = 2.5 * scale;
    addMesh(parent, G.cylLow, flagPole, [x, y + poleH / 2, z], [0.055 * scale, poleH, 0.055 * scale]);
    addMesh(parent, G.sphereLow, gold, [x, y + poleH + 0.05, z], [0.13 * scale, 0.13 * scale, 0.13 * scale]);
    // cloth
    const w = 2.15 * scale, h = 1.22 * scale;
    const geo = new THREE.PlaneGeometry(w, h, 9, 3);
    geo.translate(w / 2, 0, 0);
    const mat = new THREE.MeshBasicMaterial({ map: makeFlagTexture(colorA, colorB, glyph), side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    const base = geo.attributes.position.array.slice();
    mesh.position.set(x + 0.04, y + poleH - h / 2 - 0.08, z);
    mesh.castShadow = false;
    parent.add(mesh);
    flags.push({ mesh, base, phase: flags.length * 1.37, w, amp: 0.24 * scale });
  }

  function addTower(cfg) {
    const { x, z, r, height, roofH, roofMat, flag = null, windows = true, winAngles = [0, 0.95, -0.95], name = '' } = cfg;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    castle.add(g);
    // body
    const body = addMesh(g, new THREE.CylinderGeometry(r * 0.89, r, height, 12), wallMat, [0, height / 2, 0]);
    body.receiveShadow = true;
    // base and cornice
    addMesh(g, new THREE.CylinderGeometry(r * 1.08, r * 1.13, 0.95, 12), plinthMat, [0, 0.475, 0]);
    addMesh(g, new THREE.CylinderGeometry(r * 1.13, r * 1.02, 0.5, 12), trimMat, [0, height - 0.25, 0]);
    // little dentil blocks under cornice (skip for perf)
    // roof
    addMesh(g, new THREE.CylinderGeometry(r * 1.28, r * 1.28, 0.22, 12), gold, [0, height + 0.11, 0]);
    addMesh(g, new THREE.ConeGeometry(r * 1.36, roofH, 12), roofMat, [0, height + 0.18 + roofH / 2, 0], [1, 1, 1], [0, 0.26, 0]);
    addMesh(g, new THREE.SphereGeometry(1, 10, 8), gold, [0, height + 0.25 + roofH, 0], [0.24, 0.24, 0.24]);
    if (windows) {
      const yfs = cfg.winYs || [0.46, 0.7];
      const w = clamp(r * 0.34, 0.62, 0.86);
      for (const a of winAngles) {
        for (const yf of yfs) {
          const y = height * yf;
          const rad = lerp(r, r * 0.89, yf) + 0.035;
          addWindowLocal(x + Math.sin(a) * rad, y, z + Math.cos(a) * rad, a, w);
        }
      }
      // A door/window facing the courtyard on the inside of the tower
      if (cfg.courtWindow) {
        const a = cfg.courtWindow;
        const rad = r * 0.98 + 0.035;
        addWindowLocal(x + Math.sin(a) * rad, 2.1, z + Math.cos(a) * rad, a, w * 1.35);
      }
    }
    if (flag) addFlag(g, 0, height + roofH + 0.22, 0, flag[0], flag[1], flag[2] || 'star', 1.05);
    addCollider({ type: 'circle', x, z, r: r * 1.06, top: height + roofH, camTop: height + roofH + 0.4, tag: 'tower' });
    return g;
  }

  function buildWall(cx, cz, sx, sz, H, opts = {}) {
    const y0 = opts.y0 || 0;
    const body = addMesh(castle, G.box, wallMat, [cx, y0 + H / 2, cz], [sx, H, sz]);
    body.receiveShadow = true;
    addMesh(castle, G.box, plinthMat, [cx, y0 + 0.35, cz], [sx + 0.16, 0.7, sz + 0.16]);
    addMesh(castle, G.box, trimMat, [cx, y0 + H - 0.14, cz], [sx + 0.3, 0.28, sz + 0.3]);
    if (opts.merlons !== false) {
      if (sx >= sz) addMerlonLine(cx - sx / 2 + 0.55, cz, cx + sx / 2 - 0.55, cz, y0 + H, true);
      else addMerlonLine(cx, cz - sz / 2 + 0.55, cx, cz + sz / 2 - 0.55, y0 + H, false);
    }
    if (opts.collider !== false) addCollider({ type: 'box', x: cx, z: cz, hx: sx / 2, hz: sz / 2, top: y0 + H + 0.9, tag: 'wall' });
  }

  // ---- Perimeter walls ----
  const H_WALL = 5.2;
  // front left / right segments (gap between gate towers)
  buildWall(-10.2, 15, 9.2, 1.5, H_WALL);
  buildWall(10.2, 15, 9.2, 1.5, H_WALL);
  // side walls
  buildWall(-14.5, -1, 1.5, 32.4, H_WALL);
  buildWall(14.5, -1, 1.5, 32.4, H_WALL);
  // back wall
  buildWall(0, -17, 29.2, 1.5, H_WALL);

  // Gatehouse bridge over the entrance
  const gate = new THREE.Group();
  castle.add(gate);
  addMesh(gate, G.box, wallMat, [0, 7.35, 15], [10.6, 2.7, 2.5]);
  addMesh(gate, G.box, trimMat, [0, 8.78, 15], [10.9, 0.32, 2.8]);
  addMesh(gate, G.box, plinthMat, [0, 6.05, 15], [10.7, 0.25, 2.65]);
  addMerlonLine(-4.25, 15, 4.25, 15, 8.92, true, 1.7);
  // Purple knight emblem above the gate (matte so it never reads as a gem)
  addMesh(gate, new THREE.CircleGeometry(0.82, 28), gold, [0, 7.42, 16.29], [1, 1, 1], [0, 0, 0], false, false);
  addMesh(gate, new THREE.CircleGeometry(0.62, 28), toon(0x6f42d4), [0, 7.42, 16.31], [1, 1, 1], [0, 0, 0], false, false);
  addMesh(gate, new THREE.OctahedronGeometry(1, 0), toon(0x8a6a4d, { flatShading: true }), [0, 7.42, 16.37], [0.34, 0.34, 0.08], [0, 0, 0], false, false);
  // Small hanging banners either side of the emblem
  for (const s of [-1, 1]) {
    const bGeo = new THREE.PlaneGeometry(0.72, 1.55, 2, 4);
    bGeo.translate(0, -0.775, 0);
    const bMat = new THREE.MeshBasicMaterial({ map: makeFlagTexture(s < 0 ? '#6f42d4' : '#e8549e', '#ffd15c', 'crown'), side: THREE.DoubleSide, toneMapped: false });
    const bm = new THREE.Mesh(bGeo, bMat);
    bm.position.set(s * 3.35, 8.45, 16.28);
    gate.add(bm);
    flags.push({ mesh: bm, base: bGeo.attributes.position.array.slice(), phase: s + 2.2, w: 0.72, h: 1.55, amp: 0.09, hanging: true });
  }

  // ---- Towers ----
  // Gate towers
  addTower({ x: -5.5, z: 15, r: 2.45, height: 10.9, roofH: 4.8, roofMat: pinkRoof, flag: ['#ff6fae', '#fff0bd', 'star'], winAngles: [0, 0.95], winYs: [0.5, 0.72], courtWindow: 0.85 });
  addTower({ x: 5.5, z: 15, r: 2.45, height: 10.9, roofH: 4.8, roofMat: pinkRoof, flag: ['#39bfd4', '#fff3c4', 'star'], winAngles: [0, -0.95], winYs: [0.5, 0.72], courtWindow: -0.85 });
  // Front corner towers
  addTower({ x: -14.5, z: 15, r: 3.05, height: 12.0, roofH: 5.6, roofMat: purpleRoof, flag: ['#8f5be0', '#ffe17a', 'star'], winAngles: [0, 0.9, 1.8], winYs: [0.48, 0.7] });
  addTower({ x: 14.5, z: 15, r: 3.05, height: 12.0, roofH: 5.6, roofMat: purpleRoof, flag: ['#ff6fae', '#fff0bd', 'crown'], winAngles: [0, -0.9, -1.8], winYs: [0.48, 0.7] });
  // Back corner towers
  addTower({ x: -14.5, z: -17, r: 2.9, height: 11.2, roofH: 5.2, roofMat: purpleRoof, winAngles: [-0.5, 1.1, 2.2], winYs: [0.5, 0.72] });
  addTower({ x: 14.5, z: -17, r: 2.9, height: 11.2, roofH: 5.2, roofMat: purpleRoof, winAngles: [0.5, -1.1, -2.2], winYs: [0.5, 0.72] });

  // ---- The Keep ----
  const keep = new THREE.Group();
  keep.position.set(0, 0, -8.5);
  castle.add(keep);
  const KH = 11.6;
  const keepBody = addMesh(keep, G.box, wallMat, [0, KH / 2, 0], [14, KH, 10]);
  keepBody.receiveShadow = true;
  addMesh(keep, G.box, plinthMat, [0, 0.55, 0], [14.25, 1.1, 10.25]);
  addMesh(keep, G.box, trimMat, [0, KH - 0.2, 0], [14.45, 0.4, 10.45]);
  addMesh(keep, G.box, wallShade, [0, 5.6, 0], [14.3, 0.35, 10.3]);
  addMerlonLine(-6.5, 5, 6.5, 5, KH, true);
  addMerlonLine(-6.5, -5, 6.5, -5, KH, true);
  addMerlonLine(-7, -4.5, -7, 4.5, KH, false);
  addMerlonLine(7, -4.5, 7, 4.5, KH, false);
  addCollider({ type: 'box', x: 0, z: -8.5, hx: 7.22, hz: 5.2, top: 23.5, camTop: 27.5, tag: 'keep' });

  // Big front door
  const door = addMesh(keep, new THREE.PlaneGeometry(1, 1.55), doorMat, [0, 2.12, 5.06], [2.72, 2.72, 1], [0, 0, 0], false, false);
  door.renderOrder = 1;
  // Stone doorstep
  addMesh(keep, G.box, trimMat, [0, 0.22, 5.55], [3.5, 0.44, 1.2]);
  // Windows on the keep facade
  for (const x of [-4.25, 4.25]) {
    addWindowLocal(x, 7.1, -8.5 + 5.04, 0, 0.95);
    addWindowLocal(x, 9.6, -8.5 + 5.04, 0, 0.9);
  }
  for (const sx of [-1, 1]) {
    for (const zz of [-2.7, 2.3]) {
      addWindowLocal(sx * 7.04, 7.3, -8.5 + zz, sx * Math.PI / 2, 0.9);
    }
  }

  // Central great tower
  const towerG = new THREE.Group();
  towerG.position.set(0, 0, 0);
  keep.add(towerG);
  const mainTower = addMesh(towerG, new THREE.CylinderGeometry(2.75, 3.3, 19.2, 14), wallMat, [0, 9.6, 0]);
  mainTower.receiveShadow = true;
  addMesh(towerG, new THREE.CylinderGeometry(3.5, 3.1, 0.7, 14), trimMat, [0, 19.0, 0]);
  addMesh(towerG, new THREE.CylinderGeometry(3.55, 3.55, 0.26, 14), gold, [0, 19.45, 0]);
  addMesh(towerG, new THREE.ConeGeometry(4.35, 6.5, 14), pinkRoof, [0, 19.55 + 3.25, 0], [1, 1, 1], [0, 0.22, 0]);
  addMesh(towerG, G.sphere, gold, [0, 26.3, 0], [0.34, 0.34, 0.34]);
  addWindowLocal(0, 14.6, -8.5 + 3.24, 0, 0.95);
  addWindowLocal(0, 17.2, -8.5 + 2.94, 0, 0.8);
  addWindowLocal(Math.sin(1.35) * 2.8, 15.6, -8.5 + Math.cos(1.35) * 2.8, 1.35, 0.8);
  addWindowLocal(-Math.sin(1.35) * 2.8, 15.6, -8.5 + Math.cos(1.35) * 2.8, -1.35, 0.8);
  addFlag(towerG, 0, 26.35, 0, '#7b47d8', '#ffd15c', 'star', 1.25);

  // Side turrets hugging the keep
  const turretCoords = [[-6.55, -1.2, tealRoof], [6.55, -1.2, tealRoof]];
  for (const [tx, tz, rMat] of turretCoords) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    keep.add(tg);
    addMesh(tg, new THREE.CylinderGeometry(1.52, 1.86, 14.3, 10), wallMat, [0, 7.15, 0]);
    addMesh(tg, new THREE.CylinderGeometry(2.02, 1.62, 0.36, 10), trimMat, [0, 13.95, 0]);
    addMesh(tg, new THREE.ConeGeometry(2.3, 4.3, 10), rMat, [0, 16.25, 0], [1, 1, 1], [0, 0.3, 0]);
    addMesh(tg, G.sphere, gold, [0, 18.5, 0], [0.2, 0.2, 0.2]);
    const a = Math.sign(tx) * 0.65;
    addWindowLocal(tx + Math.sin(a) * 1.82, 8.7, -8.5 + tz + Math.cos(a) * 1.82, a, 0.62);
    addWindowLocal(tx + Math.sin(a * 2.2) * 1.7, 11.4, -8.5 + tz + Math.cos(a * 2.2) * 1.7, a * 2.2, 0.58);
    addCollider({ type: 'circle', x: tx, z: -8.5 + tz, r: 1.95, top: 18.5, camTop: 19, tag: 'turret' });
  }

  // Courtyard blossom trees in the back corners (outside the keep footprint)
  for (const [tx, tz, s, col] of [[-11.2, 9.4, 1.05, 0xff9aca], [11.2, 9.2, 0.95, 0xffb2d8]]) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    castle.add(tg);
    addMesh(tg, new THREE.CylinderGeometry(0.18, 0.3, 1.8, 7), toon(0x7b4f38), [0, 0.9, 0]);
    addMesh(tg, new THREE.IcosahedronGeometry(1, 1), toon(col, { flatShading: true }), [0, 2.55, 0], [1.15 * s, 1.0 * s, 1.15 * s]);
    addMesh(tg, new THREE.IcosahedronGeometry(1, 1), toon(0xffc1e0, { flatShading: true }), [0.55 * s, 2.9 * s, 0.2], [0.65 * s, 0.6 * s, 0.65 * s]);
    addMesh(tg, new THREE.IcosahedronGeometry(1, 1), toon(0xff8ec4, { flatShading: true }), [-0.6 * s, 2.5 * s, -0.15], [0.6 * s, 0.55 * s, 0.6 * s]);
    addCollider({ type: 'circle', x: tx, z: tz, r: 0.55, top: 4.6, tag: 'tree' });
  }

  // Small flower bushes inside the courtyard for color
  const bushMat = toon(0x4fc26a, { flatShading: true });
  for (const [x, z, s] of [[-12.3, 12.2, 0.9], [12.3, 12.4, 0.8], [12.6, 3.0, 0.75], [-12.5, 7.0, 0.7]]) {
    addMesh(castle, new THREE.IcosahedronGeometry(1, 1), bushMat, [x, s * 0.65, z], [s, s * 0.8, s]);
  }

  // Instantiate battlements
  const merlonInst = new THREE.InstancedMesh(G.box, wallMat, merlons.length);
  merlons.forEach((m, i) => {
    dummy.position.set(m.x, m.y, m.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(m.sx, 0.84, m.sz);
    dummy.updateMatrix();
    merlonInst.setMatrixAt(i, dummy.matrix);
  });
  merlonInst.castShadow = true;
  merlonInst.receiveShadow = true;
  castle.add(merlonInst);

  // Instantiate all windows in one draw call
  const winInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1.625), windowMat, windowMatrices.length);
  windowMatrices.forEach((wm, i) => {
    dummy.position.set(wm.x, wm.y, wm.z);
    dummy.rotation.set(0, wm.ry, 0);
    dummy.scale.set(wm.w, wm.w, 1);
    dummy.updateMatrix();
    winInst.setMatrixAt(i, dummy.matrix);
  });
  winInst.castShadow = false;
  winInst.receiveShadow = false;
  winInst.renderOrder = 1;
  castle.add(winInst);

  return { castle, flags };
}

// ---------------------------------------------------------------------------
// Floating islands and magical bounce flowers (pads)
// ---------------------------------------------------------------------------
function buildIslands(scene, colliders, platforms, cameraBlockers = []) {
  const decor = {
    moss: {
      tree: [4.0, -3.4], treeCol: 0xff9dcc, bush: [-4.6, 2.0], bushCol: 0x4fc76e,
      flowers: [[3.9, 2.7, 0xff8cc6], [-4.5, 3.1, 0xffe066], [0.3, 5.5, 0xffffff], [4.8, -0.2, 0xc39bff]],
      rocks: [[-2.4, 4.5], [4.4, 1.0]], stoneCols: [0x7a604c, 0x6f5846, 0x826852],
    },
    roost: {
      tree: [-3.5, -3.0], treeCol: 0xffb455, bush: [3.7, 3.4], bushCol: 0x66ca6d,
      flowers: [[-4.2, -0.2, 0xffe066], [2.2, 4.4, 0xff8cc6], [-0.8, 4.6, 0xffffff], [4.6, 0.7, 0xffa36b]],
      rocks: [[-4.8, 1.6], [1.8, 4.9]], stoneCols: [0x87694f, 0x755d48, 0x80654e],
    },
    crown: {
      tree: [4.4, -3.0], treeCol: 0xffd166, bush: [-4.0, 3.5], bushCol: 0x4fc76e,
      flowers: [[-4.8, -2.0, 0xffd35a], [1.5, 5.2, 0xff8cc6], [5.1, 1.2, 0xffffff], [-2.1, 5.4, 0xc39bff]],
      rocks: [[4.6, 2.4], [-5.0, 1.0]], stoneCols: [0x735b47, 0x85684f, 0x6d5644],
    },
  };

  for (const isl of WORLD.islands) {
    const g = new THREE.Group();
    g.position.set(isl.x, isl.top, isl.z);
    scene.add(g);
    const R = isl.r;
    // Camera blocker for the whole island body (grass cap through rocky underside)
    cameraBlockers.push({
      type: 'circle', x: isl.x, z: isl.z, r: R * 0.98,
      bottom: isl.top - 1.25 - R * 1.9, top: isl.top + 0.15, camTop: isl.top + 0.15, tag: 'island',
    });

    // Grass cap (top surface exactly at local y = 0)
    const cap = addMesh(g, new THREE.CylinderGeometry(R, R * 0.95, 0.85, 14, 1, false), toon(0x6fd35a, { flatShading: true }), [0, -0.425, 0]);
    cap.receiveShadow = true;
    // Earthy rim
    addMesh(g, new THREE.CylinderGeometry(R * 1.015, R * 0.86, 0.5, 14, 1, false), toon(0x9c6c50, { flatShading: true }), [0, -1.05, 0]);
    // Rocky underside
    const rockH = R * 1.85;
    addMesh(g, new THREE.ConeGeometry(R * 0.72, rockH, 9, 1), toon(0x8d72b5, { flatShading: true }), [0, -1.25 - rockH / 2, 0], [1, 1, 1], [Math.PI, 0.3, 0]);
    addMesh(g, new THREE.ConeGeometry(R * 0.5, rockH * 0.72, 7, 1), toon(0x745a9e, { flatShading: true }), [0.3, -1.5 - rockH * 0.36, 0.2], [1, 1, 1], [Math.PI, 0.9, 0]);

    // Magic rings on the lawn
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.NormalBlending });
    addMesh(g, new THREE.RingGeometry(R * 0.7, R * 0.76, 44), ringMat, [0, 0.035, 0], [1, 1, 1], [-Math.PI / 2, 0, 0], false, false);
    addMesh(g, new THREE.RingGeometry(R * 0.36, R * 0.4, 32), ringMat, [0, 0.036, 0], [1, 1, 1], [-Math.PI / 2, 0, 0], false, false);

    const d = decor[isl.id];

    // mini tree
    const tree = new THREE.Group();
    tree.position.set(d.tree[0], 0, d.tree[1]);
    g.add(tree);
    addMesh(tree, new THREE.CylinderGeometry(0.19, 0.32, 2.2, 7), toon(0x7c5139), [0, 1.1, 0]);
    addMesh(tree, new THREE.IcosahedronGeometry(1, 1), toon(d.treeCol, { flatShading: true }), [0, 3.1, 0], [1.65, 1.45, 1.65]);
    addMesh(tree, new THREE.IcosahedronGeometry(1, 1), toon(d.treeCol, { flatShading: true, emissive: d.treeCol, emissiveIntensity: 0.06 }), [0.95, 2.65, 0.25], [1.0, 0.9, 1.0]);
    addMesh(tree, new THREE.IcosahedronGeometry(1, 1), toon(d.treeCol, { flatShading: true }), [-0.85, 2.8, -0.25], [0.95, 0.85, 0.95]);
    colliders.push({ type: 'circle', x: isl.x + d.tree[0], z: isl.z + d.tree[1], r: 0.52, top: isl.top + 5.2, bottom: isl.top, camTop: isl.top + 5.5, tag: 'island-tree' });

    // bush
    addMesh(g, new THREE.IcosahedronGeometry(1, 1), toon(d.bushCol, { flatShading: true }), [d.bush[0], 0.55, d.bush[1]], [1.15, 0.8, 1.15]);
    addMesh(g, new THREE.IcosahedronGeometry(1, 1), toon(0x7bdc7f, { flatShading: true }), [d.bush[0] + 0.75, 0.42, d.bush[1] + 0.3], [0.7, 0.55, 0.7]);

    // flowers
    for (const [fx, fz, col] of d.flowers) {
      addMesh(g, G.cylLow, toon(0x4da65a), [fx, 0.24, fz], [0.035, 0.5, 0.035], [0, 0, 0], false, false);
      addMesh(g, new THREE.OctahedronGeometry(1, 0), toon(col, { flatShading: true }), [fx, 0.56, fz], [0.24, 0.16, 0.24], [0, fx, 0], false, false);
      addMesh(g, new THREE.OctahedronGeometry(1, 0), toon(0x8a6a45, { flatShading: true }), [fx, 0.62, fz], [0.08, 0.06, 0.08], [0, 0, 0], false, false);
    }

    // rocks
    for (const [rx, rz] of d.rocks) {
      addMesh(g, new THREE.DodecahedronGeometry(1, 0), toon(0xa59bc1, { flatShading: true }), [rx, 0.3, rz], [0.75, 0.5, 0.68], [0.4, rx, 0.2]);
    }

    // little tufts of grass around the rim
    for (let i = 0; i < 10; i++) {
      const a = i * 2.399 + 0.6;
      const rad = R * (0.55 + 0.32 * ((i * 37) % 10) / 10);
      addMesh(g, new THREE.ConeGeometry(0.11, 0.55, 4), toon(i % 2 ? 0x71ce5e : 0x5fbd55), [Math.cos(a) * rad, 0.26, Math.sin(a) * rad], [1, 0.8 + (i % 3) * 0.18, 1], [0, a, 0.08], false, false);
    }

    // hanging vines and leaves
    for (let i = 0; i < 5; i++) {
      const a = i * 1.35 + 0.4;
      const rad = R * (0.84 + 0.07 * (i % 2));
      const len = 2.0 + (i % 3) * 1.1;
      const vx = Math.cos(a) * rad, vz = Math.sin(a) * rad;
      addMesh(g, new THREE.CylinderGeometry(0.07, 0.035, len, 5), toon(0x4dae70, { flatShading: true }), [vx, -0.95 - len / 2, vz], [1, 1, 1], [0.08 * Math.sin(a), 0, 0.08 * Math.cos(a)], false, false);
      addMesh(g, new THREE.OctahedronGeometry(1, 0), toon(0x79d977, { flatShading: true }), [vx + 0.12 * Math.sin(a), -0.95 - len * 0.55, vz - 0.12 * Math.cos(a)], [0.32, 0.12, 0.22], [0.3, a, 0.2], false, false);
    }
    // Dull brown orbiting stones — only collectible gems should sparkle.
    const orbitStones = [];
    for (let i = 0; i < 3; i++) {
      const col = d.stoneCols[i];
      const shard = addMesh(g, new THREE.OctahedronGeometry(1, 0), toon(col, { flatShading: true }),
        [R * 0.9, -2.0 - i * 0.7, 0], [0.5, 0.95, 0.5], [0.3, 0, 0.3], false, false);
      orbitStones.push({ mesh: shard, angle: i * 2.1 + 0.4, radius: R * (0.86 + 0.08 * i), y: -1.8 - i * 0.85, speed: 0.16 + i * 0.05 });
    }

    platforms.push({ type: 'circle', x: isl.x, z: isl.z, r: R - 0.32, top: isl.top, id: 'island-' + isl.id });
    isl._orbit = orbitStones;
  }
}

function buildPads(scene, arcs, colliders) {
  const pads = [];
  const padColors = { moss: 0x2ed8cf, roost: 0xff78c6, crown: 0xffc64b };
  const leafMatA = toon(0x4fc06a, { flatShading: true });
  const leafMatB = toon(0x67d477, { flatShading: true });
  const stoneMat = toon(0xa699c0, { flatShading: true });
  const goldMat = standard(0xffcc52, { roughness: 0.3, metalness: 0.5, emissive: 0x573400, emissiveIntensity: 0.25 });
  const glowTex = makeGlowDiscTexture();

  for (const arc of arcs) {
    const isl = WORLD.islands.find((i) => i.id === arc.island);
    const col = padColors[isl.id];
    const g = new THREE.Group();
    g.position.set(arc.padX, arc.baseY + 0.03, arc.padZ);
    scene.add(g);
    // stone ring
    addMesh(g, new THREE.CylinderGeometry(1.95, 2.2, 0.3, 10), stoneMat, [0, 0.12, 0]);
    addMesh(g, new THREE.CylinderGeometry(1.62, 1.62, 0.12, 10), toon(0x8a7fa7), [0, 0.3, 0]);
    // petals / leaves around the rim
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      addMesh(g, G.sphereLow, i % 2 ? leafMatA : leafMatB, [Math.cos(a) * 1.72, 0.42, Math.sin(a) * 1.72], [0.52, 0.14, 0.92], [0.25, -a + Math.PI / 2, 0.15]);
    }
    // stem
    addMesh(g, new THREE.CylinderGeometry(0.72, 1.0, 0.55, 10), leafMatA, [0, 0.58, 0]);
    // bouncy cushion
    const cushion = addMesh(g, G.sphere, toon(col, { emissive: col, emissiveIntensity: 0.3 }), [0, 1.02, 0], [1.32, 0.46, 1.32]);
    const rim = addMesh(g, new THREE.TorusGeometry(0.92, 0.085, 8, 26), goldMat, [0, 1.34, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    // little golden star hovering above
    const star = addMesh(g, new THREE.OctahedronGeometry(1, 0), standard(0xffe074, { roughness: 0.25, metalness: 0.3, emissive: 0xffa600, emissiveIntensity: 0.7 }), [0, 3.15, 0], [0.24, 0.36, 0.24], [0, 0.4, 0.2], false, false);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.NormalBlending }));
    glow.position.set(0, 1.3, 0);
    glow.scale.set(4.0, 2.2, 1);
    g.add(glow);
    // tiny ring of flowers planted around stone
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.9;
      addMesh(g, G.sphereLow, toon(0xfff3c0), [Math.cos(a) * 2.25, 0.23, Math.sin(a) * 2.25], [0.16, 0.1, 0.16], [0, 0, 0], false, false);
    }
    pads.push({
      x: arc.padX, z: arc.padZ, baseY: arc.baseY, targetId: arc.island,
      targetX: arc.targetX, targetZ: arc.targetZ, targetTop: arc.targetTop,
      vx: arc.vx, vy: arc.vy, vz: arc.vz, flightTime: arc.T,
      group: g, cushion, rim, star, glow, press: 0, phase: pads.length * 2.1, color: col,
    });
  }
  return pads;
}

// ---------------------------------------------------------------------------
// Geometry merging helper (for chunky low-poly flowers)
// ---------------------------------------------------------------------------
function mergeGeos(items) {
  const positions = [], normals = [], indices = [];
  let offset = 0;
  for (const { geo, matrix } of items) {
    const g = geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) indices.push(g.index.getX(i) + offset);
    } else {
      for (let i = 0; i < p.count; i++) indices.push(i + offset);
    }
    offset += p.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setIndex(indices);
  return out;
}

// ---------------------------------------------------------------------------
// Windmill landmark
// ---------------------------------------------------------------------------
function buildWindmill(scene, colliders) {
  const wx = LAYOUT.windmill.x, wz = LAYOUT.windmill.z;
  const baseY = terrainHeight(wx, wz);
  const g = new THREE.Group();
  g.position.set(wx, baseY, wz);
  g.rotation.y = 0.82; // face the start meadow
  scene.add(g);

  const cream = toon(0xf3e3c8);
  const stone = toon(0xc6b3a4);
  const red = toon(0xe85a4f, { flatShading: true });
  const wood = toon(0x7a4f37);
  const gold = standard(0xffcc52, { roughness: 0.35, metalness: 0.45, emissive: 0x4a2d00, emissiveIntensity: 0.15 });

  addMesh(g, new THREE.CylinderGeometry(2.45, 2.85, 0.7, 12), stone, [0, 0.35, 0]);
  addMesh(g, new THREE.CylinderGeometry(1.95, 2.55, 6.6, 12), cream, [0, 4.0, 0]);
  addMesh(g, new THREE.CylinderGeometry(2.12, 2.05, 0.36, 12), toon(0xd9b98c), [0, 7.3, 0]);
  addMesh(g, new THREE.ConeGeometry(2.55, 3.1, 12), red, [0, 9.03, 0], [1, 1, 1], [0, 0.26, 0]);
  addMesh(g, G.sphere, gold, [0, 10.62, 0], [0.19, 0.19, 0.19]);

  // door + windows (planes facing local +z)
  const doorTex = makeDoorTexture();
  const doorMat = new THREE.MeshBasicMaterial({ map: doorTex, transparent: true, alphaTest: 0.03, depthWrite: false, toneMapped: false });
  addMesh(g, new THREE.PlaneGeometry(1, 1.55), doorMat, [0, 1.55, 2.57], [1.45, 1.45, 1], [0, 0, 0], false, false);
  const winMat = new THREE.MeshBasicMaterial({ map: makeWindowTexture(), transparent: true, alphaTest: 0.03, depthWrite: false, toneMapped: false });
  addMesh(g, new THREE.PlaneGeometry(1, 1.625), winMat, [0.1, 4.9, 2.39], [0.86, 0.86, 1], [0, 0.06, 0], false, false);
  addMesh(g, new THREE.PlaneGeometry(1, 1.625), winMat, [-2.12, 4.0, 0.1], [0.8, 0.8, 1], [0, -Math.PI / 2 + 0.15, 0], false, false);

  // Sails
  const hub = new THREE.Group();
  hub.position.set(0, 7.15, 3.25);
  g.add(hub);
  addMesh(hub, new THREE.CylinderGeometry(0.38, 0.5, 0.55, 10), wood, [0, 0, -0.08], [1, 1, 1], [Math.PI / 2, 0, 0]);
  addMesh(hub, G.sphere, gold, [0, 0, 0.22], [0.3, 0.3, 0.22]);
  const clothTex = makeCanvasTexture(64, 128, (ctx, w, h) => {
    ctx.fillStyle = '#fff1cf'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f28a4c';
    for (let i = 0; i < 4; i++) ctx.fillRect(0, 12 + i * 32, w, 12);
    ctx.fillStyle = 'rgba(122,79,55,0.35)';
    ctx.fillRect(0, 0, w, 5); ctx.fillRect(0, 0, 5, h); ctx.fillRect(w - 5, 0, 5, h); ctx.fillRect(0, h - 5, w, 5);
  });
  const clothMat = new THREE.MeshLambertMaterial({ map: clothTex, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = i * Math.PI / 2 + 0.35;
    hub.add(blade);
    addMesh(blade, G.box, wood, [0, 2.4, 0], [0.16, 4.6, 0.14]);
    addMesh(blade, new THREE.PlaneGeometry(1.12, 3.0), clothMat, [0.68, 2.9, 0.1], [1, 1, 1], [0, 0, 0], true, false);
    for (const yy of [1.45, 2.9, 4.35]) addMesh(blade, G.box, wood, [0.48, yy, 0.13], [1.05, 0.085, 0.08]);
  }
  colliders.push({ type: 'circle', x: wx, z: wz, r: 2.95, top: baseY + 11.5, camTop: baseY + 12, tag: 'windmill' });
  return { group: g, sails: hub, baseY };
}

// ---------------------------------------------------------------------------
// Woodland, flowers, rocks, mushrooms, fences, signs
// ---------------------------------------------------------------------------
function blockDistanceToLayout(x, z, opts = {}) {
  const padR = opts.padR ?? 5.6;
  for (const a of LAYOUT.arcs) {
    if (Math.hypot(x - a.padX, z - a.padZ) < padR) return true;
    if (distSeg(x, z, a.padX, a.padZ, a.targetX, a.targetZ) < (opts.arcR ?? 4.6)) return true;
  }
  for (const c of LAYOUT.cages) {
    if (Math.hypot(x - c.x, z - c.z) < (opts.cageR ?? 4.2)) return true;
  }
  for (const h of LAYOUT.healing) {
    if (Math.hypot(x - h.x, z - h.z) < (opts.healR ?? 2.2)) return true;
  }
  for (const e of LAYOUT.enemies) {
    if (Math.hypot(x - e.x, z - e.z) < (opts.enemyR ?? 2.8)) return true;
  }
  for (const gm of LAYOUT.gems) {
    if (Math.hypot(x - gm.x, z - gm.z) < (opts.gemR ?? 1.45)) return true;
  }
  return false;
}

function buildNature(scene, colliders, islands, windmill, cameraBlockers = []) {
  // ---------------- Trees ----------------
  const trees = [];
  const forestNoise = (x, z) => 0.55 + 0.45 * Math.sin(x * 0.09 + 1.1) * Math.cos(z * 0.08 - 0.5);
  function treeDensity(x, z) {
    if (x < -19 && z < -22) return 0.95;
    if (x < -27 && z >= -22 && z < 56) return 0.56;
    if (x > 50 && z > 20) return 0.56;
    if (x > 48 && z <= 20 && z > -30) return 0.42;
    if (x > 28 && z > 54) return 0.46;
    if (x < -30 && z > 54) return 0.46;
    if (z > 64) return 0.3;
    if (x > -28 && x < 32 && z > -20 && z < 48) return 0.11;
    return 0.3;
  }
  function treeAllowed(x, z, clearance = 0) {
    if (pathDist(x, z) < 4.4 + clearance) return false;
    if (riverDist(x, z) < 10.4 + clearance) return false;
    if (Math.hypot(x - WORLD.pool.x, z - WORLD.pool.z) < 13.2 + clearance) return false;
    if (castleEllipse(x, z) < 1.42 + clearance * 0.05) return false;
    if (Math.hypot(x + 47, z - 8) < 8.5) return false;
    if (Math.hypot(x - 0, z - 52) < 9) return false;
    if (Math.abs(x) < 7.5 && z > -21 && z < 58) return false;
    if (Math.hypot(x - 35, z + 84) < 12) return false;
    if (x > 15 && x < 55 && z < -79) return false;
    if (blockDistanceToLayout(x, z, { padR: 6.0, arcR: 5.2, cageR: 4.6, healR: 2.4, enemyR: 3.2, gemR: 1.7 })) return false;
    for (const t of trees) if (Math.hypot(x - t.x, z - t.z) < (t.s + 1.0) * 2.0) return false;
    return true;
  }
  let tries = 0;
  while (trees.length < 112 && tries < 9000) {
    tries++;
    const x = rr(-89, 89), z = rr(-89, 89);
    if (rand() > treeDensity(x, z) * forestNoise(x, z)) continue;
    if (!treeAllowed(x, z)) continue;
    // Keep airy gaps in denser zones
    const s = rr(0.78, 1.38);
    const pineChance = (x < -18 && z < -12) || z < -35 ? 0.55 : 0.16;
    const pine = rand() < pineChance;
    let col;
    const nearCastle = castleEllipse(x, z) < 2.05;
    const nearWater = riverDist(x, z) < 16 || Math.hypot(x - 35, z + 70) < 22;
    if (!pine && (nearCastle || nearWater) && rand() < 0.34) {
      col = pick([0xff9dcc, 0xffb4d8, 0xff8ec2, 0xffc4e1]);
    } else {
      col = pine ? pick([0x3b9c5c, 0x46ab63, 0x2f8f5a, 0x54b56b]) : pick([0x4ebd5c, 0x63cd63, 0x3fad62, 0x74d05e, 0x57c26d, 0x86d263]);
    }
    const isBlossom = col > 0xff0000 && !pine;
    const t = { x, z, s, pine, col, rot: rr(0, Math.PI * 2), ground: terrainHeight(x, z), isBlossom };
    trees.push(t);
  }

  const roundTrees = trees.filter((t) => !t.pine);
  const pineTrees = trees.filter((t) => t.pine);
  const dummy = new THREE.Object3D();

  // trunks
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1, 7);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x7b523a, flatShading: true });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  trees.forEach((t, i) => {
    const h = (t.pine ? 2.4 : 2.5) * t.s;
    dummy.position.set(t.x, t.ground + h / 2 - 0.1, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(t.s, h, t.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    colliders.push({ type: 'circle', x: t.x, z: t.z, r: 0.55 * t.s, top: t.ground + (t.pine ? 5.2 : 4.7) * t.s, camTop: t.ground + (t.pine ? 5.4 : 4.9) * t.s, tag: 'tree' });
  });
  trunks.castShadow = true;
  trunks.receiveShadow = false;
  scene.add(trunks);

  // round canopies (two blobs each)
  const icoGeo = new THREE.IcosahedronGeometry(1, 1);
  const canopyMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const canopies = new THREE.InstancedMesh(icoGeo, canopyMat, roundTrees.length * 2);
  let ci = 0;
  let lastCol = 0;
  for (const t of roundTrees) {
    const trunkH = 2.5 * t.s;
    const cy = t.ground + trunkH + 0.86 * t.s;
    dummy.position.set(t.x, cy, t.z);
    dummy.rotation.set(0.1 * Math.sin(t.rot), t.rot, 0.12 * Math.cos(t.rot));
    dummy.scale.set(1.66 * t.s, 1.34 * t.s, 1.66 * t.s);
    dummy.updateMatrix();
    canopies.setMatrixAt(ci, dummy.matrix);
    canopies.setColorAt(ci, new THREE.Color(t.col));
    ci++;
    const a = t.rot + 1.3;
    const col2 = new THREE.Color(t.col).offsetHSL(0, 0, t.isBlossom ? 0.06 : 0.05);
    dummy.position.set(t.x + Math.cos(a) * 0.78 * t.s, cy + 0.35 * t.s, t.z + Math.sin(a) * 0.78 * t.s);
    dummy.rotation.set(t.rot * 0.7, t.rot + 1, 0);
    dummy.scale.set(1.02 * t.s, 0.86 * t.s, 1.02 * t.s);
    dummy.updateMatrix();
    canopies.setMatrixAt(ci, dummy.matrix);
    canopies.setColorAt(ci, col2);
    ci++;
  }
  canopies.castShadow = true;
  canopies.receiveShadow = false;
  canopies.instanceColor.needsUpdate = true;
  scene.add(canopies);

  // pines (two stacked cones)
  const coneGeo = new THREE.ConeGeometry(1, 1, 7);
  const pineMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const pines = new THREE.InstancedMesh(coneGeo, pineMat, pineTrees.length * 2);
  let pi = 0;
  for (const t of pineTrees) {
    const base = t.ground + 2.4 * t.s;
    dummy.position.set(t.x, base + 1.05 * t.s, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(1.38 * t.s, 2.55 * t.s, 1.38 * t.s);
    dummy.updateMatrix();
    pines.setMatrixAt(pi, dummy.matrix);
    pines.setColorAt(pi, new THREE.Color(t.col));
    pi++;
    dummy.position.set(t.x, base + 2.33 * t.s, t.z);
    dummy.rotation.set(0, t.rot + 0.5, 0);
    dummy.scale.set(1.02 * t.s, 2.05 * t.s, 1.02 * t.s);
    dummy.updateMatrix();
    pines.setMatrixAt(pi, dummy.matrix);
    pines.setColorAt(pi, new THREE.Color(t.col).offsetHSL(0, 0.02, 0.06));
    pi++;
  }
  pines.castShadow = true;
  pines.receiveShadow = false;
  pines.instanceColor.needsUpdate = true;
  scene.add(pines);

  // ---------------- Bushes ----------------
  const bushes = [];
  let btries = 0;
  while (bushes.length < 86 && btries < 4000) {
    btries++;
    const x = rr(-88, 88), z = rr(-88, 88);
    if (pathDist(x, z) < 3.2) continue;
    if (riverDist(x, z) < 8.7 || Math.hypot(x - 35, z + 70) < 10.6) continue;
    if (castleEllipse(x, z) < 1.4) continue;
    if (Math.hypot(x, z - 52) < 5.5) continue;
    if (Math.hypot(x + 47, z - 8) < 5) continue;
    if (blockDistanceToLayout(x, z, { padR: 4.6, arcR: 3.2, cageR: 3.2, healR: 1.6, enemyR: 2.0, gemR: 1.4 })) continue;
    const s = rr(0.55, 1.15);
    let hit = false;
    for (const b of bushes) if (Math.hypot(x - b.x, z - b.z) < 2.2) { hit = true; break; }
    if (hit) continue;
    const col = rand() < 0.16 ? pick([0xff9dcc, 0xffb7dc, 0xc39bff]) : pick([0x45b662, 0x57c66d, 0x3ba65f, 0x6bcd72, 0x4fbc6e]);
    bushes.push({ x, z, s, col, g: terrainHeight(x, z), rot: rr(0, 6.28) });
  }
  const bushMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), bushes.length);
  bushes.forEach((b, i) => {
    dummy.position.set(b.x, b.g + b.s * 0.55, b.z);
    dummy.rotation.set(0, b.rot, 0);
    dummy.scale.set(b.s * 1.15, b.s * 0.82, b.s * 1.15);
    dummy.updateMatrix();
    bushMesh.setMatrixAt(i, dummy.matrix);
    bushMesh.setColorAt(i, new THREE.Color(b.col));
  });
  bushMesh.castShadow = true;
  bushMesh.instanceColor.needsUpdate = true;
  scene.add(bushMesh);

  // ---------------- Rocks ----------------
  const rocks = [];
  let rtries = 0;
  while (rocks.length < 40 && rtries < 3500) {
    rtries++;
    const x = rr(-87, 87), z = rr(-87, 87);
    if (pathDist(x, z) < 3.7) continue;
    if (riverDist(x, z) < 8.3 || Math.hypot(x - 35, z + 70) < 10.2) continue;
    if (castleEllipse(x, z) < 1.38) continue;
    if (Math.hypot(x, z - 52) < 5.5) continue;
    if (Math.hypot(x + 47, z - 8) < 5) continue;
    if (blockDistanceToLayout(x, z, { padR: 5, arcR: 3.6, cageR: 3.2, healR: 1.8, enemyR: 2.2, gemR: 1.6 })) continue;
    const s = rr(0.5, 1.5);
    let hit = false;
    for (const r of rocks) if (Math.hypot(x - r.x, z - r.z) < 3.0) { hit = true; break; }
    if (hit) continue;
    rocks.push({ x, z, s, col: pick([0x9c92b7, 0xb0a6c6, 0x877d9f, 0xc0b6d0, 0xa79cc0]), g: terrainHeight(x, z), rot: rr(0, 6.28), tilt: rr(-0.4, 0.4) });
  }
  // a few hand-placed scenic boulders near the start/ramp
  rocks.push({ x: -5.4, z: 51.5, s: 0.8, col: 0xa59bc1, g: terrainHeight(-5.4, 51.5), rot: 0.7, tilt: 0.2 });
  rocks.push({ x: 4.2, z: 36.5, s: 0.65, col: 0xb2a8c8, g: terrainHeight(4.2, 36.5), rot: 2.1, tilt: -0.25 });
  const rockMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), rocks.length);
  rocks.forEach((r, i) => {
    dummy.position.set(r.x, r.g + r.s * 0.42, r.z);
    dummy.rotation.set(r.tilt, r.rot, r.tilt * 0.5);
    dummy.scale.set(r.s * 1.1, r.s * 0.82, r.s);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(i, dummy.matrix);
    rockMesh.setColorAt(i, new THREE.Color(r.col));
    if (r.s > 1.05) colliders.push({ type: 'circle', x: r.x, z: r.z, r: r.s * 0.82, top: r.g + r.s * 1.0, camTop: r.g + r.s, tag: 'rock' });
  });
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  rockMesh.instanceColor.needsUpdate = true;
  scene.add(rockMesh);

  // ---------------- Flowers ----------------
  const flowerPalette = [0xff8cc6, 0xffe066, 0xffffff, 0xc39bff, 0xffa36b, 0x8fd9ff, 0xff7fb5, 0xfff3a8];
  const stemGeo = new THREE.CylinderGeometry(0.022, 0.032, 0.42, 4);
  const stemTpl = new THREE.Object3D();
  // Build five-petal geometry
  const petalItems = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(Math.cos(a) * 0.145, 0, Math.sin(a) * 0.145),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, -a, 0)),
      new THREE.Vector3(0.155, 0.06, 0.17)
    );
    petalItems.push({ geo: new THREE.OctahedronGeometry(1, 0), matrix: m });
  }
  const petalGeo = mergeGeos(petalItems);
  const flowerTotal = 440;
  const stems = new THREE.InstancedMesh(stemGeo, new THREE.MeshLambertMaterial({ color: 0x4ea65c }), flowerTotal);
  const petals = new THREE.InstancedMesh(petalGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), flowerTotal);
  const centers = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x8a6a45, flatShading: true }), flowerTotal);
  let fi = 0, ftries = 0;
  const tmpCol = new THREE.Color();
  while (fi < flowerTotal && ftries < 13000) {
    ftries++;
    const x = rr(-90, 90), z = rr(-90, 90);
    const patch = 0.5 + 0.5 * Math.sin(x * 0.19 + 1.3) * Math.sin(z * 0.17 - 0.6);
    if (rand() > 0.22 + patch * 0.78) continue;
    if (pathDist(x, z) < 1.9) continue;
    if (riverDist(x, z) < 7.4 || Math.hypot(x - 35, z + 70) < 9.6) continue;
    if (castleEllipse(x, z) < 1.36) continue;
    if (Math.hypot(x + 47, z - 8) < 3.6) continue;
    if (blockDistanceToLayout(x, z, { padR: 3.2, arcR: 1.6, cageR: 2.8, healR: 0.8, enemyR: 0.8, gemR: 0.8 })) continue;
    const g = terrainHeight(x, z);
    if (g < 0.55) continue;
    const sc = rr(0.72, 1.32);
    const rot = rr(0, 6.28);
    const cell = Math.sin(Math.floor(x / 7) * 127.1 + Math.floor(z / 7) * 311.7) * 43758.5453;
    const col = flowerPalette[Math.abs(Math.floor(cell)) % flowerPalette.length];
    tmpCol.set(col).offsetHSL(0, 0, rr(-0.04, 0.04));
    dummy.position.set(x, g + 0.21, z);
    dummy.rotation.set(rr(-0.1, 0.1), rot, rr(-0.1, 0.1));
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    stems.setMatrixAt(fi, dummy.matrix);
    dummy.position.set(x, g + 0.45, z);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    petals.setMatrixAt(fi, dummy.matrix);
    petals.setColorAt(fi, tmpCol);
    dummy.position.set(x, g + 0.47, z);
    dummy.scale.set(sc * 0.28, sc * 0.2, sc * 0.28);
    dummy.updateMatrix();
    centers.setMatrixAt(fi, dummy.matrix);
    fi++;
  }
  stems.count = fi; petals.count = fi; centers.count = fi;
  petals.instanceColor.needsUpdate = true;
  petals.receiveShadow = false;
  scene.add(stems, petals, centers);

  // ---------------- Grass tufts ----------------
  const grassGeo = new THREE.ConeGeometry(0.085, 0.58, 3);
  const grass = new THREE.InstancedMesh(grassGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), 700);
  const grassCols = [0x57ba50, 0x69c858, 0x4eb05a, 0x7dd160, 0x61c064];
  let gi = 0, gtries = 0;
  while (gi < 700 && gtries < 5000) {
    gtries++;
    const x = rr(-90, 90), z = rr(-90, 90);
    if (pathDist(x, z) < 2.0) continue;
    if (riverDist(x, z) < 7.5 || Math.hypot(x - 35, z + 70) < 9.5) continue;
    if (castleEllipse(x, z) < 1.36) continue;
    if (Math.hypot(x, z - 52) < 1.5) continue;
    if (blockDistanceToLayout(x, z, { padR: 3.2, arcR: 1.3, cageR: 2.8, healR: 0.6, enemyR: 0.6, gemR: 0.6 })) continue;
    const g = terrainHeight(x, z);
    if (g < 0.55) continue;
    const sc = rr(0.7, 1.35);
    dummy.position.set(x, g + 0.22 * sc, z);
    dummy.rotation.set(rr(-0.25, 0.25), rr(0, 6.28), rr(-0.25, 0.25));
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    grass.setMatrixAt(gi, dummy.matrix);
    grass.setColorAt(gi, tmpCol.set(pick(grassCols)));
    gi++;
  }
  grass.count = gi;
  grass.instanceColor.needsUpdate = true;
  scene.add(grass);

  // ---------------- Mushrooms ----------------
  const shroomCaps = [], shroomStems = [], shroomSpots = [];
  function addShroom(x, z, s, capCol, tilt = 0) {
    const g = terrainHeight(x, z);
    const stemH = 0.55 * s;
    shroomStems.push({ x, y: g + stemH / 2, z, sx: 0.11 * s, sy: stemH, sz: 0.11 * s });
    const capY = g + stemH + 0.06 * s;
    shroomCaps.push({ x, y: capY, z, sx: s, sy: s * 0.72, sz: s, col: capCol, rot: tilt });
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + tilt;
      shroomSpots.push({ x: x + Math.cos(a) * 0.5 * s, y: capY + 0.45 * s, z: z + Math.sin(a) * 0.5 * s, s: 0.15 * s });
    }
  }
  // hand placed near the start path
  addShroom(-4.5, 47.6, 0.9, 0xf25f5c, 0.3);
  addShroom(-5.25, 48.25, 0.56, 0xf25f5c, 1.4);
  addShroom(4.6, 39.2, 0.72, 0xa56be8, 2.0);
  let clusters = 0, mtries = 0;
  while (clusters < 14 && mtries < 1600) {
    mtries++;
    const x = rr(-84, 84), z = rr(-84, 84);
    const inForest = (x < -18 && z < 28) || z > 55 || x > 54;
    if (!inForest) continue;
    if (pathDist(x, z) < 3.2 || riverDist(x, z) < 9.2 || Math.hypot(x - 35, z + 70) < 11) continue;
    if (castleEllipse(x, z) < 1.45) continue;
    if (blockDistanceToLayout(x, z, { padR: 4.2, arcR: 2.5, cageR: 3.4, healR: 1.2, enemyR: 1.5, gemR: 1.2 })) continue;
    const col = pick([0xf25f5c, 0xf25f5c, 0xa56be8, 0x2bb7c9]);
    const s = rr(0.6, 1.05);
    addShroom(x, z, s, col, rr(0, 6));
    addShroom(x + 0.55, z + 0.35, s * 0.62, col, rr(0, 6));
    clusters++;
  }
  const stemGeo2 = new THREE.CylinderGeometry(1, 1.25, 1, 7);
  const capGeo = new THREE.SphereGeometry(1, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const spotGeo = new THREE.SphereGeometry(1, 6, 4);
  const stemInst = new THREE.InstancedMesh(stemGeo2, new THREE.MeshLambertMaterial({ color: 0xfff2da }), shroomStems.length);
  shroomStems.forEach((m, i) => {
    dummy.position.set(m.x, m.y, m.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(m.sx, m.sy, m.sz); dummy.updateMatrix();
    stemInst.setMatrixAt(i, dummy.matrix);
  });
  const capInst = new THREE.InstancedMesh(capGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, side: THREE.DoubleSide }), shroomCaps.length);
  shroomCaps.forEach((m, i) => {
    dummy.position.set(m.x, m.y, m.z); dummy.rotation.set(0, m.rot, 0.08); dummy.scale.set(m.sx, m.sy, m.sz); dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);
    capInst.setColorAt(i, new THREE.Color(m.col));
  });
  const spotInst = new THREE.InstancedMesh(spotGeo, new THREE.MeshLambertMaterial({ color: 0xfffbe8, emissive: 0x776644, emissiveIntensity: 0.18 }), shroomSpots.length);
  shroomSpots.forEach((m, i) => {
    dummy.position.set(m.x, m.y, m.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(m.s, m.s * 0.65, m.s); dummy.updateMatrix();
    spotInst.setMatrixAt(i, dummy.matrix);
  });
  stemInst.castShadow = true; capInst.castShadow = true; capInst.receiveShadow = true;
  capInst.instanceColor.needsUpdate = true;
  scene.add(stemInst, capInst, spotInst);

  // ---------------- Fences ----------------
  const fencePosts = [], fenceRails = [];
  function addFenceRun(curve, t0, t1, side, offset = 2.1) {
    const approxLen = curve.getLength() * (t1 - t0);
    const count = Math.max(2, Math.round(approxLen / 1.85));
    const pts = [];
    for (let i = 0; i <= count; i++) {
      const t = t0 + (t1 - t0) * (i / count);
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const x = p.x - tan.z * offset * side;
      const z = p.z + tan.x * offset * side;
      pts.push({ x, z, y: terrainHeight(x, z) });
    }
    for (const p of pts) fencePosts.push(p);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      for (const hgt of [0.38, 0.7]) {
        fenceRails.push({ a, b, hgt });
      }
    }
  }
  const mainCurve = curveFrom(PATHS[0]);
  // sample t-ranges by z
  let tA0 = null, tA1 = null, tB0 = null, tB1 = null;
  for (let i = 0; i <= 200; i++) {
    const t = i / 200;
    const p = mainCurve.getPointAt(t);
    if (p.z <= 50 && p.z >= 36) { if (tA0 == null) tA0 = t; tA1 = t; }
    if (p.z <= -16.5 && p.z >= -33) { if (tB0 == null) tB0 = t; tB1 = t; }
  }
  if (tA0 != null) {
    addFenceRun(mainCurve, tA0, tA1, -1, 2.2);
    addFenceRun(mainCurve, tA0 + 0.012, tA1, 1, 2.2);
  }
  if (tB0 != null) {
    addFenceRun(mainCurve, tB0, tB1, -1, 2.25);
    addFenceRun(mainCurve, tB0, tB1, 1, 2.25);
  }
  const fenceMat = new THREE.MeshLambertMaterial({ color: 0xfff2dc });
  const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1.04, 0.16), fenceMat, fencePosts.length);
  fencePosts.forEach((p, i) => {
    dummy.position.set(p.x, p.y + 0.48, p.z);
    dummy.rotation.set(0, 0.2 * Math.sin(i * 1.7), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postInst.setMatrixAt(i, dummy.matrix);
  });
  // round caps on posts
  const capInst2 = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), fenceMat, fencePosts.length);
  fencePosts.forEach((p, i) => {
    dummy.position.set(p.x, p.y + 1.04, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.12, 0.1, 0.12);
    dummy.updateMatrix();
    capInst2.setMatrixAt(i, dummy.matrix);
  });
  const railInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.1, 1), fenceMat, fenceRails.length);
  fenceRails.forEach((r, i) => {
    const dx = r.b.x - r.a.x, dz = r.b.z - r.a.z;
    const len = Math.hypot(dx, dz);
    dummy.position.set((r.a.x + r.b.x) / 2, (r.a.y + r.b.y) / 2 + r.hgt, (r.a.z + r.b.z) / 2);
    dummy.rotation.set(0, Math.atan2(dx, dz), 0);
    dummy.scale.set(1, 1, len + 0.04);
    dummy.updateMatrix();
    railInst.setMatrixAt(i, dummy.matrix);
  });
  postInst.castShadow = true; capInst2.castShadow = true; railInst.castShadow = true;
  scene.add(postInst, capInst2, railInst);

  // ---------------- Signposts ----------------
  function addSign(x, z, lines, ry, w = 2.7) {
    const g = new THREE.Group();
    const gy = terrainHeight(x, z);
    g.position.set(x, gy, z);
    g.rotation.y = ry;
    scene.add(g);
    addMesh(g, new THREE.CylinderGeometry(0.095, 0.12, 2.05, 7), toon(0x7c5139), [0, 1.02, 0]);
    const tex = makeSignTexture(lines);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, toneMapped: false });
    const h = w * 0.36 * (lines.length > 1 ? 1.18 : 1.0);
    const board = addMesh(g, new THREE.PlaneGeometry(1, 1), mat, [0, 2.25, 0.1], [w, h, 1], [0, 0, 0], true, false);
    addMesh(g, G.box, toon(0x7e5337), [0, 2.25, 0], [w + 0.12, h + 0.08, 0.1]);
    board.renderOrder = 2;
    // Camera-only blockers so the lens never clips through the post or board.
    cameraBlockers.push({ type: 'circle', x, z, r: 0.24, bottom: gy, top: gy + 2.12, camTop: gy + 2.12, tag: 'sign-post' });
    const boardY = gy + 2.25;
    for (let i = -2; i <= 2; i++) {
      const off = i * w * 0.21;
      cameraBlockers.push({
        type: 'circle', x: x + Math.cos(ry) * off, z: z - Math.sin(ry) * off, r: 0.32,
        bottom: boardY - h * 0.5, top: boardY + h * 0.5, camTop: boardY + h * 0.5, tag: 'sign-board',
      });
    }
    return g;
  }
  addSign(3.65, 47.6, ['Cinderstone Keep', 'straight ahead ↑'], -0.1, 2.75);
  addSign(5.3, 13.0, ['← Windmill   Waterfall →'], 0.12, 2.9);
  addSign(25.8, -55.0, ['Ember Falls'], 0.35, 2.1);

  return { trees, bushes };
}

// End of nature part — bootstrap appended below.

// ---------------------------------------------------------------------------
// World bootstrap and per-frame environment animation
// ---------------------------------------------------------------------------
export function buildWorld(scene, opts = {}) {
  const colliders = [];
  const cameraBlockers = [];
  const platforms = [];
  const shadowSize = opts.shadowSize ?? 2048;

  const skyInfo = buildSky(scene);

  // Lights (balanced for ACES tone mapping so bright surfaces stay colorful)
  const hemi = new THREE.HemisphereLight(0xcfe6f8, 0x659a52, 0.72);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(0xffffff, 0.06);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffe8c2, 1.25);
  const sunOffset = new THREE.Vector3(-34, 54, 26);
  sun.position.copy(sunOffset);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.camera.left = -38;
  sun.shadow.camera.right = 38;
  sun.shadow.camera.top = 38;
  sun.shadow.camera.bottom = -38;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 160;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.045;
  scene.add(sun);
  scene.add(sun.target);

  const terrain = buildTerrain(scene);
  const paths = buildPaths(scene);
  const water = buildWater(scene);
  buildWaterfallCliff(scene, colliders);
  buildMountains(scene);
  const clouds = buildClouds(scene);
  const castle = buildCastle(scene, colliders);
  buildIslands(scene, colliders, platforms, cameraBlockers);
  const pads = buildPads(scene, LAYOUT.arcs, colliders);
  const windmill = buildWindmill(scene, colliders);
  const nature = buildNature(scene, colliders, null, windmill, cameraBlockers);
  const camBlockers = colliders.concat(cameraBlockers);

  const glowTex = makeGlowDiscTexture();
  let mistAcc = 0;
  let padAcc = 0;
  let pollenAcc = 0;
  const tmpV = new THREE.Vector3();

  function update(dt, t, playerPos, fx) {
    water.update(dt, t);
    clouds.update(dt, t);

    // Follow the hero with the sun so shadows stay crisp
    const px = playerPos ? playerPos.x : 0, py = playerPos ? playerPos.y : 0, pz = playerPos ? playerPos.z : 0;
    sun.position.set(px + sunOffset.x, py + sunOffset.y, pz + sunOffset.z);
    sun.target.position.set(px, py, pz);
    sun.target.updateMatrixWorld();

    // Windmill sails
    windmill.sails.rotation.z += dt * 0.55;

    // Flags & banners
    for (const f of castle.flags) {
      const pos = f.mesh.geometry.attributes.position;
      const arr = pos.array, base = f.base;
      if (f.hanging) {
        for (let i = 0; i < pos.count; i++) {
          const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
          const u = -y / f.h;
          arr[i * 3] = x + Math.sin(t * 2.6 - u * 2.8 + f.phase) * f.amp * u;
          arr[i * 3 + 1] = y;
          arr[i * 3 + 2] = z + Math.sin(t * 3.4 - u * 3.4 + f.phase) * f.amp * 1.4 * u;
        }
      } else {
        for (let i = 0; i < pos.count; i++) {
          const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
          const u = Math.min(1, Math.max(0, x / f.w));
          arr[i * 3] = x * (0.94 + 0.06 * Math.cos(t * 3.0 + f.phase));
          arr[i * 3 + 1] = y - u * u * 0.14 + Math.sin(t * 3.6 - u * 4.4 + f.phase) * 0.05 * u;
          arr[i * 3 + 2] = z + Math.sin(t * 4.4 - u * 5.4 + f.phase) * f.amp * u + Math.sin(t * 2.2 + f.phase) * 0.06 * u;
        }
      }
      pos.needsUpdate = true;
    }

    // Floating island orbiting crystals
    for (const isl of WORLD.islands) {
      if (!isl._orbit) continue;
      for (const s of isl._orbit) {
        const a = s.angle + t * s.speed;
        s.mesh.position.set(Math.cos(a) * s.radius, s.y + Math.sin(t * 1.2 + s.angle) * 0.28, Math.sin(a) * s.radius);
        s.mesh.rotation.y += dt * 0.8;
        s.mesh.rotation.x += dt * 0.35;
      }
    }

    // Bounce pad idle animation
    for (const p of pads) {
      p.press *= Math.exp(-dt * 6.5);
      const idle = Math.sin(t * 2.6 + p.phase);
      const sq = 1 - 0.48 * p.press;
      p.cushion.scale.set(1.32 * (1 + 0.16 * p.press), 0.46 * sq, 1.32 * (1 + 0.16 * p.press));
      p.cushion.position.y = 1.02 - 0.2 * p.press + idle * 0.025;
      p.rim.position.y = 1.34 - 0.36 * p.press + idle * 0.04;
      p.rim.scale.setScalar(1 + 0.05 * idle + 0.12 * p.press);
      p.star.position.y = 3.12 + Math.sin(t * 2.2 + p.phase) * 0.2 - 0.5 * p.press;
      p.star.rotation.y += dt * 1.7;
      p.glow.material.opacity = 0.11 + 0.03 * Math.sin(t * 2.6 + p.phase) + 0.08 * p.press;
    }

    if (!fx) return;

    // Waterfall mist
    mistAcc += dt * 26;
    while (mistAcc >= 1) {
      mistAcc -= 1;
      fx.soft(0xeafcff,
        35 + rr(-3.0, 3.0), rr(0.45, 1.5), -77.3 + rr(-0.9, 1.4),
        rr(-0.9, 0.9), rr(0.7, 2.0), rr(0.1, 1.2),
        rr(0.8, 1.5), rr(1.0, 1.9),
        { endSize: rr(2.4, 3.8), alpha: 0.26, gravity: 0.15, drag: 0.5 });
    }
    // tiny glints above bounce pads
    padAcc += dt * 7;
    while (padAcc >= 1) {
      padAcc -= 1;
      const p = pads[(Math.random() * pads.length) | 0];
      fx.glow(p.color, p.x + rr(-1.3, 1.3), p.baseY + rr(1.1, 2.2), p.z + rr(-1.3, 1.3),
        rr(-0.25, 0.25), rr(0.6, 1.3), rr(-0.25, 0.25), rr(0.18, 0.34), rr(0.8, 1.4),
        { endSize: 0.02, alpha: 0.85, gravity: 0.2, drag: 0.4 });
    }
    // ambient pollen / sparkles drifting around the player
    pollenAcc += dt * 10;
    while (pollenAcc >= 1) {
      pollenAcc -= 1;
      const a = Math.random() * Math.PI * 2, r = rr(4, 16);
      const x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
      const y = terrainHeight(x, z) + rr(1.0, 5.0);
      fx.glow(0xfff3c2, x, y, z, rr(-0.2, 0.2), rr(0.1, 0.45), rr(-0.2, 0.2), rr(0.1, 0.24), rr(2.0, 3.8),
        { endSize: 0.02, alpha: 0.65, gravity: 0.05, drag: 0.2 });
    }
  }

  return {
    terrain, paths, water, clouds, castle, windmill, nature, pads, platforms, colliders, cameraBlockers, camBlockers,
    islands: WORLD.islands,
    sun, sunOffset, hemi, ambient, skyInfo, update,
  };
}
