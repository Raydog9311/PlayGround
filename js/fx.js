import * as THREE from '../vendor/three/three.module.min.js';

function makeSoftTexture(hardness = 0.22) {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(hardness, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.42)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeGlowTexture() {
  return makeSoftTexture(0.16);
}

class ParticlePool {
  constructor(scene, max, blending, texture) {
    this.max = max;
    this.cursor = 0;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    this.alpha = new Float32Array(max);
    this.vx = new Float32Array(max);
    this.vy = new Float32Array(max);
    this.vz = new Float32Array(max);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.size0 = new Float32Array(max);
    this.size1 = new Float32Array(max);
    this.r0 = new Float32Array(max);
    this.g0 = new Float32Array(max);
    this.b0 = new Float32Array(max);
    this.r1 = new Float32Array(max);
    this.g1 = new Float32Array(max);
    this.b1 = new Float32Array(max);
    this.a0 = new Float32Array(max);
    this.gravity = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.active = new Uint8Array(max);
    this.count = 0;

    const geo = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage);
    this.aAlpha = new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.aPos);
    geo.setAttribute('aColor', this.aCol);
    geo.setAttribute('aSize', this.aSize);
    geo.setAttribute('aAlpha', this.aAlpha);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uHeight: { value: 800 },
        uMax: { value: 256 },
      },
      vertexShader: /* glsl */`
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uHeight;
        uniform float uMax;
        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float px = aSize * uHeight * projectionMatrix[1][1] * 0.5 / max(0.15, -mv.z);
          gl_PointSize = min(px, uMax);
        }
      `,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          float a = t.a * vAlpha;
          if (a < 0.004) discard;
          gl_FragColor = vec4(vColor, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending,
    });

    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 20;
    scene.add(this.points);
  }

  spawn(p) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.max;
    const i3 = i * 3;
    this.pos[i3] = p.x; this.pos[i3 + 1] = p.y; this.pos[i3 + 2] = p.z;
    this.vx[i] = p.vx || 0; this.vy[i] = p.vy || 0; this.vz[i] = p.vz || 0;
    this.life[i] = this.maxLife[i] = p.life;
    this.size0[i] = this.size;
    this.size1[i] = p.endSize ?? 0;
    this.size[i] = p.size;
    this.a0[i] = p.alpha ?? 1;
    this.alpha[i] = this.a0[i];
    const c0 = p.color, c1 = p.endColor || c0;
    this.r0[i] = c0.r; this.g0[i] = c0.g; this.b0[i] = c0.b;
    this.r1[i] = c1.r; this.g1[i] = c1.g; this.b1[i] = c1.b;
    this.col[i3] = c0.r; this.col[i3 + 1] = c0.g; this.col[i3 + 2] = c0.b;
    this.gravity[i] = p.gravity || 0;
    this.drag[i] = p.drag || 0;
    this.active[i] = 1;
    this.count++;
  }

  update(dt) {
    let any = false;
    const { max, pos, col, size, alpha } = this;
    for (let i = 0; i < max; i++) {
      if (!this.active[i]) continue;
      any = true;
      let l = this.life[i] - dt;
      if (l <= 0) {
        this.active[i] = 0;
        alpha[i] = 0;
        size[i] = 0;
        this.count = Math.max(0, this.count - 1);
        continue;
      }
      this.life[i] = l;
      const t = 1 - l / this.maxLife[i];
      const d = Math.max(0, 1 - this.drag[i] * dt);
      this.vx[i] *= d; this.vz[i] *= d;
      this.vy[i] = this.vy[i] * d + this.gravity[i] * dt;
      const i3 = i * 3;
      pos[i3] += this.vx[i] * dt;
      pos[i3 + 1] += this.vy[i] * dt;
      pos[i3 + 2] += this.vz[i] * dt;
      size[i] = this.size0[i] + (this.size1[i] - this.size0[i]) * t;
      col[i3] = this.r0[i] + (this.r1[i] - this.r0[i]) * t;
      col[i3 + 1] = this.g0[i] + (this.g1[i] - this.g0[i]) * t;
      col[i3 + 2] = this.b0[i] + (this.b1[i] - this.b0[i]) * t;
      // Ease in quickly, ease out gently
      alpha[i] = this.a0[i] * Math.min(1, t * 10) * (1 - t * t);
    }
    if (any || this._wasActive) {
      this.aPos.needsUpdate = true;
      this.aCol.needsUpdate = true;
      this.aSize.needsUpdate = true;
      this.aAlpha.needsUpdate = true;
    }
    this._wasActive = any;
  }
}

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.glowPool = new ParticlePool(scene, 1100, THREE.AdditiveBlending, makeSoftTexture(0.16));
    this.softPool = new ParticlePool(scene, 650, THREE.NormalBlending, makeSoftTexture(0.32));
    this.colors = new Map();
    this.rand = Math.random;
  }

  color(hex) {
    let c = this.colors.get(hex);
    if (!c) {
      c = new THREE.Color(hex);
      this.colors.set(hex, c);
    }
    return c;
  }

  _emit(pool, color, x, y, z, vx, vy, vz, size, life, opts) {
    const c0 = typeof color === 'number' || typeof color === 'string' ? this.color(color) : color;
    let c1 = opts && opts.endColor != null
      ? (typeof opts.endColor === 'number' || typeof opts.endColor === 'string' ? this.color(opts.endColor) : opts.endColor)
      : c0;
    pool.spawn({
      x, y, z, vx, vy, vz, size, life,
      endSize: opts && opts.endSize != null ? opts.endSize : 0,
      color: c0, endColor: c1,
      alpha: opts && opts.alpha != null ? opts.alpha : 1,
      gravity: opts && opts.gravity || 0,
      drag: opts && opts.drag || 0,
    });
  }

  glow(color, x, y, z, vx, vy, vz, size, life, opts = {}) {
    this._emit(this.glowPool, color, x, y, z, vx, vy, vz, size, life, opts);
  }

  soft(color, x, y, z, vx, vy, vz, size, life, opts = {}) {
    this._emit(this.softPool, color, x, y, z, vx, vy, vz, size, life, opts);
  }

  burst(hex, pos, count = 12, opts = {}) {
    const speed = opts.speed ?? 5;
    const up = opts.up ?? 2.2;
    const size = opts.size ?? 0.42;
    const life = opts.life ?? 0.55;
    const gravity = opts.gravity ?? -4;
    const pool = opts.pool === 'soft' ? this.softPool : this.glowPool;
    const px = pos.x ?? 0, py = pos.y ?? 0, pz = pos.z ?? 0;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.35) * 1.5;
      const s = speed * (0.35 + Math.random() * 0.75);
      const vx = Math.cos(a) * Math.cos(elev) * s;
      const vz = Math.sin(a) * Math.cos(elev) * s;
      const vy = Math.abs(Math.sin(elev)) * s + up * (0.4 + Math.random() * 0.6);
      const col = Array.isArray(opts.colors) ? opts.colors[(Math.random() * opts.colors.length) | 0] : hex;
      this._emit(pool, col, px, py, pz, vx, vy, vz,
        size * (0.6 + Math.random() * 0.8),
        life * (0.65 + Math.random() * 0.65),
        {
          endSize: opts.endSize ?? 0.04,
          endColor: opts.endColor ?? null,
          alpha: opts.alpha ?? 1,
          gravity,
          drag: opts.drag ?? 1.6,
        });
    }
  }

  update(dt) {
    this.glowPool.update(dt);
    this.softPool.update(dt);
  }

  resize(renderer) {
    const h = renderer.domElement.height;
    const dpr = renderer.getPixelRatio ? renderer.getPixelRatio() : 1;
    for (const p of [this.glowPool, this.softPool]) {
      p.material.uniforms.uHeight.value = h;
      p.material.uniforms.uMax.value = Math.max(160, 240 * dpr);
    }
  }
}
