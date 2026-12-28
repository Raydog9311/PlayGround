// Ember the Dragon — main game runtime
// A cozy 3D collectathon platformer. Everything runs locally and offline.
import * as THREE from '../vendor/three/three.module.min.js';
import {
  WORLD, ISLAND_BY_ID, terrainHeight, riverDist, clamp, lerp, smoothstep,
} from './terrain.js';
import { LAYOUT, GRAVITY } from './layout.js';
import { buildWorld } from './world.js';
import {
  createDragon, animateDragon, createCage, createSheep, createKnight, createButterfly,
  toon, standard, GEO, disposeObject,
} from './models.js';
import { FX, makeGlowTexture } from './fx.js';
import { GameAudio } from './audio.js';

// ---------------------------------------------------------------------------
// Constants & tiny helpers
// ---------------------------------------------------------------------------
const SAVE_KEY = 'ember-the-dragon-save-v2';
const SAVE_VERSION = 2;
const MAX_HEALTH = 3;
const PLAYER_RADIUS = 0.52;
const GEM_TOTAL = LAYOUT.gems.length;
const CAGE_TOTAL = LAYOUT.cages.length;
const WALK_SPEED = 8.4;
const AIR_SPEED = 7.4;
const GLIDE_SPEED = 8.9;
const JUMP_V = 14.6;
const GLIDE_FALL = 2.35;
const CHARGE_SPEED = 24.5;
const CHARGE_TIME = 0.3;
const CHARGE_CD = 1.15;
const FIRE_RANGE = 5.8;
const FIRE_DURATION = 0.34;
const FIRE_CD = 0.52;
const FIRE_HIT_RADIUS = 1.2;
const DAMAGE_INVULN = 2.0;
const MAX_STEP_DT = 1 / 60;

const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;

function angleDelta(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
function lerpAngle(a, b, t) { return a + angleDelta(a, b) * t; }
function approach(v, target, maxDelta) {
  if (v < target) return Math.min(v + maxDelta, target);
  if (v > target) return Math.max(v - maxDelta, target);
  return target;
}
function formatTime(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}
function hexCss(hex) { return `#${hex.toString(16).padStart(6, '0')}`; }

// Deterministic RNG for enemy wandering and cosmetic choices
let rngSeed = 0x51f15e;
function rnd() {
  rngSeed = (Math.imul(rngSeed, 1664525) + 1013904223) >>> 0;
  return rngSeed / 4294967296;
}
function rr(a, b) { return a + rnd() * (b - a); }

// ---------------------------------------------------------------------------
// Save data
// ---------------------------------------------------------------------------
function makeEmptySave() {
  return {
    v: SAVE_VERSION, gems: [], cages: [], enemies: [], checkpoint: 0,
    muted: false, playTime: 0, victoryShown: false, updatedAt: 0,
  };
}
function loadSave() {
  const empty = makeEmptySave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return empty;
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object') return empty;
    const s = { ...empty };
    if (Array.isArray(d.gems)) {
      s.gems = [...new Set(d.gems.filter((n) => Number.isInteger(n) && n >= 0 && n < GEM_TOTAL))];
    }
    if (Array.isArray(d.cages)) {
      s.cages = [...new Set(d.cages.filter((id) => LAYOUT.cages.some((c) => c.id === id)))];
    }
    if (Array.isArray(d.enemies)) {
      s.enemies = [...new Set(d.enemies.filter((id) => LAYOUT.enemies.some((e) => e.id === id)))];
    }
    s.checkpoint = Number.isInteger(d.checkpoint) && d.checkpoint >= 0 ? d.checkpoint : 0;
    s.muted = !!d.muted;
    s.playTime = Number.isFinite(d.playTime) ? Math.max(0, d.playTime) : 0;
    s.victoryShown = !!d.victoryShown;
    s.updatedAt = Number.isFinite(d.updatedAt) ? d.updatedAt : 0;
    return s;
  } catch (err) {
    return empty;
  }
}

// ---------------------------------------------------------------------------
// DOM references
// ---------------------------------------------------------------------------
const ui = {
  loadingScreen: $('loading-screen'),
  loaderSub: document.querySelector('#loading-screen .loader-sub'),
  titleScreen: $('title-screen'),
  hud: $('hud'),
  touchControls: $('touch-controls'),
  desktopHints: $('desktop-hints'),
  saveMeta: $('save-meta'),
  newGameBtn: $('new-game-btn'),
  playBtn: $('play-btn'),
  playText: document.querySelector('#play-btn .play-text'),
  titleSoundBtn: $('title-sound-btn'),
  titleFullscreenBtn: $('title-fullscreen-btn'),
  offlineNoteText: $('offline-note-text'),
  gemCount: $('gem-count'),
  babyCount: $('baby-count'),
  gemChip: $('gem-chip'),
  babyChip: $('baby-chip'),
  healthChip: $('health-chip'),
  hpPips: $('hp-pips'),
  pauseBtn: $('pause-btn'),
  hintPill: $('hint-pill'),
  saveIndicator: $('save-indicator'),
  toasts: $('toasts'),
  fadeScreen: $('fade-screen'),
  pauseScreen: $('pause-screen'),
  pauseMain: $('pause-main'),
  pauseConfirm: $('pause-confirm'),
  pauseGems: $('pause-gems'),
  pauseBabies: $('pause-babies'),
  pauseEnemies: $('pause-enemies'),
  pauseTime: $('pause-time'),
  resumeBtn: $('resume-btn'),
  muteBtn: $('mute-btn'),
  fullscreenBtn: $('fullscreen-btn'),
  exitBtn: $('exit-btn'),
  resetBtn: $('reset-btn'),
  confirmResetBtn: $('confirm-reset-btn'),
  cancelResetBtn: $('cancel-reset-btn'),
  victoryScreen: $('victory-screen'),
  victoryEnemies: $('victory-enemies'),
  victoryTime: $('victory-time'),
  keepPlayingBtn: $('keep-playing-btn'),
  victoryTitleBtn: $('victory-title-btn'),
  confetti: $('confetti'),
  joystick: $('joystick'),
  joyKnob: $('joystick-knob'),
  btnJump: $('btn-jump'),
  btnFire: $('btn-fire'),
  btnCharge: $('btn-charge'),
  gameCanvas: $('game-canvas'),
};

// ---------------------------------------------------------------------------
// Runtime state
// ---------------------------------------------------------------------------
const params = new URLSearchParams(location.search);
const coarsePointer = (() => {
  try {
    return window.matchMedia('(pointer: coarse)').matches
      || (navigator.maxTouchPoints > 0 && !window.matchMedia('(hover: hover)').matches);
  } catch (err) { return false; }
})();

const game = {
  state: 'loading', // loading | title | playing | paused | victory
  time: 0,          // gameplay clock (only advances while playing)
  visT: 0,          // visual clock (advances while not paused)
  playTime: 0,
  dirty: false,
  touch: params.has('touch') || coarsePointer,
  reducedMotion: false,
  confirmCtx: null,
  victoryTimer: 0,
  wasPlayingBeforeHide: false,
  swRegistered: false,
};

let save = loadSave();
let saveTimer = null;
game.playTime = Math.max(0, Number(save.playTime) || 0);

// Checkpoints (resolved to safe ground after the world is built)
const CHECKPOINT_DEFS = [
  { id: 'start', name: 'Sunmeadow', x: 0, z: 52, yaw: Math.PI },
  { id: 'fork', name: 'Crossroads', x: 0.5, z: 15, yaw: Math.PI },
  { id: 'gate', name: 'Cinderstone Gate', x: 0, z: -25.5, yaw: Math.PI },
  { id: 'court', name: 'Castle Courtyard', x: 3.5, z: -37.5, yaw: Math.PI },
  { id: 'windmill', name: 'Windmill Hill', x: -40.5, z: 23.5, yaw: Math.PI },
  { id: 'falls', name: 'Ember Falls', x: 27.5, z: -55, yaw: Math.PI },
  { id: 'clover', name: 'Clover Rise', x: 55, z: 42, yaw: Math.PI },
  { id: 'woods', name: 'Whisper Woods', x: -39, z: -45, yaw: Math.PI },
  { id: 'island-moss', name: 'Mosslight Isle', island: 'moss' },
  { id: 'island-roost', name: 'Sunny Roost', island: 'roost' },
  { id: 'island-crown', name: 'Crown Cloud', island: 'crown' },
];
let checkpoints = [];

// Scene refs
let renderer, scene, camera, world, fx, audio, gemGlowTex;
let player, cam;
const gems = [];
const cages = [];
const enemies = [];
const butterflies = [];
const followers = [];
const companions = [];
let resetCount = 0;

// Input
const keys = new Set();
const input = {
  joyX: 0, joyY: 0, joyActive: false, joyId: null, joyMax: 42,
  moveX: 0, moveZ: 0, mag: 0,
  btnJump: false, btnFire: false, btnCharge: false,
  lookId: null, lookLastX: 0, lookLastY: 0, lastLookAt: -99,
  resetters: [],
};

// Hint & toast state
const hint = {
  timer: 0, priority: 0, key: null, text: '',
  cooldowns: new Map(),
  once: new Set(),
};

// ---------------------------------------------------------------------------
// Audio & mute / fullscreen plumbing
// ---------------------------------------------------------------------------
function syncMuteUI() {
  const muted = !!save.muted;
  const soundUse = ui.titleSoundBtn.querySelector('use');
  if (soundUse) soundUse.setAttribute('href', muted ? '#i-mute' : '#i-sound');
  ui.titleSoundBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  const use2 = ui.muteBtn.querySelector('use');
  if (use2) use2.setAttribute('href', muted ? '#i-mute' : '#i-sound');
  const label = ui.muteBtn.querySelector('span');
  if (label) label.textContent = muted ? 'Sound: Off' : 'Sound: On';
  if (audio) audio.setMuted(muted);
}
function ensureAudio() {
  if (!audio) audio = new GameAudio();
  audio.init();
  audio.setMuted(!!save.muted);
  return audio;
}
function toggleMute() {
  save.muted = !save.muted;
  ensureAudio();
  syncMuteUI();
  audio.play('click');
  markDirty();
}
function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
function updateFullscreenUI() {
  const on = isFullscreen();
  const label = ui.fullscreenBtn.querySelector('span');
  if (label) label.textContent = on ? 'Exit fullscreen' : 'Fullscreen';
  ui.fullscreenBtn.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Enter fullscreen');
  ui.titleFullscreenBtn.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Enter fullscreen');
}
function toggleFullscreen() {
  const el = document.documentElement;
  try {
    if (isFullscreen()) {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } else if (el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    } else if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
    }
  } catch (err) { /* unsupported: ignore */ }
}
function updateOnlineUI() {
  const online = navigator.onLine !== false;
  document.body.classList.toggle('is-offline', !online);
  if (ui.offlineNoteText) {
    ui.offlineNoteText.textContent = online
      ? 'Works offline · Autosaves as you play'
      : 'You are offline · Still ready to play!';
  }
}

// ---------------------------------------------------------------------------
// Save helpers
// ---------------------------------------------------------------------------
function flashSaved() {
  if (!ui.saveIndicator) return;
  ui.saveIndicator.classList.add('show');
  if (savedToastTimer) clearTimeout(savedToastTimer);
  savedToastTimer = setTimeout(() => ui.saveIndicator.classList.remove('show'), 1300);
}
function persistSave(showIndicator = true) {
  save.v = SAVE_VERSION;
  save.playTime = Math.max(0, game.playTime);
  save.updatedAt = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (err) { /* storage unavailable: continue in-memory */ }
  game.dirty = false;
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  if (showIndicator) flashSaved();
}
function markDirty() {
  game.dirty = true;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => persistSave(true), 420);
}
let savedToastTimer = null;
function hasProgress() {
  return save.gems.length > 0 || save.cages.length > 0 || save.enemies.length > 0
    || save.playTime > 5 || save.checkpoint > 0 || save.victoryShown;
}

// ---------------------------------------------------------------------------
// Toasts & hints
// ---------------------------------------------------------------------------
function toast(text, icon = 'star', tone = '') {
  if (!ui.toasts) return;
  while (ui.toasts.children.length >= 3) ui.toasts.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  if (tone) el.dataset.tone = tone;
  const ic = document.createElement('span');
  ic.className = 'toast-icon';
  ic.innerHTML = `<svg><use href="#i-${icon}"/></svg>`;
  const tx = document.createElement('span');
  tx.className = 'toast-text';
  tx.textContent = text;
  el.append(ic, tx);
  ui.toasts.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 320);
  }, 2700);
}
function showHint(text, duration = 2.6, key = null, priority = 1) {
  if (!ui.hintPill) return;
  if (key) {
    const ready = hint.cooldowns.get(key) || 0;
    if (game.time < ready) return;
    hint.cooldowns.set(key, game.time + duration + 4.5);
  }
  if (hint.timer > 0 && hint.priority > priority) return;
  hint.timer = duration;
  hint.priority = priority;
  hint.key = key;
  hint.text = text;
  ui.hintPill.textContent = text;
  ui.hintPill.classList.remove('hidden');
  // restart pop animation
  ui.hintPill.style.animation = 'none';
  void ui.hintPill.offsetWidth;
  ui.hintPill.style.animation = '';
}
function showHintOnce(id, text, duration = 3.2, priority = 1) {
  if (hint.once.has(id)) return false;
  hint.once.add(id);
  showHint(text, duration, null, priority);
  return true;
}
function hideHint() {
  hint.timer = 0;
  hint.priority = 0;
  hint.key = null;
  if (ui.hintPill) ui.hintPill.classList.add('hidden');
}
function updateHint(dt) {
  if (hint.timer > 0) {
    hint.timer -= dt;
    if (hint.timer <= 0) hideHint();
  }
}

// ---------------------------------------------------------------------------
// UI state helpers
// ---------------------------------------------------------------------------
function bumpEl(el, cls = 'bump') {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 500);
}
function updateHUD(opts = {}) {
  if (ui.gemCount) ui.gemCount.textContent = String(save.gems.length);
  if (ui.babyCount) ui.babyCount.textContent = String(save.cages.length);
  if (ui.hpPips && player) {
    const pips = ui.hpPips.children;
    for (let i = 0; i < pips.length; i++) {
      pips[i].classList.toggle('empty', i >= player.health);
    }
  }
  if (opts.bumpGems) bumpEl(ui.gemChip);
  if (opts.bumpBabies) bumpEl(ui.babyChip);
  if (opts.hurt) bumpEl(ui.healthChip, 'hurt');
  if (opts.heal) bumpEl(ui.healthChip, 'heal');
}
function updateHealthUI(kind) {
  updateHUD(kind === 'hurt' ? { hurt: true } : kind === 'heal' ? { heal: true } : {});
}
function updateTitleMeta() {
  const has = hasProgress();
  if (ui.saveMeta) {
    if (save.victoryShown) {
      ui.saveMeta.textContent = `Adventure complete · ${save.gems.length}/${GEM_TOTAL} gems · ${formatTime(save.playTime)}`;
    } else if (has) {
      ui.saveMeta.textContent = `Continue · ${save.gems.length}/${GEM_TOTAL} gems · ${save.cages.length}/${CAGE_TOTAL} baby dragons`;
    } else {
      ui.saveMeta.textContent = 'A brand-new adventure';
    }
  }
  if (ui.newGameBtn) ui.newGameBtn.classList.toggle('hidden', !has);
  if (ui.playText) ui.playText.textContent = has && !save.victoryShown ? 'Continue' : 'Play';
}
function setTouchMode(on) {
  game.touch = !!on;
  document.body.classList.toggle('touch-device', game.touch);
}
function updateTouchVisibility() {
  const show = game.touch && game.state === 'playing';
  if (ui.touchControls) ui.touchControls.classList.toggle('hidden', !show);
  if (ui.desktopHints) ui.desktopHints.classList.toggle('hidden', !(game.state === 'playing' && !game.touch));
}
function clearInputState() {
  keys.clear();
  for (const reset of input.resetters) {
    try { reset(); } catch (err) { /* ignore */ }
  }
  input.joyActive = false;
  input.joyX = 0;
  input.joyY = 0;
  input.joyId = null;
  input.btnJump = false;
  input.btnFire = false;
  input.btnCharge = false;
  input.lookId = null;
  if (ui.joyKnob) ui.joyKnob.style.transform = 'translate(0px, 0px)';
  ui.joystick && ui.joystick.classList.remove('active');
  [ui.btnJump, ui.btnFire, ui.btnCharge].forEach((b) => b && b.classList.remove('active'));
  if (ui.gameCanvas) ui.gameCanvas.classList.remove('dragging');
}

// ---------------------------------------------------------------------------
// World content builders
// ---------------------------------------------------------------------------
function gemMaterial(color) {
  return new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.5, roughness: 0.24, metalness: 0.18, flatShading: true,
  });
}
function buildGems() {
  const geo = new THREE.OctahedronGeometry(0.36, 0);
  geo.scale(0.86, 1.3, 0.86);
  const mats = new Map();
  const takenSet = new Set(save.gems);
  for (const g of LAYOUT.gems) {
    let mat = mats.get(g.color);
    if (!mat) { mat = gemMaterial(g.color); mats.set(g.color, mat); }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = false;
    const group = new THREE.Group();
    group.position.set(g.x, g.y, g.z);
    group.add(mesh);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: gemGlowTex, color: g.color, transparent: true, opacity: 0.22,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    glow.scale.set(1.35, 1.35, 1);
    group.add(glow);
    scene.add(group);
    const taken = takenSet.has(g.id);
    group.visible = !taken;
    gems.push({
      id: g.id, x: g.x, y: g.y, z: g.z, color: g.color, group, mesh, glow,
      baseY: g.y, taken, phase: g.id * 1.618,
    });
  }
}
function buildHealingButterflies() {
  const colors = [0xffe27a, 0xff9ed6, 0x9be8ff, 0xc9ff9e, 0xffc07a, 0xd7a8ff];
  LAYOUT.healing.forEach((b, i) => {
    const model = createButterfly(colors[i % colors.length], 1.05, true);
    const hoverY = b.baseY + 1.85;
    model.group.position.set(b.x, hoverY, b.z);
    scene.add(model.group);
    butterflies.push({
      id: b.id, x: b.x, z: b.z, baseY: b.baseY, hoverY, island: b.island || null,
      model, cooldown: 0, phase: i * 1.73, collectAnim: 0,
    });
  });
}
function buildCages() {
  const rescued = new Set(save.cages);
  for (const def of LAYOUT.cages) {
    const cage = createCage();
    cage.group.position.set(def.x, def.y, def.z);
    cage.group.rotation.y = def.face || 0;
    scene.add(cage.group);
    const broken = rescued.has(def.id);
    let baby = null;
    if (!broken) {
      baby = createDragon(def.baby, { baby: true });
      baby.root.position.set(0, 0.62, 0);
      cage.group.add(baby.root);
    }
    if (broken) cage.group.visible = false;
    cages.push({
      id: def.id, def, group: cage.group, cage, baby, broken, breakT: 0,
      nearT: 0,
    });
  }
}
function spawnFollowerBaby(def) {
  const dragon = createDragon(def.baby, { baby: true });
  scene.add(dragon.root);
  const f = {
    def, cageId: def.id, dragon, seed: followers.length * 1.7,
    spawnT: 0,
  };
  followers.push(f);
  return f;
}
const ENEMY_TYPES = {
  sheep: { hp: 1, radius: 0.66, patrol: 2.0, chase: 3.5, detect: 7.0, label: 'grumpy sheep', plural: 'sheep' },
  knight: { hp: 2, radius: 0.72, patrol: 1.45, chase: 2.95, detect: 9.2, label: 'clattering knight', plural: 'knights' },
};
function buildEnemies() {
  const defeatedSet = new Set(save.enemies);
  for (const def of LAYOUT.enemies) {
    const st = ENEMY_TYPES[def.type] || ENEMY_TYPES.sheep;
    const model = def.type === 'knight' ? createKnight(def.team || 0) : createSheep();
    model.root.position.set(def.x, def.y, def.z);
    scene.add(model.root);
    const defeated = defeatedSet.has(def.id);
    if (defeated) model.root.visible = false;
    enemies.push({
      def, id: def.id, type: def.type, label: st.label, icon: def.type === 'knight' ? 'star' : 'paw',
      model, x: def.x, z: def.z, y: def.y, homeX: def.x, homeZ: def.z,
      yaw: rr(0, TAU), hp: st.hp, maxHp: st.hp, r: st.radius,
      patrolSpeed: st.patrol, chaseSpeed: st.chase, detect: st.detect,
      state: 'patrol', targetX: def.x, targetZ: def.z, wait: rr(0.3, 1.6),
      move: 0, moving: false, hitCd: 0, hitFlash: 0, chaseGlow: 0,
      knockX: 0, knockZ: 0, knockT: 0,
      defeated, defeatT: 0, baseScale: 1,
    });
  }
}
function buildCompanions() {
  const cols = [0xff86c8, 0xffd15c, 0x73e8ff];
  for (let i = 0; i < MAX_HEALTH; i++) {
    const model = createButterfly(cols[i], 0.44, false);
    scene.add(model.group);
    companions.push({ model, angle: (i / MAX_HEALTH) * TAU + 0.5, phase: i * 2.1 });
  }
}

// ---------------------------------------------------------------------------
// Collision helpers
// ---------------------------------------------------------------------------
function circleHitsCollider(c, x, z, r) {
  if (c.type === 'circle') {
    return Math.hypot(x - c.x, z - c.z) < c.r + r;
  }
  const nx = clamp(x, c.x - c.hx, c.x + c.hx);
  const nz = clamp(z, c.z - c.hz, c.z + c.hz);
  return Math.hypot(x - nx, z - nz) < r;
}
// Push a circle at (pos.x, pos.z) out of all solid colliders that reach above feetY.
function resolveColliders(pos, radius, feetY) {
  for (let iter = 0; iter < 2; iter++) {
    for (const c of world.colliders) {
      if (feetY >= c.top - 0.32) continue;
      if (c.type === 'circle') {
        const dx = pos.x - c.x, dz = pos.z - c.z;
        const min = c.r + radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2);
          if (d > 1e-5) {
            const push = (min - d) / d;
            pos.x += dx * push;
            pos.z += dz * push;
          } else {
            pos.x += min;
          }
        }
      } else {
        const nx = clamp(pos.x, c.x - c.hx, c.x + c.hx);
        const nz = clamp(pos.z, c.z - c.hz, c.z + c.hz);
        let dx = pos.x - nx, dz = pos.z - nz;
        const d2 = dx * dx + dz * dz;
        if (d2 > 1e-8) {
          if (d2 < radius * radius) {
            const d = Math.sqrt(d2);
            const push = (radius - d) / d;
            pos.x += dx * push;
            pos.z += dz * push;
          }
        } else {
          // center inside the box: exit via the closest face
          const px = c.hx + radius - Math.abs(pos.x - c.x);
          const pz = c.hz + radius - Math.abs(pos.z - c.z);
          if (px < pz) pos.x += (pos.x >= c.x ? 1 : -1) * px;
          else pos.z += (pos.z >= c.z ? 1 : -1) * pz;
        }
      }
    }
  }
}
function findSafeSpot(x, z, radius = 1.0, forIsland = null) {
  const isFree = (px, pz) => {
    let y = terrainHeight(px, pz);
    if (forIsland) y = forIsland.top;
    else if (y < WORLD.waterY + 0.25) return false;
    for (const c of world.colliders) {
      if (y >= c.top - 0.4) continue;
      if (circleHitsCollider(c, px, pz, radius)) return false;
    }
    return true;
  };
  if (isFree(x, z)) return { x, z };
  for (let ring = 1; ring <= 8; ring++) {
    const rad = ring * 0.85;
    const steps = 8 + ring * 2;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * TAU;
      const px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad;
      if (isFree(px, pz)) return { x: px, z: pz };
    }
  }
  return { x, z };
}
function buildCheckpoints() {
  checkpoints = CHECKPOINT_DEFS.map((cp) => {
    if (cp.island) {
      const isl = ISLAND_BY_ID[cp.island];
      const spot = findSafeSpot(isl.x, isl.z, 0.9, isl);
      return {
        id: cp.id, name: cp.name, island: cp.island, x: spot.x, z: spot.z, y: isl.top,
        r: 4.6, yaw: 0, groundId: `island-${cp.island}`, islandCp: true,
      };
    }
    const spot = findSafeSpot(cp.x, cp.z, 0.9, null);
    return {
      id: cp.id, name: cp.name, x: spot.x, z: spot.z, y: terrainHeight(spot.x, spot.z),
      r: 4.8, yaw: cp.yaw ?? Math.PI, groundId: 'terrain', islandCp: false,
    };
  });
  if (save.checkpoint >= checkpoints.length) save.checkpoint = 0;
  if (save.checkpoint < 0) save.checkpoint = 0;
}

// ---------------------------------------------------------------------------
// Scene bootstrap & player placement
// ---------------------------------------------------------------------------
const _camDesired = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _one = new THREE.Vector3(1, 1, 1);

function setupScene() {
  renderer = new THREE.WebGLRenderer({ canvas: ui.gameCanvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, game.touch ? 1.75 : 2));
  renderer.setSize(window.innerWidth || 1, window.innerHeight || 1, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.58;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, (window.innerWidth || 1) / (window.innerHeight || 1), 0.1, 720);
  fx = new FX(scene);
  fx.resize(renderer);

  world = buildWorld(scene, { shadowSize: game.touch ? 1024 : 2048 });
  gemGlowTex = makeGlowTexture();

  audio = new GameAudio();
  audio.setMuted(!!save.muted);

  cam = {
    yaw: 0, pitch: 0.34, dist: 10.6,
    pos: new THREE.Vector3(30, 24, 30), look: new THREE.Vector3(0, 8.5, -21), shake: 0,
  };

  buildCheckpoints();
  buildGems();
  buildCages();
  buildEnemies();
  buildHealingButterflies();
  player = makePlayer();
  buildCompanions();
  spawnSavedFollowers();
  placePlayerAtCheckpoint(save.checkpoint, true);
  syncMuteUI();
}

function makeFireCone() {
  const cone = new THREE.Group();
  cone.visible = false;
  const layer = (radius, length, color, opacity, order) => {
    const geo = new THREE.ConeGeometry(radius, length, 12, 1, true);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, length / 2);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.NormalBlending, toneMapped: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    cone.add(mesh);
    return mesh;
  };
  cone.userData.layers = [
    layer(1.12, 6.0, 0xff4d10, 0.42, 14),
    layer(0.8, 5.4, 0xff6a12, 0.58, 15),
    layer(0.46, 4.4, 0xff9a1e, 0.78, 16),
    layer(0.2, 3.1, 0xffd24a, 0.72, 17),
  ];
  return cone;
}

function makePlayer() {
  const model = createDragon('ember');
  model.root.scale.setScalar(1.05);
  model.root.position.set(WORLD.start.x, terrainHeight(WORLD.start.x, WORLD.start.z) + 0.03, WORLD.start.z);
  scene.add(model.root);
  const fireCone = makeFireCone();
  model.parts.mouth.add(fireCone);
  return {
    dragon: model,
    fireCone,
    pos: new THREE.Vector3(WORLD.start.x, terrainHeight(WORLD.start.x, WORLD.start.z) + 0.03, WORLD.start.z),
    vel: new THREE.Vector3(),
    yaw: Math.PI, prevYaw: Math.PI, turn: 0, radius: PLAYER_RADIUS,
    grounded: true, groundId: 'terrain', coyote: 0, jumpBuffer: 0, airTime: 0,
    gliding: false, health: MAX_HEALTH, invuln: 0,
    fireTimer: 0, fireCd: 0, fireSpawnAcc: 0, fireHitIds: new Set(),
    chargeTimer: 0, chargeCd: 0, chargeDir: new THREE.Vector2(0, -1),
    padFlight: false, padFlightTime: 0, padCooldown: 0,
    dead: false, respawnTimer: 0, respawnFadeShown: false,
    inWater: false, splashAcc: 0, lastPad: null,
    lastSafe: new THREE.Vector3(),
  };
}

function spawnSavedFollowers() {
  for (const def of LAYOUT.cages) {
    if (!save.cages.includes(def.id)) continue;
    const f = spawnFollowerBaby(def);
    const idx = followers.length - 1;
    const side = (idx - 1) * 1.25;
    f.dragon.root.position.set(
      player.pos.x - Math.sin(player.yaw) * (2.5 + idx * 0.4) + Math.cos(player.yaw) * side,
      player.pos.y + 2.0 + idx * 0.15,
      player.pos.z - Math.cos(player.yaw) * (2.5 + idx * 0.4) - Math.sin(player.yaw) * side,
    );
    f.dragon.root.rotation.y = player.yaw;
  }
}

function placePlayerAtCheckpoint(index, initial = false) {
  const cp = checkpoints[clamp(index, 0, checkpoints.length - 1)] || checkpoints[0];
  const p = player;
  p.pos.set(cp.x, cp.y + 0.03, cp.z);
  p.vel.set(0, 0, 0);
  p.yaw = cp.yaw ?? Math.PI;
  p.prevYaw = p.yaw;
  p.grounded = true;
  p.groundId = cp.groundId || 'terrain';
  p.coyote = 0.1; p.jumpBuffer = 0; p.airTime = 0;
  p.gliding = false; p.padFlight = false; p.padFlightTime = 0;
  p.padCooldown = 0.45; p.chargeTimer = 0; p.fireTimer = 0; p.fireCd = 0; p.chargeCd = 0;
  p.fireHitIds && p.fireHitIds.clear();
  if (p.fireCone) p.fireCone.visible = false;
  p.invuln = initial ? 0 : 2.4;
  p.dead = false; p.respawnTimer = 0; p.respawnFadeShown = false;
  p.health = MAX_HEALTH;
  p.inWater = false; p.splashAcc = 0;
  p.lastSafe.copy(p.pos);
  p.dragon.root.position.copy(p.pos);
  p.dragon.root.rotation.y = p.yaw;
  p.dragon.root.visible = true;
  p.dragon.rig.scale.set(1, 1, 1);
  cam.yaw = p.yaw + Math.PI;
  cam.pitch = 0.34;
  cam.shake = 0;
  snapCamera();
  updateHUD();
}

// ---------------------------------------------------------------------------
// Camera
// ---------------------------------------------------------------------------
const CAMERA_CLEARANCE = 0.34;
function cameraFovForAspect(aspect) {
  if (aspect < 0.62) return 80;
  if (aspect < 0.82) return 74;
  if (aspect < 1.05) return 64;
  return 55;
}
function cameraDistScale() {
  const aspect = camera ? camera.aspect : 1;
  if (aspect >= 0.85) return 1;
  return 1 + (0.85 - aspect) * 0.72;
}
function cameraBlockerHit(px, py, pz, r) {
  const list = (world && world.camBlockers) || (world && world.colliders);
  if (!list) return false;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    const top = (c.camTop ?? c.top) + 0.22;
    if (py > top + r) continue;
    if (c.bottom != null && py < c.bottom - 0.22 - r) continue;
    if (c.type === 'circle') {
      const dx = px - c.x, dz = pz - c.z;
      const rr = c.r + r;
      if (dx * dx + dz * dz < rr * rr) return true;
    } else if (Math.abs(px - c.x) < c.hx + r && Math.abs(pz - c.z) < c.hz + r) {
      return true;
    }
  }
  return false;
}
// Sweep a small camera sphere from the look target outwards so posts, thin walls
// and floating islands can never be tunnelled through between samples.
function sweepCameraClear(ox, oy, oz, ux, uy, uz, maxDist) {
  const steps = Math.max(1, Math.ceil(maxDist / 0.18));
  let lastClear = Math.max(0.16, Math.min(0.6, maxDist));
  for (let i = 1; i <= steps; i++) {
    const d = Math.min(maxDist, i * (maxDist / steps));
    const px = ox + ux * d, py = oy + uy * d, pz = oz + uz * d;
    const floor = Math.max(terrainHeight(px, pz), WORLD.waterY) + 0.4;
    if (py < floor || cameraBlockerHit(px, py, pz, CAMERA_CLEARANCE)) {
      return Math.min(lastClear, Math.max(0.16, d - 0.18));
    }
    lastClear = d;
  }
  return maxDist;
}
function keepCameraClear(pos, look) {
  const vx = pos.x - look.x, vy = pos.y - look.y, vz = pos.z - look.z;
  const len = Math.hypot(vx, vy, vz);
  if (len > 1e-4) {
    const allowed = sweepCameraClear(look.x, look.y, look.z, vx / len, vy / len, vz / len, len);
    if (allowed < len - 1e-4) {
      const k = allowed / len;
      pos.x = look.x + vx * k;
      pos.y = look.y + vy * k;
      pos.z = look.z + vz * k;
    }
  }
  const minY = Math.max(terrainHeight(pos.x, pos.z), WORLD.waterY) + 0.55;
  if (pos.y < minY) pos.y = minY;
}
function computeDesiredCamera(outPos, outLook) {
  const portraitLift = camera && camera.aspect < 0.82 ? 0.2 : 0;
  const lookY = player.pos.y + 2.05 + portraitLift;
  outLook.set(player.pos.x, lookY, player.pos.z);
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const ox = outLook.x, oy = outLook.y, oz = outLook.z;
  const fullDist = cam.dist * cameraDistScale();
  const ex = Math.sin(cam.yaw) * fullDist * cp;
  const ey = sp * fullDist + 0.25;
  const ez = Math.cos(cam.yaw) * fullDist * cp;
  const fullLen = Math.hypot(ex, ey, ez) || 1;
  const allowed = sweepCameraClear(ox, oy, oz, ex / fullLen, ey / fullLen, ez / fullLen, fullLen);
  const t = allowed / fullLen;
  let tx = ox + ex * t, ty = oy + ey * t, tz = oz + ez * t;
  const minY = Math.max(terrainHeight(tx, tz), WORLD.waterY) + 0.55;
  if (ty < minY) ty = minY;
  // keep the camera inside the valley bowl
  outPos.set(clamp(tx, -WORLD.limit - 4, WORLD.limit + 4), ty, clamp(tz, -WORLD.limit - 4, WORLD.limit + 4));
}
function snapCamera() {
  if (!player || !cam) return;
  computeDesiredCamera(_camDesired, _camLook);
  cam.pos.copy(_camDesired);
  cam.look.copy(_camLook);
  camera.position.copy(cam.pos);
  camera.lookAt(cam.look);
}
function updateCamera(dt, t) {
  if (game.state === 'title' || game.state === 'loading') {
    const a = 0.64 + Math.sin(t * 0.055) * 0.26;
    const r = 55;
    cam.pos.set(Math.sin(a) * r, 23.5 + Math.sin(t * 0.075) * 1.8, -18 + Math.cos(a) * r);
    cam.look.set(0, 8.5, -21);
    camera.position.copy(cam.pos);
    camera.lookAt(cam.look);
    return;
  }
  if (game.state === 'victory') {
    cam.yaw += dt * 0.3;
    cam.pitch = lerp(cam.pitch, 0.42, 1 - Math.exp(-dt * 2));
    cam.dist = lerp(cam.dist, 12.5, 1 - Math.exp(-dt * 1.5));
  } else if (!input.lookId && input.mag > 0.25 && game.state === 'playing' && game.time - input.lastLookAt > 1.8) {
    const want = player.yaw + Math.PI;
    cam.yaw = lerpAngle(cam.yaw, want, 1 - Math.exp(-dt * 1.15));
  }
  computeDesiredCamera(_camDesired, _camLook);
  const kPos = 1 - Math.exp(-dt * 10);
  const kLook = 1 - Math.exp(-dt * 16);
  cam.pos.lerp(_camDesired, kPos);
  cam.look.lerp(_camLook, kLook);
  keepCameraClear(cam.pos, cam.look);
  let sx = 0, sy = 0, sz = 0;
  if (cam.shake > 0.001) {
    const amt = cam.shake * cam.shake * 0.38;
    sx = (Math.random() - 0.5) * amt;
    sy = (Math.random() - 0.5) * amt;
    sz = (Math.random() - 0.5) * amt;
    cam.shake = Math.max(0, cam.shake - dt * 2.4);
  }
  camera.position.set(cam.pos.x + sx, cam.pos.y + sy, cam.pos.z + sz);
  camera.lookAt(cam.look.x + sx * 0.3, cam.look.y + sy * 0.3, cam.look.z);
}

// ---------------------------------------------------------------------------
// Player input → world-space movement
// ---------------------------------------------------------------------------
function updateMoveInput() {
  let ix = 0, iy = 0;
  if (game.state === 'playing' && player && !player.dead) {
    if (input.joyActive) { ix += input.joyX; iy += input.joyY; }
    const kx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const ky = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    ix += kx; iy += ky;
  }
  let mag = Math.hypot(ix, iy);
  if (mag > 1) { ix /= mag; iy /= mag; mag = 1; }
  if (mag < 0.08) { ix = 0; iy = 0; mag = 0; }
  input.mag = mag;
  const fwdX = -Math.sin(cam.yaw), fwdZ = -Math.cos(cam.yaw);
  const rightX = Math.cos(cam.yaw), rightZ = -Math.sin(cam.yaw);
  input.moveX = fwdX * iy + rightX * ix;
  input.moveZ = fwdZ * iy + rightZ * ix;
}
function isJumpHeld() {
  return game.state === 'playing' && player && !player.dead && (keys.has('Space') || input.btnJump);
}

// ---------------------------------------------------------------------------
// Player physics
// ---------------------------------------------------------------------------
function updatePlayer(dt, t) {
  const p = player;
  p.invuln = Math.max(0, p.invuln - dt);
  p.fireCd = Math.max(0, p.fireCd - dt);
  p.chargeCd = Math.max(0, p.chargeCd - dt);
  p.padCooldown = Math.max(0, p.padCooldown - dt);
  p.fireTimer = Math.max(0, p.fireTimer - dt);
  p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

  if (p.dead) {
    p.respawnTimer -= dt;
    if (!p.respawnFadeShown && p.respawnTimer <= 0.55) {
      p.respawnFadeShown = true;
      ui.fadeScreen.classList.add('active');
    }
    if (p.respawnTimer <= 0) {
      placePlayerAtCheckpoint(save.checkpoint);
      ui.fadeScreen.classList.remove('active');
      const cp = checkpoints[clamp(save.checkpoint, 0, checkpoints.length - 1)];
      toast(`Lumi fluttered you back to ${cp.name}.`, 'butterfly', 'pink');
      showHintOnce('respawn', 'You never lose gems! Checkpoints save your adventure automatically.', 3.4);
    }
    return;
  }

  p.prevYaw = p.yaw;
  const jumpHeld = isJumpHeld();

  // Jump (coyote time + buffered input)
  if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0) && !p.padFlight) {
    p.vel.y = JUMP_V;
    p.grounded = false;
    p.groundId = null;
    p.coyote = 0;
    p.jumpBuffer = 0;
    p.airTime = 0;
    ensureAudio().play('jump');
    fx.burst(0xfff2d6, { x: p.pos.x, y: p.pos.y + 0.15, z: p.pos.z }, 6, { speed: 2.4, up: 0.9, size: 0.32, life: 0.34, gravity: -1, pool: 'soft' });
  }

  const movingInput = input.mag > 0.08;
  const chargeActive = p.chargeTimer > 0;
  const speedMul = p.inWater ? 0.62 : 1;

  // Horizontal intent
  if (chargeActive) {
    p.chargeTimer -= dt;
    p.vel.x = p.chargeDir.x * CHARGE_SPEED;
    p.vel.z = p.chargeDir.y * CHARGE_SPEED;
    p.yaw = lerpAngle(p.yaw, Math.atan2(p.chargeDir.x, p.chargeDir.y), 1 - Math.exp(-dt * 22));
    if (p.chargeTimer <= 0) {
      p.vel.x *= 0.52;
      p.vel.z *= 0.52;
    }
    // speed streaks
    fx.glow(0xc9a6ff, p.pos.x + rr(-0.4, 0.4), p.pos.y + rr(0.5, 2.2), p.pos.z + rr(-0.4, 0.4),
      -p.chargeDir.x * 2.5, 0.2, -p.chargeDir.y * 2.5, rr(0.25, 0.48), 0.3,
      { endSize: 0.02, alpha: 0.85, drag: 1.2 });
    for (const cage of cages) {
      if (cage.broken) continue;
      if (Math.hypot(p.pos.x - cage.def.x, p.pos.z - cage.def.z) < 2.1 && Math.abs(p.pos.y - cage.def.y) < 2.5) {
        rescueCage(cage, 'charge');
      }
    }
    for (const e of enemies) {
      if (e.defeated) continue;
      if (Math.hypot(p.pos.x - e.x, p.pos.z - e.z) < e.r + 1.2 && Math.abs(p.pos.y - e.y) < 2.3 && e.hitCd <= 0) {
        damageEnemy(e, 2, 'charge', p.chargeDir.x, p.chargeDir.y);
      }
    }
  } else if (p.padFlight) {
    // Preserve the exact bounce-blossom launch arc; only turn to face the flight.
    p.yaw = lerpAngle(p.yaw, Math.atan2(p.vel.x, p.vel.z), 1 - Math.exp(-dt * 5));
  } else {
    const maxSpeed = (p.grounded ? WALK_SPEED : (p.gliding ? GLIDE_SPEED : AIR_SPEED)) * speedMul;
    const accel = p.grounded ? 60 : (movingInput ? 26 : 12);
    p.vel.x = approach(p.vel.x, input.moveX * maxSpeed, accel * dt);
    p.vel.z = approach(p.vel.z, input.moveZ * maxSpeed, accel * dt);
    if (movingInput) {
      const targetYaw = Math.atan2(input.moveX, input.moveZ);
      const turnRate = p.grounded ? 13.5 : 8.5;
      p.yaw = lerpAngle(p.yaw, targetYaw, 1 - Math.exp(-dt * turnRate));
    } else if (p.grounded) {
      const fric = p.inWater ? 20 : 36;
      p.vel.x = approach(p.vel.x, 0, fric * dt);
      p.vel.z = approach(p.vel.z, 0, fric * dt);
    }
  }

  // Wading in the river & waterfall pool (shallow, safe, and refreshing)
  const terrainNow = terrainHeight(p.pos.x, p.pos.z);
  const wasInWater = p.inWater;
  const onIsland = p.groundId && p.groundId.startsWith('island-');
  p.inWater = !p.padFlight && !onIsland && p.pos.y < WORLD.waterY - 0.03
    && terrainNow < WORLD.waterY - 0.03 && p.pos.y > -1.2;
  if (p.inWater && !wasInWater) {
    fx.burst(0xd9fbff, { x: p.pos.x, y: WORLD.waterY + 0.1, z: p.pos.z }, 9, { speed: 3.2, up: 1.8, size: 0.35, life: 0.5, gravity: -5, pool: 'soft' });
    ensureAudio().play('land');
    showHintOnce('water', 'Splash! Ember can wade through the cool water — try hopping across.', 3.0);
  }
  const hSpeed = Math.hypot(p.vel.x, p.vel.z);
  if (p.inWater && p.grounded && hSpeed > 1.2) {
    p.splashAcc += dt * (8 + hSpeed * 1.4);
    while (p.splashAcc >= 1) {
      p.splashAcc -= 1;
      fx.soft(0xe6fdff, p.pos.x + rr(-0.45, 0.45), WORLD.waterY + 0.08, p.pos.z + rr(-0.45, 0.45),
        -p.vel.x * 0.15 + rr(-0.7, 0.7), rr(0.9, 2.2), -p.vel.z * 0.15 + rr(-0.7, 0.7),
        rr(0.22, 0.42), rr(0.28, 0.48), { endSize: 0.05, alpha: 0.8, gravity: -6.5, drag: 0.6 });
    }
  }

  // Vertical motion
  let gliding = false;
  if (!p.grounded) p.airTime += dt;
  if (p.padFlight) {
    p.padFlightTime -= dt;
  } else {
    gliding = !p.grounded && jumpHeld && p.vel.y < -0.4 && p.airTime > 0.1 && !chargeActive;
    if (gliding && !p.gliding) {
      ensureAudio().play('glide');
      showHintOnce('glide', 'Gliding! Hold Jump in the air to float gently down.', 2.8);
    }
  }
  p.gliding = gliding;

  const oldY = p.pos.y;
  let ay;
  if (chargeActive) {
    ay = p.grounded ? -GRAVITY : -GRAVITY * 0.12;
    if (!p.grounded && p.vel.y < 0) p.vel.y = approach(p.vel.y, 0, 42 * dt);
  } else if (gliding) {
    ay = -GRAVITY * 0.2;
  } else {
    ay = -GRAVITY;
  }
  p.pos.y += p.vel.y * dt + 0.5 * ay * dt * dt;
  p.vel.y += ay * dt;
  if (gliding && p.vel.y < -GLIDE_FALL) {
    p.vel.y = approach(p.vel.y, -GLIDE_FALL, 150 * dt);
  }

  // Horizontal integration
  if (!p.padFlight) {
    p.pos.x += p.vel.x * dt;
    p.pos.z += p.vel.z * dt;
    p.pos.x = clamp(p.pos.x, -WORLD.limit + 1.5, WORLD.limit - 1.5);
    p.pos.z = clamp(p.pos.z, -WORLD.limit + 1.5, WORLD.limit - 1.5);
    resolveColliders(p.pos, p.radius, p.pos.y);
  } else {
    p.pos.x += p.vel.x * dt;
    p.pos.z += p.vel.z * dt;
  }

  // Safety net if Ember ever falls out of the world
  if (p.pos.y < -5) {
    placePlayerAtCheckpoint(save.checkpoint);
    return;
  }

  // Support surface: terrain or floating islands
  let floorY = terrainHeight(p.pos.x, p.pos.z);
  let floorId = 'terrain';
  for (const plat of world.platforms) {
    if (plat.type !== 'circle') continue;
    const dx = p.pos.x - plat.x, dz = p.pos.z - plat.z;
    if (dx * dx + dz * dz > plat.r * plat.r) continue;
    const onThisPlat = p.grounded && p.groundId === plat.id;
    if (oldY >= plat.top - (onThisPlat ? 0.42 : 0.12) && plat.top > floorY) {
      floorY = plat.top;
      floorId = plat.id;
    }
  }

  if (p.pos.y <= floorY) {
    const fallSpeed = -p.vel.y;
    p.pos.y = floorY;
    if (!p.grounded) {
      if (fallSpeed > 5) {
        ensureAudio().play('land');
        fx.soft(0xf4ead8, p.pos.x, floorY + 0.1, p.pos.z, 0, 0.8, 0, 0.55, 0.32, { endSize: 1.0, alpha: 0.5, gravity: -0.4, drag: 1.8 });
        if (fallSpeed > 18) cam.shake = Math.max(cam.shake, 0.28);
      }
      p.airTime = 0;
    }
    p.vel.y = 0;
    p.grounded = true;
    p.groundId = floorId;
    if (p.padFlight) {
      p.padFlight = false;
      p.padFlightTime = 0;
      p.jumpBuffer = 0;
      cam.shake = Math.max(cam.shake, 0.16);
    }
  } else if (p.grounded) {
    // walked off a ledge or up a step
    if (oldY - floorY <= 0.42 && p.vel.y <= 0.5 && !chargeActive) {
      p.pos.y = floorY;
      p.vel.y = 0;
      p.groundId = floorId;
    } else {
      p.grounded = false;
      p.groundId = null;
      p.airTime = 0;
    }
  }
  if (p.grounded) p.coyote = 0.11;
  else p.coyote = Math.max(0, p.coyote - dt);

  // Track a safe spot for emergency recovery
  if (p.grounded && !p.inWater && p.vel.y === 0) p.lastSafe.copy(p.pos);

  // Turn rate for animation & final transform
  p.turn = clamp(angleDelta(p.prevYaw, p.yaw) / Math.max(dt, 0.0001) / 9, -1, 1);
  p.dragon.rig.scale.lerp(_one, 1 - Math.exp(-dt * 12));
  p.dragon.root.position.copy(p.pos);
  p.dragon.root.rotation.y = p.yaw;
  const mode = p.fireTimer > 0 ? 'fire' : (p.chargeTimer > 0 ? 'charge' : (p.gliding ? 'glide' : 'idle'));
  animateDragon(p.dragon, dt, t, {
    mode, move: clamp(hSpeed / WALK_SPEED, 0, 1.2), grounded: p.grounded, vy: p.vel.y,
    firing: p.fireTimer > 0, turn: p.turn,
  });
  p.dragon.root.visible = !(p.invuln > 0 && p.invuln < 1.9 && Math.floor(t * 18) % 2 === 0);
}

// ---------------------------------------------------------------------------
// Bounce blossoms
// ---------------------------------------------------------------------------
function updatePads() {
  const p = player;
  if (p.dead || p.padFlight || p.padCooldown > 0) return;
  for (const pad of world.pads) {
    const dx = p.pos.x - pad.x, dz = p.pos.z - pad.z;
    if (dx * dx + dz * dz > 1.85 * 1.85) continue;
    if (p.pos.y < pad.baseY - 0.4 || p.pos.y > pad.baseY + 1.65) continue;
    if (p.vel.y > 1.5) continue;
    launchFromPad(pad);
    break;
  }
}
function launchFromPad(pad) {
  const p = player;
  p.pos.set(pad.x, pad.baseY + 0.06, pad.z);
  p.vel.set(pad.vx, pad.vy, pad.vz);
  p.grounded = false;
  p.groundId = null;
  p.padFlight = true;
  p.padFlightTime = pad.flightTime + 1.0;
  p.padCooldown = 1.6;
  p.jumpBuffer = 0;
  p.coyote = 0;
  p.airTime = 0;
  p.gliding = false;
  p.chargeTimer = 0;
  p.fireTimer = 0;
  p.invuln = Math.max(p.invuln, 0.45);
  p.lastPad = pad;
  pad.press = 1;
  ensureAudio().play('bounce');
  cam.shake = Math.max(cam.shake, 0.22);
  fx.burst(pad.color, { x: pad.x, y: pad.baseY + 1.2, z: pad.z }, 18, { speed: 6.5, up: 4.2, size: 0.55, life: 0.7, colors: [pad.color, 0xffffff, 0xffe27a] });
  fx.glow(0xffffff, pad.x, pad.baseY + 1.0, pad.z, 0, 2.5, 0, 1.8, 0.35, { endSize: 0.1, alpha: 0.85 });
  p.dragon.rig.scale.set(1.12, 0.8, 1.12);
  const isl = ISLAND_BY_ID[pad.targetId];
  showHintOnce('pad', `Wheee! Bounce blossoms launch you up to ${isl.name}.`, 3.0);
}

// ---------------------------------------------------------------------------
// Combat: charge dash, fire breath, damage & rescues
// ---------------------------------------------------------------------------
function tryCharge() {
  const p = player;
  if (game.state !== 'playing' || !p || p.dead || p.chargeCd > 0 || p.padFlight) return;
  let dx = input.moveX, dz = input.moveZ;
  if (input.mag < 0.15) { dx = Math.sin(p.yaw); dz = Math.cos(p.yaw); }
  const d = Math.hypot(dx, dz) || 1;
  dx /= d; dz /= d;
  p.chargeDir.set(dx, dz);
  p.chargeTimer = CHARGE_TIME;
  p.chargeCd = CHARGE_CD;
  p.yaw = Math.atan2(dx, dz);
  p.vel.x = dx * CHARGE_SPEED;
  p.vel.z = dz * CHARGE_SPEED;
  if (p.grounded) {
    p.vel.y = Math.max(p.vel.y, 1.4);
    p.grounded = false;
    p.groundId = null;
  } else {
    p.vel.y = Math.max(p.vel.y, 0);
  }
  p.gliding = false;
  p.jumpBuffer = 0;
  cam.shake = Math.max(cam.shake, 0.2);
  ensureAudio().play('charge');
  fx.burst(0xd9b6ff, { x: p.pos.x, y: p.pos.y + 1.0, z: p.pos.z }, 12, {
    speed: 5, up: 1.0, size: 0.45, life: 0.4, colors: [0xd9b6ff, 0xffffff, 0x8f61ee], gravity: 0,
  });
  fx.glow(0xc9a6ff, p.pos.x, p.pos.y + 1.1, p.pos.z, 0, 0.4, 0, 1.5, 0.28, { endSize: 0.2, alpha: 0.75 });
  // immediate hits for enemies right in front
  for (const e of enemies) {
    if (e.defeated || e.hitCd > 0) continue;
    const ex = e.x - p.pos.x, ez = e.z - p.pos.z;
    const along = ex * dx + ez * dz;
    const lateral = Math.abs(ex * dz - ez * dx);
    if (along > -0.2 && along < 2.4 && lateral < e.r + 1.05 && Math.abs(p.pos.y - e.y) < 2.3) {
      damageEnemy(e, 2, 'charge', dx, dz);
    }
  }
  for (const cage of cages) {
    if (cage.broken) continue;
    if (Math.hypot(cage.def.x - p.pos.x, cage.def.z - p.pos.z) < 2.6 && Math.abs(p.pos.y - cage.def.y) < 2.5) {
      rescueCage(cage, 'charge');
    }
  }
}

function updateCombat(dt) {
  const p = player;
  if (p.dead) { if (p.fireCone) p.fireCone.visible = false; return; }
  const wantFire = input.btnFire || keys.has('KeyF');
  if (wantFire && p.fireCd <= 0 && p.fireTimer <= 0.02) {
    p.fireTimer = FIRE_DURATION;
    p.fireCd = FIRE_CD;
    p.fireSpawnAcc = 0;
    p.fireHitIds.clear();
    cam.shake = Math.max(cam.shake, 0.09);
    ensureAudio().play('fire');
  }
  if (p.fireTimer <= 0) {
    if (p.fireCone) p.fireCone.visible = false;
    return;
  }

  // Bold layered cone so the breath reads clearly as orange fire.
  if (p.fireCone) {
    p.fireCone.visible = true;
    const fade = Math.min(1, p.fireTimer / 0.1);
    const pulse = 0.94 + 0.06 * Math.sin(game.visT * 34);
    const grow = 0.9 + 0.1 * Math.sin(game.visT * 27 + 1.3);
    p.fireCone.scale.set(pulse * (0.94 + 0.06 * fade), pulse * (0.94 + 0.06 * fade), grow * (0.82 + 0.18 * fade));
    const layers = p.fireCone.userData.layers;
    for (let i = 0; i < layers.length; i++) {
      const flicker = 0.9 + 0.1 * Math.sin(game.visT * (31 + i * 7) + i * 1.7);
      layers[i].material.opacity = [0.42, 0.58, 0.78, 0.72][i] * fade * flicker;
    }
  }

  const fxDir = Math.sin(p.yaw), fzDir = Math.cos(p.yaw);
  const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
  p.dragon.parts.mouth.getWorldPosition(_v1);
  const ox = _v1.x + fxDir * 0.25, oy = _v1.y, oz = _v1.z + fzDir * 0.25;
  p.fireSpawnAcc += dt * 46;
  let n = Math.floor(p.fireSpawnAcc);
  p.fireSpawnAcc -= n;
  if (n > 6) n = 6;
  const fireCols = [0xffa62a, 0xff8a1e, 0xff6a12, 0xffc23a];
  for (let i = 0; i < n; i++) {
    const lat = rr(-0.2, 0.2) * 5.4;
    const sp = rr(10.5, 16.0);
    const vx = fxDir * sp + rx * lat + p.vel.x * 0.42;
    const vz = fzDir * sp + rz * lat + p.vel.z * 0.42;
    const vy = 0.65 + rr(-0.5, 1.0) + p.vel.y * 0.18;
    const col = fireCols[(rnd() * fireCols.length) | 0];
    fx.glow(col, ox, oy, oz, vx, vy, vz, rr(0.26, 0.42), rr(0.26, 0.38), {
      endColor: 0x8a1e08, endSize: rr(0.6, 0.95), alpha: 0.6, gravity: 0.8, drag: 0.9,
    });
  }

  // Enemies caught in the flame cone: one solid hit per breath defeats knights and sheep.
  for (const e of enemies) {
    if (e.defeated || p.fireHitIds.has(e.id)) continue;
    const tx = e.x - p.pos.x, tz = e.z - p.pos.z;
    const distH = Math.hypot(tx, tz);
    if (distH > FIRE_RANGE + e.r) continue;
    const nx = distH > 0.001 ? tx / distH : fxDir, nz = distH > 0.001 ? tz / distH : fzDir;
    const dot = nx * fxDir + nz * fzDir;
    if (dot < 0.32 && distH > 1.4) continue;
    const dy = (e.y + 1.15) - (p.pos.y + 1.4);
    if (Math.abs(dy) > 2.8) continue;
    if (damageEnemy(e, 2, 'fire', nx, nz)) p.fireHitIds.add(e.id);
  }
  // Caged babies melt free when bathed in dragon fire
  for (const cage of cages) {
    if (cage.broken) continue;
    const tx = cage.def.x - p.pos.x, tz = cage.def.z - p.pos.z;
    const distH = Math.hypot(tx, tz);
    if (distH > FIRE_RANGE + 1.3) continue;
    const nx = distH > 0.001 ? tx / distH : fxDir, nz = distH > 0.001 ? tz / distH : fzDir;
    const dot = nx * fxDir + nz * fzDir;
    if (dot < 0.22 && distH > 1.8) continue;
    const dy = (cage.def.y + 1.6) - (p.pos.y + 1.4);
    if (Math.abs(dy) > 3.3) continue;
    rescueCage(cage, 'fire');
  }
}

function hurtPlayer(dmg = 1, fromX = null, fromZ = null) {
  const p = player;
  if (!p || p.invuln > 0 || p.dead || p.chargeTimer > 0 || game.state !== 'playing') return false;
  p.health = Math.max(0, p.health - dmg);
  p.invuln = DAMAGE_INVULN;
  let kx, kz;
  if (fromX != null) {
    kx = p.pos.x - fromX; kz = p.pos.z - fromZ;
    const d = Math.hypot(kx, kz) || 1; kx /= d; kz /= d;
  } else {
    kx = -Math.sin(p.yaw); kz = -Math.cos(p.yaw);
  }
  p.vel.x = kx * 9.5; p.vel.z = kz * 9.5;
  p.vel.y = Math.max(p.vel.y, 5.4);
  p.grounded = false; p.groundId = null;
  p.gliding = false; p.padFlight = false; p.chargeTimer = 0;
  cam.shake = Math.max(cam.shake, 0.55);
  ensureAudio().play('hit');
  fx.burst(0xff6f8f, { x: p.pos.x, y: p.pos.y + 1.3, z: p.pos.z }, 13, {
    speed: 4.6, up: 2.1, size: 0.42, life: 0.5, colors: [0xff8fb5, 0xffffff, 0xffd166],
  });
  updateHealthUI('hurt');
  if (p.health <= 0) {
    p.dead = true;
    p.respawnTimer = 0.95;
    p.respawnFadeShown = false;
    p.vel.set(0, 0, 0);
    if (p.fireCone) p.fireCone.visible = false;
    ensureAudio().play('death');
    fx.burst(0xc7a0ff, { x: p.pos.x, y: p.pos.y + 1.2, z: p.pos.z }, 18, {
      speed: 5, up: 2.4, size: 0.5, life: 0.7, colors: [0xff9ed6, 0xfff0a8, 0x9be8ff],
    });
  } else {
    showHint('Ouch! Find a glowing butterfly to refill Lumi.', 2.5, 'hurt', 1);
  }
  return true;
}

function damageEnemy(e, amount, kind, dirX = 0, dirZ = 0) {
  if (e.defeated || e.hitCd > 0) return false;
  e.hp -= amount;
  e.hitCd = 0.45;
  e.hitFlash = 0.26;
  cam.shake = Math.max(cam.shake, kind === 'charge' ? 0.42 : 0.2);
  fx.burst(kind === 'fire' ? 0xffb347 : 0xfff0a8, { x: e.x, y: e.y + 1.35, z: e.z }, 12, {
    speed: 5.2, up: 2.2, size: 0.42, life: 0.5, colors: [0xfff2a8, 0xffb347, 0xff7a4a, 0xffffff],
  });
  if (kind === 'fire') ensureAudio().play('fireHit');
  if (e.hp <= 0) {
    e.defeated = true;
    e.defeatT = 0.6;
    e.defeatSpin = 0;
    if (!save.enemies.includes(e.id)) save.enemies.push(e.id);
    ensureAudio().play('defeat');
    fx.burst(0xffe27a, { x: e.x, y: e.y + 1.35, z: e.z }, 20, {
      speed: 6.5, up: 2.8, size: 0.5, life: 0.75, colors: [0xfff3b0, 0xffc247, 0xff8fb5, 0xb7a0ff],
    });
    fx.burst(0xffffff, { x: e.x, y: e.y + 1.2, z: e.z }, 8, {
      speed: 3.5, up: 1.8, size: 0.7, life: 0.6, pool: 'soft', gravity: -1,
    });
    const verb = e.type === 'sheep' ? 'Bounced' : 'Clonked';
    toast(`${verb} the ${e.label}! (${save.enemies.length}/${LAYOUT.enemies.length})`, e.icon, 'purple');
    markDirty();
    checkVictorySoon();
  } else {
    e.x += dirX * 1.0;
    e.z += dirZ * 1.0;
    e.wait = 0.35;
  }
  return true;
}

function rescueCage(cage, how) {
  if (cage.broken) return;
  cage.broken = true;
  cage.breakT = 0.45;
  if (!save.cages.includes(cage.id)) save.cages.push(cage.id);
  if (cage.baby) cage.baby.root.visible = false;
  const def = cage.def;
  const f = spawnFollowerBaby(def);
  f.dragon.root.position.set(def.x, def.y + 0.95, def.z);
  f.dragon.root.rotation.y = player ? player.yaw : 0;
  ensureAudio().play('cage');
  setTimeout(() => { if (audio) audio.play('rescue'); }, 190);
  const cols = [0xfff3a0, 0xffc247, 0xff8fcf, 0x8eeaff, 0xffffff];
  fx.burst(0xffe27a, { x: def.x, y: def.y + 1.8, z: def.z }, 28, {
    speed: 8.5, up: 3.4, size: 0.58, life: 0.85, colors: cols,
  });
  fx.burst(0xff9ad4, { x: def.x, y: def.y + 1.1, z: def.z }, 18, {
    speed: 6, up: 2.6, size: 0.46, life: 0.7, colors: cols, pool: 'soft',
  });
  fx.glow(0xffffff, def.x, def.y + 1.8, def.z, 0, 1.4, 0, 2.4, 0.45, { endSize: 0.2, alpha: 0.9 });
  cam.shake = Math.max(cam.shake, 0.32);
  const names = { aqua: 'Splash', pink: 'Petal', lime: 'Clover', gold: 'Sunny', coral: 'Coral' };
  toast(`${names[def.baby] || 'Baby'} the baby dragon is free! (${save.cages.length}/${CAGE_TOTAL})`, 'baby', 'pink');
  showHintOnce('first-rescue', 'A rescued baby dragon follows you everywhere you explore!', 3.2);
  markDirty();
  updateHUD({ bumpBabies: true });
  checkVictorySoon();
}

function checkVictorySoon() {
  if (!save || save.gems.length < GEM_TOTAL || save.cages.length < CAGE_TOTAL || save.victoryShown) return;
  if (game.victoryTimer) clearTimeout(game.victoryTimer);
  game.victoryTimer = setTimeout(() => {
    game.victoryTimer = 0;
    if (save.gems.length < GEM_TOTAL || save.cages.length < CAGE_TOTAL || save.victoryShown) return;
    if (game.state === 'paused') { checkVictorySoon(); return; }
    if (game.state === 'playing') showVictory();
  }, 1000);
}

// ---------------------------------------------------------------------------
// Collectible updates: gems, cages, healing butterflies, checkpoints
// ---------------------------------------------------------------------------
function collectGem(g) {
  if (g.taken) return;
  g.taken = true;
  g.group.visible = false;
  if (!save.gems.includes(g.id)) save.gems.push(g.id);
  const count = save.gems.length;
  ensureAudio().play('gem');
  fx.burst(g.color, { x: g.x, y: g.y, z: g.z }, 13, {
    speed: 4.8, up: 2.4, size: 0.42, life: 0.55,
    colors: [g.color, 0xffffff, 0xfff1a8], gravity: -2.5,
  });
  fx.glow(g.color, g.x, g.y, g.z, 0, 0.9, 0, 1.5, 0.35, { endSize: 0.2, alpha: 0.9 });
  updateHUD({ bumpGems: true });
  if (count === GEM_TOTAL) {
    toast(`All ${GEM_TOTAL} gems collected!`, 'gem', 'aqua');
    showHintOnce('all-gems', save.cages.length < CAGE_TOTAL
      ? 'Every gem found! Now free any baby dragons still waiting in their cages.'
      : 'Every gem found! What an amazing explorer!', 3.6);
  } else if (count === 25 || count === 50 || count === 75) {
    toast(`${count} gems collected!`, 'gem', 'aqua');
  } else if (count === 1) {
    showHintOnce('first-gem', 'Shiny! Every gem is saved automatically as you play.', 2.8);
  }
  markDirty();
  checkVictorySoon();
}

function updateGems(dt, t) {
  const p = player;
  const canCollect = !p.dead && game.state === 'playing';
  for (const g of gems) {
    if (g.taken) continue;
    const bob = Math.sin(t * 2.1 + g.phase) * 0.13;
    g.group.position.y = g.baseY + bob;
    g.mesh.rotation.y += dt * 2.2;
    g.glow.material.opacity = 0.30 + 0.10 * Math.sin(t * 3.1 + g.phase);
    if (!canCollect) continue;
    const dx = g.x - p.pos.x, dz = g.z - p.pos.z;
    const dy = g.y - (p.pos.y + 1.25);
    if (dx * dx + dz * dz < 1.28 * 1.28 && Math.abs(dy) < 1.75) collectGem(g);
  }
}

function updateCages(dt, t) {
  const p = player;
  for (const cage of cages) {
    const def = cage.def;
    if (cage.broken) {
      if (cage.breakT > 0) {
        cage.breakT = Math.max(0, cage.breakT - dt);
        const k = 1 - cage.breakT / 0.45;
        cage.group.rotation.y = (def.face || 0) + k * k * 7.5;
        cage.group.scale.setScalar(Math.max(0.02, 1 - k * k));
        cage.group.position.y = def.y + Math.sin(k * Math.PI) * 0.8;
        if (cage.breakT <= 0) {
          cage.group.visible = false;
          cage.group.scale.setScalar(1);
          cage.group.rotation.y = def.face || 0;
          cage.group.position.set(def.x, def.y, def.z);
        }
      }
      continue;
    }
    if (cage.baby) {
      cage.baby.root.position.y = 0.62 + Math.abs(Math.sin(t * 3 + def.x * 0.4)) * 0.06;
      cage.baby.root.rotation.y = Math.sin(t * 1.2 + def.z * 0.3) * 0.35;
      animateDragon(cage.baby, dt, t + def.x * 0.3, { mode: 'idle', move: 0, grounded: true, vy: 0 });
    }
    if (p.dead) continue;
    const dx = def.x - p.pos.x, dz = def.z - p.pos.z;
    if (dx * dx + dz * dz < 5.2 * 5.2 && Math.abs(def.y - p.pos.y) < 3.4) {
      showHintOnce('cage-near', game.touch
        ? 'A caged baby dragon! Get close and use Fire or Charge to break the cage.'
        : 'A caged baby dragon! Melt the cage with Fire (F) or smash it with Charge (Shift).', 3.4);
    }
  }
}

function healPlayerFromButterfly(b) {
  const p = player;
  p.health = MAX_HEALTH;
  b.cooldown = 16;
  b.model.group.visible = false;
  ensureAudio().play('heal');
  updateHealthUI('heal');
  fx.burst(0xffc9e6, { x: p.pos.x, y: p.pos.y + 1.5, z: p.pos.z }, 22, {
    speed: 4.2, up: 2.2, size: 0.46, life: 0.7,
    colors: [0xff9ed6, 0xffe27a, 0x9be8ff, 0xffffff], gravity: -1.2,
  });
  fx.glow(0xffd9ec, p.pos.x, p.pos.y + 1.6, p.pos.z, 0, 1.2, 0, 2.2, 0.45, { endSize: 0.2, alpha: 0.85 });
  toast('Lumi is fully refreshed!', 'butterfly', 'pink');
  showHintOnce('healed', 'Healing butterflies refill Lumi whenever you need a boost.', 2.8);
  markDirty();
}

function updateButterflies(dt, t) {
  const p = player;
  for (const b of butterflies) {
    const m = b.model;
    if (b.cooldown > 0) {
      b.cooldown = Math.max(0, b.cooldown - dt);
      if (b.cooldown <= 0) {
        m.group.visible = true;
        fx.burst(0xffd1e8, { x: b.x, y: b.hoverY, z: b.z }, 8, {
          speed: 2.4, up: 1.2, size: 0.34, life: 0.6,
          colors: [0xff9ed6, 0xffe27a, 0x9be8ff, 0xffffff], gravity: -0.6,
        });
      }
      continue;
    }
    if (!m.group.visible) m.group.visible = true;
    const ox = Math.cos(t * 0.7 + b.phase) * 0.45;
    const oz = Math.sin(t * 0.6 + b.phase * 1.3) * 0.45;
    m.group.position.set(b.x + ox, b.hoverY + Math.sin(t * 2.2 + b.phase) * 0.22, b.z + oz);
    m.group.rotation.y = -(t * 0.7 + b.phase) + 0.6;
    m.animate(t + b.phase, 1.25, 1);
    if (p.dead || p.health >= MAX_HEALTH) continue;
    const dx = m.group.position.x - p.pos.x, dz = m.group.position.z - p.pos.z;
    const dy = m.group.position.y - (p.pos.y + 1.35);
    if (dx * dx + dz * dz < 1.7 * 1.7 && Math.abs(dy) < 2.25) healPlayerFromButterfly(b);
  }
}

function updateCheckpoints() {
  const p = player;
  if (p.dead || !p.grounded) return;
  for (let i = 0; i < checkpoints.length; i++) {
    if (i === save.checkpoint) continue;
    const cp = checkpoints[i];
    const dx = p.pos.x - cp.x, dz = p.pos.z - cp.z;
    if (dx * dx + dz * dz > cp.r * cp.r) continue;
    if (cp.islandCp) {
      if (p.groundId !== cp.groundId) continue;
    } else {
      if (p.groundId !== 'terrain') continue;
      if (Math.abs(p.pos.y - cp.y) > 2.2) continue;
    }
    save.checkpoint = i;
    player.health = MAX_HEALTH;
    ensureAudio().play('checkpoint');
    fx.burst(0xffe27a, { x: cp.x, y: p.pos.y + 1.2, z: cp.z }, 16, {
      speed: 4.2, up: 2.6, size: 0.42, life: 0.65,
      colors: [0xffe27a, 0xffffff, 0x9be8ff, 0xff9ed6], gravity: -2.0,
    });
    fx.glow(0xfff0b8, cp.x, p.pos.y + 1.4, cp.z, 0, 1.4, 0, 2.0, 0.4, { endSize: 0.2, alpha: 0.85 });
    toast(`Checkpoint saved · ${cp.name}`, 'star', 'green');
    updateHUD({ heal: true });
    showHintOnce('checkpoint-hint', 'Checkpoint reached! Lumi is refreshed and your adventure is saved.', 3.0);
    markDirty();
    break;
  }
}

// ---------------------------------------------------------------------------
// Enemies: patrol, chase, contact damage, defeat tumble
// ---------------------------------------------------------------------------
function enemyBlocked(e, nx, nz) {
  if (Math.abs(nx) > WORLD.limit - 4 || Math.abs(nz) > WORLD.limit - 4) return true;
  if (riverDist(nx, nz) < 4.2) return true;
  const y = terrainHeight(nx, nz);
  if (y < WORLD.waterY + 0.3) return true;
  for (const c of world.colliders) {
    if (y >= c.top - 0.45) continue;
    if (circleHitsCollider(c, nx, nz, e.r * 0.7)) return true;
  }
  return false;
}
function pickPatrolTarget(e) {
  for (let i = 0; i < 10; i++) {
    const a = rr(0, TAU), r = rr(1.6, 4.4);
    const nx = e.homeX + Math.cos(a) * r, nz = e.homeZ + Math.sin(a) * r;
    if (!enemyBlocked(e, nx, nz)) { e.targetX = nx; e.targetZ = nz; return; }
  }
  e.targetX = e.homeX; e.targetZ = e.homeZ;
}

function updateEnemies(dt, t) {
  const p = player;
  for (const e of enemies) {
    const model = e.model;
    if (e.defeated) {
      if (e.defeatT > 0) {
        e.defeatT = Math.max(0, e.defeatT - dt);
        const k = 1 - e.defeatT / 0.6;
        model.root.position.y = e.y + Math.sin(k * Math.PI) * 1.15;
        model.root.rotation.y = e.yaw + k * k * Math.PI * 3;
        model.root.rotation.z = Math.sin(k * Math.PI) * 0.45;
        model.rig.scale.setScalar(Math.max(0.02, 1 - k * k));
        if (e.defeatT <= 0) {
          model.root.visible = false;
          model.root.rotation.z = 0;
          model.root.position.y = e.y;
          model.rig.scale.setScalar(1);
        }
      }
      continue;
    }
    e.hitCd = Math.max(0, e.hitCd - dt);
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.knockT > 0) {
      e.knockT = Math.max(0, e.knockT - dt);
      const kx = e.x + e.knockX * dt, kz = e.z + e.knockZ * dt;
      if (!enemyBlocked(e, kx, kz)) { e.x = kx; e.z = kz; }
      else { e.knockX = 0; e.knockZ = 0; e.knockT = 0; }
      const damp = Math.max(0, 1 - dt * 4.2);
      e.knockX *= damp; e.knockZ *= damp;
    }

    const dxp = p.pos.x - e.x, dzp = p.pos.z - e.z;
    const distP = Math.hypot(dxp, dzp);
    const dyP = Math.abs(p.pos.y - e.y);
    const canChase = !p.dead && distP < e.detect && dyP < 4.5 && e.knockT <= 0;

    if (e.state === 'chase') {
      if (!canChase) {
        e.state = 'patrol';
        e.wait = rr(0.5, 1.2);
        e.targetX = e.x; e.targetZ = e.z;
      } else {
        e.targetX = p.pos.x; e.targetZ = p.pos.z;
      }
    } else if (canChase) {
      e.state = 'chase';
      e.wait = 0;
      showHintOnce('enemy-hint', 'A grumpy baddie spotted you! Bop it with Fire or a Charge dash.', 3.2);
    }

    let dirX = 0, dirZ = 0, moving = false;
    const tx = e.targetX - e.x, tz = e.targetZ - e.z;
    const td = Math.hypot(tx, tz);
    if (e.knockT > 0) {
      // Slide backwards from the bump; skip normal steering this frame.
      dirX = e.knockX; dirZ = e.knockZ; moving = Math.hypot(e.knockX, e.knockZ) > 0.6;
    } else if (e.state === 'chase') {
      if (td > 0.05) { dirX = tx / td; dirZ = tz / td; }
      if (td > 0.85) {
        const step = Math.min(td, e.chaseSpeed * dt);
        const nx = e.x + dirX * step, nz = e.z + dirZ * step;
        if (!enemyBlocked(e, nx, nz)) { e.x = nx; e.z = nz; moving = true; }
      }
    } else if (e.wait > 0) {
      e.wait -= dt;
    } else if (td < 0.4) {
      pickPatrolTarget(e);
    } else {
      dirX = tx / td; dirZ = tz / td;
      const step = Math.min(td, e.patrolSpeed * dt);
      const nx = e.x + dirX * step, nz = e.z + dirZ * step;
      if (!enemyBlocked(e, nx, nz)) { e.x = nx; e.z = nz; moving = true; }
      else { e.wait = rr(0.5, 1.2); e.targetX = e.x; e.targetZ = e.z; }
    }

    e.y = terrainHeight(e.x, e.z);
    if (moving) e.yaw = lerpAngle(e.yaw, Math.atan2(dirX, dirZ), 1 - Math.exp(-dt * 9));
    e.move = approach(e.move, moving ? 1 : 0, dt * 9);
    model.root.position.set(e.x, e.y, e.z);
    model.root.rotation.y = e.yaw;
    model.rig.scale.setScalar(1 + (e.hitFlash > 0 ? 0.14 * (e.hitFlash / 0.26) : 0));
    model.animate(dt, t, e.move, e.state === 'chase' ? 1 : 0);

    if (!p.dead && p.invuln <= 0 && p.chargeTimer <= 0 && e.knockT <= 0) {
      const horiz = Math.hypot(p.pos.x - e.x, p.pos.z - e.z);
      if (horiz < e.r + 0.58 && Math.abs(p.pos.y - e.y) < 2.0) {
        if (hurtPlayer(1, e.x, e.z)) {
          // Shove the baddie away so it can't camp on top of Ember.
          let kx = e.x - p.pos.x, kz = e.z - p.pos.z;
          const kd = Math.hypot(kx, kz) || 1;
          kx /= kd; kz /= kd;
          e.knockX = kx * 15.5; e.knockZ = kz * 15.5; e.knockT = 0.6;
          e.state = 'patrol'; e.wait = 1.0;
          e.targetX = e.x; e.targetZ = e.z;
          e.hitFlash = 0.2;
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Baby dragon followers & Lumi companions
// ---------------------------------------------------------------------------
const FOLLOWER_SLOTS = [
  { back: 2.1, side: 0 },
  { back: 2.3, side: 1.4 },
  { back: 2.3, side: -1.4 },
  { back: 3.9, side: 1.45 },
  { back: 3.9, side: -1.45 },
];
function updateFollowers(dt, t) {
  const p = player;
  if (!p) return;
  const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
  for (let i = 0; i < followers.length; i++) {
    const f = followers[i];
    const slot = FOLLOWER_SLOTS[i % FOLLOWER_SLOTS.length];
    const back = slot.back + (i >= FOLLOWER_SLOTS.length ? 1.6 : 0);
    const tx = p.pos.x - sy * back + cy * slot.side;
    const tz = p.pos.z - cy * back - sy * slot.side;
    const ground = terrainHeight(tx, tz);
    const ty = Math.max(p.pos.y + 1.75, ground + 1.0) + Math.sin(t * 2.6 + f.seed) * 0.22;
    const root = f.dragon.root;
    if (f.yaw == null) f.yaw = p.yaw;
    const dx = tx - root.position.x, dy = ty - root.position.y, dz = tz - root.position.z;
    const dist = Math.hypot(dx, dz);
    const k = 1 - Math.exp(-dt * (dist > 9 ? 5.2 : 3.0));
    const ky = 1 - Math.exp(-dt * 3.6);
    root.position.x += dx * k;
    root.position.y += dy * ky;
    root.position.z += dz * k;
    if (dist > 0.35) f.yaw = lerpAngle(f.yaw, Math.atan2(dx, dz), 1 - Math.exp(-dt * 6));
    root.rotation.y = f.yaw;
    f.spawnT = (f.spawnT || 0) + dt;
    animateDragon(f.dragon, dt, t + f.seed, {
      mode: 'glide', move: 0.6, grounded: false, vy: clamp(dy * 2.2, -6, 8),
    });
  }
}

function updateCompanions(dt, t) {
  const p = player;
  if (!p) return;
  for (let i = 0; i < companions.length; i++) {
    const c = companions[i];
    const show = p.health > i && !p.dead;
    c.model.group.visible = show;
    if (!show) continue;
    const a = c.angle + t * 0.85;
    const r = 1.55 + Math.sin(t * 1.7 + c.phase) * 0.18;
    c.model.group.position.set(
      p.pos.x + Math.cos(a) * r,
      p.pos.y + 2.6 + Math.sin(t * 2.1 + c.phase) * 0.22 + Math.sin(a) * 0.12,
      p.pos.z + Math.sin(a) * r,
    );
    c.model.group.rotation.y = -a;
    c.model.animate(t + c.phase, 1.15, 1);
  }
}

function updateControlHints() {
  if (!player) return;
  if (ui.btnCharge) ui.btnCharge.classList.toggle('cooling', player.chargeCd > 0.08 || player.padFlight);
  if (ui.btnFire) ui.btnFire.classList.toggle('cooling', player.fireCd > 0.1 && player.fireTimer <= 0);
}

// ---------------------------------------------------------------------------
// Simulation step while playing
// ---------------------------------------------------------------------------
function updatePlaying(dt, t) {
  const p = player;
  updateMoveInput();
  if (keys.has('ShiftLeft') || keys.has('ShiftRight') || input.btnCharge) tryCharge();
  updatePlayer(dt, t);
  if (!p.dead) {
    updatePads();
    updateCombat(dt);
    updateCheckpoints();
  }
  updateGems(dt, t);
  updateCages(dt, t);
  updateButterflies(dt, t);
  updateEnemies(dt, t);
}

// ---------------------------------------------------------------------------
// Confetti, pause stats and adventure state transitions
// ---------------------------------------------------------------------------
const CONFETTI_COLORS = ['#ff6fb6', '#ffc247', '#2fd8f5', '#7ce488', '#b18cff', '#ff8b3d', '#fff3b0'];

function clearConfetti() {
  if (ui.confetti) ui.confetti.innerHTML = '';
}
function launchConfetti() {
  if (!ui.confetti) return;
  clearConfetti();
  if (game.reducedMotion) return;
  for (let i = 0; i < 84; i++) {
    const bit = document.createElement('i');
    const size = 6 + Math.random() * 9;
    bit.style.left = `${Math.random() * 100}%`;
    bit.style.width = `${size}px`;
    bit.style.height = `${size * (Math.random() < 0.4 ? 0.45 : 1)}px`;
    bit.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    if (i % 3 === 0) bit.style.borderRadius = '50%';
    bit.style.animationDuration = `${2.6 + Math.random() * 3.0}s`;
    bit.style.animationDelay = `${Math.random() * 1.6}s`;
    bit.style.setProperty('--drift', `${(Math.random() - 0.5) * 220}px`);
    bit.style.setProperty('--spin', `${(Math.random() < 0.5 ? -1 : 1) * (300 + Math.random() * 720)}deg`);
    ui.confetti.appendChild(bit);
  }
}

function updatePauseStats() {
  if (ui.pauseGems) ui.pauseGems.textContent = `${save.gems.length}/${GEM_TOTAL}`;
  if (ui.pauseBabies) ui.pauseBabies.textContent = `${save.cages.length}/${CAGE_TOTAL}`;
  if (ui.pauseEnemies) ui.pauseEnemies.textContent = `${save.enemies.length}/${LAYOUT.enemies.length}`;
  if (ui.pauseTime) ui.pauseTime.textContent = formatTime(game.playTime);
}

function resetAdventureState() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  if (game.victoryTimer) { clearTimeout(game.victoryTimer); game.victoryTimer = 0; }
  const muted = !!save.muted;
  save = makeEmptySave();
  save.muted = muted;
  game.playTime = 0;
  game.dirty = false;
  saveTick = 0;
  hint.once.clear();
  hint.cooldowns.clear();
  hideHint();
  for (const g of gems) {
    g.taken = false;
    g.group.visible = true;
    g.group.scale.setScalar(1);
    g.group.position.set(g.x, g.baseY, g.z);
  }
  for (const cage of cages) {
    cage.broken = false;
    cage.breakT = 0;
    cage.group.visible = true;
    cage.group.scale.setScalar(1);
    cage.group.rotation.y = cage.def.face || 0;
    cage.group.position.set(cage.def.x, cage.def.y, cage.def.z);
    if (cage.baby) {
      cage.baby.root.visible = true;
      cage.baby.root.position.set(0, 0.62, 0);
      cage.baby.root.rotation.set(0, 0, 0);
    }
  }
  for (const f of followers) disposeObject(f.dragon.root);
  followers.length = 0;
  for (const e of enemies) {
    e.defeated = false;
    e.defeatT = 0;
    e.hp = e.maxHp;
    e.x = e.homeX; e.z = e.homeZ; e.y = terrainHeight(e.homeX, e.homeZ);
    e.yaw = rr(0, TAU); e.state = 'patrol'; e.wait = rr(0.3, 1.6); e.move = 0;
    e.targetX = e.homeX; e.targetZ = e.homeZ; e.hitCd = 0; e.hitFlash = 0;
    e.knockX = 0; e.knockZ = 0; e.knockT = 0;
    e.model.root.visible = true;
    e.model.root.position.set(e.x, e.y, e.z);
    e.model.root.rotation.set(0, e.yaw, 0);
    e.model.rig.scale.setScalar(1);
    e.model.rig.position.set(0, 0, 0);
    e.model.rig.rotation.set(0, 0, 0);
  }
  for (const b of butterflies) {
    b.cooldown = 0;
    b.model.group.visible = true;
  }
  clearInputState();
  if (player) {
    player.health = MAX_HEALTH;
    player.dead = false;
    player.respawnTimer = 0;
    placePlayerAtCheckpoint(0, true);
  }
  persistSave(true);
  updateHUD();
  updatePauseStats();
  updateTitleMeta();
}

function startGame() {
  if (game.state === 'playing' || game.state === 'loading') return;
  if (game.victoryTimer) { clearTimeout(game.victoryTimer); game.victoryTimer = 0; }
  ensureAudio();
  audio.play('click');
  ui.titleScreen.classList.add('hidden');
  ui.pauseScreen.classList.add('hidden');
  ui.victoryScreen.classList.add('hidden');
  clearConfetti();
  ui.hud.classList.remove('hidden');
  hideHint();
  clearInputState();
  game.state = 'playing';
  saveTick = 0;
  lastFrame = performance.now();
  placePlayerAtCheckpoint(save.checkpoint, true);
  updateTouchVisibility();
  updateHUD();
  updateControlHints();
  // If a previous run finished the collection but left before the victory
  // celebration (for example by quitting during its short delay), resume it.
  checkVictorySoon();
  showHintOnce('welcome', game.touch
    ? 'Use the joystick to move · tap Jump, then hold it in the air to glide!'
    : 'WASD to move · Space to jump (hold to glide) · F fire · Shift charge · Drag to look', 4.2, 2);
}

function pauseGame(withSound = true) {
  if (game.state !== 'playing') return;
  game.state = 'paused';
  clearInputState();
  persistSave(true);
  updatePauseStats();
  ui.pauseMain && ui.pauseMain.classList.remove('hidden');
  ui.pauseConfirm && ui.pauseConfirm.classList.add('hidden');
  ui.pauseScreen && ui.pauseScreen.classList.remove('hidden');
  updateTouchVisibility();
  if (withSound && audio) audio.play('click');
}

function resumeGame() {
  if (game.state !== 'paused') return;
  ui.pauseScreen && ui.pauseScreen.classList.add('hidden');
  game.state = 'playing';
  lastFrame = performance.now();
  ensureAudio();
  clearInputState();
  updateTouchVisibility();
  updateHUD();
}

function openResetConfirm() {
  if (ui.pauseMain) ui.pauseMain.classList.add('hidden');
  if (ui.pauseConfirm) ui.pauseConfirm.classList.remove('hidden');
}

function closeResetConfirm() {
  if (ui.pauseConfirm) ui.pauseConfirm.classList.add('hidden');
  if (ui.pauseMain) ui.pauseMain.classList.remove('hidden');
}

function confirmReset() {
  resetAdventureState();
  startGame();
}

function exitToTitle() {
  persistSave(false);
  clearInputState();
  hideHint();
  clearConfetti();
  if (game.victoryTimer) { clearTimeout(game.victoryTimer); game.victoryTimer = 0; }
  ui.pauseScreen && ui.pauseScreen.classList.add('hidden');
  ui.victoryScreen && ui.victoryScreen.classList.add('hidden');
  ui.hud && ui.hud.classList.add('hidden');
  ui.titleScreen && ui.titleScreen.classList.remove('hidden');
  game.state = 'title';
  updateTitleMeta();
  updateTouchVisibility();
  updateOnlineUI();
  if (audio) audio.play('click');
}

function showVictory() {
  if (save.victoryShown) return;
  save.victoryShown = true;
  game.state = 'victory';
  persistSave(false);
  clearInputState();
  hideHint();
  ensureAudio().play('victory');
  if (ui.victoryEnemies) ui.victoryEnemies.textContent = `${save.enemies.length}/${LAYOUT.enemies.length}`;
  if (ui.victoryTime) ui.victoryTime.textContent = formatTime(game.playTime);
  launchConfetti();
  ui.victoryScreen && ui.victoryScreen.classList.remove('hidden');
  updateTouchVisibility();
  updateTitleMeta();
  if (player && fx) {
    for (let i = 0; i < 6; i++) {
      fx.burst(CONFETTI_COLORS[i % CONFETTI_COLORS.length], {
        x: player.pos.x + rr(-3.5, 3.5), y: player.pos.y + rr(2.2, 5.5), z: player.pos.z + rr(-3.5, 3.5),
      }, 18, { speed: 7, up: 3.4, size: 0.5, life: 0.95, colors: [0xfff3b0, 0xffc247, 0xff8fb5, 0x8eeaff, 0xb7a0ff], gravity: -2.2 });
    }
    fx.glow(0xfff2c0, player.pos.x, player.pos.y + 2.2, player.pos.z, 0, 2.2, 0, 3.6, 0.7, { endSize: 0.3, alpha: 0.9 });
  }
}

function keepExploring() {
  if (game.state !== 'victory') return;
  ui.victoryScreen && ui.victoryScreen.classList.add('hidden');
  clearConfetti();
  game.state = 'playing';
  lastFrame = performance.now();
  cam.dist = 10.6;
  cam.pitch = 0.34;
  cam.yaw = player.yaw + Math.PI;
  snapCamera();
  clearInputState();
  hideHint();
  updateTouchVisibility();
  updateHUD();
  toast('The valley is yours to explore!', 'star', 'purple');
}

// ---------------------------------------------------------------------------
// Friendly UI helper for optional elements
// ---------------------------------------------------------------------------
function on(el, ev, fn, opts) {
  if (el) el.addEventListener(ev, fn, opts);
}

// ---------------------------------------------------------------------------
// Touch joystick, hold buttons and drag-to-look
// ---------------------------------------------------------------------------
function bindHoldButton(el, onDown, onUp) {
  if (!el) return;
  let activeId = null;
  const reset = () => { activeId = null; el.classList.remove('active'); };
  input.resetters.push(reset);
  el.addEventListener('pointerdown', (e) => {
    if (game.state !== 'playing') return;
    e.preventDefault();
    e.stopPropagation();
    if (activeId !== null) return;
    ensureAudio();
    activeId = e.pointerId;
    try { el.setPointerCapture(activeId); } catch (err) { /* ignore */ }
    el.classList.add('active');
    onDown();
  });
  const up = (e) => {
    if (activeId === null) return;
    if (e && e.pointerId !== undefined && e.pointerId !== activeId) return;
    reset();
    if (onUp) onUp();
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('lostpointercapture', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

function bindJoystick() {
  const el = ui.joystick, knob = ui.joyKnob;
  if (!el) return;
  let pid = null;
  const update = (e) => {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = Math.max(24, rect.width * 0.3);
    const len = Math.hypot(dx, dy);
    if (len > max) { dx *= max / len; dy *= max / len; }
    input.joyX = dx / max;
    input.joyY = -dy / max;
    if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const reset = () => {
    pid = null;
    input.joyActive = false;
    input.joyId = null;
    input.joyX = 0;
    input.joyY = 0;
    el.classList.remove('active');
    if (knob) knob.style.transform = 'translate(0px, 0px)';
  };
  input.resetters.push(reset);
  el.addEventListener('pointerdown', (e) => {
    if (game.state !== 'playing') return;
    e.preventDefault();
    e.stopPropagation();
    if (pid !== null) return;
    ensureAudio();
    pid = e.pointerId;
    input.joyId = pid;
    input.joyActive = true;
    input.joyX = 0;
    input.joyY = 0;
    el.classList.add('active');
    try { el.setPointerCapture(pid); } catch (err) { /* ignore */ }
    update(e);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    e.preventDefault();
    update(e);
  });
  const end = (e) => { if (pid !== null && e.pointerId === pid) reset(); };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('lostpointercapture', end);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

function bindLook() {
  const c = ui.gameCanvas;
  if (!c) return;
  let pid = null;
  const reset = () => { pid = null; input.lookId = null; c.classList.remove('dragging'); };
  input.resetters.push(reset);
  c.addEventListener('pointerdown', (e) => {
    if (game.state !== 'playing') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (pid !== null) return;
    pid = e.pointerId;
    input.lookId = pid;
    input.lookLastX = e.clientX;
    input.lookLastY = e.clientY;
    input.lastLookAt = game.time;
    c.classList.add('dragging');
    try { c.setPointerCapture(pid); } catch (err) { /* ignore */ }
  });
  c.addEventListener('pointermove', (e) => {
    if (pid === null || e.pointerId !== pid) return;
    const dx = e.clientX - input.lookLastX, dy = e.clientY - input.lookLastY;
    input.lookLastX = e.clientX;
    input.lookLastY = e.clientY;
    const sens = e.pointerType === 'touch' ? 0.0062 : 0.0042;
    cam.yaw -= dx * sens;
    cam.pitch = clamp(cam.pitch + dy * 0.0032, 0.07, 1.08);
    input.lastLookAt = game.time;
  });
  const end = (e) => { if (pid !== null && e.pointerId === pid) reset(); };
  c.addEventListener('pointerup', end);
  c.addEventListener('pointercancel', end);
  c.addEventListener('lostpointercapture', end);
  c.addEventListener('wheel', (e) => {
    if (game.state !== 'playing') return;
    e.preventDefault();
    cam.dist = clamp(cam.dist + Math.sign(e.deltaY) * 0.9, 6.2, 15.5);
  }, { passive: false });
  c.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---------------------------------------------------------------------------
// Keyboard, buttons and window events
// ---------------------------------------------------------------------------
function onKeyDown(e) {
  const code = e.code;
  if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
    e.preventDefault();
  }
  if (game.state === 'title') {
    if (e.repeat) return;
    if (code === 'Enter' || code === 'Space') startGame();
    else if (code === 'KeyM') toggleMute();
    return;
  }
  if (game.state === 'paused') {
    if (e.repeat) return;
    if (code === 'Escape' || code === 'KeyP') {
      if (ui.pauseConfirm && !ui.pauseConfirm.classList.contains('hidden')) closeResetConfirm();
      else resumeGame();
    } else if (code === 'KeyM') toggleMute();
    return;
  }
  if (game.state === 'victory') {
    if (e.repeat) return;
    if (code === 'Escape' || code === 'Enter') keepExploring();
    return;
  }
  if (game.state !== 'playing' || e.repeat) return;
  if (code === 'Escape' || code === 'KeyP') { pauseGame(true); return; }
  keys.add(code);
  if (code === 'Space') {
    ensureAudio();
    if (player && !player.dead) player.jumpBuffer = 0.14;
  } else if (code === 'KeyM') {
    toggleMute();
  }
}

function onKeyUp(e) {
  keys.delete(e.code);
}

function applyResize() {
  if (!renderer || !camera) return;
  const w = Math.max(1, window.innerWidth || 1), h = Math.max(1, window.innerHeight || 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, game.touch ? 1.75 : 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = cameraFovForAspect(camera.aspect);
  camera.updateProjectionMatrix();
  if (fx) fx.resize(renderer);
  if (game.state !== 'playing' && game.state !== 'loading' && scene && camera) {
    try { renderer.render(scene, camera); } catch (err) { /* ignore */ }
  }
}

function onResize() {
  applyResize();
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!secure) return;
  try {
    navigator.serviceWorker.register('./sw.js').then(() => { game.swRegistered = true; }).catch(() => { /* offline cache unavailable */ });
  } catch (err) { /* ignore */ }
}

function bindEvents() {
  on(ui.playBtn, 'click', () => { if (game.state === 'title') startGame(); });
  on(ui.newGameBtn, 'click', () => {
    if (game.state !== 'title') return;
    ensureAudio().play('click');
    const ok = window.confirm('Start a brand-new adventure? This erases all gems, rescued baby dragons, bounced baddies and your checkpoint.');
    if (!ok) return;
    resetAdventureState();
    startGame();
  });
  on(ui.titleSoundBtn, 'click', () => { ensureAudio(); toggleMute(); });
  on(ui.titleFullscreenBtn, 'click', () => { ensureAudio().play('click'); toggleFullscreen(); });
  on(ui.pauseBtn, 'click', (e) => { e.stopPropagation(); ensureAudio(); pauseGame(true); });
  on(ui.resumeBtn, 'click', () => { ensureAudio().play('click'); resumeGame(); });
  on(ui.muteBtn, 'click', () => { ensureAudio(); toggleMute(); });
  on(ui.fullscreenBtn, 'click', () => { ensureAudio().play('click'); toggleFullscreen(); });
  on(ui.exitBtn, 'click', () => { if (audio) audio.play('click'); exitToTitle(); });
  on(ui.resetBtn, 'click', () => { ensureAudio().play('click'); openResetConfirm(); });
  on(ui.cancelResetBtn, 'click', () => { ensureAudio().play('click'); closeResetConfirm(); });
  on(ui.confirmResetBtn, 'click', () => { if (audio) audio.play('click'); confirmReset(); });
  on(ui.keepPlayingBtn, 'click', () => { ensureAudio().play('click'); keepExploring(); });
  on(ui.victoryTitleBtn, 'click', () => { if (audio) audio.play('click'); exitToTitle(); });

  // Touch / pointer controls
  bindJoystick();
  bindHoldButton(ui.btnJump, () => {
    input.btnJump = true;
    if (player && !player.dead) player.jumpBuffer = 0.15;
  }, () => { input.btnJump = false; });
  bindHoldButton(ui.btnFire, () => { input.btnFire = true; }, () => { input.btnFire = false; });
  bindHoldButton(ui.btnCharge, () => {
    input.btnCharge = true;
    tryCharge();
  }, () => { input.btnCharge = false; });
  bindLook();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => {
    keys.clear();
    if (game.state === 'playing' && !document.hidden) pauseGame(false);
  });
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 120));

  document.addEventListener('fullscreenchange', updateFullscreenUI);
  document.addEventListener('webkitfullscreenchange', updateFullscreenUI);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (game.state === 'playing') pauseGame(false);
    } else {
      updateOnlineUI();
    }
  });
  window.addEventListener('online', updateOnlineUI);
  window.addEventListener('offline', updateOnlineUI);

  const saveBeforeLeave = () => {
    if (!booted) return;
    if (game.state === 'loading') return;
    persistSave(false);
  };
  window.addEventListener('pagehide', saveBeforeLeave);
  window.addEventListener('beforeunload', saveBeforeLeave);
  window.addEventListener('pageshow', (e) => { if (e.persisted) lastFrame = performance.now(); });

  try {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    game.reducedMotion = mq.matches;
    const onChange = () => { game.reducedMotion = mq.matches; };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  } catch (err) { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Main loop & boot
// ---------------------------------------------------------------------------
let lastFrame = 0;
let saveTick = 0;
let booted = false;

function frame(now) {
  requestAnimationFrame(frame);
  if (game.state === 'loading') { lastFrame = now; return; }
  if (!lastFrame) lastFrame = now;
  let dt = (now - lastFrame) / 1000;
  lastFrame = now;
  if (!Number.isFinite(dt) || dt < 0) dt = 0;
  if (dt > 0.1) dt = 0.1;
  if (game.state === 'paused') return;

  game.visT += dt;

  if (game.state === 'playing' && player) {
    let remaining = dt;
    let guard = 0;
    while (remaining > 1e-5 && guard++ < 12) {
      const step = Math.min(remaining, MAX_STEP_DT);
      updatePlaying(step, game.visT);
      game.time += step;
      game.playTime += step;
      remaining -= step;
    }
    updateHint(dt);
    updateFollowers(dt, game.visT);
    updateCompanions(dt, game.visT);
    updateControlHints();

    saveTick += dt;
    if (saveTick >= 7) {
      saveTick = 0;
      if (game.dirty) {
        persistSave(true);
      } else if (game.playTime - (save.playTime || 0) > 5) {
        persistSave(false);
      }
    }
  } else if (player) {
    // Keep characters alive visually on the title and victory screens
    updateCompanions(dt, game.visT);
    updateFollowers(dt, game.visT);
  }

  updateCamera(dt, game.visT);
  if (world) world.update(dt, game.visT, player ? player.pos : null, fx);
  if (fx) fx.update(dt);
  if (renderer && scene && camera) renderer.render(scene, camera);
}

function boot() {
  bindEvents();
  setTouchMode(game.touch);
  updateOnlineUI();
  syncMuteUI();
  updateFullscreenUI();
  registerServiceWorker();

  // Let the loading screen paint before the heavy world build
  requestAnimationFrame(() => requestAnimationFrame(() => {
    try {
      setupScene();
    } catch (err) {
      console.error('Ember failed to start:', err);
      if (ui.loaderSub) ui.loaderSub.textContent = '3D graphics could not start. Please try a browser with WebGL enabled.';
      const bar = document.querySelector('.loader-bar');
      if (bar) bar.style.display = 'none';
      return;
    }
    applyResize();
    setTouchMode(game.touch);
    updateFullscreenUI();
    updateTitleMeta();
    updateOnlineUI();
    syncMuteUI();
    snapCamera();
    booted = true;
    lastFrame = performance.now();
    requestAnimationFrame(frame);

    const revealTitle = () => {
      if (game.state !== 'loading') return;
      game.state = 'title';
      if (ui.titleScreen) ui.titleScreen.classList.remove('hidden');
      if (ui.loadingScreen) {
        ui.loadingScreen.classList.add('loaded');
        setTimeout(() => ui.loadingScreen.classList.add('hidden'), 700);
      }
      updateTouchVisibility();
    };
    if (ui.loadingScreen) {
      ui.loadingScreen.classList.add('ready');
      setTimeout(revealTitle, 420);
    } else {
      revealTitle();
    }
  }));
}

// Optional QA hooks, only exposed when the page is opened with ?debug=1
if (params.has('debug')) {
  window.__ember = {
    game, keys, input,
    get cam() { return cam; },
    get player() { return player; },
    get save() { return save; },
    get scene() { return scene; },
    get world() { return world; },
    get fx() { return fx; },
    get gems() { return gems; },
    get cages() { return cages; },
    get enemies() { return enemies; },
    get butterflies() { return butterflies; },
    get followers() { return followers; },
    get checkpoints() { return checkpoints; },
    startGame, pauseGame, resumeGame, showVictory, resetAdventureState, exitToTitle, keepExploring,
    collectGem, rescueCage, damageEnemy, hurtPlayer, launchFromPad, tryCharge,
    teleport(x, z) {
      if (!player) return;
      player.pos.set(x, terrainHeight(x, z) + 0.06, z);
      player.vel.set(0, 0, 0);
      player.grounded = false;
      player.groundId = null;
      player.airTime = 0;
      snapCamera();
    },
    // QA-only: advance the gameplay simulation deterministically without waiting on rAF.
    step(seconds = 1 / 60, dt = 1 / 60) {
      if (game.state !== 'playing' || !player) return 0;
      const limit = Math.max(0, Math.min(30, Number(seconds) || 0));
      const stepDt = Math.max(1 / 240, Math.min(MAX_STEP_DT, Number(dt) || 1 / 60));
      let remaining = limit, advanced = 0;
      while (remaining > 1e-6 && game.state === 'playing') {
        const s = Math.min(remaining, stepDt);
        updatePlaying(s, game.visT);
        game.time += s;
        game.playTime += s;
        game.visT += s;
        advanced += s;
        remaining -= s;
      }
      updateHint(1 / 60);
      updateFollowers(1 / 60, game.visT);
      updateCompanions(1 / 60, game.visT);
      updateControlHints();
      updateCamera(1 / 60, game.visT);
      if (world) world.update(1 / 60, game.visT, player.pos, fx);
      if (fx) fx.update(1 / 60);
      return advanced;
    },
  };
}

boot();
