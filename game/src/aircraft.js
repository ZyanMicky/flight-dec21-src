// The hero seaplane, drawn large from chase view: wings, pontoons, prop blur, glass, lights, livery.
export function drawAircraft(ctx, cx, cy, scale, plane, bank, pitch, throttle, time, gearDown) {
  ctx.save();
  ctx.translate(cx, cy + pitch * 26 * scale);
  ctx.rotate(bank * 0.55);
  ctx.scale(scale, scale);
  // soft shadow / spray glow under hull
  ctx.fillStyle = 'rgba(3,60,90,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 118, 230, 26, 0, 0, Math.PI * 2); ctx.fill();
  // tail fin + horizontal stabiliser
  ctx.fillStyle = plane.accent;
  ctx.beginPath(); ctx.moveTo(-14, -34); ctx.lineTo(0, -118); ctx.lineTo(26, -118); ctx.lineTo(30, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = plane.wing;
  ctx.beginPath(); ctx.moveTo(-118, -6); ctx.lineTo(118, -6); ctx.lineTo(96, 16); ctx.lineTo(-96, 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = plane.accent;
  ctx.fillRect(-118, -6, 26, 12); ctx.fillRect(92, -6, 26, 12);
  // main wing, swept, with aileron lines and tip lights
  const wingGrad = ctx.createLinearGradient(-330, 0, 330, 0);
  wingGrad.addColorStop(0, plane.wing); wingGrad.addColorStop(0.5, '#ffffff'); wingGrad.addColorStop(1, plane.wing);
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-338, 34); ctx.quadraticCurveTo(-180, -2, -52, 2); ctx.lineTo(52, 2);
  ctx.quadraticCurveTo(180, -2, 338, 34); ctx.lineTo(318, 62); ctx.quadraticCurveTo(160, 34, 0, 34);
  ctx.quadraticCurveTo(-160, 34, -318, 62); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(7,48,74,0.35)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(7,48,74,0.22)'; ctx.lineWidth = 2;
  for (const sx of [-250, -170, 170, 250]) { ctx.beginPath(); ctx.moveTo(sx, 18); ctx.lineTo(sx * 0.94, 50); ctx.stroke(); }
  // engine nacelles on the wing
  for (const sx of [-168, 168]) {
    ctx.fillStyle = plane.body;
    ctx.beginPath(); ctx.ellipse(sx, 30, 34, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(7,48,74,0.4)'; ctx.stroke();
    ctx.fillStyle = plane.accent; ctx.beginPath(); ctx.ellipse(sx, 30, 15, 13, 0, 0, Math.PI * 2); ctx.fill();
    drawPropBlur(ctx, sx, 30, 52, time, throttle);
  }
  // fuselage: rounded hull with cheatline stripe and rivet dots
  const hull = ctx.createLinearGradient(0, -70, 0, 110);
  hull.addColorStop(0, '#ffffff'); hull.addColorStop(0.55, plane.body); hull.addColorStop(1, '#cfe8f2');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.bezierCurveTo(52, -74, 66, -18, 58, 44);
  ctx.bezierCurveTo(52, 92, 28, 116, 0, 118);
  ctx.bezierCurveTo(-28, 116, -52, 92, -58, 44);
  ctx.bezierCurveTo(-66, -18, -52, -74, 0, -78);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(7,48,74,0.45)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = plane.accent;
  ctx.beginPath(); ctx.moveTo(-57, 34); ctx.quadraticCurveTo(0, 52, 57, 34); ctx.lineTo(54, 58); ctx.quadraticCurveTo(0, 76, -54, 58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(7,48,74,0.5)';
  for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.arc(i * 11, 84, 2.2, 0, Math.PI * 2); ctx.fill(); }
  // cockpit glass with pilot silhouettes and sun glint
  const glass = ctx.createLinearGradient(0, -76, 0, -6);
  glass.addColorStop(0, '#bdf3ff'); glass.addColorStop(0.6, '#2b7fb8'); glass.addColorStop(1, '#123f63');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-40, -12); ctx.quadraticCurveTo(-38, -70, 0, -74); ctx.quadraticCurveTo(38, -70, 40, -12);
  ctx.quadraticCurveTo(0, 2, -40, -12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#07304a'; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -74); ctx.lineTo(0, -4); ctx.stroke();
  ctx.fillStyle = 'rgba(6,32,52,0.85)';
  for (const sx of [-19, 19]) { ctx.beginPath(); ctx.arc(sx, -30, 11, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(sx - 13, -20, 26, 16); }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.moveTo(-30, -66); ctx.lineTo(-8, -66); ctx.lineTo(-24, -18); ctx.lineTo(-36, -18); ctx.closePath(); ctx.fill();
  // cabin windows
  ctx.fillStyle = '#164e73';
  for (const sx of [-46, 46]) for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.roundRect(sx - 7, -2 + i * 17, 14, 11, 5); ctx.fill();
  }
  // nose cap + landing light (twin wing engines carry the props)
  ctx.fillStyle = plane.accent; ctx.beginPath(); ctx.ellipse(0, -70, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(0, -70, 5, 0, Math.PI * 2); ctx.fill();
  // pontoons with struts
  ctx.strokeStyle = '#33566b'; ctx.lineWidth = 7;
  for (const sx of [-92, 92]) {
    ctx.beginPath(); ctx.moveTo(sx * 0.45, 66); ctx.lineTo(sx, 104); ctx.moveTo(sx * 0.8, 40); ctx.lineTo(sx, 104); ctx.stroke();
    const pg = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0);
    pg.addColorStop(0, plane.accent); pg.addColorStop(0.5, '#ffffff'); pg.addColorStop(1, plane.accent);
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(sx, 116, 72, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(7,48,74,0.45)'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  if (gearDown) {
    ctx.fillStyle = '#17384d';
    for (const sx of [-92, 92]) { ctx.beginPath(); ctx.arc(sx, 140, 15, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#d9eef7'; ctx.beginPath(); ctx.arc(sx, 140, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#17384d'; }
  }
  // navigation lights: red left, green right, white strobe
  const strobe = (time % 1.1) < 0.08;
  light(ctx, -336, 42, '#ff2038', 9); light(ctx, 336, 42, '#00e676', 9);
  if (strobe) light(ctx, 0, -116, '#ffffff', 12);
  ctx.restore();
}
function drawPropBlur(ctx, x, y, r, time, throttle) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = `rgba(220,245,255,${0.10 + throttle * 0.10})`;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(30,60,85,${0.25 + throttle * 0.3})`; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    const a = time * (14 + throttle * 22) + i * (Math.PI * 2 / 3);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.92); ctx.stroke();
  }
  ctx.restore();
}
function light(ctx, x, y, color, r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
}
export function drawCockpitFrame(ctx, w, h, plane, bank, time) {
  ctx.save();
  ctx.translate(w / 2, h / 2); ctx.rotate(bank * 0.22); ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = '#102f45';
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, h * 0.78); ctx.quadraticCurveTo(w * 0.5, h * 0.62, w, h * 0.78); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0a2236'; ctx.fillRect(0, 0, w, 26); ctx.fillRect(0, 0, 34, h); ctx.fillRect(w - 34, 0, 34, h);
  ctx.strokeStyle = plane.accent; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(34, h * 0.8); ctx.quadraticCurveTo(w * 0.5, h * 0.63, w - 34, h * 0.8); ctx.stroke();
  // lit instrument dials on the glareshield
  for (let i = 0; i < 6; i++) {
    const x = w * 0.30 + i * w * 0.08, y = h * 0.86;
    ctx.fillStyle = '#e8fbff'; ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 4; ctx.stroke();
    const a = -2.2 + ((time * 0.3 + i * 0.7) % 4.4);
    ctx.strokeStyle = '#d90429'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22); ctx.stroke();
  }
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 20px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(plane.name.toUpperCase() + '  ·  COCKPIT', w / 2, h * 0.76);
  ctx.restore();
}
