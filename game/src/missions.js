// Mission rules: which objective is next, when it counts, and what it pays.
import { aheadZ } from './config.js';

export function objectiveList(world, mode) {
  if (mode.id === 'rings') return world.rings;
  if (mode.id === 'cargo') return world.rafts;
  if (mode.id === 'rescue') return world.beacons;
  return world.gates;
}
export function nextObjective(world, mode, state) {
  const list = objectiveList(world, mode).filter((o) => !o.done);
  if (!list.length) return null;
  list.sort((a, b) => aheadZ(state.z, a.z) - aheadZ(state.z, b.z));
  return list[0];
}
export function objectiveLabel(mode, obj, state) {
  if (!obj) return 'All objectives complete — land on runway 09';
  const dist = Math.round(aheadZ(state.z, obj.z));
  if (mode.id === 'rings') return obj.name + ' ring · ' + dist + ' m';
  if (mode.id === 'cargo') return 'Cargo raft · ' + dist + ' m';
  if (mode.id === 'rescue') return 'Rescue beacon · ' + dist + ' m';
  return 'Storm gate · ' + dist + ' m';
}
export function checkFlyThrough(state, obj, mode) {
  const dz = aheadZ(state.z, obj.z);
  const crossed = dz > 24000 || dz < 60; // just passed the plane of the objective
  if (!crossed) return false;
  const dx = Math.abs(state.x - obj.x);
  if (mode.id === 'rescue') return dx < 260 && state.y < 300;
  return dx < (obj.r || 150) && Math.abs(state.y - obj.y) < (obj.r || 150);
}
export function pointsFor(kind, combo, centred) {
  const base = { ring: 500, cargo: 800, rescue: 650, gate: 700, landing: 1000 }[kind] || 300;
  return Math.round(base * Math.max(1, combo) * (centred ? 1.5 : 1));
}
export function gradeFor(score, objectives, target) {
  if (objectives >= target && score >= 9000) return 'S — Skyline Ace';
  if (objectives >= target) return 'A — Archipelago Pilot';
  if (objectives >= target * 0.6) return 'B — Harbour Hand';
  if (objectives >= target * 0.3) return 'C — Lagoon Learner';
  return 'D — Keep practising over the reef';
}
