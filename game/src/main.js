// Solstice Skyline — Archipelago Air Rescue. Chase/cockpit flight over a bright island chain:
// thread golden rings, drop cargo on rafts, sweep rescue beacons, slalom storm gates, land on runway 09.
import { MODES, PLANES, clamp, aheadZ } from './config.js';
import { buildWorld, islandHeightAt, nearestRunway } from './world.js';
import { drawAircraft, drawCockpitFrame } from './aircraft.js';
import { drawBeacon, drawBird, drawBoat, drawCloud, drawIsland, drawRaft, drawRing, drawSea, drawSky, drawStorm, project } from './render.js';
import { drawCoverChecklist, drawEndCard, drawHud, drawTitle, drawToast } from './hud.js';
import { checkFlyThrough, gradeFor, nextObjective, objectiveLabel, pointsFor } from './missions.js';
import { FlightAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot') || '';
const audio = new FlightAudio();
let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize); resize();

let world = buildWorld();
let planeIdx = 0, modeIdx = 0;
let state;
function freshState() {
  const plane = PLANES[planeIdx];
  return {
    phase: shot ? 'flying' : 'title', // title | flying | paused | ended
    x: 0, y: 420, z: 200, heading: 18, speed: plane.cruise, throttle: 0.62,
    bank: 0, pitch: 0, vy: 0, fuel: plane.fuel, hull: plane.hull, cargo: 6,
    score: 0, combo: 0, bestCombo: 0, objectivesDone: 0,
    ringsHit: 0, cargoHit: 0, rescues: 0, landings: 0,
    camera: 'chase', stall: false, targetLabel: '', endReason: '',
    toast: '', toastSub: '', toastT: 0, time: 0, shake: 0, landed: false, warnT: 0,
  };
}
state = freshState();
const keys = new Set();
let mouseX = 0.5, mouseY = 0.5, mouseActive = false;
const particles = [], crates = [], flares = [];

function toast(text, sub = '') { state.toast = text; state.toastSub = sub; state.toastT = 2.6; statusEl.textContent = text + ' ' + sub; }
function reset(keepPhase) {
  world = buildWorld();
  const phase = keepPhase || 'flying';
  state = freshState(); state.phase = phase;
  particles.length = 0; crates.length = 0; flares.length = 0;
}
function startFlight() {
  audio.ensure();
  if (state.phase === 'title' || state.phase === 'ended') { reset('flying'); toast(MODES[modeIdx].name.toUpperCase(), MODES[modeIdx].goal); }
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  audio.ensure();
  if (k === 'enter') startFlight();
  if (k === 'r') { reset('flying'); toast('NEW SORTIE', MODES[modeIdx].goal); }
  if (k === 'p' && (state.phase === 'flying' || state.phase === 'paused'))
    state.phase = state.phase === 'flying' ? 'paused' : 'flying';
  if (k === 'm') toast(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON');
  if (k === 'c') { state.camera = state.camera === 'chase' ? 'cockpit' : 'chase'; toast(state.camera.toUpperCase() + ' CAMERA'); }
  if (k === 'q') { planeIdx = (planeIdx + PLANES.length - 1) % PLANES.length; if (state.phase !== 'flying') reset(state.phase); toast(PLANES[planeIdx].name, PLANES[planeIdx].role); }
  if (k === 'e') { planeIdx = (planeIdx + 1) % PLANES.length; if (state.phase !== 'flying') reset(state.phase); toast(PLANES[planeIdx].name, PLANES[planeIdx].role); }
  if (['1', '2', '3', '4'].includes(k)) {
    modeIdx = Number(k) - 1;
    if (state.phase !== 'flying') reset(state.phase);
    toast(MODES[modeIdx].name.toUpperCase(), MODES[modeIdx].goal);
  }
  if (k === ' ' && state.phase === 'flying') dropCargoOrFlare();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointermove', (e) => { mouseX = e.clientX / W; mouseY = e.clientY / H; mouseActive = true; });
canvas.addEventListener('pointerdown', () => { audio.ensure(); if (state.phase !== 'flying') startFlight(); else dropCargoOrFlare(); });

function dropCargoOrFlare() {
  if (MODES[modeIdx].id === 'cargo' && state.cargo > 0) {
    state.cargo--;
    crates.push({ x: state.x, y: state.y - 30, z: state.z + 120, vy: 0, vz: state.speed * 1.35, done: false });
    toast('CARGO AWAY', state.cargo + ' crates left — lead the raft!');
  } else {
    flares.push({ x: state.x, y: state.y, z: state.z + 200, t: 0 });
    toast('FLARE AWAY', 'Rescue crews see you');
  }
}
function completeObjective(kind, centred) {
  state.combo++; state.bestCombo = Math.max(state.bestCombo, state.combo);
  const pts = pointsFor(kind, state.combo, centred);
  state.score += pts; state.objectivesDone++;
  if (kind === 'ring') { state.ringsHit++; audio.ring(state.combo); }
  if (kind === 'cargo') { state.cargoHit++; audio.cargo(); }
  if (kind === 'rescue') { state.rescues++; audio.rescue(); }
  if (kind === 'gate') audio.ring(state.combo);
  const mode = MODES[modeIdx];
  toast((centred ? '★ CENTRED! +' : '+') + pts.toLocaleString('en-US'),
    state.objectivesDone + ' / ' + mode.target + ' — ' + mode.goal);
  burst(state.x, state.y, state.z + 500, '#ffd23f', 26);
  if (state.objectivesDone >= mode.target) endSortie(true, gradeFor(state.score, state.objectivesDone, mode.target));
}
function burst(x, y, z, color, n) {
  for (let i = 0; i < n; i++)
    particles.push({ x, y, z, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, vz: Math.random() * 120, t: 0, color });
}
function endSortie(won, reason) {
  if (state.phase === 'ended') return;
  state.phase = 'ended'; state.endReason = reason;
  if (won) audio.fanfare(); else audio.crash();
}
function damage(amount, why) {
  state.hull -= amount; state.shake = Math.min(1, state.shake + 0.55); state.combo = 0;
  toast('⚠ ' + why, 'Hull ' + Math.max(0, Math.round(state.hull)) + '% — land on runway 09 to repair');
  audio.warn();
  if (state.hull <= 0) endSortie(false, 'Hull gone — the lagoon claims another seaplane');
}

function step(dt) {
  const plane = PLANES[planeIdx], mode = MODES[modeIdx];
  state.time += dt;
  if (state.toastT > 0) state.toastT -= dt;
  state.shake = Math.max(0, state.shake - dt * 1.8);
  const flying = state.phase === 'flying';
  const demo = state.phase === 'title';
  if (!flying && !demo) { audio.setEngine(0, 0, false); return; }

  // --- controls: keyboard first, mouse steers when moved, demo autopilot on title ---
  let bankIn = 0, pitchIn = 0;
  if (flying) {
    if (keys.has('a') || keys.has('arrowleft')) bankIn -= 1;
    if (keys.has('d') || keys.has('arrowright')) bankIn += 1;
    if (keys.has('w') || keys.has('arrowup')) pitchIn += 1;
    if (keys.has('s') || keys.has('arrowdown')) pitchIn -= 1;
    if (mouseActive && bankIn === 0 && pitchIn === 0) {
      bankIn = clamp((mouseX - 0.5) * 2.4, -1, 1);
      pitchIn = clamp((0.5 - mouseY) * 2.2, -1, 1);
    }
    if (keys.has('shift')) state.throttle = clamp(state.throttle + dt * 0.55, 0, 1);
    if (keys.has('control')) state.throttle = clamp(state.throttle - dt * 0.55, 0, 1);
  } else {
    const target = nextObjective(world, mode, state);
    if (target) {
      bankIn = clamp((target.x - state.x) / 700, -0.7, 0.7);
      pitchIn = clamp(((target.y || 380) - state.y) / 260, -0.6, 0.6);
    }
    state.throttle = 0.62;
  }
  state.bank += (bankIn - state.bank) * Math.min(1, dt * 4.2);
  state.pitch += (pitchIn - state.pitch) * Math.min(1, dt * 3.6);

  // --- flight model: throttle vs drag, lift, stall, turn discipline ---
  const targetSpeed = 42 + state.throttle * (plane.cruise * 1.45 - 42) - state.pitch * 16;
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 0.55);
  state.stall = state.speed < 58 && state.y > 90;
  const climb = state.pitch * plane.climb * (state.speed / plane.cruise) - (state.stall ? 30 : 0) - Math.abs(state.bank) * 5;
  state.vy += (climb - state.vy) * Math.min(1, dt * 2.4);
  state.y = clamp(state.y + state.vy * dt, 24, 1350);
  state.x = clamp(state.x + state.bank * state.speed * 2.5 * plane.turn * dt, -2400, 2400);
  state.z = (state.z + state.speed * 11.5 * dt) % 26000;
  state.heading = (18 + state.bank * 38 + 360) % 360;
  if (flying) {
    state.fuel -= dt * (0.55 + state.throttle * 1.5);
    if (state.fuel <= 0) { state.fuel = 0; state.throttle = Math.max(0, state.throttle - dt * 0.3); }
    if (state.fuel < 20 && state.time - state.warnT > 6) { state.warnT = state.time; toast('⚠ LOW FUEL', 'Land on runway 09 to refuel'); audio.warn(); }
  }
  audio.setEngine(state.throttle, state.speed, flying || demo);

  // --- terrain / water / storm consequences ---
  const ground = islandHeightAt(world, state.x, state.z);
  const runway = nearestRunway(world, state.x, state.z);
  const overRunway = runway && Math.abs(runway.island.x - state.x) < 300 && runway.dz < 500;
  if (flying && state.y < ground + 46 && !overRunway) {
    state.y = ground + 46;
    if (state.vy < -12 || state.speed > 130) damage(16, 'TERRAIN STRIKE');
    state.vy = Math.abs(state.vy) * 0.4;
  }
  if (flying && state.y <= 30 && !overRunway) {
    if (state.speed > 118) damage(20, 'HARD WATER IMPACT');
    else if (!state.landed) { state.landed = true; toast('ON THE WATER', 'Seaplane floats — throttle up to take off'); }
    state.speed = Math.max(38, state.speed - dt * 26);
  } else if (state.y > 90) state.landed = false;
  if (flying && overRunway && state.y < 95) {
    if (state.speed < 112 && state.vy > -20) {
      if (!state.landed) {
        state.landed = true; state.landings++;
        state.fuel = plane.fuel; state.hull = Math.min(plane.hull, state.hull + 55); state.cargo = 6;
        const pts = pointsFor('landing', 1, state.speed < 88);
        state.score += pts;
        toast('✓ LANDED RUNWAY 09 +' + pts, 'Refuelled, repaired, cargo restocked');
        audio.rescue();
      }
    } else if (!state.landed) damage(14, 'TOO FAST FOR RUNWAY 09');
  }
  if (flying) {
    for (const storm of world.storms) {
      const dz = aheadZ(state.z, storm.z);
      if ((dz < 260 || dz > 25740) && Math.abs(state.x - storm.x) < storm.r * 0.8 && Math.abs(state.y - storm.y) < 300) {
        state.shake = Math.min(1, state.shake + dt * 2.4);
        state.x += Math.sin(state.time * 13) * 130 * dt;
        state.hull -= dt * 2.2;
        if (state.hull <= 0) endSortie(false, 'Storm tore the airframe apart');
      }
    }
  }

  // --- objectives ---
  const target = nextObjective(world, mode, state);
  state.targetLabel = objectiveLabel(mode, target, state);
  if (runway && runway.dz < 2600 && state.y < 300 && Math.abs(runway.island.x - state.x) < 700)
    state.targetLabel = 'Runway 09 final · ' + Math.round(runway.dz) + ' m';
  if (flying && target && mode.id !== 'cargo') {
    if (checkFlyThrough(state, target, mode)) {
      target.done = true;
      const centred = Math.abs(state.x - target.x) < 60 && Math.abs(state.y - (target.y || 150)) < 60;
      completeObjective(mode.id === 'rings' ? 'ring' : mode.id === 'rescue' ? 'rescue' : 'gate', centred);
    } else {
      const dz = aheadZ(state.z, target.z);
      if (dz > 24800 && dz < 25600 && state.combo > 0 && !target.missedFlag) {
        target.missedFlag = true; state.combo = 0;
        toast('MISSED — combo lost', 'It stays on the route: lap the archipelago or take the next one');
      }
    }
  }
  // cargo crates fall with forward momentum; splash scoring on the raft
  for (const crate of crates) {
    if (crate.done) continue;
    crate.vy -= 300 * dt; crate.y += crate.vy * dt;
    crate.z = (crate.z + crate.vz * dt) % 26000; crate.vz *= (1 - dt * 0.95); // parachute drag
    if (crate.y <= 8) {
      crate.done = true;
      const raft = world.rafts.filter((r) => !r.done)
        .sort((a, b) => Math.hypot(a.x - crate.x, aheadZ(crate.z, a.z)) - Math.hypot(b.x - crate.x, aheadZ(crate.z, b.z)))[0];
      const dz = raft ? Math.min(aheadZ(crate.z, raft.z), aheadZ(raft.z, crate.z)) : 9999;
      if (flying && raft && Math.abs(raft.x - crate.x) < 310 && dz < 430) {
        raft.done = true;
        completeObjective('cargo', Math.abs(raft.x - crate.x) < 90 && dz < 140);
      } else if (flying) { toast('SPLASH — crate missed the raft', 'Drop earlier: crates carry your speed'); state.combo = 0; burst(crate.x, 30, crate.z, '#eaffff', 18); }
    }
  }
  for (const p of particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  for (let i = particles.length - 1; i >= 0; i--) if (particles[i].t > 1.1) particles.splice(i, 1);
  for (const f of flares) { f.t += dt; f.y -= 60 * dt; }
  for (let i = flares.length - 1; i >= 0; i--) if (flares[i].t > 2.4) flares.splice(i, 1);
  // wingtip vapour at speed
  if (state.speed > 118 && Math.random() < 0.7)
    particles.push({ x: state.x + (Math.random() < 0.5 ? -190 : 190), y: state.y - 6, z: state.z + 60, vx: 0, vy: -14, vz: -160, t: 0, color: 'rgba(255,255,255,0.8)' });
}

function draw() {
  const plane = PLANES[planeIdx], mode = MODES[modeIdx];
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake * 16, (Math.random() - 0.5) * state.shake * 12);
  const stormNear = world.storms.some((s) => { const dz = aheadZ(state.z, s.z); return dz < 3200 && Math.abs(s.x - state.x) < 1100; });
  drawSky(ctx, W, H, state.time, stormNear ? 0.8 : 0);
  // distant island silhouettes on the horizon
  ctx.fillStyle = 'rgba(46,140,160,0.45)';
  for (let i = 0; i < 7; i++) {
    const x = ((i * 331 - state.x * 0.08) % (W + 420) + W + 420) % (W + 420) - 210;
    ctx.beginPath(); ctx.ellipse(x, H * 0.52, 190, 34 + (i % 3) * 16, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
  drawSea(ctx, W, H, state, state.time);
  // painter's order, far to near
  const drawables = [];
  for (const isl of world.islands) drawables.push({ dz: aheadZ(state.z, isl.z), fn: () => drawIsland(ctx, state, isl, W, H, state.time) });
  for (const b of world.boats) drawables.push({ dz: aheadZ(state.z, b.z), fn: () => drawBoat(ctx, state, b, W, H, state.time) });
  for (const r of world.rafts) drawables.push({ dz: aheadZ(state.z, r.z), fn: () => drawRaft(ctx, state, r, W, H, state.time, mode.id === 'cargo' && nextObjective(world, mode, state) === r) });
  for (const b of world.beacons) drawables.push({ dz: aheadZ(state.z, b.z), fn: () => drawBeacon(ctx, state, b, W, H, state.time, mode.id === 'rescue' && nextObjective(world, mode, state) === b) });
  const target = nextObjective(world, mode, state);
  for (const r of world.rings) drawables.push({ dz: aheadZ(state.z, r.z), fn: () => drawRing(ctx, state, r, W, H, state.time, mode.id === 'rings' && target === r, r.name.toUpperCase() + ' RING') });
  for (const g of world.gates) drawables.push({ dz: aheadZ(state.z, g.z), fn: () => drawRing(ctx, state, g, W, H, state.time, mode.id === 'storm' && target === g, 'STORM GATE') });
  for (const s of world.storms) drawables.push({ dz: aheadZ(state.z, s.z), fn: () => drawStorm(ctx, state, s, W, H, state.time) });
  for (const c of world.clouds) drawables.push({ dz: aheadZ(state.z, c.z), fn: () => drawCloud(ctx, state, c, W, H) });
  drawables.sort((a, b) => b.dz - a.dz);
  for (const d of drawables) if (d.dz < 15000) d.fn();
  for (const bird of world.birds) drawBird(ctx, state, bird, W, H, state.time);
  // crates, flares, particles
  for (const crate of crates) {
    if (crate.done) continue;
    const p = project(state, crate.x, crate.y, crate.z, W, H);
    if (!p) continue;
    const s = Math.max(6, 64 * p.s);
    ctx.fillStyle = '#b07d3c'; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    ctx.strokeStyle = '#6d4c1f'; ctx.lineWidth = 3; ctx.strokeRect(p.x - s / 2, p.y - s / 2, s, s);
    ctx.beginPath(); ctx.moveTo(p.x - s / 2, p.y - s / 2); ctx.lineTo(p.x + s / 2, p.y + s / 2);
    ctx.moveTo(p.x + s / 2, p.y - s / 2); ctx.lineTo(p.x - s / 2, p.y + s / 2); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - s / 2); ctx.lineTo(p.x - s * 0.8, p.y - s * 1.5);
    ctx.moveTo(p.x, p.y - s / 2); ctx.lineTo(p.x + s * 0.8, p.y - s * 1.5); ctx.stroke();
    ctx.fillStyle = '#ef476f';
    ctx.beginPath(); ctx.arc(p.x, p.y - s * 1.55, s * 0.85, Math.PI, Math.PI * 2); ctx.fill();
  }
  for (const f of flares) {
    const p = project(state, f.x, f.y, f.z, W, H);
    if (!p) continue;
    ctx.fillStyle = '#ff5964'; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,89,100,0.35)'; ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of particles) {
    const pp = project(state, p.x, p.y, p.z, W, H);
    if (!pp) continue;
    ctx.globalAlpha = clamp(1 - p.t / 1.1, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(pp.x, pp.y, Math.max(2, 13 * pp.s), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // the aircraft, large and lit, or the cockpit frame
  if (state.camera === 'cockpit' && state.phase !== 'title') {
    drawCockpitFrame(ctx, W, H, plane, state.bank, state.time);
  } else {
    const scale = clamp(Math.min(W, H * 1.7) / 1180, 0.55, 1.25);
    const cx = state.phase === 'title' ? W * 0.60 : W / 2;
    drawAircraft(ctx, cx, H * 0.72, scale, plane, state.bank, state.pitch, state.throttle, state.time, state.y < 130);
  }
  ctx.restore();
  drawHud(ctx, W, H, state, plane, mode);
  if (state.phase === 'title') { drawCoverChecklist(ctx, W, H, planeIdx, modeIdx); drawTitle(ctx, W, H, planeIdx, modeIdx, state.time); }
  if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(4,47,74,0.5)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 56px Verdana'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P TO RESUME', W / 2, H / 2); ctx.textAlign = 'left';
  }
  if (state.phase === 'ended') drawEndCard(ctx, W, H, state, state.objectivesDone >= mode.target);
  drawToast(ctx, W, state.toast, state.toastSub, state.toastT > 2.2 ? (2.6 - state.toastT) / 0.4 : state.toastT / 0.6);
}

// Deterministic screenshot poses: real gameplay states, posed then stepped, never composited.
function poseShot() {
  if (!shot) return;
  state.phase = 'flying';
  if (shot === 'cover') {
    modeIdx = 0; planeIdx = 0;
    // Ring 3 (Harbour Approach) ~1,500 m ahead, harbour city right, volcano left-behind.
    Object.assign(state, { x: -620, y: 520, z: 6250, speed: 126, throttle: 0.72, bank: 0.16, pitch: 0.1, score: 4250, combo: 3, objectivesDone: 3, ringsHit: 3 });
    world.rings[0].done = world.rings[1].done = world.rings[2].done = true;
    state.phase = 'title'; // cover = title over live chase view with the literal checklist
  } else if (shot === 'cargo') {
    modeIdx = 1; planeIdx = 1;
    Object.assign(state, { x: -430, y: 360, z: 7950, speed: 112, throttle: 0.6, bank: -0.12, score: 6800, combo: 2, objectivesDone: 2, cargoHit: 2, cargo: 4 });
    world.rafts[0].done = world.rafts[1].done = true;
    crates.push({ x: -500, y: 290, z: 8750, vy: -60, vz: 90, done: false });
    toast('CARGO AWAY', 'Lead the raft — crates carry your speed');
  } else if (shot === 'storm') {
    modeIdx = 3; planeIdx = 4;
    Object.assign(state, { x: 180, y: 460, z: 11750, speed: 138, throttle: 0.84, bank: 0.3, pitch: 0.06, score: 9100, combo: 4, objectivesDone: 4, hull: 76 });
    world.gates.slice(0, 4).forEach((g) => { g.done = true; });
    toast('STORM GATE AHEAD', 'Thread the gate, skirt the cell — hull 76%');
  } else if (shot === 'landing') {
    modeIdx = 2; planeIdx = 3;
    Object.assign(state, { x: 1080, y: 230, z: 780, speed: 86, throttle: 0.34, bank: -0.05, pitch: -0.08, score: 11250, combo: 5, objectivesDone: 6, rescues: 6 });
    world.beacons.slice(0, 6).forEach((b) => { b.done = true; });
    toast('FINAL APPROACH — RUNWAY 09', 'Slow and flat: refuel, repair, restock');
  }
  for (let i = 0; i < 7; i++) step(1 / 30);
  if (shot === 'cover') state.phase = 'title';
}
poseShot();

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!shot) step(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Test hooks for the local playtest harness (not used by the game itself).
window.__skyline = { get state() { return state; }, get world() { return world; }, step, reset, startFlight,
  setMode(i) { modeIdx = i; }, setPlane(i) { planeIdx = i; }, dropCargoOrFlare };
