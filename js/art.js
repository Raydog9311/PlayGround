// FIXWIRE — hand-built SVG art: icons, devices, fault overlays, customer avatars
import { DEVICES, FAULTS } from './data.js';

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ------------------------------------------------------------------ */
/* Icons (24×24, stroke: currentColor)                                 */
/* ------------------------------------------------------------------ */
const P = {
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5v11M15 9.2c-.7-.7-1.8-1.1-3-1.1-1.7 0-3 .9-3 2.2s1.2 1.8 3 2.2 3 .9 3 2.2-1.3 2.2-3 2.2c-1.2 0-2.3-.4-3-1.1"/>',
  shop: '<path d="M4 9.5 5.4 4h13.2L20 9.5M4.8 9.5V20h14.4V9.5"/><path d="M4 9.5c0 1.4 1.1 2.5 2.5 2.5S9 10.9 9 9.5c0 1.4 1.1 2.5 2.5 2.5S14 10.9 14 9.5c0 1.4 1.1 2.5 2.5 2.5S19 10.9 19 9.5M9.5 20v-5h5v5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.3a2.9 2.9 0 0 1 5.6 1c0 2-2.8 2.2-2.8 4.2"/><circle cx="12" cy="17.4" r=".7" fill="currentColor" stroke="none"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M4 12h16"/>',
  wrench: '<path d="M14.5 6.2a4.2 4.2 0 0 0 5.2 5.2l-8.3 8.3a2.1 2.1 0 0 1-3-3l8.3-8.3a4.2 4.2 0 0 0-2.2-2.2Z"/><circle cx="10.2" cy="16.9" r=".6" fill="currentColor" stroke="none"/>',
  brush: '<path d="M19 4.5c1 1 1 2.5 0 3.5l-6.8 6.8-3.5-3.5L15.5 4.5c1-1 2.5-1 3.5 0Z"/><path d="M8.7 11.3c-2.2.6-2.8 2.6-3 4.3-.1 1.3-.8 2.4-2.2 3.4 3.4.6 7.1.2 8.5-2.4"/>',
  solder: '<path d="m4 20 9.5-9.5M13.5 10.5l3-3"/><path d="M15.5 4.5 19.5 8.5l-2 2-4-4z"/><path d="M5 16.5c1.8.2 2.6 1.3 2.8 3M8.2 14.3c1.6.2 2.4 1 2.7 2.6"/>',
  chip: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9.5 3.5V7M14.5 3.5V7M9.5 17v3.5M14.5 17v3.5M3.5 9.5H7M3.5 14.5H7M17 9.5h3.5M17 14.5h3.5"/>',
  display: '<rect x="3.5" y="5" width="17" height="11.5" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  battery: '<rect x="3" y="7.5" width="16" height="9" rx="2.2"/><path d="M21.5 10.5v3M7 12h4.5M9.2 9.8v4.4"/>',
  port: '<rect x="4" y="7.5" width="16" height="9" rx="4.5"/><path d="M8 12h8"/>',
  module: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="12" r="3.2"/><path d="M12 4v3.5M12 16.5V20M4 12h3.5M16.5 12H20"/>',
  board: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8.5 8h3v3h4M8.5 16h2.5l2-2.5h2.5M12 4v2M16 9.5v2"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c-1.5-4.5 3.5-7 5-3 .8 2.2-1.5 4-3.5 4M14 12c4.5-1.5 7 3.5 3 5-2.2.8-4-1.5-4-3.5M12 14c1.5 4.5-3.5 7-5 3-.8-2.2 1.5-4 3.5-4M10 12c-4.5 1.5-7-3.5-3-5 2.2-.8 4 1.5 4 3.5"/>',
  drop: '<path d="M12 3.5c3.3 4.2 5.5 7 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 10.5 8.7 7.7 12 3.5Z"/><path d="M9.5 14a2.6 2.6 0 0 0 2.5 2.5"/>',
  speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>',
  camera: '<path d="M4 8.5h3l1.5-2.5h7L17 8.5h3v10H4z"/><circle cx="12" cy="13.2" r="3.4"/>',
  laptop: '<rect x="5" y="4.5" width="14" height="10.5" rx="1.6"/><path d="M2.5 19h19l-1.8-4H4.3z"/>',
  stick: '<circle cx="12" cy="8.5" r="4"/><path d="M12 12.5V20M8.5 16.5h7"/>',
  target: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
  arrowRight: '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>',
  arrowLeft: '<path d="M19.5 12h-15M10.5 6l-6 6 6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19.5 6.5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  cart: '<path d="M3.5 4.5h2.2l2.1 10.2h9.8l2-7.2H6.3"/><circle cx="9" cy="19" r="1.5"/><circle cx="17.2" cy="19" r="1.5"/>',
  sparkle: '<path d="M12 3.5c.7 5 2 6.3 7 7-5 .7-6.3 2-7 7-.7-5-2-6.3-7-7 5-.7 6.3-2 7-7Z"/><path d="M19 16.5c.3 2 .9 2.6 2.8 2.8-1.9.3-2.5.9-2.8 2.8-.3-1.9-.9-2.5-2.8-2.8 1.9-.2 2.5-.8 2.8-2.8Z"/>',
  heart: '<path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20Z"/>',
  flame: '<path d="M12 21c3.5 0 6-2.5 6-5.7 0-4.4-4.8-6.2-4.8-10.3-2.8 1.2-3.5 4-3 6-1-.4-1.8-1.5-2-2.8C6.7 10.2 6 12.7 6 15.3 6 18.5 8.5 21 12 21Z"/>',
  ticket: '<path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v2.2a2.3 2.3 0 0 0 0 4.6v2.2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-2.2a2.3 2.3 0 0 0 0-4.6z"/><path d="M14.5 8.5v7" stroke-dasharray="1.6 2.4"/>',
  walk: '<circle cx="13" cy="4.8" r="2"/><path d="m9 21 2.5-6-2-3 2-5 4 1.5 2.5 3.5M11.5 12.5 8 15l-1.5 4M14 9l1.5 4.5 3 2.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".8" fill="currentColor" stroke="none"/>',
  play: '<path d="M7.5 5v14l11-7z"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2h9.2L17.5 7M10 11v4.5M14 11v4.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  rotate: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4 9.3M4 4.8v4.5h4.5"/>',
  sofa: '<path d="M5 11V8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V11"/><path d="M3.5 11.5a2 2 0 0 1 2 2V17h13v-3.5a2 2 0 0 1 4 0V19h-21v-5.5a2 2 0 0 1 2-2ZM6.5 19v2M17.5 19v2"/>',
  sign: '<rect x="3.5" y="5" width="17" height="11" rx="2.5"/><path d="m12.8 7.2-3 3.6h2.4l-.9 3 3-3.6h-2.4zM12 16v4M8.5 20h7"/>',
  counter: '<path d="M3.5 9.5h17M5 9.5V20M19 9.5V20M8 20v-5.5h8V20M9 6.5h6v3H9z"/>',
  star: '<path d="m12 3.2 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.2l-5.4 2.9 1-6.1L3.2 9.7l6.1-.9z"/>',
  bolt: '<path d="M13 2.5 4.8 13.7H11L10 21.5l8.2-11.2H12z"/>',
  book: '<path d="M4 19.5v-15L12 7l8 7.5v15z"/><path d="M4 10.5h16M12 3v18M12 21l-8-7.5M12 21l8-7.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-4 3.5-6 7.5-6s6.9 2 7.5 6"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  volume: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/>',
  cursor: '<path d="M5 3.5 19 12l-6.2 1.5L10 20z"/>',
  alert: '<path d="M12 3v4M12 17l2-2M12 17l-2-2"/><circle cx="12" cy="9" r="1.5" fill="currentColor" stroke="none"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',
  fuse: '<rect x="4" y="9" width="16" height="6" rx="3"/><path d="M8 12h8M2.5 10.2v3.6M21.5 10.2v3.6"/>',
  cord: '<path d="M9.5 3v4.5M14.5 3v4.5"/><path d="M7 7.5h10v3.2a5 5 0 0 1-10 0z"/><path d="M12 15.7V21"/>',
  switch: '<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="15.5" cy="12" r="2.8" fill="currentColor" stroke="none"/><path d="M7.5 12h4"/>',
  element: '<path d="M4 12h2.2a2 2 0 0 1 2-2v4a2 2 0 0 0 2 2h3.6a2 2 0 0 0 2-2V10a2 2 0 0 1 2-2H20"/><path d="M4 8.5v7M20 8.5v7"/>',
  motor: '<circle cx="11" cy="12" r="6.5"/><path d="M8.5 15V9l2.5 3.5L13.5 9v6M17.5 8.5v7"/><path d="M17.5 12h3M20 9.5l1.5-1.5M20 14.5l1.5 1.5"/>',
  brushes: '<rect x="7" y="4" width="8" height="9" rx="2"/><path d="M11 13v3.5M7 20.5h8M8 16.5h6M17.5 6.5l3 1.5M17.5 10.5l3-1.5"/>',
  latch: '<path d="M5 4.5h8v15H5z"/><path d="M13 11h5a1.8 1.8 0 0 1 0 3.6h-5"/><circle cx="9" cy="12" r="1.4"/><path d="M18.5 7.5v3"/>',
  valve: '<path d="M2.5 12h5M16.5 12h5"/><path d="M7.5 8h9v8h-9z"/><path d="M12 8V5.5M8.5 5.5h7"/><path d="M10 16v3M14 16v3"/>',
  psu: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="m12.5 8.5-2.5 4h2.3l-.8 3 3.5-4h-2.5z"/><path d="M6.5 10v4M9 10v4"/>',
  gpu: '<rect x="3" y="8.5" width="18" height="8.5" rx="2"/><circle cx="9" cy="12.8" r="2.3"/><path d="M13.8 11.3h4.2M13.8 14.3h4.2M6 17v2.5M18 17v2.5M3 12H1.5"/>',
  disc: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.4"/><path d="M12 3.5a8.5 8.5 0 0 1 7.4 4.2M19 16.5A8.5 8.5 0 0 1 12 20.5"/>',
  console: '<rect x="4" y="6" width="16" height="12" rx="2"/><rect x="6" y="8" width="4" height="8" rx="1"/><rect x="14" y="8" width="4" height="8" rx="1"/><path d="M8 14h8"/><circle cx="9" cy="19" r="1.5" fill="currentColor" stroke="none"/><circle cx="15" cy="19" r="1.5" fill="currentColor" stroke="none"/>',
  handheld: '<rect x="5" y="6" width="14" height="16" rx="2"/><rect x="7" y="10" width="2" height="2" rx="1" fill="currentColor" stroke="none"/><rect x="11" y="10" width="2" height="2" rx="1" fill="currentColor" stroke="none"/><rect x="9" y="14" width="6" height="2" rx="1"/><path d="M7 20h10"/><circle cx="8" cy="22" r="1" fill="currentColor" stroke="none"/><circle cx="16" cy="22" r="1" fill="currentColor" stroke="none"/>',
  arcade: '<rect x="3" y="6" width="18" height="16" rx="3"/><rect x="6" y="9" width="12" height="8" rx="1"/><path d="M8 19h2M10 21h2M14 21h2M16 19h2"/><path d="M7 17h10v1H7z"/><circle cx="10" cy="18" r="1" fill="currentColor" stroke="none"/><circle cx="14" cy="18" r="1" fill="currentColor" stroke="none"/>',
  cartridge: '<rect x="4" y="8" width="16" height="10" rx="1.5"/><rect x="8" y="5" width="8" height="3" rx="1"/><path d="M6 11h12"/><path d="M4 14h16"/><rect x="9" y="13" width="2" height="2" rx="1" fill="currentColor" stroke="none"/><rect x="13" y="13" width="2" height="2" rx="1" fill="currentColor" stroke="none"/>',
};

export function icon(name, cls = '') {
  const p = P[name] || P.info;
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

export function starIcon(filled = true, cls = '') {
  return `<svg class="ico star ${filled ? 'on' : 'off'} ${cls}" viewBox="0 0 24 24" width="18" height="18" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true">${P.star}</svg>`;
}

export function starsMarkup(n, max = 3, cls = '') {
  let s = '';
  for (let i = 0; i < max; i++) s += starIcon(i < n, cls);
  return `<span class="stars ${cls}">${s}</span>`;
}

export function logoMark(size = 42) {
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">
    <rect x="2" y="2" width="44" height="44" rx="13" fill="#ff8a3c"/>
    <rect x="2" y="2" width="44" height="44" rx="13" fill="none" stroke="#ffd0a8" stroke-opacity=".45" stroke-width="1.5"/>
    <path d="M27.5 8.5 12.5 27h9.8l-2.2 12.5L35.5 21h-10z" fill="#20150e"/>
    <circle cx="37" cy="37" r="4.2" fill="#20150e"/>
    <circle cx="37" cy="37" r="1.7" fill="#5fe3c4"/>
  </svg>`;
}

/* ------------------------------------------------------------------ */
/* Small device thumbnails for tickets                                 */
/* ------------------------------------------------------------------ */
export function deviceThumb(type, model = '') {
  const a = DEVICES[type]?.accent || '#ffc55c';
  const mk = String(model || '').toLowerCase();
  const shapes = {
    phone: `<rect x="16" y="5" width="16" height="38" rx="5" fill="#1b1820" stroke="#5a5365"/><rect x="19" y="8" width="10" height="32" rx="3" fill="${a}"/><rect x="21" y="23" width="6" height="1.6" rx=".8" fill="#1b1820" opacity=".55"/>`,
    laptop: `<rect x="9" y="8" width="30" height="21" rx="2.5" fill="#1b1820" stroke="#5a5365"/><rect x="12" y="11" width="24" height="15" rx="1.5" fill="${a}"/><path d="M5 33h38l-3 7H8z" fill="#2c2834" stroke="#5a5365" stroke-linejoin="round"/><path d="M19 35.5h10" stroke="#8f889e" stroke-width="2" stroke-linecap="round"/>`,
    console: `<rect x="6" y="13" width="36" height="22" rx="10" fill="#24202b" stroke="#5a5365"/><rect x="8" y="13" width="12" height="22" rx="8" fill="${a}"/><rect x="28" y="13" width="12" height="22" rx="8" fill="#ff8b7b"/><rect x="18" y="16" width="12" height="16" rx="2" fill="#0f1020" stroke="#5a5365"/><circle cx="13.5" cy="24" r="2.6" fill="#1b1820"/><circle cx="34.5" cy="24" r="2.6" fill="#1b1820"/>`,
    headphones: `<path d="M11 27V22a13 13 0 0 1 26 0v5" fill="none" stroke="${a}" stroke-width="5" stroke-linecap="round"/><rect x="7" y="23" width="10" height="17" rx="4.5" fill="${a}"/><rect x="31" y="23" width="10" height="17" rx="4.5" fill="${a}"/><rect x="11.5" y="27" width="3" height="9" rx="1.5" fill="#1b1820" opacity=".35"/><rect x="33.5" y="27" width="3" height="9" rx="1.5" fill="#1b1820" opacity=".35"/>`,
    tablet: `<rect x="6" y="11" width="34" height="26" rx="4.5" fill="#1b1820" stroke="#5a5365"/><rect x="10" y="15" width="26" height="18" rx="2" fill="${a}"/><path d="M38 14 41.5 36" stroke="#c7cfda" stroke-width="2.6" stroke-linecap="round"/><circle cx="9.5" cy="24" r=".9" fill="#8f889e"/>`,
    camera: `<rect x="7" y="14" width="27" height="23" rx="5" fill="#26222c" stroke="#5a5365"/><path d="M14 14l3-4h8l3 4" fill="#26222c" stroke="#5a5365" stroke-linejoin="round"/><circle cx="31" cy="26" r="10" fill="#17151d" stroke="${a}" stroke-width="3.2"/><circle cx="31" cy="26" r="4.4" fill="${a}" opacity=".75"/><rect x="11" y="19" width="8" height="6" rx="1.5" fill="${a}"/>`,
    speaker: `<rect x="12" y="8" width="24" height="33" rx="8" fill="#24202b" stroke="#5a5365"/><path d="M18 8c0-4 12-4 12 0" fill="none" stroke="#5a5365" stroke-width="2.5"/><circle cx="24" cy="27" r="8.5" fill="#13121a" stroke="${a}" stroke-width="2.5"/><circle cx="24" cy="27" r="3.2" fill="${a}"/><circle cx="19" cy="14" r="1.3" fill="${a}"/><circle cx="24" cy="14" r="1.3" fill="${a}" opacity=".5"/><circle cx="29" cy="14" r="1.3" fill="${a}" opacity=".5"/>`,
    smartwatch: `<rect x="19" y="3" width="10" height="14" rx="4" fill="#3a3346"/><rect x="19" y="31" width="10" height="14" rx="4" fill="#3a3346"/><rect x="13" y="12" width="22" height="24" rx="8" fill="#24202b" stroke="#5a5365"/><rect x="16" y="15" width="16" height="18" rx="5" fill="${a}"/><path d="M24 20v5l3 2" stroke="#1b1820" stroke-width="2" stroke-linecap="round" fill="none"/><rect x="35" y="19" width="3" height="6" rx="1.5" fill="${a}"/>`,
    small_appliance: `<rect x="8" y="14" width="32" height="24" rx="4" fill="#e7e2da" stroke="#8a8378"/><rect x="13" y="14" width="9" height="22" rx="1.5" fill="#2d2d2d"/><rect x="26" y="14" width="9" height="22" rx="1.5" fill="#2d2d2d"/><rect x="39" y="22" width="4" height="9" rx="1.5" fill="${a}"/>`,
    power_tool: `<rect x="13" y="17" width="22" height="17" rx="4" fill="#2d2d2d" stroke="#5a5365"/><rect x="15" y="33" width="11" height="12" rx="2" fill="#1b1820"/><rect x="35" y="22" width="7" height="7" rx="1.5" fill="${a}"/><path d="M42 25.5h4" stroke="#c7cfda" stroke-width="3" stroke-linecap="round"/>`,
    desktop_pc: `<rect x="6" y="8" width="36" height="23" rx="2.5" fill="#1b1820" stroke="#5a5365"/><rect x="9" y="11" width="30" height="17" rx="1.5" fill="${a}" opacity=".85"/><path d="M24 31v8M14 40h20" stroke="#8f889e" stroke-width="3" stroke-linecap="round"/>`,
    kitchen_appliance: `<rect x="7" y="11" width="34" height="26" rx="4" fill="#eef2f5" stroke="#5a6572"/><rect x="11" y="15" width="18" height="18" rx="2" fill="#2d343a"/><rect x="31" y="15" width="5" height="5" rx="1" fill="${a}"/><rect x="31" y="23" width="5" height="5" rx="1" fill="#5a6572"/>`,
    game_console: `<rect x="5" y="15" width="38" height="20" rx="9" fill="#24202b" stroke="#5a5365"/><rect x="8" y="15" width="11" height="20" rx="7" fill="${a}"/><rect x="29" y="15" width="11" height="20" rx="7" fill="#ff8b7b"/><rect x="17" y="18" width="14" height="14" rx="2" fill="#0f1020" stroke="#5a5365"/><circle cx="13.5" cy="25" r="2.3" fill="#1b1820"/><circle cx="34.5" cy="25" r="2.3" fill="#1b1820"/>`,
    major_appliance: `<rect x="11" y="6" width="26" height="38" rx="4" fill="#1c2026" stroke="#5a6572"/><path d="M11 19h26" stroke="#5a6572" stroke-width="1.6"/><rect x="31" y="11" width="2.5" height="5" rx="1" fill="${a}"/><rect x="31" y="23" width="2.5" height="8" rx="1" fill="${a}"/>`,
  };
  const modelShapes = {
    small_appliance: {
      kettle: `<path d="M13 17h22l-2 21H15z" fill="#e7e2da" stroke="#8a8378"/><path d="M35 20h6v10h-6" fill="none" stroke="#8a8378" stroke-width="3"/><path d="M12 20l-5 4 5 4" fill="none" stroke="#8a8378" stroke-width="2.5"/><rect x="17" y="12" width="14" height="5" rx="2" fill="#5a5348"/><rect x="13" y="38" width="22" height="4" rx="2" fill="#5a5348"/><rect x="21" y="23" width="6" height="9" rx="1.5" fill="${a}" opacity=".75"/>`,
      'desk fan': `<circle cx="24" cy="19" r="13" fill="#e7e2da" stroke="#8a8378" stroke-width="2"/><circle cx="24" cy="19" r="4" fill="${a}"/><path d="M24 19l-7-6M24 19l8-4M24 19l-2 9" stroke="#8a8378" stroke-width="3" stroke-linecap="round"/><rect x="21" y="32" width="6" height="8" fill="#5a5348"/><rect x="14" y="40" width="20" height="4" rx="2" fill="#5a5348"/>`,
      'hair dryer': `<rect x="8" y="14" width="26" height="12" rx="6" fill="#e7e2da" stroke="#8a8378"/><path d="M34 17l6 1v4l-6 1z" fill="#5a5348"/><path d="M17 26l2 14h9l1-14" fill="#8a8378"/><rect x="19" y="38" width="11" height="4" rx="2" fill="#2d2d2d"/><circle cx="14" cy="20" r="2.5" fill="${a}"/>`,
      blender: `<rect x="14" y="30" width="20" height="13" rx="4" fill="#5a5348"/><path d="M16 12h16l-2 18H18z" fill="#dfe7e8" stroke="#8a8378"/><rect x="15" y="9" width="18" height="4" rx="2" fill="#2d2d2d"/><path d="M32 17h3v11h-3" fill="none" stroke="#8a8378" stroke-width="3"/><circle cx="24" cy="35" r="2.5" fill="${a}"/>`,
    },
    kitchen_appliance: {
      microwave: shapes.kitchen_appliance,
      'rice cooker': `<path d="M9 20c0-4 4-6 15-6s15 2 15 6v16c0 3-5 5-15 5s-15-2-15-5z" fill="#eef2f5" stroke="#5a6572"/><rect x="11" y="14" width="26" height="6" rx="3" fill="#c7d0d8" stroke="#5a6572"/><circle cx="24" cy="30" r="4" fill="${a}"/><rect x="30" y="26" width="4" height="3" rx="1" fill="#2d343a"/>`,
      'coffee maker': `<rect x="9" y="37" width="30" height="7" rx="2" fill="#2d343a"/><rect x="28" y="9" width="9" height="28" rx="3" fill="#3b4148"/><rect x="11" y="9" width="24" height="8" rx="3" fill="#3b4148"/><path d="M15 20h12l2 17H13z" fill="#cfe6ee" opacity=".7" stroke="#5a6572"/><rect x="21" y="27" width="8" height="5" rx="1" fill="${a}"/>`,
      'slow cooker': `<path d="M8 22c0-4 6-7 16-7s16 3 16 7v14c0 4-7 6-16 6s-16-2-16-6z" fill="#eef2f5" stroke="#5a6572"/><rect x="10" y="14" width="28" height="7" rx="3.5" fill="#c7d0d8" stroke="#5a6572"/><rect x="5" y="25" width="5" height="10" rx="2" fill="#2d343a"/><rect x="38" y="25" width="5" height="10" rx="2" fill="#2d343a"/><circle cx="24" cy="30" r="3" fill="${a}"/>`,
    },
    power_tool: {
      'cordless drill': shapes.power_tool,
      'orbital sander': `<rect x="7" y="30" width="34" height="9" rx="3" fill="#2d2d2d" stroke="#5a5365"/><path d="M9 37h30" stroke="${a}" stroke-width="3"/><path d="M17 30V16c0-3 2-5 5-5h7c3 0 5 2 5 6v13" fill="#3a3f48" stroke="#5a5365"/><rect x="20" y="20" width="9" height="5" rx="2" fill="${a}"/>`,
      'circular saw': `<path d="M12 28a16 16 0 0 1 32 0v2H12z" fill="#3a3f48" stroke="#5a5365"/><circle cx="28" cy="30" r="10" fill="#c7cfda" stroke="#5a5365" stroke-width="2"/><circle cx="28" cy="30" r="3" fill="#2d2d2d"/><rect x="16" y="10" width="12" height="8" rx="3" fill="${a}"/><path d="M8 39h36v3H8z" fill="#2d2d2d"/>`,
      'angle grinder': `<rect x="7" y="18" width="22" height="12" rx="5" fill="#3a3f48" stroke="#5a5365"/><path d="M15 30v7" stroke="#5a5365" stroke-width="4"/><circle cx="33" cy="24" r="11" fill="#3a3f48" stroke="#5a5365"/><path d="M23 24a10 10 0 0 1 18 0z" fill="#c7cfda" stroke="#5a5365"/><circle cx="26" cy="13" r="2.5" fill="${a}"/>`,
    },
    major_appliance: {
      fridge: shapes.major_appliance,
      'washing machine': `<rect x="9" y="6" width="30" height="38" rx="4" fill="#1c2026" stroke="#5a6572"/><rect x="12" y="9" width="24" height="7" rx="2" fill="#2d343a"/><circle cx="24" cy="28" r="11" fill="#13171c" stroke="${a}" stroke-width="2"/><circle cx="24" cy="28" r="6" fill="#2b3a42"/>`,
      dryer: `<rect x="9" y="6" width="30" height="38" rx="4" fill="#20252c" stroke="#5a6572"/><rect x="12" y="9" width="24" height="7" rx="2" fill="#2d343a"/><circle cx="24" cy="29" r="10" fill="#151a1f" stroke="${a}" stroke-width="2"/><path d="M15 24h18M15 29h18" stroke="#5a6572" stroke-width="1.5"/>`,
      dishwasher: `<rect x="8" y="7" width="32" height="37" rx="4" fill="#e6ebef" stroke="#5a6572"/><rect x="10" y="10" width="28" height="7" rx="2" fill="#2d343a"/><rect x="15" y="22" width="18" height="4" rx="2" fill="#5a6572"/><rect x="12" y="31" width="24" height="5" rx="2" fill="${a}" opacity=".65"/>`,
    },
  };
  const shape = modelShapes[type]?.[mk] || shapes[type] || shapes.phone;
  return `<svg viewBox="0 0 48 48" class="thumb-svg" aria-hidden="true">${shape}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Customer avatars                                                    */
/* ------------------------------------------------------------------ */
export function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}
function makeRng(seed) {
  let s = seed % 2147483647; if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const SKINS = ['#f6d2b8', '#eab68f', '#d59a6c', '#b97a52', '#8f5a3b', '#6f452c', '#f1c7a5', '#c98e65'];
const HAIRS = ['#2a1c16', '#4a2d1d', '#7a4a2a', '#c58a4d', '#d9c7a8', '#1c1a1b', '#9a4a2e', '#3b3230'];
const SHIRTS = ['#ff8a3c', '#5fe3c4', '#7a8cff', '#f2c14e', '#ef6f6c', '#58a6a0', '#c78be0', '#e9dcc8', '#5a9bd8'];
const BGS = ['#f4c89a', '#a9dcd0', '#b8c4f2', '#f2b3ac', '#f3d58c', '#c7b6e8', '#9fd0e6'];

export function avatarSvg(seed, size = 40, cls = '', gender = 'any') {
  const r = makeRng((seed || 1) + 77);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const skin = pick(SKINS), hair = pick(HAIRS), shirt = pick(SHIRTS), bg = pick(BGS);
  const glasses = r() < 0.32;
  const phones = !glasses && r() < 0.18;
  const cid = nid('av');
  let hairBack = '', hairFront = '';
  const male = gender === 'male';
  const female = gender === 'female';
  // Pick a hairstyle suited to the chosen gender (any = random across all).
  const stylePool = male ? [0, 2, 3] : female ? [1, 4, 5] : [0, 1, 2, 3, 4, 5];
  const style = pick(stylePool);
  if (style === 0) hairFront = `<path d="M18.5 29c-.5-9 4.5-15 13.5-15s14 6 13.5 15c-1.8-5-5.5-8-13.5-8s-11.7 3-13.5 8Z" fill="${hair}"/>`;
  if (style === 1) { hairBack = `<path d="M17 30c-2-12 4-18 15-18s17 6 15 18l1 13H16Z" fill="${hair}"/>`; hairFront = `<path d="M19 28c1-7 6-10 13-10s12 3 13 10c-3-3-8-5-13-5s-10 2-13 5Z" fill="${hair}"/>`; }
  if (style === 2) { hairBack = `<circle cx="32" cy="11" r="6.5" fill="${hair}"/>`; hairFront = `<path d="M18.5 29c-.5-9 4.5-15 13.5-15s14 6 13.5 15c-1.8-5-5.5-8-13.5-8s-11.7 3-13.5 8Z" fill="${hair}"/>`; }
  if (style === 3) hairFront = `<g fill="${hair}"><circle cx="20" cy="24" r="6"/><circle cx="25" cy="17" r="6.5"/><circle cx="32" cy="14.5" r="6.5"/><circle cx="39" cy="17" r="6.5"/><circle cx="44" cy="24" r="6"/><circle cx="22" cy="30" r="4"/><circle cx="42" cy="30" r="4"/></g>`;
  if (style === 4) hairFront = `<path d="M17.5 26c0-3 2-5 4-5h21c2 0 4 2 4 5v2h-29z" fill="${shirt}"/><path d="M13.5 27.5c0-2 2-3 4.5-3h28c2.5 0 4.5 1 4.5 3s-2 3.5-4.5 3.5H36c-1.5 0-2.5-1-2.5-2.5H18c0 1.5-1 2.5-2.5 2.5-1 0-2-1-2-3.5Z" fill="${shirt}" opacity=".85"/><circle cx="32" cy="18.5" r="6" fill="${shirt}"/>`;
  if (style === 5) { hairFront = `<path d="M21 34c1.5 9 6.5 13 11 13s9.5-4 11-13c-3 2.5-6.5 3.5-11 3.5S24 36.5 21 34Z" fill="${hair}"/>`; }
  const glassesM = glasses ? `<g fill="none" stroke="#2a2019" stroke-width="1.7"><circle cx="26.3" cy="29.6" r="4.6"/><circle cx="37.7" cy="29.6" r="4.6"/><path d="M30.9 29.4h2.2M21.7 28.5l-3.2-.8M42.3 28.5l3.2-.8"/></g>` : '';
  const phonesM = phones ? `<path d="M17.5 28a14.5 12 0 0 1 29 0" fill="none" stroke="#2b2533" stroke-width="2.6" stroke-linecap="round"/><rect x="13" y="25.5" width="5.5" height="10" rx="2.4" fill="#ff8a3c"/><rect x="45.5" y="25.5" width="5.5" height="10" rx="2.4" fill="#ff8a3c"/>` : '';
  const earrings = !male && r() < (female ? 0.6 : 0.3) ? `<circle cx="19" cy="35" r="1.6" fill="#ffd166"/>` : '';
  const stubble = male && r() < 0.45 ? `<path d="M22.5 33.5c1.2 0 2.4 0 3.6-.4M31.5 33.5c-1.2 0-2.4 0-3.6-.4" stroke="#8a5a3e" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".7"/>` : '';
  return `<svg class="avatar ${cls}" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <defs><clipPath id="${cid}"><circle cx="32" cy="32" r="32"/></clipPath></defs>
    <g clip-path="url(#${cid})">
      <rect width="64" height="64" fill="${bg}"/>
      <circle cx="50" cy="10" r="16" fill="#fff" opacity=".16"/>
      ${hairBack}
      <path d="M7 66c1-14 11-20 25-20s24 6 25 20Z" fill="${shirt}"/>
      <path d="M26 42h12v9H26z" fill="${skin}"/>
      <path d="M26 47c3 4 9 4 12 0v4H26z" fill="#000" opacity=".12"/>
      <ellipse cx="32" cy="29.5" rx="${female ? 14 : 12}" ry="15" fill="${skin}"/>
      <ellipse cx="19.2" cy="30.5" rx="2.6" ry="3.6" fill="${skin}"/><ellipse cx="44.8" cy="30.5" rx="2.6" ry="3.6" fill="${skin}"/>
      ${hairFront}
      <ellipse cx="24.5" cy="35.6" rx="3" ry="2" fill="#ff7a6b" opacity=".28"/><ellipse cx="39.5" cy="35.6" rx="3" ry="2" fill="#ff7a6b" opacity=".28"/>
      <circle cx="26.3" cy="29.6" r="1.8" fill="#241a14"/><circle cx="37.7" cy="29.6" r="1.8" fill="#241a14"/>
      <circle cx="26.9" cy="29" r=".6" fill="#fff"/><circle cx="38.3" cy="29" r=".6" fill="#fff"/>
      <path d="M23.2 25.9c1.8-1.2 4-1.2 5.8-.2M35 25.7c1.8-1 4-1 5.8.2" stroke="${hair}" stroke-width="1.5" stroke-linecap="round" fill="none"/>
      <path d="M31 31.2c.3 1.6.7 2.4 1.6 2.4" stroke="#00000038" stroke-width="1.3" stroke-linecap="round" fill="none"/>
      <path d="M27.4 37.2c2.6 3 6.6 3 9.2 0" stroke="#5a2c25" stroke-width="1.9" stroke-linecap="round" fill="none"/>
      ${stubble}${glassesM}${phonesM}${earrings}
    </g>
  </svg>`;
}

/* ------------------------------------------------------------------ */
/* Shared small SVG helpers                                            */
/* ------------------------------------------------------------------ */
function bootScreen(x, y, w, h, rx, label = 'FIXWIRE OS') {
  const cx = x + w / 2, cy = y + h / 2;
  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="#0b1020"/>
    <g opacity=".5" stroke="#ff6b5e" stroke-width="3"><path d="M${x} ${y + 10}H${x + w}"/><path d="M${x} ${y + 14}H${x + w}"/></g>
    <g opacity=".35" stroke="#5fe3c4" stroke-width="4"><path d="M${x} ${y + h - 26}H${x + w}"/></g>
    <g transform="translate(${cx} ${cy - 8})">
      <rect x="-17" y="-17" width="34" height="34" rx="10" fill="#ff8a3c"/>
      <path d="M4-12-7 1h6L-2 12 9-1H3z" fill="#20150e"/>
    </g>
    <path d="M${cx - 22} ${cy + 19}a22 22 0 1 1 12 8" fill="none" stroke="#5fe3c4" stroke-width="2.8" stroke-linecap="round"/>
    <text x="${cx}" y="${cy + 44}" text-anchor="middle" font-family="Space Mono, monospace" font-size="9" font-weight="700" fill="#c8d2ff" letter-spacing="1">${label}</text>
    <circle cx="${x + w - 10}" cy="${y + 12}" r="3" fill="#ff6257"/>
  </g>`;
}

function ghostTaps(points) {
  return `<g class="ghost-taps">${points.map(([x, y], i) => `<g transform="translate(${x} ${y})" opacity="${0.85 - i * 0.15}"><circle r="12" fill="none" stroke="#fff" stroke-width="2.2"/><circle r="5" fill="#fff" opacity=".5"/><circle r="20" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="3 4"/></g>`).join('')}</g>`;
}

function liquidGoo(points, w = 26) {
  return `<g opacity=".7">${points.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${w - i * 2}" ry="${w * 0.42}" fill="#7bd44a"/><ellipse cx="${x - 4}" cy="${y - 2}" rx="${(w - i * 2) * 0.5}" ry="${w * 0.2}" fill="#c9f27a" opacity=".8"/><circle cx="${x + w * 0.55}" cy="${y + w * 0.25}" r="3" fill="#7bd44a"/>`).join('')}</g>`;
}

function crackSet(clipId, paths, impact = null) {
  return `<g clip-path="url(#${clipId})" fill="none" stroke="#f7fbff" stroke-linecap="round" stroke-linejoin="round">
    ${paths.map(([d, w, o]) => `<path d="${d}" stroke-width="${w}" opacity="${o}"/>`).join('')}
    ${impact ? `<circle cx="${impact[0]}" cy="${impact[1]}" r="9" fill="#fff" opacity=".26" stroke="none"/><circle cx="${impact[0]}" cy="${impact[1]}" r="3" fill="#fff" opacity=".7" stroke="none"/>` : ''}
    <g stroke="#0b0d14" stroke-width=".8" opacity=".45"><path d="${paths[0][0]}" transform="translate(1.4 1.4)"/></g>
  </g>`;
}

function readySparkles() {
  return `<g class="ready-sparkles" fill="#ffd166">
    <path d="M56 70c1 6 2.5 7.5 8.5 8.5-6 1-7.5 2.5-8.5 8.5-1-6-2.5-7.5-8.5-8.5 6-1 7.5-2.5 8.5-8.5Z"/>
    <path d="M304 48c.8 4.5 2 5.8 6.5 6.5-4.5.7-5.7 2-6.5 6.5-.8-4.5-2-5.8-6.5-6.5 4.5-.7 5.7-2 6.5-6.5Z" fill="#5fe3c4"/>
    <path d="M312 224c.6 3.6 1.5 4.4 5 5-3.5.6-4.4 1.4-5 5-.6-3.6-1.5-4.4-5-5 3.5-.6 4.4-1.4 5-5Z"/>
    <circle cx="74" cy="216" r="3" fill="#fff" opacity=".8"/>
  </g>`;
}

/* ------------------------------------------------------------------ */
/* Device hotspot map (inside 360×280 viewBox)                         */
/* ------------------------------------------------------------------ */
const HOTSPOTS = {
  phone: { cracked_screen: [112, 86], corrupt_os: [248, 62], calibration: [250, 118], bad_camera: [112, 150], dead_battery: [250, 186], liquid_damage: [112, 206], board_short: [248, 234], bad_port: [142, 258] },
  laptop: { cracked_screen: [66, 58], corrupt_os: [296, 56], weak_hinge: [298, 186], board_short: [68, 194], dusty_fan: [304, 222], liquid_damage: [52, 236], dead_battery: [282, 236] },
  console: { corrupt_os: [180, 62], dead_speaker: [322, 92], drift_stick: [42, 184], bad_port: [118, 236], dusty_fan: [286, 236], board_short: [268, 58] },
  headphones: { board_short: [180, 40], dead_battery: [42, 180], dead_speaker: [318, 180], bad_port: [108, 246] },
  tablet: { cracked_screen: [52, 64], corrupt_os: [280, 62], calibration: [286, 118], dead_battery: [284, 190], liquid_damage: [52, 222], bad_port: [226, 242] },
  camera: { cracked_screen: [44, 76], stuck_lens: [334, 110], bad_camera: [276, 86], dead_battery: [228, 248], board_short: [54, 244] },
  speaker: { board_short: [292, 82], dead_speaker: [294, 164], dead_battery: [66, 170], liquid_damage: [70, 236], bad_port: [108, 250] },
  smartwatch: { cracked_screen: [110, 96], calibration: [250, 126], dead_battery: [250, 184], liquid_damage: [110, 204], bad_port: [244, 248] },
  small_appliance: { burnt_fuse: [176, 88], frayed_cord: [222, 232], bad_switch: [154, 160], burnt_heating_element: [186, 120] },
  power_tool: { burnt_motor: [178, 144], worn_brushes: [180, 196], frayed_cord: [206, 226], bad_switch: [180, 106], seized_gear: [206, 92] },
  desktop_pc: { dead_psu: [294, 210], dead_gpu: [180, 108], overheating_cpu: [300, 150], corrupt_os: [180, 110], control_board: [146, 100] },
  kitchen_appliance: { burnt_fuse: [188, 84], burnt_heating_element: [180, 150], bad_switch: [186, 210], control_board: [160, 108], door_latch: [216, 176] },
  game_console: { dead_disc_drive: [180, 202], controller_drift: [232, 232], overheating_cpu: [180, 64], corrupt_os: [180, 130], burnt_fuse: [114, 188] },
  major_appliance: { burnt_motor: [172, 92], control_board: [178, 128], burnt_heating_element: [180, 202], water_valve: [222, 232], seized_gear: [172, 92] },
};

/* ------------------------------------------------------------------ */
/* Phone                                                               */
/* ------------------------------------------------------------------ */
function phoneArt(has, p) {
  const corrupt = has('corrupt_os');
  const cracked = has('cracked_screen');
  const low = has('dead_battery');
  const scrId = p + 'scr', bodyId = p + 'body', wallId = p + 'wall';
  let content = '';
  if (corrupt) {
    content = bootScreen(122, 40, 116, 200, 14, 'BOOT LOOP…');
  } else {
    content = `
      <rect x="122" y="40" width="116" height="200" rx="14" fill="url(#${wallId})"/>
      <circle cx="224" cy="82" r="42" fill="#ffb56b" opacity=".65"/>
      <circle cx="150" cy="204" r="58" fill="#5b3fe0" opacity=".55"/>
      <path d="M122 176c30-26 52-20 74 0s44 18 42 8v56H122Z" fill="#2c1c7a" opacity=".55"/>
      <circle cx="180" cy="51" r="4.2" fill="#0b0c11"/>
      <text x="136" y="86" font-family="Bricolage Grotesque, sans-serif" font-size="26" font-weight="800" fill="#fff">10:24</text>
      <text x="137" y="99" font-family="DM Sans, sans-serif" font-size="8" font-weight="600" fill="#fff" opacity=".8">TUE · SUNNY</text>
      <g>
        <rect x="137" y="128" width="21" height="21" rx="6" fill="#fff" opacity=".92"/><rect x="163" y="128" width="21" height="21" rx="6" fill="#ffd166"/><rect x="189" y="128" width="21" height="21" rx="6" fill="#5fe3c4"/>
        <rect x="137" y="154" width="21" height="21" rx="6" fill="#ff8a3c"/><rect x="163" y="154" width="21" height="21" rx="6" fill="#fff" opacity=".7"/><rect x="189" y="154" width="21" height="21" rx="6" fill="#8ea2ff"/>
        <rect x="137" y="116" width="21" height="7" rx="3.5" fill="#fff" opacity=".25"/><rect x="163" y="116" width="21" height="7" rx="3.5" fill="#fff" opacity=".25"/><rect x="189" y="116" width="21" height="7" rx="3.5" fill="#fff" opacity=".25"/>
        <rect x="137" y="198" width="73" height="28" rx="11" fill="#0d0b18" opacity=".55"/>
        <circle cx="151" cy="212" r="7" fill="#5fe3c4"/><circle cx="169" cy="212" r="7" fill="#ff8a3c"/><circle cx="187" cy="212" r="7" fill="#ffd166"/><circle cx="203" cy="212" r="7" fill="#fff" opacity=".85"/>
      </g>`;
  }
  return `
    <ellipse cx="180" cy="264" rx="80" ry="9" fill="#06110e" opacity=".45"/>
    <rect x="106" y="78" width="4" height="28" rx="2" fill="#3a3744"/><rect x="106" y="114" width="4" height="38" rx="2" fill="#3a3744"/>
    <rect x="250" y="96" width="4" height="42" rx="2" fill="#3a3744"/>
    <rect x="110" y="26" width="140" height="228" rx="27" fill="url(#${bodyId})"/>
    <rect x="111" y="27" width="138" height="226" rx="26" fill="none" stroke="#8b82a6" stroke-opacity=".45" stroke-width="1.5"/>
    <rect x="115" y="31" width="130" height="218" rx="23" fill="#0b0b11"/>
    <g opacity="${low ? '.62' : '1'}">${content}</g>
    <path d="M120 52c2-14 10-19 24-21" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="4" stroke-linecap="round"/>
    ${cracked ? crackSet(scrId, [
      ['M206 62 184 104 198 128 166 156 174 186', 2.3, .95],
      ['M184 104 152 94 130 112', 1.8, .9], ['M198 128 226 144 234 138', 1.8, .9],
      ['M166 156 138 174 126 170', 1.8, .9], ['M174 186 190 206 212 212', 1.5, .8],
      ['M184 104 190 142 198 128', 1.2, .7], ['M166 156 194 178 222 184', 1.2, .7],
    ], [206, 62]) : ''}
    ${has('calibration') ? ghostTaps([[154, 150], [214, 170], [198, 108]]) : ''}
    ${has('liquid_damage') ? liquidGoo([[132, 246], [226, 248]], 20) : ''}
    <defs>
      <linearGradient id="${bodyId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4658"/><stop offset=".5" stop-color="#26232f"/><stop offset="1" stop-color="#17151d"/></linearGradient>
      <linearGradient id="${wallId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7a59"/><stop offset=".5" stop-color="#c44bd6"/><stop offset="1" stop-color="#3f5df2"/></linearGradient>
      <clipPath id="${scrId}"><rect x="122" y="40" width="116" height="200" rx="14"/></clipPath>
    </defs>`;
}

/* ------------------------------------------------------------------ */
/* Laptop                                                              */
/* ------------------------------------------------------------------ */
function laptopArt(has, p) {
  const corrupt = has('corrupt_os');
  const cracked = has('cracked_screen');
  const scrId = p + 'scr', wallId = p + 'wall', lidId = p + 'lid', baseId = p + 'base';
  let content;
  if (corrupt) {
    content = bootScreen(66, 40, 228, 138, 4, 'UPDATE FAILED · RETRY?');
  } else {
    content = `
      <rect x="66" y="40" width="228" height="138" fill="url(#${wallId})"/>
      <circle cx="252" cy="76" r="30" fill="#ffd166" opacity=".85"/>
      <path d="M66 152 128 96l42 36 38-30 46 40 40-22v58H66Z" fill="#173c54" opacity=".85"/>
      <path d="M66 168c44-22 72-16 102 0s74 14 126-4v14H66Z" fill="#0e2a3d"/>
      <rect x="66" y="40" width="228" height="15" fill="#0a1727" opacity=".65"/>
      <circle cx="75" cy="47.5" r="2.6" fill="#ff8a3c"/><circle cx="84" cy="47.5" r="2.6" fill="#ffd166"/><circle cx="93" cy="47.5" r="2.6" fill="#5fe3c4"/>
      <text x="108" y="50.5" font-family="Space Mono, monospace" font-size="7.5" font-weight="700" fill="#cfe3f3">fixwire-desk.app</text>
      <rect x="80" y="68" width="86" height="72" rx="6" fill="#0c1b2c" opacity=".86" stroke="#5fe3c4" stroke-opacity=".45"/>
      <rect x="89" y="78" width="38" height="5" rx="2.5" fill="#5fe3c4"/><rect x="89" y="90" width="62" height="4" rx="2" fill="#fff" opacity=".25"/><rect x="89" y="99" width="50" height="4" rx="2" fill="#fff" opacity=".25"/><rect x="89" y="108" width="58" height="4" rx="2" fill="#fff" opacity=".25"/><rect x="89" y="121" width="28" height="9" rx="4.5" fill="#ff8a3c"/>
      <rect x="178" y="92" width="100" height="58" rx="7" fill="#0c1b2c" opacity=".72" stroke="#fff" stroke-opacity=".14"/>
      <path d="M189 136c10-14 18-4 28-14s16 4 26-10 18-2 24-8" fill="none" stroke="#ffd166" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="226" cy="110" r="3" fill="#5fe3c4"/>
    `;
  }
  const hingeBroken = has('weak_hinge');
  return `
    <ellipse cx="180" cy="256" rx="152" ry="10" fill="#06110e" opacity=".42"/>
    <g transform="${hingeBroken ? 'rotate(-2.2 180 196)' : ''}">
      <rect x="52" y="26" width="256" height="166" rx="13" fill="url(#${lidId})"/>
      <rect x="53" y="27" width="254" height="164" rx="12" fill="none" stroke="#aaa3ba" stroke-opacity=".35"/>
      <rect x="60" y="34" width="240" height="150" rx="6" fill="#0b0c11"/>
      <rect x="64" y="38" width="232" height="142" rx="3" fill="#0a1420"/>
      <g opacity="${has('dead_battery') ? '.65' : '1'}">${content}</g>
      <circle cx="180" cy="31" r="1.8" fill="#4a4858"/>
      ${cracked ? crackSet(scrId, [
        ['M84 70 120 112 108 140 140 162 134 180', 2.3, .95],
        ['M120 112 160 98 190 110', 1.8, .9], ['M108 140 76 154 68 142', 1.8, .9],
        ['M140 162 174 158 204 170', 1.6, .85], ['M120 112 126 148 108 140', 1.2, .7],
        ['M190 110 210 86 236 82', 1.4, .8], ['M204 170 240 152 260 160', 1.3, .8],
      ], [84, 70]) : ''}
      <defs>
        <linearGradient id="${lidId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#514c5d"/><stop offset=".5" stop-color="#2d2935"/><stop offset="1" stop-color="#1b1921"/></linearGradient>
        <linearGradient id="${wallId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9d6c"/><stop offset=".5" stop-color="#7c6ce8"/><stop offset="1" stop-color="#2bb5b1"/></linearGradient>
        <clipPath id="${scrId}"><rect x="64" y="38" width="232" height="142" rx="3"/></clipPath>
      </defs>
    </g>
    <rect x="82" y="188" width="72" height="8" rx="3" fill="#3b3745"/>
    ${hingeBroken
      ? `<g><rect x="250" y="188" width="26" height="7" rx="3" fill="#3b3745" transform="rotate(13 263 191)"/><path d="m262 180 6 8-7 3 5 8" fill="none" stroke="#ff8a3c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>`
      : `<rect x="206" y="188" width="72" height="8" rx="3" fill="#3b3745"/>`}
    <path d="M40 196H320L338 238c1 5-3 8-8 8H30c-5 0-9-3-8-8Z" fill="url(#${baseId})"/>
    <path d="M40 196H320l2 5H38Z" fill="#fff" opacity=".1"/>
    <rect x="70" y="204" width="220" height="24" rx="5" fill="#191821" opacity=".82"/>
    <g fill="#413e50">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => `<rect x="${75 + i * 17.8}" y="208" width="13.5" height="6.5" rx="1.6"/>`).join('')}${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => `<rect x="${75 + i * 17.8}" y="217" width="13.5" height="6.5" rx="1.6"/>`).join('')}</g>
    <rect x="152" y="229" width="56" height="8" rx="3" fill="#2a2835"/>
    <path d="M246 202h26" stroke="#8d87a0" stroke-width="2.4" stroke-linecap="round"/>
    ${has('liquid_damage') ? liquidGoo([[98, 228], [268, 224]], 22) : ''}
    <defs>
      <linearGradient id="${baseId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#514c5d"/><stop offset="1" stop-color="#26232e"/></linearGradient>
    </defs>`;
}

/* ------------------------------------------------------------------ */
/* Handheld console                                                    */
/* ------------------------------------------------------------------ */
function consoleArt(has, p) {
  const corrupt = has('corrupt_os');
  const scrId = p + 'scr', wallId = p + 'wall', mintId = p + 'mint', coralId = p + 'coral';
  let content;
  if (corrupt) {
    content = bootScreen(122, 98, 116, 102, 5, 'BOOT LOOP…');
  } else {
    content = `
      <rect x="122" y="98" width="116" height="102" fill="url(#${wallId})"/>
      <circle cx="206" cy="126" r="22" fill="#ffd166"/>
      <path d="M122 158 152 122l24 24 20-18 42 34v38H122Z" fill="#2a2a86" opacity=".85"/>
      <path d="M122 186c26-14 48-8 70 2s30 6 46-2v14H122Z" fill="#14104a"/>
      <rect x="128" y="104" width="18" height="11" rx="3" fill="#0e0b2a" opacity=".7"/><circle cx="133" cy="109.5" r="3" fill="#5fe3c4"/>
      <path d="M140 190h24M152 178v24" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      <text x="196" y="120" font-family="Space Mono, monospace" font-size="7" font-weight="700" fill="#fff" opacity=".85">STAGE 3</text>
    `;
  }
  return `
    <ellipse cx="180" cy="234" rx="158" ry="11" fill="#06110e" opacity=".45"/>
    <rect x="26" y="76" width="308" height="148" rx="40" fill="#24212b"/>
    <rect x="27" y="77" width="306" height="146" rx="39" fill="none" stroke="#9a94ae" stroke-opacity=".4"/>
    <path d="M26 116c0-22 18-40 40-40h40v148h-40c-22 0-40-18-40-40Z" fill="url(#${mintId})"/>
    <path d="M334 116c0-22-18-40-40-40h-40v148h40c22 0 40-18 40-40Z" fill="url(#${coralId})"/>
    <path d="M42 108c4-12 12-22 26-25" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/>
    <path d="M318 108c-4-12-12-22-26-25" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/>
    <rect x="112" y="86" width="136" height="126" rx="12" fill="#0c0b11"/>
    <rect x="117" y="91" width="126" height="116" rx="7" fill="#0a1420"/>
    <g opacity="${has('dead_battery') ? '.65' : '1'}">${content}</g>
    <path d="M121 100c1-4 4-6 9-6" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="3" stroke-linecap="round"/>
    ${has('corrupt_os') || has('cracked_screen') ? '' : ''}
    <!-- left controls -->
    <g fill="#123e38"><rect x="52" y="120" width="28" height="10" rx="4"/><rect x="61" y="111" width="10" height="28" rx="4"/></g>
    <circle cx="79" cy="174" r="18" fill="#143f39" stroke="#0c2c28" stroke-width="2"/><circle cx="79" cy="174" r="11" fill="#f4ead9"/>
    ${has('drift_stick') ? `<g fill="none" stroke="#20150e" stroke-width="2.2" stroke-linecap="round"><path d="M62 158c-8-8-20-4-20 8" stroke-dasharray="3 4"/><path d="m38 162 4 6 6-4"/></g>` : ''}
    <!-- right controls -->
    <g><circle cx="286" cy="118" r="7" fill="#ffd166"/><circle cx="303" cy="135" r="7" fill="#5fe3c4"/><circle cx="269" cy="135" r="7" fill="#f4ead9"/><circle cx="286" cy="152" r="7" fill="#ff8a3c"/></g>
    <g fill="#5a231d"><path d="M298 112h5v5h5v5h-5v5h-5v-5h-5v-5h5z" opacity=".75"/></g>
    <circle cx="281" cy="174" r="18" fill="#5c2820" stroke="#3f1a15" stroke-width="2"/><circle cx="281" cy="174" r="11" fill="#f4ead9"/>
    <g fill="#20150e" opacity=".5"><circle cx="206" cy="204" r="2"/><circle cx="214" cy="204" r="2"/><circle cx="222" cy="204" r="2"/></g>
    ${crackedOn(has, scrId)}
    ${has('liquid_damage') ? liquidGoo([[122, 224], [238, 224]], 20) : ''}
    <defs>
      <linearGradient id="${mintId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#79efd6"/><stop offset="1" stop-color="#31a796"/></linearGradient>
      <linearGradient id="${coralId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9b86"/><stop offset="1" stop-color="#e05f54"/></linearGradient>
      <linearGradient id="${wallId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9d6c"/><stop offset=".55" stop-color="#7a63e8"/><stop offset="1" stop-color="#3f7df0"/></linearGradient>
      <clipPath id="${scrId}"><rect x="122" y="98" width="116" height="102" rx="2"/></clipPath>
    </defs>`;
}
function crackedOn() { return ''; }

/* ------------------------------------------------------------------ */
/* Headphones                                                          */
/* ------------------------------------------------------------------ */
function headphonesArt(has, p) {
  const bandId = p + 'band', cupL = p + 'cupL', cupR = p + 'cupR';
  const cup = (x, grad) => `
    <rect x="${x}" y="130" width="68" height="100" rx="31" fill="#1c1923" stroke="#4c465a"/>
    <rect x="${x + 5}" y="135" width="58" height="90" rx="27" fill="url(#${grad})"/>
    <ellipse cx="${x + 52}" cy="180" rx="14" ry="34" fill="#2b2533"/>
    <ellipse cx="${x + 54}" cy="180" rx="8" ry="24" fill="#16141b"/>
    <circle cx="${x + 24}" cy="180" r="13" fill="#16141b" opacity=".28"/>
    <circle cx="${x + 24}" cy="180" r="5" fill="#16141b" opacity=".45"/>
    <path d="M${x + 12} 150c2-9 8-14 17-15" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3.5" stroke-linecap="round"/>`;
  return `
    <ellipse cx="180" cy="244" rx="120" ry="10" fill="#06110e" opacity=".42"/>
    <path d="M84 170C76 46 284 46 276 170" fill="none" stroke="#1b1822" stroke-width="26" stroke-linecap="round"/>
    <path d="M84 170C76 46 284 46 276 170" fill="none" stroke="url(#${bandId})" stroke-width="18" stroke-linecap="round"/>
    <path d="M98 134C100 68 154 46 180 46" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="4" stroke-linecap="round"/>
    <path d="M106 150C102 86 144 62 180 62" fill="none" stroke="#211d2a" stroke-width="8" stroke-linecap="round" opacity=".8"/>
    ${cup(42, cupL)}
    ${cup(250, cupR)}
    <circle cx="283" cy="148" r="3.2" fill="#5fe3c4"/>
    ${has('dead_speaker') ? `<g fill="none" stroke="#ff8a3c" stroke-width="2.6" stroke-linecap="round" opacity=".9"><path d="M262 226c8 6 28 6 38 0M270 234c5 3 16 3 22 0"/><path d="m275 220 12 10M287 220l-12 10"/></g>` : `<g fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2.6" stroke-linecap="round"><path d="M258 166c-5 8-5 20 0 28M250 160c-8 12-8 30 0 40"/><path d="M102 166c5 8 5 20 0 28M110 160c8 12 8 30 0 40"/></g>`}
    ${has('liquid_damage') ? liquidGoo([[72, 232]], 16) : ''}
    <defs>
      <linearGradient id="${bandId}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f97ff"/><stop offset=".5" stop-color="#c3b9ff"/><stop offset="1" stop-color="#7b82ef"/></linearGradient>
      <linearGradient id="${cupL}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9aa2ff"/><stop offset="1" stop-color="#5d5bd6"/></linearGradient>
      <linearGradient id="${cupR}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb08c"/><stop offset="1" stop-color="#e0665c"/></linearGradient>
    </defs>`;
}

/* ------------------------------------------------------------------ */
/* Tablet                                                              */
/* ------------------------------------------------------------------ */
function tabletArt(has, p) {
  const corrupt = has('corrupt_os');
  const cracked = has('cracked_screen');
  const scrId = p + 'scr', wallId = p + 'wall', bodyId = p + 'body';
  let content;
  if (corrupt) {
    content = bootScreen(58, 58, 204, 148, 7, 'BOOT LOOP…');
  } else {
    content = `
      <rect x="58" y="58" width="204" height="148" fill="url(#${wallId})"/>
      <circle cx="230" cy="92" r="38" fill="#ffd166" opacity=".8"/>
      <path d="M58 150c34-22 60-20 88-2s58 20 116-4v62H58Z" fill="#203a7a" opacity=".55"/>
      <rect x="70" y="70" width="82" height="78" rx="9" fill="#0b1224" opacity=".65" stroke="#fff" stroke-opacity=".16"/>
      <text x="80" y="94" font-family="Bricolage Grotesque, sans-serif" font-size="22" font-weight="800" fill="#fff">09:41</text>
      <text x="80" y="106" font-family="DM Sans, sans-serif" font-size="7" font-weight="600" fill="#fff" opacity=".7">TUESDAY · 24°</text>
      <rect x="80" y="118" width="60" height="5" rx="2.5" fill="#5fe3c4"/><rect x="80" y="128" width="44" height="5" rx="2.5" fill="#fff" opacity=".3"/>
      <rect x="162" y="70" width="88" height="56" rx="9" fill="#0b1224" opacity=".55" stroke="#fff" stroke-opacity=".14"/>
      <text x="172" y="84" font-family="Space Mono, monospace" font-size="7" font-weight="700" fill="#ffd166">NOTES</text>
      <rect x="172" y="92" width="66" height="4" rx="2" fill="#fff" opacity=".45"/><rect x="172" y="101" width="48" height="4" rx="2" fill="#fff" opacity=".32"/><rect x="172" y="110" width="58" height="4" rx="2" fill="#fff" opacity=".32"/>
      <rect x="162" y="134" width="88" height="58" rx="9" fill="#0b1224" opacity=".55" stroke="#ff8a3c" stroke-opacity=".5"/>
      <g transform="translate(180 163)"><rect x="-12" y="-12" width="24" height="24" rx="7" fill="#ff8a3c"/><path d="M3-9-5 0h4L-2 9 6 0H2z" fill="#20150e"/></g>
      <rect x="200" y="154" width="38" height="5" rx="2.5" fill="#fff" opacity=".75"/><rect x="200" y="165" width="28" height="5" rx="2.5" fill="#fff" opacity=".35"/><rect x="200" y="176" width="34" height="5" rx="2.5" fill="#fff" opacity=".35"/>
      <circle cx="66" cy="132" r="2.4" fill="#0b0c11"/>`;
  }
  return `
    <ellipse cx="168" cy="238" rx="138" ry="10" fill="#06110e" opacity=".42"/>
    <g transform="rotate(-3 164 130)">
      <rect x="44" y="42" width="240" height="176" rx="21" fill="url(#${bodyId})"/>
      <rect x="45" y="43" width="238" height="174" rx="20" fill="none" stroke="#a8a2bb" stroke-opacity=".4"/>
      <rect x="53" y="51" width="222" height="158" rx="12" fill="#0b0c11"/>
      <clipPath id="${scrId}"><rect x="58" y="58" width="204" height="148" rx="8"/></clipPath>
      <g opacity="${has('dead_battery') ? '.62' : '1'}" clip-path="url(#${scrId})">${content}</g>
      <circle cx="48" cy="130" r="2" fill="#0b0c11"/>
      ${cracked ? crackSet(scrId, [
        ['M84 76 118 108 106 136 140 158 134 184 148 206', 2.3, .95],
        ['M118 108 154 96 184 104', 1.8, .9], ['M106 136 76 148 62 136', 1.8, .9],
        ['M140 158 176 154 206 166 236 152', 1.6, .85], ['M118 108 124 142 106 136', 1.2, .7],
        ['M184 104 214 82 244 78', 1.4, .8], ['M206 166 232 186 254 192', 1.3, .8],
      ], [84, 76]) : ''}
      ${has('calibration') ? ghostTaps([[104, 162], [196, 122], [222, 180]]) : ''}
      <path d="M52 68C54 54 62 48 78 45" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="4" stroke-linecap="round"/>
      <defs>
        <linearGradient id="${bodyId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c485d"/><stop offset=".5" stop-color="#2a2733"/><stop offset="1" stop-color="#18161e"/></linearGradient>
        <linearGradient id="${wallId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a5c"/><stop offset=".5" stop-color="#c954c9"/><stop offset="1" stop-color="#3e6df0"/></linearGradient>
      </defs>
    </g>
    <g transform="rotate(19 303 130)">
      <rect x="298" y="58" width="10" height="150" rx="5" fill="#e9e2d6"/>
      <rect x="298" y="58" width="10" height="22" rx="5" fill="#ff8a3c"/>
      <rect x="300.5" y="66" width="2" height="8" rx="1" fill="#fff" opacity=".5"/>
      <path d="M303 208v14" stroke="#e9e2d6" stroke-width="3" stroke-linecap="round"/>
    </g>
    ${has('liquid_damage') ? liquidGoo([[96, 222], [232, 212]], 22) : ''}`;
}

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */
function cameraArt(has, p) {
  const cracked = has('cracked_screen');
  const scrId = p + 'scr', glassId = p + 'glass', bodyId = p + 'body';
  let content;
  if (has('bad_camera')) {
    content = `<rect x="58" y="86" width="154" height="112" rx="5" fill="#05060a"/>
      <text x="135" y="138" text-anchor="middle" font-family="Space Mono, monospace" font-size="11" font-weight="700" fill="#ff6257">NO SIGNAL</text>
      <text x="135" y="154" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="8" font-weight="600" fill="#8e93b5">SENSOR OFFLINE</text>
      <rect x="70" y="172" width="34" height="16" rx="4" fill="none" stroke="#ff6257" stroke-width="1.6"/><path d="m77 180 5 5 9-11" fill="none" stroke="#ff6257" stroke-width="1.8" stroke-linecap="round"/>`;
  } else {
    content = `<rect x="58" y="86" width="154" height="112" rx="5" fill="#162a52"/>
      <circle cx="166" cy="124" r="26" fill="#ffd166"/>
      <path d="M58 168 104 126l30 28 26-20 52 40v24H58Z" fill="#3b3a86"/>
      <path d="M58 184c34-14 64-8 96 2s48 4 58-6v18H58Z" fill="#1d1c4c"/>
      <g fill="none" stroke="#fff" stroke-width="1.6" opacity=".85"><path d="M72 100h12v-6M72 100v6M198 100h-12v-6M198 100v6M72 184h12v6M72 184v-6M198 184h-12v6M198 184v-6"/></g>
      <rect x="84" y="92" width="14" height="6" rx="1.5" fill="#ff6257"/><text x="104" y="98" font-family="Space Mono, monospace" font-size="7" font-weight="700" fill="#fff">1/250 F2.8 ISO 100</text>`;
  }
  return `
    <ellipse cx="184" cy="244" rx="150" ry="11" fill="#06110e" opacity=".42"/>
    <path d="M40 84c0-8 6-14 14-14h16l8-10h24l5 12" fill="none" stroke="#2d2a35" stroke-width="6" stroke-linecap="round"/>
    <rect x="98" y="46" width="74" height="28" rx="9" fill="#393543"/>
    <rect x="108" y="52" width="30" height="12" rx="2.5" fill="#14131a"/><circle cx="152" cy="58" r="4" fill="#5fe3c4"/>
    <rect x="128" y="36" width="32" height="14" rx="5" fill="#4a4556"/>
    <rect x="92" y="22" width="22" height="12" rx="4" fill="#4a4556"/>
    <rect x="40" y="64" width="204" height="168" rx="20" fill="url(#${bodyId})"/>
    <rect x="41" y="65" width="202" height="166" rx="19" fill="none" stroke="#a9a2b8" stroke-opacity=".38"/>
    <rect x="52" y="80" width="166" height="124" rx="10" fill="#111017"/>
    <clipPath id="${scrId}"><rect x="58" y="86" width="154" height="112" rx="5"/></clipPath>
    <g opacity="${has('dead_battery') ? '.6' : '1'}" clip-path="url(#${scrId})">${content}</g>
    ${cracked ? crackSet(scrId, [
      ['M90 94 124 118 114 144 148 164 142 190', 2.3, .95],
      ['M124 118 160 108 190 118', 1.8, .9], ['M114 144 80 156 64 146', 1.8, .9],
      ['M148 164 180 160 204 172', 1.6, .85], ['M124 118 130 148 114 144', 1.2, .7],
      ['M190 118 204 98', 1.4, .8],
    ], [90, 94]) : ''}
    <circle cx="64" cy="222" r="9" fill="#1a1820" stroke="#5c566a" stroke-width="2"/><circle cx="64" cy="222" r="3" fill="#ff8a3c"/>
    <circle cx="190" cy="222" r="9" fill="#1a1820" stroke="#5c566a" stroke-width="2"/><circle cx="190" cy="222" r="3" fill="#5fe3c4"/>
    <circle cx="216" cy="222" r="9" fill="#1a1820" stroke="#5c566a" stroke-width="2"/>
    <path d="M84 222h42M98 214v16" stroke="#8d879d" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    <rect x="82" y="136" width="22" height="28" rx="7" fill="#2b2833"/>
    <!-- lens -->
    <rect x="216" y="98" width="118" height="96" rx="30" fill="#1c1a23" stroke="#4c4759" stroke-width="2"/>
    <g stroke="#6b647c" stroke-width="3" opacity=".55">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<path d="M${232 + i * 9} 106v9M${232 + i * 9} 177v9"/>`).join('')}</g>
    <circle cx="276" cy="146" r="42" fill="#16141c" stroke="#5e5872" stroke-width="4"/>
    <circle cx="276" cy="146" r="33" fill="url(#${glassId})"/>
    <circle cx="276" cy="146" r="22" fill="#0e111f" stroke="#5c6fb8" stroke-opacity=".6" stroke-width="2"/>
    <circle cx="276" cy="146" r="11" fill="#05070f"/>
    <ellipse cx="264" cy="133" rx="8" ry="5" fill="#fff" opacity=".45" transform="rotate(-28 264 133)"/>
    <circle cx="289" cy="159" r="3" fill="#ff8a3c" opacity=".8"/>
    <rect x="322" y="128" width="10" height="36" rx="4" fill="#3c3849"/>
    <!-- strap lug -->
    <path d="M244 66c6-8 16-8 22 0" fill="none" stroke="#2d2a35" stroke-width="6" stroke-linecap="round"/>
    <defs>
      <linearGradient id="${bodyId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4556"/><stop offset=".55" stop-color="#2c2934"/><stop offset="1" stop-color="#18161e"/></linearGradient>
      <linearGradient id="${glassId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c5fc4"/><stop offset=".45" stop-color="#22336e"/><stop offset="1" stop-color="#0c1026"/></linearGradient>
    </defs>`;
}

/* ------------------------------------------------------------------ */
/* Bluetooth speaker                                                   */
/* ------------------------------------------------------------------ */
function speakerArt(has, p) {
  const bodyId = p + 'body', coneId = p + 'cone', patId = p + 'pat';
  return `
    <ellipse cx="180" cy="250" rx="112" ry="11" fill="#06110e" opacity=".45"/>
    <path d="M128 62c0-24 104-24 104 0" fill="none" stroke="#4a4356" stroke-width="11" stroke-linecap="round"/>
    <path d="M134 60c0-16 92-16 92 0" fill="none" stroke="#80758f" stroke-width="3" stroke-linecap="round" opacity=".55"/>
    <rect x="76" y="58" width="208" height="182" rx="38" fill="url(#${bodyId})"/>
    <rect x="77" y="59" width="206" height="180" rx="37" fill="none" stroke="#b1a8c9" stroke-opacity=".35"/>
    <rect x="92" y="72" width="176" height="154" rx="30" fill="url(#${patId})" opacity=".9"/>
    <rect x="140" y="74" width="80" height="16" rx="8" fill="#0b1020" stroke="#3e3a4c"/>
    <circle cx="156" cy="82" r="2.6" fill="#5fe3c4"/><circle cx="166" cy="82" r="2.6" fill="#5fe3c4" opacity=".5"/><circle cx="176" cy="82" r="2.6" fill="#ff8a3c"/><circle cx="186" cy="82" r="2.6" fill="#ffd166" opacity=".5"/><circle cx="196" cy="82" r="2.6" fill="#fff" opacity=".25"/>
    <circle cx="180" cy="170" r="54" fill="#12111a" stroke="#5d5674" stroke-width="5"/>
    <circle cx="180" cy="170" r="42" fill="url(#${coneId})"/>
    <circle cx="180" cy="170" r="31" fill="#191826" stroke="#3e3a52" stroke-width="2"/>
    <circle cx="180" cy="170" r="21" fill="#252339"/>
    <circle cx="180" cy="170" r="12" fill="#ff8a3c"/>
    <circle cx="180" cy="170" r="6" fill="#ffcf8f"/>
    <path d="M92 110c2-20 16-34 36-36" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="5" stroke-linecap="round"/>
    <circle cx="104" cy="214" r="11" fill="#12111a" stroke="#5d5674" stroke-width="3"/><circle cx="256" cy="214" r="11" fill="#12111a" stroke="#5d5674" stroke-width="3"/>
    ${has('dead_speaker') ? `<g fill="none" stroke="#ff8a3c" stroke-width="3" stroke-linecap="round"><path d="M278 148c10 4 16 12 18 22M272 160c6 3 10 8 11 14"/><path d="m276 140 16 28M292 140l-16 28"/></g>` : `<g fill="none" stroke="#ffd166" stroke-width="3" stroke-linecap="round" opacity=".85"><path d="M296 138c10 12 10 34 0 46M308 126c17 20 17 52 0 72"/></g>`}
    ${has('liquid_damage') ? liquidGoo([[112, 236], [246, 236]], 20) : ''}
    <defs>
      <linearGradient id="${bodyId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3e3b61"/><stop offset=".55" stop-color="#26233b"/><stop offset="1" stop-color="#171524"/></linearGradient>
      <radialGradient id="${coneId}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#4a466b"/><stop offset=".6" stop-color="#242138"/><stop offset="1" stop-color="#12111a"/></radialGradient>
      <pattern id="${patId}" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="1.7" fill="#fff" opacity=".22"/></pattern>
    </defs>`;
}

/* ------------------------------------------------------------------ */
/* Smartwatch                                                          */
/* ------------------------------------------------------------------ */
function smartwatchArt(has, p) {
  const caseId = p + 'case', strapId = p + 'strap', faceId = p + 'face', scrId = p + 'scr';
  return `
    <ellipse cx="180" cy="266" rx="56" ry="7" fill="#06110e" opacity=".42"/>
    <rect x="140" y="6" width="80" height="92" rx="24" fill="url(#${strapId})"/>
    <rect x="140" y="184" width="80" height="88" rx="24" fill="url(#${strapId})"/>
    <g fill="#1a1a22" opacity=".55"><circle cx="180" cy="200" r="3.4"/><circle cx="180" cy="218" r="3.4"/><circle cx="180" cy="236" r="3.4"/><circle cx="180" cy="254" r="3.4"/></g>
    <rect x="142" y="68" width="76" height="144" rx="12" fill="#2f2c37"/>
    <rect x="114" y="64" width="132" height="152" rx="40" fill="url(#${caseId})"/>
    <rect x="115" y="65" width="130" height="150" rx="39" fill="none" stroke="#b4acc4" stroke-opacity=".4"/>
    <rect x="126" y="76" width="108" height="128" rx="31" fill="#0b0c11"/>
    <clipPath id="${scrId}"><rect x="132" y="82" width="96" height="116" rx="26"/></clipPath>
    <g opacity="${has('dead_battery') ? '.55' : '1'}" clip-path="url(#${scrId})">
      <rect x="132" y="82" width="96" height="116" fill="url(#${faceId})"/>
      <circle cx="180" cy="140" r="35" fill="none" stroke="#ff7b6e" stroke-width="8" stroke-linecap="round" stroke-dasharray="178 220" transform="rotate(-90 180 140)"/>
      <circle cx="180" cy="140" r="25" fill="none" stroke="#ffd166" stroke-width="7" stroke-linecap="round" stroke-dasharray="120 157" transform="rotate(-90 180 140)"/>
      <circle cx="180" cy="140" r="16" fill="none" stroke="#5fe3c4" stroke-width="6" stroke-linecap="round" stroke-dasharray="78 100" transform="rotate(-90 180 140)"/>
      <text x="180" y="122" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-size="21" font-weight="800" fill="#fff">10:24</text>
      <text x="180" y="168" text-anchor="middle" font-family="Space Mono, monospace" font-size="7.5" font-weight="700" fill="#ffd166">♥ 72 BPM</text>
    </g>
    ${has('cracked_screen') ? crackSet(scrId, [
      ['M204 96 184 124 196 142 168 160 178 188', 2.1, .95],
      ['M184 124 154 116 140 130', 1.6, .9], ['M196 142 216 156', 1.5, .85],
      ['M168 160 146 176', 1.6, .9], ['M184 124 186 152 196 142', 1.1, .7],
    ], [204, 96]) : ''}
    ${has('calibration') ? ghostTaps([[164, 132], [200, 158], [186, 108]]) : ''}
    <rect x="246" y="112" width="11" height="30" rx="5" fill="#ff8a3c"/>
    <rect x="246" y="152" width="8" height="22" rx="4" fill="#8a8399"/>
    ${has('liquid_damage') ? liquidGoo([[150, 212], [212, 210]], 16) : ''}
    <defs>
      <linearGradient id="${caseId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b5567"/><stop offset=".5" stop-color="#2c2933"/><stop offset="1" stop-color="#18161e"/></linearGradient>
      <linearGradient id="${strapId}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff9a62"/><stop offset="1" stop-color="#e0655d"/></linearGradient>
      <linearGradient id="${faceId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c2148"/><stop offset="1" stop-color="#0b0d1c"/></linearGradient>
    </defs>`;
}

const ART = {
  phone: phoneArt, laptop: laptopArt, console: consoleArt, headphones: headphonesArt,
  tablet: tabletArt, camera: cameraArt, speaker: speakerArt, smartwatch: smartwatchArt,
  small_appliance: smallApplianceArt, power_tool: powerToolArt,
  kitchen_appliance: kitchenApplianceArt, major_appliance: majorApplianceArt,
  desktop_pc: desktopPcArt, game_console: gameConsoleArt,
};

/* ------------------------------------------------------------------ */
/* PC & console artwork                                                 */
/* ------------------------------------------------------------------ */
function desktopPcArt(has, p) {
  const scrId = p + 'scr', caseId = p + 'case';
  const psu = has('dead_psu'), gpu = has('dead_gpu'), hot = has('overheating_cpu');
  const os = has('corrupt_os'), board = has('control_board');
  const screen = os ? bootScreen(132, 78, 96, 64, 10, 'BOOT LOOP…')
    : gpu ? `<rect x="130" y="78" width="100" height="64" rx="6" fill="#1a1f2b"/><path d="M130 100h100M130 120h100" stroke="#ff5e5e" stroke-width="2" opacity=".45"/><text x="180" y="118" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="10" font-weight="700" fill="#ff8a8a">NO SIGNAL</text>`
    : `<rect x="130" y="78" width="100" height="64" rx="6" fill="#182234"/><rect x="142" y="90" width="30" height="4" rx="2" fill="#5fe3c4"/><rect x="142" y="100" width="54" height="4" rx="2" fill="#8fd3ff" opacity=".6"/><rect x="142" y="110" width="38" height="4" rx="2" fill="#8fd3ff" opacity=".4"/><rect x="142" y="122" width="20" height="8" rx="2" fill="#ffc55c"/>`;
  return `
    <defs>
      <linearGradient id="${scrId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4356"/><stop offset="1" stop-color="#1e2533"/></linearGradient>
      <linearGradient id="${caseId}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2d3340"/><stop offset="1" stop-color="#1b2029"/></linearGradient>
    </defs>
    <rect x="108" y="56" width="144" height="112" rx="10" fill="url(#${scrId})" stroke="#0f141c" stroke-width="3"/>
    ${screen}
    <rect x="166" y="168" width="28" height="26" rx="4" fill="#1b2029"/>
    <rect x="132" y="194" width="96" height="12" rx="6" fill="#2d3340" stroke="#0f141c" stroke-width="2"/>
    <rect x="272" y="86" width="46" height="132" rx="8" fill="url(#${caseId})" stroke="#0f141c" stroke-width="3"/>
    <rect x="280" y="98" width="30" height="8" rx="3" fill="#111620"/>
    <rect x="280" y="114" width="30" height="8" rx="3" fill="#111620"/>
    <circle cx="295" cy="150" r="12" fill="#111620" stroke="${hot ? '#ff5e5e' : '#3a4356'}" stroke-width="3"/>
    <path d="M295 150l6-6" stroke="#5fe3c4" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="286" cy="196" r="3.5" fill="${psu ? '#ff5e5e' : '#5fe3c4'}"/>
    <circle cx="298" cy="196" r="3.5" fill="#ffc55c"/>
    ${psu ? `<path d="M290 214l9-11-6 2 5-9" fill="none" stroke="#ffd166" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
    ${board ? `<rect x="134" y="90" width="26" height="20" rx="3" fill="#ff7b6e" opacity=".85"/><path d="M139 96h16M139 102h10" stroke="#2a120e" stroke-width="2.5"/>` : ''}
    ${hot ? `<path d="M124 50c4 6 0 10 4 16M166 44c4 6 6 8 4 16M210 48c4 6 2 10 6 16" fill="none" stroke="#ff8a5c" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>` : ''}
  `;
}

function gameConsoleArt(has, p) {
  const bodyId = p + 'body', padId = p + 'pad', scrId = p + 'scr';
  const disc = has('dead_disc_drive'), drift = has('controller_drift');
  const hot = has('overheating_cpu'), os = has('corrupt_os'), fuse = has('burnt_fuse');
  return `
    <defs>
      <linearGradient id="${bodyId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f3542"/><stop offset="1" stop-color="#171b24"/></linearGradient>
      <linearGradient id="${padId}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a4150"/><stop offset="1" stop-color="#222833"/></linearGradient>
      <linearGradient id="${scrId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3350"/><stop offset="1" stop-color="#101425"/></linearGradient>
    </defs>
    <rect x="96" y="74" width="168" height="128" rx="14" fill="url(#${bodyId})" stroke="#0c1018" stroke-width="3"/>
    ${os ? bootScreen(124, 92, 112, 76, 8, 'BOOT LOOP…') : `<rect x="124" y="92" width="112" height="76" rx="8" fill="url(#${scrId})" stroke="#0c1018" stroke-width="2"/>
      <circle cx="180" cy="130" r="22" fill="none" stroke="#5fe3c4" stroke-width="3" opacity=".55"/>
      <path d="M180 116l-7 15h14z" fill="#5fe3c4" opacity=".8"/>
      <rect x="142" y="150" width="34" height="5" rx="2.5" fill="#8fd3ff" opacity=".5"/>`}
    ${disc ? `<rect x="142" y="196" width="76" height="18" rx="4" fill="#0c1018"/><path d="M204 202l10 8M214 202l-10 8" stroke="#ff5e5e" stroke-width="3" stroke-linecap="round"/>` : `<rect x="142" y="196" width="76" height="10" rx="4" fill="#0c1018"/><circle cx="184" cy="201" r="2.5" fill="#5fe3c4"/>`}
    <circle cx="114" cy="188" r="5" fill="${fuse ? '#ff5e5e' : '#ffc55c'}"/>
    <circle cx="246" cy="188" r="5" fill="#8fd3ff"/>
    ${hot ? `<path d="M120 64c4 6 0 10 4 16M180 56c4 6 6 8 4 16M238 64c4 6 2 10 6 16" fill="none" stroke="#ff8a5c" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>` : ''}
    <g transform="translate(${drift ? '206 228' : '236 236'}) rotate(-8)">
      <rect x="-34" y="-14" width="68" height="30" rx="13" fill="url(#${padId})" stroke="#0c1018" stroke-width="2.5"/>
      <circle cx="-20" cy="1" r="7" fill="#141a22" stroke="#5a5365" stroke-width="2"/>
      <circle cx="20" cy="1" r="7" fill="#141a22" stroke="#5a5365" stroke-width="2"/>
      ${drift ? `<path d="M14 -3c6 0 8 4 4 8" fill="none" stroke="#ff5e5e" stroke-width="2.5" stroke-linecap="round"/><circle cx="22" cy="-4" r="3" fill="#ff5e5e"/>` : ''}
      <rect x="-6" y="-1" width="4" height="4" rx="1" fill="${drift ? '#ff5e5e' : '#5fe3c4'}"/>
      <rect x="2" y="-1" width="4" height="4" rx="1" fill="${drift ? '#ff5e5e' : '#5fe3c4'}"/>
    </g>
  `;
}

/* ------------------------------------------------------------------ */
/* Appliance artwork                                                    */
/* ------------------------------------------------------------------ */
function smallApplianceArt(has, p) {
  // A two-slice toaster / small appliance
  const bodyId = p + 'body', slotId = p + 'slot', leverId = p + 'lever';
  const burnt = has('burnt_heating_element') || has('burnt_fuse');
  const cord = has('frayed_cord');
  return `
    <defs>
      <linearGradient id="${bodyId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7e2da"/><stop offset="1" stop-color="#c9c1b0"/></linearGradient>
    </defs>
    <rect x="128" y="80" width="104" height="150" rx="8" fill="url(#${bodyId})" stroke="#8a8378" stroke-width="2.5"/>
    <rect x="144" y="80" width="72" height="22" rx="4" fill="#6b5f52"/>
    <rect x="148" y="96" width="30" height="46" rx="2" fill="#2d2d2d"/>
    <rect x="182" y="96" width="30" height="46" rx="2" fill="#2d2d2d"/>
    <rect x="152" y="150" width="12" height="46" rx="2" fill="#b08d4a"/>
    <path d="M158 148l-4 30" stroke="#8a6d1f" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="138" y="216" width="84" height="14" rx="4" fill="#5a5348"/>
    ${cord ? `<path d="M218 226c4 4 6 10 4 16s-8 6-12 2" fill="none" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/>` : ''}
    ${burnt ? `<rect x="150" y="86" width="16" height="10" rx="2" fill="#ff5e5e" opacity=".9"/>` : ''}
  `;
}
function powerToolArt(has, p) {
  // A cordless drill
  const bodyId = p + 'body', chuckId = p + 'chuck', battId = p + 'batt';
  const burnt = has('burnt_motor') || has('worn_brushes');
  const cord = has('frayed_cord');
  return `
    <defs>
      <linearGradient id="${bodyId}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2d2d2d"/><stop offset="1" stop-color="#1a1a1a"/></linearGradient>
    </defs>
    <rect x="160" y="100" width="40" height="90" rx="6" fill="url(#${bodyId})" stroke="#111" stroke-width="2.5"/>
    <rect x="166" y="106" width="28" height="14" rx="3" fill="#111"/>
    <rect x="150" y="190" width="60" height="26" rx="4" fill="#2d2d2d" stroke="#111" stroke-width="2"/>
    <rect x="162" y="200" width="36" height="6" rx="2" fill="#b08d4a"/>
    <rect x="176" y="184" width="8" height="24" rx="2" fill="#111"/>
    <path d="M180 96 L172 72" stroke="#b08d4a" stroke-width="5" stroke-linecap="round"/>
    <circle cx="176" cy="68" r="7" fill="#2d2d2d" stroke="#111" stroke-width="2"/>
    ${burnt ? `<rect x="172" y="104" width="16" height="12" rx="2" fill="#ff5e5e" opacity=".9"/>` : ''}
    ${cord ? `<path d="M200 212c6 6 8 12 6 18" fill="none" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/>` : ''}
  `;
}
function kitchenApplianceArt(has, p) {
  // A microwave / countertop appliance
  const bodyId = p + 'body', doorId = p + 'door', winId = p + 'win';
  const board = has('control_board') || has('bad_switch');
  const fuse = has('burnt_fuse');
  return `
    <defs>
      <linearGradient id="${bodyId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f5"/><stop offset="1" stop-color="#d7dde3"/></linearGradient>
    </defs>
    <rect x="130" y="72" width="100" height="160" rx="6" fill="url(#${bodyId})" stroke="#5a6572" stroke-width="3"/>
    <rect x="142" y="84" width="76" height="96" rx="4" fill="#2d343a"/>
    <rect x="148" y="90" width="64" height="84" rx="2" fill="#181f26" opacity=".85"/>
    <rect x="172" y="186" width="16" height="8" rx="2" fill="#ffd166"/>
    <rect x="142" y="200" width="76" height="22" rx="4" fill="#5a6572"/>
    <rect x="170" y="204" width="20" height="14" rx="2" fill="#111"/>
    ${board ? `<rect x="156" y="96" width="48" height="20" rx="2" fill="#ff5e5e" opacity=".9"/>` : ''}
    ${fuse ? `<circle cx="188" cy="82" r="6" fill="#ffd166" stroke="#c0392b" stroke-width="2"/>` : ''}
  `;
}
function majorApplianceArt(has, p) {
  // A fridge / washer style major appliance
  const bodyId = p + 'body', doorId = p + 'door', handleId = p + 'handle';
  const motor = has('burnt_motor') || has('seized_gear');
  const valve = has('water_valve') || has('control_board');
  return `
    <defs>
      <linearGradient id="${bodyId}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#252a33"/><stop offset="1" stop-color="#171b21"/></linearGradient>
    </defs>
    <rect x="128" y="64" width="104" height="180" rx="10" fill="url(#${bodyId})" stroke="#0f1216" stroke-width="3"/>
    <rect x="136" y="72" width="88" height="110" rx="6" fill="#1c2026" stroke="#0f1216" stroke-width="2"/>
    <rect x="216" y="120" width="10" height="64" rx="2" fill="#0f1216"/>
    <rect x="146" y="190" width="16" height="10" rx="2" fill="#ffd166"/>
    <rect x="172" y="190" width="16" height="10" rx="2" fill="#ffd166"/>
    <rect x="146" y="218" width="14" height="16" rx="2" fill="#111"/>
    <rect x="180" y="218" width="14" height="16" rx="2" fill="#111"/>
    ${motor ? `<rect x="152" y="78" width="40" height="24" rx="4" fill="#ff5e5e" opacity=".9"/>` : ''}
    ${valve ? `<path d="M218 220c4 4 6 10 4 16" fill="none" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/>` : ''}
  `;
}

/* ------------------------------------------------------------------ */
/* Public: device artwork                                              */
/* ------------------------------------------------------------------ */
export function deviceArt(type, activeFaults = [], opts = {}) {
  const p = nid('d');
  const has = (id) => activeFaults.includes(id);
  const mk = String(opts.model || '').toLowerCase();
  let base;
  if (type === 'small_appliance') base = smallApplianceArt(has, p, mk);
  else if (type === 'kitchen_appliance') base = kitchenApplianceArt(has, p, mk);
  else if (type === 'power_tool') base = powerToolArt(has, p, mk);
  else if (type === 'major_appliance') base = majorApplianceArt(has, p, mk);
  else base = (ART[type] || phoneArt)(has, p, mk);
  const ready = activeFaults.length === 0;
  let badges = '';
  const pts = HOTSPOTS[type] || {};
  const seen = [];
  for (const fid of activeFaults) {
    const pt = pts[fid]; if (!pt) continue;
    const x = clamp(pt[0], 18, 342), y = clamp(pt[1], 18, 262);
    if (seen.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < 24)) continue;
    seen.push([x, y]);
    const tone = FAULTS[fid]?.tone || '#ff8a3c';
    badges += `<g class="hotspot" transform="translate(${x} ${y})">
      <circle class="hotspot-ping" r="12" fill="none" stroke="${tone}" stroke-width="2"/>
      <circle class="hotspot-dot" r="12" fill="${tone}" stroke="#18110c" stroke-width="2.4"/>
      <text x="0" y="5.4" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="16" font-weight="800" fill="#18110c">!</text>
    </g>`;
  }
  return `<svg class="device-svg ${ready ? 'is-ready' : ''}" viewBox="0 0 360 280" role="img" aria-label="${opts.model || DEVICES[type]?.name || 'Device'}">${base}${ready ? readySparkles() : ''}${badges}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Customer characters                                                */
/* ------------------------------------------------------------------ */
/* Full-body customer standing at the counter. Gender & pose change
 * with patience state: waiting / worried / impatient / happy. */
const SKIN = ['#f4ead9', '#e8cfa3', '#d4a874', '#b9875c', '#8d5e3c'];
const HAIR_MALE = ['#3d352c', '#5a4a3e', '#8d6e63', '#5d4037', '#263238'];
const HAIR_FEMALE = ['#d4a373', '#8d6e63', '#4e342e', '#6d4c41', '#263238'];
const CLOTHES = ['#ff8a3c', '#5fe3c4', '#ffd166', '#a9b4ff', '#ff7b6e', '#b5a5ff', '#ffc55c', '#8fd3ff'];
const SEXES = { any: 0, male: 1, female: 2 };

function customerLook(seed) {
  const numeric = Number(seed);
  const base = (Number.isFinite(numeric) && numeric ? numeric : hashStr(String(seed ?? 'x')));
  const r = makeRng(base + 77);
  const pickColor = (arr) => arr[Math.floor(r() * arr.length)];
  return { skin: pickColor(SKINS), hair: pickColor(HAIRS), shirt: pickColor(SHIRTS) };
}

function face(sx, sy, state, gender) {
  let leftEye, rightEye, mouth, brows, blush;
  if (state === 'happy') {
    leftEye = `<path d="M${sx - 11} ${sy - 1}Q${sx - 8} ${sy + 2} ${sx - 5} ${sy - 1}" fill="none" stroke="#1a120c" stroke-width="2.4" stroke-linecap="round"/>`;
    rightEye = `<path d="M${sx + 5} ${sy - 1}Q${sx + 8} ${sy + 2} ${sx + 11} ${sy - 1}" fill="none" stroke="#1a120c" stroke-width="2.4" stroke-linecap="round"/>`;
    mouth = `<path d="M${sx - 9} ${sy + 8}Q${sx} ${sy + 15} ${sx + 9} ${sy + 8}" fill="none" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/>`;
    blush = `<ellipse cx="${sx - 13}" cy="${sy + 4}" rx="6" ry="4" fill="#ff8a3c" opacity=".35"/><ellipse cx="${sx + 13}" cy="${sy + 4}" rx="6" ry="4" fill="#ff8a3c" opacity=".35"/>`;
  } else if (state === 'impatient') {
    leftEye = `<rect x="${sx - 10}" y="${sy - 1}" width="5" height="2" rx="1" fill="#1a120c"/>`;
    rightEye = `<rect x="${sx + 5}" y="${sy - 1}" width="5" height="2" rx="1" fill="#1a120c"/>`;
    mouth = `<path d="M${sx - 6} ${sy + 9}L${sx} ${sy + 5}L${sx + 6} ${sy + 9}" fill="none" stroke="#1a120c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    brows = `<path d="M${sx - 13} ${sy - 9}Q${sx - 8} ${sy - 13} ${sx - 3} ${sy - 9}" fill="none" stroke="#1a120c" stroke-width="2.2" stroke-linecap="round"/><path d="M${sx + 3} ${sy - 9}Q${sx + 8} ${sy - 13} ${sx + 13} ${sy - 9}" fill="none" stroke="#1a120c" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if (state === 'worried') {
    leftEye = `<circle cx="${sx - 8}" cy="${sy}" r="2.6" fill="#1a120c"/>`;
    rightEye = `<circle cx="${sx + 8}" cy="${sy}" r="2.6" fill="#1a120c"/>`;
    mouth = `<path d="M${sx - 7} ${sy + 9}L${sx - 2} ${sy + 12}L${sx + 3} ${sy + 9}" fill="none" stroke="#1a120c" stroke-width="2.6" stroke-linecap="round"/>`;
    brows = `<path d="M${sx - 14} ${sy - 10}Q${sx - 8} ${sy - 6} ${sx - 2} ${sy - 10}" fill="none" stroke="#1a120c" stroke-width="2.2" stroke-linecap="round"/><path d="M${sx + 2} ${sy - 10}Q${sx + 8} ${sy - 6} ${sx + 14} ${sy - 10}" fill="none" stroke="#1a120c" stroke-width="2.2" stroke-linecap="round"/>`;
  } else {
    // waiting: calm neutral
    leftEye = `<circle cx="${sx - 8}" cy="${sy}" r="2.6" fill="#1a120c"/>`;
    rightEye = `<circle cx="${sx + 8}" cy="${sy}" r="2.6" fill="#1a120c"/>`;
    mouth = `<path d="M${sx - 6} ${sy + 8}L${sx} ${sy + 11}L${sx + 6} ${sy + 8}" fill="none" stroke="#1a120c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return `<g transform="translate(${sx - 22} ${sy - 26})">${leftEye}${rightEye}${mouth}${brows}${blush}</g>`;
}

function hair(sx, sy, gender, seed, color) {
  const isMale = gender === 'male' || (gender === 'any' && Math.abs(hashStr(seed + 'g')) % 2 === 0);
  if (isMale) {
    // short hair
    return `<path d="M${sx - 18} ${sy - 24}Q${sx - 6} ${sy - 34} ${sx + 6} ${sy - 24}T${sx + 18} ${sy - 24}L${sx + 18} ${sy - 10}Q${sx + 12} ${sy - 6} ${sx} ${sy - 4}Q${sx - 12} ${sy - 6} ${sx - 18} ${sy - 10}Z" fill="${color}"/><path d="M${sx - 16} ${sy - 20}L${sx - 16} ${sy - 10}M${sx} ${sy - 28}L${sx} ${sy - 12}M${sx + 16} ${sy - 20}L${sx + 16} ${sy - 10}" stroke="${color}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
  }
  // longer hair / ponytail
  return `<path d="M${sx - 20} ${sy - 20}Q${sx - 8} ${sy - 36} ${sx + 4} ${sy - 22}T${sx + 20} ${sy - 20}L${sx + 20} ${sy + 14}Q${sx + 14} ${sy + 20} ${sx} ${sy + 16}Q${sx - 14} ${sy + 20} ${sx - 20} ${sy + 14}Z" fill="${color}"/><path d="M${sx - 16} ${sy - 14}L${sx - 16} ${sy - 4}M${sx} ${sy - 22}L${sx} ${sy - 6}M${sx + 16} ${sy - 14}L${sx + 16} ${sy - 4}" stroke="${color}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
}

export function customerArt(seed, gender = 'any', state = 'waiting', deviceLabel = '') {
  const cx = 110, cy = 150; // center of customer in viewBox
  const look = customerLook(seed);
  const skin = look.skin;
  const clothes = look.shirt;
  const hairColor = look.hair;
  const g = SEXES[gender] || 0;
  const isMale = gender === 'male' || (gender === 'any' && Math.abs(hashStr(seed + 'g')) % 2 === 0);
  const allFixed = state === 'happy';
  const impatient = state === 'impatient';
  const worried = state === 'worried';

  const gradId = `cus-shade-${nid('g')}`;

  return `
    <svg class="customer-svg ${state}" viewBox="0 0 220 300" role="img" aria-label="Customer">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${clothes}"/><stop offset="1" stop-color="${clothes}dd"/></linearGradient>
      </defs>
      <!-- shadow -->
      <ellipse cx="${cx}" cy="262" rx="52" ry="14" fill="#0a0806" opacity=".35"/>
      <!-- legs -->
      <rect x="${cx - 22}" y="188" width="20" height="52" rx="6" fill="#3d3228"/><rect x="${cx + 2}" y="188" width="20" height="52" rx="6" fill="#3d3228"/>
      ${impatient ? `<path d="M${cx - 12} 242Q${cx} 252 ${cx + 12} 242" fill="none" stroke="#1a120c" stroke-width="3" stroke-linecap="round"/><ellipse cx="${cx}" cy="250" rx="10" ry="3" fill="#1a120c" opacity=".6"/>` : ''}
      <!-- shoes -->
      <rect x="${cx - 24}" y="238" width="24" height="12" rx="4" fill="#1a120c"/><rect x="${cx}" y="238" width="24" height="12" rx="4" fill="#1a120c"/>
      <!-- torso -->
      <path d="M${cx - 30} 118L${cx - 16} 188L${cx + 16} 188L${cx + 30} 118Z" fill="url(#${gradId})" stroke="#2e251d" stroke-width="2"/>
      <rect x="${cx - 22}" y="114" width="44" height="10" rx="4" fill="#1a120c"/>
      <!-- collar -->
      <path d="M${cx - 14} 118L${cx} 108L${cx + 14} 118" fill="#fff" opacity=".9"/>
      <!-- arms -->
      ${allFixed ? `
        <!-- happy: hands clasped -->
        <path d="M${cx - 26} 130Q${cx - 10} 142 ${cx} 142T${cx + 26} 130" fill="none" stroke="#1a120c" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M${cx - 8} 138L${cx - 16} 148L${cx - 8} 158" fill="none" stroke="#1a120c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M${cx + 8} 138L${cx + 16} 148L${cx + 8} 158" fill="none" stroke="#1a120c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      ` : worried ? `
        <!-- worried: hand to chin -->
        <path d="M${cx - 30} 132L${cx - 8} 138" fill="none" stroke="${skin}" stroke-width="14" stroke-linecap="round"/>
        <path d="M${cx - 8} 138L${cx - 6} 124Q${cx - 4} 116 ${cx + 6} 116L${cx + 10} 132" fill="none" stroke="${skin}" stroke-width="14" stroke-linecap="round"/>
        <circle cx="${cx - 4}" cy="120" r="8" fill="${skin}"/>
      ` : impatient ? `
        <!-- impatient: arms crossed -->
        <path d="M${cx - 34} 130L${cx + 4} 142M${cx + 34} 130L${cx - 4} 142" fill="none" stroke="${skin}" stroke-width="14" stroke-linecap="round"/>
        <circle cx="${cx - 28}" cy="128" r="7" fill="${skin}"/><circle cx="${cx + 28}" cy="128" r="7" fill="${skin}"/>
      ` : `
        <!-- waiting: holding device / relaxed -->
        <path d="M${cx - 32} 134Q${cx - 20} 150 ${cx - 8} 146M${cx + 32} 134Q${cx + 20} 150 ${cx + 8} 146" fill="none" stroke="${skin}" stroke-width="14" stroke-linecap="round"/>
        <rect x="${cx - 14}" y="138" width="28" height="14" rx="4" fill="#2d2d2d"/>
        <rect x="${cx - 12}" y="142" width="24" height="6" rx="2" fill="#1a120c"/>
      `}
      <!-- neck -->
      <rect x="${cx - 6}" y="100" width="12" height="20" rx="4" fill="${skin}"/>
      <!-- head -->
      <circle cx="${cx}" cy="92" r="26" fill="${skin}"/>
      <circle cx="${cx}" cy="92" r="26" fill="none" stroke="#5d4037" stroke-width="2" opacity=".5"/>
      ${hair(cx, 70, gender, seed, hairColor)}
      ${face(cx, 86, state, gender)}
      <!-- ears -->
      <circle cx="${cx - 28}" cy="92" r="5" fill="${skin}"/><circle cx="${cx + 28}" cy="92" r="5" fill="${skin}"/>
      ${!isMale ? `<path d="M${cx + 24} 96L${cx + 30} 100" fill="none" stroke="#c0392b" stroke-width="2" stroke-linecap="round"/>` : ''}
      <g class="customer-blush" opacity=".5"></g>
    </svg>`;
}

