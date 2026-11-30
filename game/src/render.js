// Render: draws the whole scene on canvas — sunset pier arena, the two
// fighters with distinct silhouettes, projectiles, sparks and numbers.
// Nothing here touches game logic; it only reads the world.
import { VIEW_W, VIEW_H, FLOOR_Y, ARENA } from './config.js';
import { fighterHeight, fighterWidth } from './fighters.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawArena(ctx, frame) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.42, '#c2413a');
  sky.addColorStop(0.62, '#f07f3c');
  sky.addColorStop(0.78, '#f7b267');
  sky.addColorStop(1, '#1c2b4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun with a slow pulse.
  const pulse = 1 + Math.sin(frame / 45) * 0.02;
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(ARENA.sunX, ARENA.sunY, ARENA.sunR * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.arc(ARENA.sunX, ARENA.sunY, ARENA.sunR * 1.18 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Distant sea + pier posts.
  ctx.fillStyle = '#274b73';
  ctx.fillRect(0, 470, VIEW_W, 142);
  ctx.fillStyle = '#1a2f4d';
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 150;
    ctx.fillRect(x, 430, 14, 90);
  }
  // Wooden pier floor.
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = '#7d4f2e';
  for (let x = 0; x < VIEW_W; x += 86) ctx.fillRect(x, FLOOR_Y, 4, VIEW_H - FLOOR_Y);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 6);
  ctx.fillStyle = 'rgba(255, 180, 90, 0.25)';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 3);
  // Arena edge markers.
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(ARENA.left - 4, FLOOR_Y - 26, 8, 26);
  ctx.fillRect(ARENA.right - 4, FLOOR_Y - 26, 8, 26);
}

function drawLimb(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawFighter(ctx, f, frame) {
  const w = fighterWidth(f);
  const h = fighterHeight(f);
  const feetY = FLOOR_Y - f.y;
  const hipY = feetY - h * 0.52;
  const shoulderY = feetY - h * 0.82;
  const headY = feetY - h * 0.92;
  const cx = f.x;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin((frame + f.side * 20) / 18) * 2 : 0;
  const flash = f.flash > 0;

  ctx.save();
  if (flash) ctx.globalAlpha = 0.55;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, FLOOR_Y + 8, w * 0.62, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const main = f.def.color;
  const dark = f.def.dark;
  const glow = f.def.glow;

  // Legs by state.
  if (f.state === 'ko') {
    // Lying flat on the pier.
    ctx.fillStyle = dark;
    roundRect(ctx, cx - h * 0.55, feetY - 16, h * 1.05, 26, 10);
    ctx.fill();
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.arc(cx + h * 0.5 * dir, feetY - 12, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const legSwing = f.state === 'walk' ? Math.sin(frame / 5) * 10 : 0;
  const crouchDrop = f.crouching ? h * 0.16 : 0;
  const legTopY = hipY + crouchDrop;
  if (f.state === 'kick') {
    const ext = f.stateFrame < 8 ? f.stateFrame / 8 : 1;
    drawLimb(ctx, cx, legTopY, cx + dir * (w * 0.5 + 44 * ext), feetY - 46, dark, 13);
    drawLimb(ctx, cx, legTopY, cx - dir * 12, feetY, dark, 13);
  } else if (f.state === 'jump') {
    drawLimb(ctx, cx, legTopY, cx - dir * 10, feetY - 18, dark, 13);
    drawLimb(ctx, cx, legTopY, cx + dir * 14, feetY - 8, dark, 13);
  } else {
    drawLimb(ctx, cx, legTopY, cx - dir * 8 + legSwing, feetY, dark, 13);
    drawLimb(ctx, cx, legTopY, cx + dir * 10 - legSwing, feetY, dark, 13);
  }

  // Torso.
  ctx.fillStyle = main;
  const torsoH = h * 0.36 + bob * 0.4;
  roundRect(ctx, cx - w / 2, shoulderY + crouchDrop * 0.5, w, torsoH, 10);
  ctx.fill();
  // Belt sash in the fighter's glow colour.
  ctx.fillStyle = glow;
  ctx.fillRect(cx - w / 2, shoulderY + torsoH - 8 + crouchDrop * 0.5, w, 6);

  // Head + crest.
  ctx.fillStyle = '#2b1a12';
  ctx.beginPath();
  ctx.arc(cx + dir * 2, headY + bob, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = glow;
  if (f.defId === 'bara') {
    // Flame crest.
    ctx.beginPath();
    ctx.moveTo(cx - 8, headY - 10 + bob);
    ctx.quadraticCurveTo(cx + 2, headY - 34 + bob, cx + 12, headY - 12 + bob);
    ctx.quadraticCurveTo(cx + 4, headY - 20 + bob, cx - 8, headY - 10 + bob);
    ctx.fill();
  } else {
    // Wave crest.
    ctx.beginPath();
    ctx.moveTo(cx - 14, headY - 8 + bob);
    ctx.quadraticCurveTo(cx - 4, headY - 26 + bob, cx + 12, headY - 12 + bob);
    ctx.quadraticCurveTo(cx, headY - 14 + bob, cx - 14, headY - 8 + bob);
    ctx.fill();
  }
  // Eyes: white dot facing the foe.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx + dir * 8, headY - 2 + bob, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Arms by state.
  const armY = shoulderY + 12 + crouchDrop * 0.5;
  if (f.state === 'jab') {
    const ext = f.stateFrame < 4 ? f.stateFrame / 4 : 1;
    drawLimb(ctx, cx, armY, cx + dir * (w * 0.5 + 34 * ext), armY + 2, dark, 11);
    drawLimb(ctx, cx, armY, cx - dir * 10, armY + 14, dark, 11);
  } else if (f.state === 'special') {
    drawLimb(ctx, cx, armY, cx + dir * (w * 0.5 + 26), armY - 6, dark, 11);
    drawLimb(ctx, cx, armY, cx + dir * (w * 0.5 + 26), armY + 10, dark, 11);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx + dir * (w * 0.5 + 34), armY + 2, 9 + Math.sin(frame / 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'block' || f.blocking) {
    drawLimb(ctx, cx, armY, cx + dir * (w * 0.5 + 12), armY - 16, dark, 11);
    drawLimb(ctx, cx, armY, cx + dir * (w * 0.5 + 12), armY + 6, dark, 11);
  } else if (f.state === 'hit') {
    drawLimb(ctx, cx, armY, cx - dir * 16, armY - 14, dark, 11);
    drawLimb(ctx, cx, armY, cx - dir * 12, armY + 16, dark, 11);
  } else {
    const swing = f.state === 'walk' ? Math.sin(frame / 5) * 6 : 0;
    drawLimb(ctx, cx, armY, cx + dir * 14, armY + 22 + swing, dark, 11);
    drawLimb(ctx, cx, armY, cx - dir * 12, armY + 20 - swing, dark, 11);
  }

  // Name tag under the fighter, readable in a small screenshot.
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const tagW = ctx.measureText(f.def.name).width + 18;
  roundRect(ctx, cx - tagW / 2, feetY + 16, tagW, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(f.def.name, cx, feetY + 32);
  ctx.restore();
}

export function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    ctx.save();
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawSparks(ctx, world) {
  for (const s of world.sparks) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, s.life / 10);
    ctx.strokeStyle = s.blocked ? '#9fd8ff' : '#ffd23c';
    ctx.lineWidth = 3;
    const r = 8 + (10 - s.life) * 3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + s.life;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const d of world.damageNumbers) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, d.life / 34);
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = d.blocked ? '#9fd8ff' : '#ffd23c';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 4;
    ctx.strokeText(d.text, d.x, d.y);
    ctx.fillText(d.text, d.x, d.y);
    ctx.restore();
  }
}

export function drawVignette(ctx) {
  const g = ctx.createRadialGradient(640, 360, 320, 640, 360, 780);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(10,5,25,0.35)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
