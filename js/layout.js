// Collectible, cage, enemy, healing-butterfly and bounce-pad placement.
import { WORLD, ISLAND_BY_ID, terrainHeight } from './terrain.js';

export const GEM_COLORS = [0x2fe4ff, 0xff5fcf, 0x35e8ff, 0xffd447, 0x6c9bff, 0xff79d8];
export const LAUNCH_SPEED = 8.0;
export const GRAVITY = WORLD.gravity;

function buildGems() {
  const gems = [];
  const add = (x, z, opts = {}) => {
    let base;
    if (opts.y != null) base = opts.y;
    else if (opts.island) base = ISLAND_BY_ID[opts.island].top;
    else base = Math.max(terrainHeight(x, z), WORLD.waterY - 0.12);
    gems.push({
      id: gems.length,
      x, z,
      y: base + (opts.h ?? 1.28),
      color: GEM_COLORS[gems.length % GEM_COLORS.length],
      group: opts.group || 'misc',
    });
  };

  // 1. Start road — 9 gems gently arcing along the path
  const road = [
    [0, 48.5], [0.9, 45], [1.8, 41.5], [0.8, 38], [-1.2, 34.6], [-2.7, 31.2],
    [-1.4, 27.8], [0.3, 24.4], [2.7, 21.1],
  ];
  for (const [x, z] of road) add(x, z, { group: 'road' });

  // 2. Bounce-pad flight arcs — 4 gems each, following the launch trajectory
  const arcs = [];
  for (const isl of WORLD.islands) {
    const pad = isl.pad;
    const baseY = terrainHeight(pad.x, pad.z);
    const dx = isl.x - pad.x, dz = isl.z - pad.z;
    const d = Math.hypot(dx, dz);
    const T = d / LAUNCH_SPEED;
    const dy = isl.top - (baseY + 0.06);
    const vy = dy / T + 0.5 * GRAVITY * T;
    const vx = dx / T, vz = dz / T;
    arcs.push({ island: isl.id, padX: pad.x, padZ: pad.z, baseY, vx, vy, vz, T, targetX: isl.x, targetZ: isl.z, targetTop: isl.top });
    for (const f of [0.2, 0.42, 0.64, 0.86]) {
      const t = f * T;
      add(pad.x + vx * t, pad.z + vz * t, {
        y: baseY + 0.06 + vy * t - 0.5 * GRAVITY * t * t,
        h: 1.15, group: 'arc-' + isl.id,
      });
    }
  }

  // 3. Floating island tops — 6 + 5 + 6 = 17
  const rings = [
    ['moss', 6, 5.0, 0.45], ['roost', 5, 4.0, 1.1], ['crown', 6, 4.6, 0.25],
  ];
  for (const [id, n, rad, off] of rings) {
    const isl = ISLAND_BY_ID[id];
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2;
      add(isl.x + Math.cos(a) * rad, isl.z + Math.sin(a) * rad, { island: id, h: 1.35, group: 'island-' + id });
    }
  }

  // 4. Castle ramp and courtyard — 10
  const court = [
    [0, -15], [0, -19.6], [0, -24.2], [0, -33.2], [0, -38.6],
    [-8, -39], [-11, -47], [-11, -55], [10, -40], [10.5, -52],
  ];
  for (const [x, z] of court) add(x, z, { group: 'castle' });

  // 5. Riverbanks, ford and south stream — 12
  const river = [
    [29.8, -56], [30.6, -46.5], [35.2, -36], [37.3, -25], [37.0, -14], [36.8, -3],
    [40.3, 8], [44.3, 8], [48.3, 8],
    [37.4, 34], [36.8, 46], [36.2, 58],
  ];
  for (const [x, z] of river) add(x, z, { group: 'river' });

  // 6. East meadow — 10
  const east = [
    [28, 11], [35, 16], [42, 20.5], [50, 23], [56, 28],
    [61, 35], [58, 43], [52, 50], [63, 55], [70, 42],
  ];
  for (const [x, z] of east) add(x, z, { group: 'east' });

  // 7. West windmill hill — 10
  const west = [
    [-8, 5], [-16, 7.2], [-24.5, 10.5], [-32, 12.5], [-39, 19.5],
    [-42.5, 27], [-36, 24], [-53, 32], [-57, 18], [-66, 36],
  ];
  for (const [x, z] of west) add(x, z, { group: 'west' });

  // 8. South meadow — 8
  const south = [
    [-14, 66], [-25, 70], [-34, 61], [-18, 80], [2, 73], [14, 68], [25, 64], [30, 75],
  ];
  for (const [x, z] of south) add(x, z, { group: 'south' });

  // 9. North-west Whisper Woods — 6
  const woods = [
    [-22, -58], [-31, -64], [-40, -58], [-53, -56], [-61, -44], [-41, -34.5],
  ];
  for (const [x, z] of woods) add(x, z, { group: 'woods' });

  // 10. Waterfall pool — 6
  const pool = [
    [30, -63.2], [35, -61.8], [40, -63.0], [26.5, -71.5], [43.6, -70.0], [35, -76.6],
  ];
  for (const [x, z] of pool) add(x, z, { group: 'pool', h: 1.25 });

  return { gems, arcs };
}

const { gems: GEMS, arcs: ARCS } = buildGems();

export const LAYOUT = {
  gems: GEMS,
  arcs: ARCS,
  cages: [
    { id: 'court', name: 'Castle Courtyard', x: -9.0, z: -41.5, y: terrainHeight(-9, -41.5), baby: 'aqua', face: 0.85 },
    { id: 'moss', name: 'Mosslight Isle', x: -25.8, z: -19.8, y: ISLAND_BY_ID.moss.top, baby: 'pink', face: 0.55 },
    { id: 'roost', name: 'Sunny Roost', x: 19.1, z: 2.1, y: ISLAND_BY_ID.roost.top, baby: 'lime', face: -0.5 },
    { id: 'crown', name: 'Crown Cloud', x: 60.3, z: -34.0, y: ISLAND_BY_ID.crown.top, baby: 'gold', face: -0.65 },
    { id: 'woods', name: 'Whisper Woods', x: -46, z: -49, y: terrainHeight(-46, -49), baby: 'coral', face: 0.65 },
  ],
  healing: [
    { x: 4.6, z: 43.6 },
    { x: 42, z: 34 },
    { x: -36, z: 24 },
    { x: 36.2, z: -19.5 },
    { x: 27.8, z: -59.5 },
    { x: 8.2, z: -36.3 },
    { island: 'moss', dx: 2.8, dz: 3.2 },
    { island: 'roost', dx: -2.2, dz: 2.0 },
    { island: 'crown', dx: 2.2, dz: 2.2 },
    { x: -17, z: 75 },
    { x: -37, z: -43.5 },
    { x: 58, z: 60 },
  ].map((b, i) => {
    if (b.island) {
      const isl = ISLAND_BY_ID[b.island];
      return { id: i, x: isl.x + b.dx, z: isl.z + b.dz, baseY: isl.top, island: b.island };
    }
    return { id: i, x: b.x, z: b.z, baseY: Math.max(terrainHeight(b.x, b.z), WORLD.waterY - 0.1) };
  }),
  enemies: [
    { id: 'sheep-1', type: 'sheep', x: 12, z: 42, team: 0 },
    { id: 'sheep-2', type: 'sheep', x: -14, z: 30, team: 0 },
    { id: 'sheep-3', type: 'sheep', x: 56, z: 36, team: 0 },
    { id: 'sheep-4', type: 'sheep', x: -37, z: 30, team: 0 },
    { id: 'sheep-5', type: 'sheep', x: 26, z: 64, team: 0 },
    { id: 'sheep-6', type: 'sheep', x: 30, z: -6, team: 0 },
    { id: 'knight-1', type: 'knight', x: 2.5, z: -11.5, team: 0 },
    { id: 'knight-2', type: 'knight', x: -8, z: 2, team: 1 },
    { id: 'knight-3', type: 'knight', x: 32, z: -44, team: 2 },
    { id: 'knight-4', type: 'knight', x: -43.5, z: -40, team: 0 },
    { id: 'knight-5', type: 'knight', x: 64, z: 44, team: 1 },
    { id: 'knight-6', type: 'knight', x: 34, z: 12, team: 2 },
  ].map((e) => ({ ...e, y: terrainHeight(e.x, e.z) })),
  windmill: { x: -47, z: 8 },
  start: { x: WORLD.start.x, z: WORLD.start.z },
};

if (GEMS.length !== 100) {
  console.warn('Ember gem count is not 100:', GEMS.length);
}
