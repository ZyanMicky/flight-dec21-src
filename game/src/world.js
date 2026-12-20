// Deterministic archipelago: islands, volcano, harbour city, lighthouse, runway, rings, rafts, storms.
import { COURSE_LENGTH, ROUTES, seeded } from './config.js';

export function buildWorld() {
  const rnd = seeded(20261221);
  const islands = [];
  const kinds = ['palm','reef','palm','village','reef','palm','cliff','village','palm','reef','cliff','palm'];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    islands.push({
      x: side * (650 + rnd() * 1900), z: (i / 46) * COURSE_LENGTH + rnd() * 320,
      r: 340 + rnd() * 620, h: 26 + rnd() * 90, kind: kinds[i % kinds.length], seed: Math.floor(rnd() * 9999),
    });
  }
  // Hero landmarks placed so the opening frame reads instantly: volcano left, city right, runway ahead.
  islands.push({ x:-1650, z:5200, r:980, h:430, kind:'volcano', seed:71 });
  islands.push({ x:1750, z:6100, r:900, h:70, kind:'city', seed:72 });
  islands.push({ x:1250, z:2600, r:760, h:46, kind:'runway', seed:73 });
  islands.push({ x:-1250, z:3300, r:520, h:60, kind:'lighthouse', seed:74 });
  islands.push({ x:0, z:1500, r:620, h:34, kind:'palm', seed:75 });
  islands.push({ x:-900, z:11200, r:860, h:300, kind:'volcano', seed:76 });
  islands.push({ x:1500, z:16800, r:820, h:64, kind:'city', seed:77 });
  islands.push({ x:-1350, z:21400, r:780, h:48, kind:'runway', seed:78 });

  const rings = ROUTES.map((name, i) => ({
    name, x: Math.sin(i * 1.7) * 950, y: 300 + (i % 4) * 95, z: 1900 + i * 1980, r: 150, done:false,
  }));
  const rafts = Array.from({ length: 8 }, (_, i) => ({
    x: Math.cos(i * 2.1) * 1050, z: 3400 + i * 2900, done:false,
  }));
  const beacons = Array.from({ length: 10 }, (_, i) => ({
    x: Math.sin(i * 2.6 + 1) * 1200, y: 150, z: 2600 + i * 2450, done:false,
  }));
  const storms = Array.from({ length: 12 }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (520 + (i % 3) * 260), y: 430, z: 5200 + i * 1750, r: 430, seed: 100 + i,
  }));
  const gates = Array.from({ length: 10 }, (_, i) => ({
    x: Math.sin(i * 1.9) * 420, y: 360 + (i % 3) * 80, z: 6100 + i * 1750, r: 165, done:false,
  }));
  const clouds = Array.from({ length: 90 }, (_, i) => ({
    x: (rnd() - 0.5) * 6200, y: 620 + rnd() * 520, z: rnd() * COURSE_LENGTH, s: 0.7 + rnd() * 1.5, seed: i,
  }));
  const boats = Array.from({ length: 26 }, (_, i) => ({
    x: (rnd() - 0.5) * 4200, z: rnd() * COURSE_LENGTH, hue: ['#ff6b35','#ffd23f','#ffffff','#ef476f'][i % 4], seed: i,
  }));
  const birds = Array.from({ length: 34 }, (_, i) => ({
    x: (rnd() - 0.5) * 3600, y: 260 + rnd() * 420, z: rnd() * COURSE_LENGTH, phase: rnd() * 6.28,
  }));
  return { islands, rings, rafts, beacons, storms, gates, clouds, boats, birds };
}
export function islandHeightAt(world, x, z) {
  let best = 0;
  for (const isl of world.islands) {
    let dz = Math.abs(((isl.z - z) % COURSE_LENGTH + COURSE_LENGTH * 1.5) % COURSE_LENGTH - COURSE_LENGTH / 2);
    const dx = isl.x - x;
    const d = Math.hypot(dx, dz);
    if (d < isl.r) best = Math.max(best, isl.h * (1 - d / isl.r));
  }
  return best;
}
export function nearestRunway(world, x, z) {
  let best = null;
  for (const isl of world.islands) {
    if (isl.kind !== 'runway') continue;
    const dz = ((isl.z - z) % COURSE_LENGTH + COURSE_LENGTH) % COURSE_LENGTH;
    const d = Math.hypot(isl.x - x, dz);
    if (!best || d < best.d) best = { island: isl, d, dz };
  }
  return best;
}
