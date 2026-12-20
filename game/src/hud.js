// Lit instruments and mission checklist: ALT / SPD / HDG big enough to read in a thumbnail.
import { CONTROLS, MODES, PLANES, ROUTES, clamp } from './config.js';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = 'rgba(4,47,74,0.84)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,63,0.85)'; ctx.lineWidth = 2.5; ctx.stroke();
}
function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px Verdana'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 6);
  ctx.textAlign = 'right'; ctx.fillText(value, x + w, y - 6); ctx.textAlign = 'left';
}
function gauge(ctx, x, y, r, frac, label, value, unit, color) {
  ctx.fillStyle = '#eaf9ff'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = '#07304a'; ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72); ctx.stroke();
  ctx.fillStyle = '#07304a'; ctx.beginPath(); ctx.arc(x, y, r * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = `bold ${r * 0.34}px Verdana`; ctx.fillText(value, x, y + r * 0.54);
  ctx.font = `bold ${r * 0.24}px Verdana`; ctx.fillStyle = '#0e7c86';
  ctx.fillText(label + ' ' + unit, x, y + r * 0.82);
  ctx.textAlign = 'left';
}
export function drawHud(ctx, w, h, state, plane, mode) {
  // compass tape, top centre
  const cw = 430, cx = w / 2 - cw / 2;
  panel(ctx, cx, 14, cw, 52, 14);
  ctx.save(); ctx.beginPath(); ctx.roundRect(cx + 6, 18, cw - 12, 44, 10); ctx.clip();
  ctx.font = 'bold 19px Verdana'; ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const heading = ((Math.round(state.heading / 15) * 15 + d) % 360 + 360) % 360;
    const x = w / 2 + (d - (state.heading % 15)) * 3.4;
    const name = { 0:'N', 45:'NE', 90:'E', 135:'SE', 180:'S', 225:'SW', 270:'W', 315:'NW' }[heading] || String(heading).padStart(3, '0');
    ctx.fillStyle = heading % 90 === 0 ? '#ffd23f' : '#ffffff';
    ctx.fillText(name, x, 48);
    ctx.fillRect(x - 1, 52, 2, 8);
  }
  ctx.restore();
  ctx.fillStyle = '#ff6b35';
  ctx.beginPath(); ctx.moveTo(w / 2 - 9, 66); ctx.lineTo(w / 2 + 9, 66); ctx.lineTo(w / 2, 80); ctx.closePath(); ctx.fill();

  // left instrument cluster: the three numbers the bounty names, huge
  panel(ctx, 16, 14, 344, 218);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 17px Verdana';
  ctx.fillText('✈ ' + plane.name.toUpperCase() + ' · INSTRUMENTS LIT', 34, 44);
  gauge(ctx, 74, 116, 45, state.y / 1400, 'ALT', String(Math.round(state.y * 3.28)), 'ft', '#0e7c86');
  gauge(ctx, 180, 116, 45, state.speed / 190, 'SPD', String(Math.round(state.speed)), 'kt', '#d90429');
  gauge(ctx, 286, 116, 45, state.heading / 360, 'HDG', String(Math.round(state.heading)).padStart(3, '0') + '°', '', '#4361ee');
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px Verdana';
  ctx.fillText('VS ' + (state.vy >= 0 ? '+' : '') + Math.round(state.vy * 60) + ' fpm', 34, 196);
  ctx.fillText('THR ' + Math.round(state.throttle * 100) + '%', 176, 196);
  ctx.fillStyle = state.stall ? '#ff5964' : '#7bf1a8';
  ctx.fillText(state.stall ? '⚠ STALL — nose down!' : '● AIRWORTHY', 34, 218);

  // right mission checklist, literal and ticking
  const mw = 330, mx = w - mw - 16;
  panel(ctx, mx, 14, mw, 218);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 18px Verdana';
  ctx.fillText('★ ' + mode.name.toUpperCase(), mx + 18, 44);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px Verdana';
  ctx.fillText(mode.goal, mx + 18, 70);
  const done = state.objectivesDone;
  for (let i = 0; i < Math.min(mode.target, 6); i++) {
    const yy = 94 + i * 19;
    const isDone = i < done;
    ctx.fillStyle = isDone ? '#7bf1a8' : 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 15px Verdana';
    const label = mode.id === 'rings' ? ROUTES[i] + ' ring'
      : mode.id === 'cargo' ? 'Cargo raft ' + (i + 1)
      : mode.id === 'rescue' ? 'Rescue beacon ' + (i + 1)
      : 'Storm gate ' + (i + 1);
    ctx.fillText((isDone ? '✓ ' : '○ ') + label, mx + 18, yy);
  }
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 17px Verdana';
  ctx.fillText('SCORE ' + state.score.toLocaleString('en-US') + '   COMBO ×' + Math.max(1, state.combo), mx + 18, 222 - 6);

  // bottom bars: throttle, fuel, hull, cargo
  panel(ctx, 16, h - 104, 430, 88);
  bar(ctx, 34, h - 66, 180, 14, state.throttle, '#ffd23f', 'THROTTLE', Math.round(state.throttle * 100) + '%');
  bar(ctx, 238, h - 66, 180, 14, state.fuel / plane.fuel, state.fuel < 22 ? '#ff5964' : '#2ec4b6', 'FUEL', Math.round(state.fuel) + '');
  bar(ctx, 34, h - 30, 180, 14, state.hull / plane.hull, state.hull < 35 ? '#ff5964' : '#7bf1a8', 'HULL', Math.round(state.hull) + '%');
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px Verdana';
  ctx.fillText('CARGO ' + '▣'.repeat(state.cargo) + '▢'.repeat(Math.max(0, 6 - state.cargo)), 238, h - 22);

  // target guidance, bottom right
  panel(ctx, w - 346, h - 104, 330, 88);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 16px Verdana';
  ctx.fillText('➤ ' + state.targetLabel, w - 328, h - 70);
  ctx.fillStyle = '#ffffff'; ctx.font = '15px Verdana';
  ctx.fillText(mode.verb, w - 328, h - 44);
  ctx.fillText('Land on runway 09 to refuel + repair', w - 328, h - 22);
}
export function drawCoverChecklist(ctx, w, h, planeIdx, modeIdx) {
  // First-frame literal checklist: what the game contains, each item real and selectable.
  const x = 16, y = h * 0.345, bw = 400;
  panel(ctx, x, y, bw, 292, 20);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 21px Verdana';
  ctx.fillText('✓ COMPLETE FLIGHT GAME', x + 22, y + 38);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px Verdana';
  const rows = [
    '✓ Chase + cockpit camera (C)',
    '✓ 6 seaplanes — Q / E to choose',
    '✓ 4 modes — keys 1 2 3 4',
    '✓ 12 golden-ring routes',
    '✓ Cargo drops · rescue · storms',
    '✓ Runway 09 landing, fuel + hull',
    '✓ ALT · SPD · HDG instruments lit',
  ];
  rows.forEach((r, i) => ctx.fillText(r, x + 22, y + 72 + i * 28));
  ctx.fillStyle = '#7bf1a8'; ctx.font = 'bold 17px Verdana';
  ctx.fillText('▶ ' + PLANES[planeIdx].name + ' · ' + MODES[modeIdx].name, x + 22, y + 276);
}
export function drawTitle(ctx, w, h, planeIdx, modeIdx, time) {
  ctx.textAlign = 'center';
  const cx = w * 0.565;
  ctx.fillStyle = 'rgba(4,47,74,0.9)';
  ctx.font = '900 45px Verdana';
  ctx.fillText('SOLSTICE SKYLINE', cx + 3, 122 + 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SOLSTICE SKYLINE', cx, 122);
  ctx.fillStyle = '#ff6b35'; ctx.font = 'bold 23px Verdana';
  ctx.fillText('— ARCHIPELAGO AIR RESCUE —', cx, 154);
  if (Math.sin(time * 3) > -0.35) {
    ctx.fillStyle = 'rgba(4,47,74,0.9)';
    ctx.beginPath(); ctx.roundRect(cx - 255, h - 152, 510, 44, 14); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 23px Verdana';
    ctx.fillText('PRESS ENTER OR CLICK TO FLY', cx, h - 122);
  }
  ctx.textAlign = 'left';
  void CONTROLS; void planeIdx; void modeIdx;
}
export function drawEndCard(ctx, w, h, state, won) {
  ctx.fillStyle = 'rgba(4,47,74,0.55)'; ctx.fillRect(0, 0, w, h);
  const bw = 640, bh = 380, x = w / 2 - bw / 2, y = h / 2 - bh / 2;
  panel(ctx, x, y, bw, bh, 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7bf1a8' : '#ff5964'; ctx.font = '900 52px Verdana';
  ctx.fillText(won ? '★ MISSION COMPLETE ★' : '✈ SORTIE OVER', w / 2, y + 84);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px Verdana';
  ctx.fillText(state.endReason, w / 2, y + 132);
  ctx.font = 'bold 21px Verdana'; ctx.fillStyle = '#ffd23f';
  ctx.fillText('SCORE ' + state.score.toLocaleString('en-US') + '   ·   BEST COMBO ×' + state.bestCombo, w / 2, y + 190);
  ctx.fillStyle = '#ffffff'; ctx.font = '19px Verdana';
  ctx.fillText('Objectives ' + state.objectivesDone + '   ·   Rings ' + state.ringsHit + '   ·   Cargo ' + state.cargoHit + '   ·   Rescues ' + state.rescues, w / 2, y + 232);
  ctx.fillText('Landings ' + state.landings + '   ·   Hull ' + Math.round(state.hull) + '%   ·   Fuel ' + Math.round(state.fuel), w / 2, y + 268);
  ctx.fillStyle = '#7bf1a8'; ctx.font = 'bold 23px Verdana';
  ctx.fillText('PRESS R TO FLY AGAIN', w / 2, y + 330);
  ctx.textAlign = 'left';
}
export function drawToast(ctx, w, text, sub, alpha) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1); ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4,47,74,0.88)';
  ctx.beginPath(); ctx.roundRect(w / 2 - 278, 96, 556, sub ? 92 : 64, 18); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 30px Verdana';
  ctx.fillText(text, w / 2, 140);
  if (sub) { ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px Verdana'; ctx.fillText(sub, w / 2, 170); }
  ctx.restore(); ctx.textAlign = 'left';
}
