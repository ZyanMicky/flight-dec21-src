// Solstice Skyline — aircraft, modes, routes and palette, all real selectable content.
export const COURSE_LENGTH = 26000;
export const WORLD_WIDTH = 5200;
export const PLANES = [
  { id:'kestrel', name:'Kestrel K-6', role:'Balanced seaplane', body:'#ffffff', accent:'#ff6b35', wing:'#ffd23f', cruise:118, climb:26, turn:1.0, fuel:100, hull:100 },
  { id:'albatross', name:'Albatross A-9', role:'Long-range cargo', body:'#fff7e6', accent:'#0e7c86', wing:'#ff9f1c', cruise:104, climb:20, turn:0.82, fuel:140, hull:120 },
  { id:'dart', name:'Dart D-3', role:'Fast ring racer', body:'#ffffff', accent:'#d90429', wing:'#2ec4b6', cruise:142, climb:34, turn:1.22, fuel:78, hull:82 },
  { id:'pelican', name:'Pelican P-12', role:'Rescue workhorse', body:'#fefae0', accent:'#4361ee', wing:'#ff8500', cruise:98, climb:22, turn:0.9, fuel:125, hull:135 },
  { id:'condor', name:'Condor C-7', role:'Storm glider', body:'#ffffff', accent:'#7209b7', wing:'#ffd60a', cruise:126, climb:30, turn:1.08, fuel:95, hull:105 },
  { id:'tern', name:'Tern T-2', role:'Nimble trainer', body:'#ffffff', accent:'#06d6a0', wing:'#ef476f', cruise:108, climb:28, turn:1.3, fuel:88, hull:90 },
];
export const MODES = [
  { id:'rings', name:'Golden Ring Run', goal:'Thread 12 golden rings', target:12, verb:'Fly through the glowing ring' },
  { id:'cargo', name:'Cargo Drop', goal:'Drop 6 crates on target rafts', target:6, verb:'Press SPACE over the red target raft' },
  { id:'rescue', name:'Rescue Beacons', goal:'Sweep 8 rescue beacons low', target:8, verb:'Fly low through the beacon light' },
  { id:'storm', name:'Storm Slalom', goal:'Slalom 10 storm gates, keep hull', target:10, verb:'Thread gates between storm cells' },
];
export const ROUTES = [
  'Coral Gate','Volcano Shoulder','Lighthouse Turn','Harbour Approach','Palm Atoll','City Flypast',
  'Reef Channel','Sunset Strait','Turtle Bay','Cliff Runway','Lagoon Circuit','Solstice Final',
];
export const PALETTE = {
  skyTop:'#2ea8e0', skyMid:'#7fd4f2', skyLow:'#d8f6ff', sun:'#fff3b0',
  seaDeep:'#087ea4', sea:'#0aa6c2', seaLight:'#3fd0d8', foam:'#eaffff',
  sand:'#ffe6a7', grass:'#58c472', grassDark:'#2e9e57', rock:'#8d6e63',
  ink:'#07304a', panel:'rgba(4,47,74,0.82)', gold:'#ffb703', coral:'#ff6b35',
};
export const CONTROLS = [
  'A / D or mouse — bank and turn','W / S — climb and descend','SHIFT / CTRL — throttle up / down',
  'SPACE — drop cargo / flare','C — chase / cockpit camera','P pause · M mute · R restart',
];
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function wrapZ(z) { return ((z % COURSE_LENGTH) + COURSE_LENGTH) % COURSE_LENGTH; }
export function aheadZ(from, to) { return wrapZ(to - from); }
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
