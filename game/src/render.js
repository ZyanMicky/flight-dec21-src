// Pseudo-3D archipelago renderer: sky, sun, sea, islands, volcano, city, runway, rings, storms.
import { PALETTE, aheadZ, clamp, seeded } from './config.js';

export function project(state, x, y, z, w, h) {
  const dz = aheadZ(state.z, z);
  if (dz < 30 || dz > 15000) return null;
  const f = h * 1.55;
  const s = f / (dz + 420);
  return {
    x: w / 2 + (x - state.x) * s - state.bank * 90 * Math.min(1, dz / 3000),
    y: h * 0.52 - (y - state.y) * s + state.pitch * 70,
    s, dz,
  };
}
export function drawSky(ctx, w, h, time, storminess) {
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  if (storminess > 0.5) { g.addColorStop(0, '#3d6e96'); g.addColorStop(0.6, '#7fb2cc'); g.addColorStop(1, '#cfe9f2'); }
  else { g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.55, PALETTE.skyMid); g.addColorStop(1, PALETTE.skyLow); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // sun with halo, upper right
  const sx = w * 0.82, sy = h * 0.15;
  const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, 240);
  halo.addColorStop(0, 'rgba(255,243,176,0.95)'); halo.addColorStop(0.25, 'rgba(255,230,140,0.45)'); halo.addColorStop(1, 'rgba(255,230,140,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sx, sy, 240, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8d6'; ctx.beginPath(); ctx.arc(sx, sy, 46, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,183,3,0.7)'; ctx.lineWidth = 4; ctx.stroke();
}
export function drawSea(ctx, w, h, state, time) {
  const horizon = h * 0.52 + state.pitch * 70;
  const g = ctx.createLinearGradient(0, horizon, 0, h);
  g.addColorStop(0, '#39c2d7'); g.addColorStop(0.35, PALETTE.sea); g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g; ctx.fillRect(0, horizon, w, h - horizon);
  // moving wave bands rushing toward the camera sell the speed
  ctx.strokeStyle = 'rgba(234,255,255,0.35)';
  for (let i = 0; i < 26; i++) {
    const t = ((i / 26) + (state.z % 900) / 900 / 26) % 1;
    const y = horizon + Math.pow(t, 2.1) * (h - horizon);
    ctx.lineWidth = 1 + t * 4;
    ctx.beginPath();
    for (let x = -40; x <= w + 40; x += 90) {
      const yy = y + Math.sin(x * 0.012 + time * 2 + i) * (2 + t * 7);
      if (x === -40) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // sun glitter path
  ctx.fillStyle = 'rgba(255,243,176,0.20)';
  ctx.beginPath();
  ctx.moveTo(w * 0.76, horizon); ctx.lineTo(w * 0.88, horizon); ctx.lineTo(w * 0.98, h); ctx.lineTo(w * 0.66, h); ctx.closePath(); ctx.fill();
}
function islandBase(ctx, p, isl) {
  const rx = isl.r * p.s, ry = rx * 0.30;
  ctx.fillStyle = 'rgba(234,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + ry * 0.25, rx * 1.12, ry * 1.05, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.grass;
  ctx.beginPath(); ctx.ellipse(p.x, p.y - ry * 0.22, rx * 0.82, ry * 0.82, 0, 0, Math.PI * 2); ctx.fill();
  return { rx, ry };
}
function palms(ctx, p, isl, count) {
  const rnd = seeded(isl.seed);
  for (let i = 0; i < count; i++) {
    const ox = (rnd() - 0.5) * isl.r * 1.25 * p.s;
    const oy = (rnd() - 0.5) * isl.r * 0.30 * p.s - isl.h * 0.25 * p.s;
    const s = Math.max(2, 62 * p.s);
    if (s < 4) continue;
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = Math.max(1, s * 0.07);
    ctx.beginPath(); ctx.moveTo(p.x + ox, p.y + oy); ctx.quadraticCurveTo(p.x + ox + s * 0.18, p.y + oy - s * 0.6, p.x + ox + s * 0.34, p.y + oy - s); ctx.stroke();
    ctx.strokeStyle = '#1e9e57'; ctx.lineWidth = Math.max(1, s * 0.09);
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI - 0.2;
      ctx.beginPath(); ctx.moveTo(p.x + ox + s * 0.34, p.y + oy - s);
      ctx.quadraticCurveTo(p.x + ox + s * 0.34 + Math.cos(a) * s * 0.55, p.y + oy - s - Math.sin(a) * s * 0.4,
        p.x + ox + s * 0.34 + Math.cos(a) * s * 0.85, p.y + oy - s - Math.sin(a) * s * 0.25 + s * 0.22);
      ctx.stroke();
    }
  }
}
export function drawIsland(ctx, state, isl, w, h, time) {
  const p = project(state, isl.x, 0, isl.z, w, h);
  if (!p || p.x < -700 || p.x > w + 700) return;
  const { rx, ry } = islandBase(ctx, p, isl);
  if (isl.kind === 'volcano') {
    const peakY = p.y - isl.h * p.s;
    const g = ctx.createLinearGradient(p.x - rx * 0.7, 0, p.x + rx * 0.7, 0);
    g.addColorStop(0, '#6d4c41'); g.addColorStop(0.5, '#9c6644'); g.addColorStop(1, '#5d4037');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(p.x - rx * 0.78, p.y); ctx.lineTo(p.x - rx * 0.16, peakY); ctx.lineTo(p.x + rx * 0.16, peakY); ctx.lineTo(p.x + rx * 0.78, p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2e9e57';
    ctx.beginPath(); ctx.moveTo(p.x - rx * 0.78, p.y); ctx.lineTo(p.x - rx * 0.34, p.y - isl.h * 0.52 * p.s); ctx.lineTo(p.x + rx * 0.34, p.y - isl.h * 0.52 * p.s); ctx.lineTo(p.x + rx * 0.78, p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff5722';
    ctx.beginPath(); ctx.ellipse(p.x, peakY, rx * 0.17, Math.max(3, ry * 0.22), 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.ellipse(p.x, peakY, rx * 0.09, Math.max(2, ry * 0.12), 0, 0, Math.PI * 2); ctx.fill();
    // smoke puffs
    for (let i = 0; i < 5; i++) {
      const t = ((time * 0.14 + i / 5) % 1);
      ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - t)})`;
      ctx.beginPath(); ctx.arc(p.x + t * rx * 0.5, peakY - t * 150 * p.s - 10, (18 + t * 46) * p.s, 0, Math.PI * 2); ctx.fill();
    }
  } else if (isl.kind === 'city') {
    const rnd = seeded(isl.seed);
    for (let i = 0; i < 30; i++) {
      const ox = (rnd() - 0.5) * rx * 1.45;
      const depth = rnd();
      const bw = (26 + rnd() * 30) * p.s, bh = (70 + rnd() * 190) * p.s * (0.6 + depth * 0.6);
      const by = p.y - ry * 0.25 + (depth - 0.5) * ry * 0.7;
      ctx.fillStyle = ['#ffffff','#ffe8cc','#cfe8ff','#ffd6e0','#e2f5d8'][i % 5];
      ctx.fillRect(p.x + ox - bw / 2, by - bh, bw, bh);
      ctx.fillStyle = ['#ff6b35','#0e7c86','#4361ee','#ef476f'][i % 4];
      ctx.fillRect(p.x + ox - bw / 2, by - bh, bw, Math.max(2, bh * 0.09));
      ctx.fillStyle = 'rgba(255,183,3,0.9)';
      const cols = Math.max(1, Math.floor(bw / (9 * p.s + 2))), rows = Math.max(1, Math.floor(bh / (16 * p.s + 3)));
      for (let cxi = 0; cxi < cols; cxi++) for (let ryi = 0; ryi < rows; ryi++)
        if ((cxi * 7 + ryi * 3 + i) % 3 !== 0) ctx.fillRect(p.x + ox - bw / 2 + 3 + cxi * 9 * p.s, by - bh + 8 + ryi * 16 * p.s, Math.max(1.5, 4.5 * p.s), Math.max(1.5, 6 * p.s));
    }
    palms(ctx, p, isl, 7);
  } else if (isl.kind === 'runway') {
    // runway strip in perspective with threshold bars, numbers, edge lights and a windsock
    const rw = rx * 0.34, rl = ry * 2.5;
    ctx.fillStyle = '#33424f';
    ctx.beginPath();
    ctx.moveTo(p.x - rw * 0.35, p.y - rl * 0.55); ctx.lineTo(p.x + rw * 0.35, p.y - rl * 0.55);
    ctx.lineTo(p.x + rw, p.y + rl * 0.55); ctx.lineTo(p.x - rw, p.y + rl * 0.55); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, 5 * p.s);
    ctx.beginPath(); ctx.moveTo(p.x - rw * 0.35, p.y - rl * 0.55); ctx.lineTo(p.x - rw, p.y + rl * 0.55);
    ctx.moveTo(p.x + rw * 0.35, p.y - rl * 0.55); ctx.lineTo(p.x + rw, p.y + rl * 0.55); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const t = i / 6, yy = p.y - rl * 0.42 + t * rl * 0.9, ww = rw * (0.10 + t * 0.16);
      ctx.fillRect(p.x - ww / 2, yy, ww, Math.max(2, rl * 0.07));
    }
    for (let i = 0; i < 8; i++) {
      const t = i / 7, yy = p.y - rl * 0.55 + t * rl * 1.1, xx = rw * (0.42 + t * 0.66);
      for (const sx of [-1, 1]) {
        ctx.fillStyle = (Math.floor(time * 2 + i) % 2 === 0) ? '#ffd23f' : '#fff3b0';
        ctx.beginPath(); ctx.arc(p.x + sx * xx, yy, Math.max(2, 7 * p.s), 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#ffffff'; ctx.font = `bold ${Math.max(10, 64 * p.s)}px Verdana`; ctx.textAlign = 'center';
    ctx.fillText('09', p.x, p.y + rl * 0.48);
    // hangar + tower, sized in world units so they never become slabs
    const hw = 300 * p.s, hh = 120 * p.s;
    ctx.fillStyle = '#ff8c42'; ctx.fillRect(p.x + rx * 0.48, p.y - hh, hw, hh);
    ctx.fillStyle = '#c7512c'; ctx.beginPath(); ctx.moveTo(p.x + rx * 0.45, p.y - hh); ctx.lineTo(p.x + rx * 0.48 + hw / 2, p.y - hh * 1.55); ctx.lineTo(p.x + rx * 0.48 + hw * 1.05, p.y - hh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a3b1e'; ctx.fillRect(p.x + rx * 0.48 + hw * 0.18, p.y - hh * 0.72, hw * 0.64, hh * 0.72);
    const tw = 62 * p.s, th = 250 * p.s;
    ctx.fillStyle = '#eaf6fb'; ctx.fillRect(p.x - rx * 0.58 - tw / 2, p.y - th, tw, th);
    ctx.fillStyle = '#e63946'; ctx.fillRect(p.x - rx * 0.58 - tw / 2, p.y - th * 0.62, tw, th * 0.14);
    ctx.fillStyle = '#123f63'; ctx.fillRect(p.x - rx * 0.58 - tw * 0.85, p.y - th - 52 * p.s, tw * 1.7, 54 * p.s);
    ctx.fillStyle = '#bdf3ff'; ctx.fillRect(p.x - rx * 0.58 - tw * 0.7, p.y - th - 42 * p.s, tw * 1.4, 34 * p.s);
    palms(ctx, p, isl, 6);
  } else if (isl.kind === 'lighthouse') {
    const lx = p.x, baseY = p.y - ry * 0.3, lh = 300 * p.s, lw = 44 * p.s;
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#e63946';
      const t0 = i / 5, t1 = (i + 1) / 5;
      ctx.beginPath();
      ctx.moveTo(lx - lw * (1 - t0 * 0.45), baseY - lh * t0); ctx.lineTo(lx + lw * (1 - t0 * 0.45), baseY - lh * t0);
      ctx.lineTo(lx + lw * (1 - t1 * 0.45), baseY - lh * t1); ctx.lineTo(lx - lw * (1 - t1 * 0.45), baseY - lh * t1);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#123f63'; ctx.fillRect(lx - lw * 0.62, baseY - lh - 34 * p.s, lw * 1.24, 36 * p.s);
    const beam = Math.sin(time * 0.9) * 0.7;
    ctx.fillStyle = 'rgba(255,243,176,0.35)';
    ctx.beginPath(); ctx.moveTo(lx, baseY - lh - 16 * p.s);
    ctx.lineTo(lx + Math.cos(beam) * 520 * p.s, baseY - lh + Math.sin(beam) * 160 * p.s - 60 * p.s);
    ctx.lineTo(lx + Math.cos(beam) * 520 * p.s, baseY - lh + Math.sin(beam) * 160 * p.s + 60 * p.s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(lx, baseY - lh - 16 * p.s, Math.max(3, 15 * p.s), 0, Math.PI * 2); ctx.fill();
    palms(ctx, p, isl, 8);
  } else if (isl.kind === 'village') {
    const rnd = seeded(isl.seed);
    for (let i = 0; i < 12; i++) {
      const ox = (rnd() - 0.5) * rx * 1.3, oy = (rnd() - 0.5) * ry * 0.8 - ry * 0.2;
      const bw = 54 * p.s, bh = 36 * p.s;
      if (bw < 4) continue;
      ctx.fillStyle = ['#ffffff','#ffe8cc','#ffd6e0'][i % 3];
      ctx.fillRect(p.x + ox - bw / 2, p.y + oy - bh, bw, bh);
      ctx.fillStyle = ['#e63946','#ff8500','#0e7c86'][i % 3];
      ctx.beginPath(); ctx.moveTo(p.x + ox - bw * 0.62, p.y + oy - bh); ctx.lineTo(p.x + ox, p.y + oy - bh * 1.7); ctx.lineTo(p.x + ox + bw * 0.62, p.y + oy - bh); ctx.closePath(); ctx.fill();
    }
    palms(ctx, p, isl, 10);
  } else if (isl.kind === 'cliff') {
    ctx.fillStyle = '#9c6644';
    ctx.beginPath(); ctx.moveTo(p.x - rx * 0.7, p.y); ctx.lineTo(p.x - rx * 0.3, p.y - isl.h * p.s); ctx.lineTo(p.x + rx * 0.42, p.y - isl.h * 0.8 * p.s); ctx.lineTo(p.x + rx * 0.72, p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.grassDark;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - isl.h * 0.86 * p.s, rx * 0.42, ry * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    palms(ctx, p, isl, 7);
  } else {
    // palm / reef atoll with lagoon
    ctx.fillStyle = 'rgba(63,208,216,0.75)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - ry * 0.1, rx * 0.45, ry * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    palms(ctx, p, isl, isl.kind === 'reef' ? 7 : 14);
  }
}
export function drawRing(ctx, state, ring, w, h, time, isTarget, label) {
  const p = project(state, ring.x, ring.y, ring.z, w, h);
  if (!p) return;
  const r = ring.r * p.s;
  if (r < 4) return;
  const pulse = 1 + Math.sin(time * 4) * 0.04;
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.strokeStyle = ring.done ? 'rgba(120,220,150,0.5)' : 'rgba(255,183,3,0.35)';
  ctx.lineWidth = Math.max(3, r * 0.20);
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = ring.done ? '#58c472' : '#ffb703';
  ctx.lineWidth = Math.max(2, r * 0.10);
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, r * 0.035);
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, -2.4, -1.2); ctx.stroke();
  // chevrons pointing through
  ctx.fillStyle = ring.done ? '#58c472' : '#ff6b35';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + time * 0.8;
    ctx.save(); ctx.rotate(a); ctx.translate(r * 1.18, 0); ctx.rotate(Math.PI / 2);
    const s = Math.max(4, r * 0.16);
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, s * 0.7); ctx.lineTo(-s * 0.8, s * 0.7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (isTarget && r > 26) {
    ctx.fillStyle = '#07304a'; ctx.font = `bold ${clamp(r * 0.22, 12, 25)}px Verdana`; ctx.textAlign = 'center';
    ctx.fillText(label, 0, -r - 14);
    ctx.fillStyle = '#ff6b35'; ctx.font = `bold ${clamp(r * 0.20, 11, 22)}px Verdana`;
    ctx.fillText(Math.round(p.dz) + ' m', 0, r + 30);
  }
  ctx.restore();
}
export function drawCloud(ctx, state, cloud, w, h) {
  const p = project(state, cloud.x, cloud.y, cloud.z, w, h);
  if (!p || p.x < -400 || p.x > w + 400) return;
  const s = Math.min(96, cloud.s * p.s * 130);
  if (s < 5 || p.dz < 900) return;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  for (const [ox, oy, r] of [[0,0,1],[-0.8,0.18,0.72],[0.85,0.15,0.78],[-0.35,-0.32,0.66],[0.4,-0.3,0.7]]) {
    ctx.beginPath(); ctx.ellipse(p.x + ox * s, p.y + oy * s * 0.55, r * s, r * s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(180,225,245,0.5)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + s * 0.34, s * 1.15, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
}
export function drawStorm(ctx, state, storm, w, h, time) {
  const p = project(state, storm.x, storm.y, storm.z, w, h);
  if (!p) return;
  const s = Math.min(145, storm.r * p.s);
  if (s < 8) return;
  for (let i = 0; i < 7; i++) {
    const ox = Math.sin(i * 2.4 + storm.seed) * s * 0.75;
    const oy = Math.cos(i * 1.7) * s * 0.22;
    ctx.fillStyle = i % 2 ? 'rgba(91,116,140,0.88)' : 'rgba(122,150,175,0.88)';
    ctx.beginPath(); ctx.ellipse(p.x + ox, p.y + oy, s * 0.62, s * 0.40, 0, 0, Math.PI * 2); ctx.fill();
  }
  // rain shaft
  ctx.strokeStyle = 'rgba(190,230,250,0.55)'; ctx.lineWidth = Math.max(1, s * 0.02);
  for (let i = 0; i < 22; i++) {
    const ox = ((i * 47 + storm.seed * 13) % 100) / 100 - 0.5;
    const yy = ((time * 1.6 + i * 0.37) % 1);
    ctx.beginPath();
    ctx.moveTo(p.x + ox * s * 1.7, p.y + s * 0.3 + yy * s * 1.5);
    ctx.lineTo(p.x + ox * s * 1.7 - s * 0.08, p.y + s * 0.3 + yy * s * 1.5 + s * 0.22);
    ctx.stroke();
  }
  if ((time * 0.7 + storm.seed) % 3 < 0.09) {
    ctx.strokeStyle = '#fff176'; ctx.lineWidth = Math.max(2, s * 0.035);
    ctx.beginPath();
    let lx = p.x, ly = p.y + s * 0.2; ctx.moveTo(lx, ly);
    for (let i = 0; i < 5; i++) { lx += (i % 2 ? -1 : 1) * s * 0.12; ly += s * 0.34; ctx.lineTo(lx, ly); }
    ctx.stroke();
  }
}
export function drawRaft(ctx, state, raft, w, h, time, isTarget) {
  const p = project(state, raft.x, 0, raft.z, w, h);
  if (!p) return;
  const rx = 230 * p.s, ry = rx * 0.32;
  if (rx < 4) return;
  ctx.fillStyle = raft.done ? '#58c472' : '#e63946';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = raft.done ? '#58c472' : '#e63946';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 0.36, ry * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  if (isTarget && rx > 30) {
    ctx.strokeStyle = `rgba(255,183,3,${0.6 + Math.sin(time * 5) * 0.3})`; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 1.25, ry * 1.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#07304a'; ctx.font = 'bold 22px Verdana'; ctx.textAlign = 'center';
    ctx.fillText('CARGO TARGET · ' + Math.round(p.dz) + ' m', p.x, p.y - ry - 42);
  }
}
export function drawBeacon(ctx, state, beacon, w, h, time, isTarget) {
  const p = project(state, beacon.x, 0, beacon.z, w, h);
  if (!p) return;
  const s = p.s;
  // light column
  const grad = ctx.createLinearGradient(0, p.y, 0, p.y - 620 * s);
  grad.addColorStop(0, beacon.done ? 'rgba(88,196,114,0.0)' : 'rgba(255,80,80,0.55)');
  grad.addColorStop(1, 'rgba(255,80,80,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(p.x - 26 * s, p.y - 620 * s, 52 * s, 620 * s);
  // raft + figure waving
  ctx.fillStyle = '#ffb703';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 130 * s, 36 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(p.x, p.y - 74 * s, Math.max(2, 17 * s), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#07304a'; ctx.lineWidth = Math.max(1.5, 7 * s);
  const wave = Math.sin(time * 7) * 22 * s;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 56 * s); ctx.lineTo(p.x, p.y - 14 * s);
  ctx.moveTo(p.x, p.y - 48 * s); ctx.lineTo(p.x + 42 * s, p.y - 86 * s + wave);
  ctx.moveTo(p.x, p.y - 48 * s); ctx.lineTo(p.x - 40 * s, p.y - 80 * s - wave); ctx.stroke();
  if (isTarget && s > 0.08) {
    ctx.fillStyle = '#07304a'; ctx.font = 'bold 22px Verdana'; ctx.textAlign = 'center';
    ctx.fillText('RESCUE · FLY LOW · ' + Math.round(p.dz) + ' m', p.x, p.y - 150 * s - 18);
  }
}
export function drawBoat(ctx, state, boat, w, h, time) {
  const p = project(state, boat.x, 0, boat.z, w, h);
  if (!p) return;
  const s = p.s * 90;
  if (s < 3) return;
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + s * 0.32, s * 1.15, s * 0.20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = boat.hue;
  ctx.beginPath(); ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x + s * 0.62, p.y + s * 0.42); ctx.lineTo(p.x - s * 0.62, p.y + s * 0.42); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5d4037'; ctx.lineWidth = Math.max(1, s * 0.06);
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - s * 1.7); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(p.x, p.y - s * 1.7); ctx.lineTo(p.x, p.y - s * 0.12); ctx.lineTo(p.x + s * 0.95, p.y - s * 0.12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.moveTo(p.x, p.y - s * 1.55); ctx.lineTo(p.x, p.y - s * 0.12); ctx.lineTo(p.x - s * 0.7, p.y - s * 0.12); ctx.closePath(); ctx.fill();
}
export function drawBird(ctx, state, bird, w, h, time) {
  const p = project(state, bird.x + Math.sin(time * 0.7 + bird.phase) * 120, bird.y, bird.z, w, h);
  if (!p) return;
  const s = Math.max(3, 46 * p.s);
  const flap = Math.sin(time * 9 + bird.phase) * s * 0.55;
  ctx.strokeStyle = '#07304a'; ctx.lineWidth = Math.max(1.5, s * 0.12); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - s, p.y - flap); ctx.quadraticCurveTo(p.x - s * 0.4, p.y + s * 0.25, p.x, p.y);
  ctx.quadraticCurveTo(p.x + s * 0.4, p.y + s * 0.25, p.x + s, p.y - flap);
  ctx.stroke();
}
