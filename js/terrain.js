// Shared level layout and analytic terrain for Ember the Dragon.
// Everything is deterministic so collisions, placement and meshes always agree.

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const gauss = (x, z, cx, cz, rx, rz) => {
  const dx = (x - cx) / rx, dz = (z - cz) / rz;
  return Math.exp(-(dx * dx + dz * dz));
};

export const WORLD = {
  limit: 94,
  waterY: 0.38,
  gravity: 26,
  start: { x: 0, z: 52 },
  castle: { x: 0, z: -45, top: 5.9, rx: 26, rz: 22, front: -30, back: -62, halfW: 14.5 },
  pool: { x: 35, z: -70, r: 8.6 },
  waterfall: { x: 35, z: -81.2, top: 14.5, width: 5.8 },
  islands: [
    { id: 'moss', name: 'Mosslight Isle', x: -24, z: -18, r: 8.2, top: 16.6, pad: { x: -21.5, z: -6.5 } },
    { id: 'roost', name: 'Sunny Roost', x: 17, z: 4, r: 6.7, top: 11.8, pad: { x: 15.5, z: 16.5 } },
    { id: 'crown', name: 'Crown Cloud', x: 62, z: -32, r: 7.2, top: 17.2, pad: { x: 59, z: -19.5 } },
  ],
};

// The river runs from the waterfall pool down the east side of the valley.
export const RIVER = [
  [35, -70], [36.5, -60], [39.5, -48], [43, -34], [44.5, -18],
  [45, -2], [48.5, 14], [47, 30], [42, 45], [43, 60], [47, 76], [50, 94],
];

export const PATHS = [
  // Main road: start meadow -> castle gate
  [[0, 66], [0, 58], [2, 46], [-3, 36], [0, 26], [4, 16], [1, 8], [-2, -2], [3, -11], [0, -18], [0, -24], [0, -31]],
  // East meadow and river ford
  [[1, 8], [11, 12], [21, 10], [31, 8], [39, 8], [47, 8], [55, 12], [62, 22], [64, 36]],
  // West meadow, windmill hill and southern loop
  [[-2, -2], [-11, 4], [-22, 8], [-31, 10], [-39, 16], [-43, 27], [-38, 38], [-49, 47], [-40, 60]],
  // Castle-side trail to the pool
  [[10, -18], [19, -23], [26, -32], [31, -42], [35, -53], [36, -60]],
  // Southern river loop
  [[-38, 39], [-25, 47], [-9, 53], [4, 57], [20, 58], [33, 55], [41, 48]],
];

export function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1];
    const bx = pts[i + 1][0], bz = pts[i + 1][1];
    const dx = bx - ax, dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    let t = ((x - ax) * dx + (z - az) * dz) / len2;
    t = clamp(t, 0, 1);
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) best = d;
  }
  return best;
}

export function riverDist(x, z) {
  return distToPolyline(x, z, RIVER);
}

export function pathDist(x, z) {
  let best = Infinity;
  for (const p of PATHS) best = Math.min(best, distToPolyline(x, z, p));
  return best;
}

export function castleEllipse(x, z) {
  return Math.hypot((x - WORLD.castle.x) / WORLD.castle.rx, (z - WORLD.castle.z) / WORLD.castle.rz);
}

export function terrainHeight(x, z) {
  let h = 1.15
    + 1.25 * Math.sin(x * 0.047 + 0.8) * Math.cos(z * 0.042 - 0.3)
    + 0.65 * Math.sin((x + z) * 0.068 + 1.2)
    + 0.30 * Math.cos(x * 0.13 - z * 0.11)
    + 0.15 * Math.sin(x * 0.27) * Math.sin(z * 0.23);

  // Rolling region-defining hills
  h += 3.35 * gauss(x, z, 0, 55, 15, 14);       // Sunmeadow start hill
  h += 4.7 * gauss(x, z, -45, 15, 18, 17);     // Windmill hill (west)
  h += 3.5 * gauss(x, z, 54, 48, 16, 17);       // Clover rise (east)
  h += 2.8 * gauss(x, z, -46, -47, 20, 17);     // Whisper woods (north-west)
  h += 2.1 * gauss(x, z, 55, -20, 13, 22);      // Waterfall-side bluff
  h -= 1.15 * gauss(x, z, 12, 24, 25, 22);      // Open central green

  // Keep land comfortably above the valley water line before carving
  h = Math.max(h, 0.72 + 0.10 * Math.sin(x * 0.11) * Math.cos(z * 0.13));

  // Flat castle plateau with a soft grassy skirt
  const e = castleEllipse(x, z);
  const plateau = 1 - smoothstep(0.78, 1.34, e);
  const plateauH = WORLD.castle.top + 0.025 * Math.sin(x * 0.3) * Math.cos(z * 0.27);
  h = lerp(h, plateauH, plateau);

  // Carve the river and waterfall pool
  const rd = riverDist(x, z);
  const poolD = Math.hypot(x - WORLD.pool.x, z - WORLD.pool.z);
  const carveRiver = 1 - smoothstep(3.7, 9.6, rd);
  const carvePool = 1 - smoothstep(6.2, 11.8, poolD);
  const carve = clamp(Math.max(carveRiver, carvePool) * 1.2, 0, 1);
  h = lerp(h, -0.22, carve);

  // A steep, scenic mountain rim encloses the playable valley
  const rim = Math.max(Math.abs(x), Math.abs(z));
  const rs = smoothstep(95, 116, rim);
  h += rs * rs * 17;

  // Gentle far mountain shoulders for a fuller horizon
  const far = smoothstep(105, 160, Math.max(Math.abs(x), Math.abs(z)));
  h += far * (5 + 4.5 * Math.sin(x * 0.055 + z * 0.035) * Math.cos(z * 0.047 - 1.0));
  return h;
}

// Water height is flat across the valley; the carved river bed is always below it.
export function groundY(x, z) {
  return terrainHeight(x, z);
}

export const ISLAND_BY_ID = Object.fromEntries(WORLD.islands.map((i) => [i.id, i]));
