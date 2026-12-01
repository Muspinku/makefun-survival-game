// Embervale — everything the eye sees: the valley floor, the pond and the
// standing stones, every tree and wolf, the firelight that pushes the night
// back, the rain, and the HUD in the same painted art as the world.
// One clear job: draw one frame of a game state, nothing else.

import { WORLD_W, WORLD_H, VIEW_W, VIEW_H, RECIPES } from './config.js';
import { dayProgress, isNight, darkness, clockLabel } from './world.js';
import { ITEM_COLORS, ITEM_NAMES } from './crafting.js';

const SKY_DAY = ['#8ec9e8', '#a8d8a0'];
const GRASS_DAY = '#5f9e4d';
const GRASS_NIGHT = '#1d3320';
let lightCanvas = null;

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1); const b = p(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

export function makeCamera() {
  return { x: WORLD_W / 2, y: WORLD_H / 2 };
}

export function updateCamera(camera, player, dt) {
  const tx = Math.max(VIEW_W / 2, Math.min(WORLD_W - VIEW_W / 2, player.x));
  const ty = Math.max(VIEW_H / 2, Math.min(WORLD_H - VIEW_H / 2, player.y));
  camera.x += (tx - camera.x) * Math.min(1, dt * 5);
  camera.y += (ty - camera.y) * Math.min(1, dt * 5);
}

export function render(ctx, game) {
  const { world, player, camera } = game;
  const dark = darkness(world);
  const night = isNight(world);
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGround(ctx, game, dark);
  drawPond(ctx, game);
  drawStandingStones(ctx, game, dark);
  drawStructures(ctx, game, dark);
  drawNodes(ctx, game, dark);
  drawPlayer(ctx, game);
  drawWolves(ctx, game);
  drawParticles(ctx, game);
  drawLighting(ctx, game, dark);
  drawWeather(ctx, game);
  ctx.restore();
  drawThreatArrows(ctx, game);
  drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  else if (game.state === 'paused') drawPaused(ctx, game);
  else if (game.state === 'over') drawGameOver(ctx, game);
  else if (game.state === 'win') drawVictory(ctx, game);
  if (game.state === 'shot') drawShotCaption(ctx, game);
}

function drawGround(ctx, game, dark) {
  const { world, camera } = game;
  const ox = camera.x - VIEW_W / 2;
  const oy = camera.y - VIEW_H / 2;
  ctx.fillStyle = mixColor(GRASS_DAY, GRASS_NIGHT, dark);
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mown patches and wildflower dots, fixed by the world's seed.
  const rng = world.rng;
  ctx.save();
  ctx.translate(-ox, -oy);
  for (let i = 0; i < 90; i++) {
    const x = ((i * 397) % WORLD_W) + 20;
    const y = ((i * 631) % WORLD_H) + 20;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.ellipse(x, y, 34 + (i % 5) * 8, 20 + (i % 3) * 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 60; i++) {
    const x = ((i * 173) % WORLD_W) + 40;
    const y = ((i * 389) % WORLD_H) + 40;
    ctx.fillStyle = ['#e8c85a', '#d97ba8', '#f2f2f2'][i % 3];
    ctx.globalAlpha = 0.75;
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  void rng;
}

function drawPond(ctx, game) {
  const { world, camera } = game;
  const ox = camera.x - VIEW_W / 2;
  const oy = camera.y - VIEW_H / 2;
  const p = world.pond;
  const sx = p.x - ox;
  const sy = p.y - oy;
  if (sx < -200 || sx > VIEW_W + 200 || sy < -200 || sy > VIEW_H + 200) return;
  ctx.fillStyle = '#3f7fa8';
  ctx.beginPath();
  ctx.ellipse(sx, sy, p.r, p.r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(sx, sy, p.r * 0.7, p.r * 0.5, 0, 0.4, 2.4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Stillwater Pond', sx, sy - p.r * 0.78);
}

function drawStandingStones(ctx, game, dark) {
  const { world, camera } = game;
  const ox = camera.x - VIEW_W / 2;
  const oy = camera.y - VIEW_H / 2;
  for (const s of world.stones) {
    const sx = s.x - ox;
    const sy = s.y - oy;
    if (sx < -80 || sx > VIEW_W + 80 || sy < -100 || sy > VIEW_H + 80) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(s.tilt);
    ctx.fillStyle = mixColor('#8d939c', '#3a4150', dark);
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-11, -s.h);
    ctx.quadraticCurveTo(0, -s.h - 10, 11, -s.h);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(-11, -s.h + 6, 5, s.h - 12);
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = 'italic 13px Georgia, serif';
  const cx = WORLD_W / 2 - ox;
  const cy = WORLD_H / 2 - oy;
  if (cx > 0 && cx < VIEW_W && cy > 0 && cy < VIEW_H) ctx.fillText('The Old Stones', cx, cy - 108);
}

function drawStructures(ctx, game, dark) {
  const { world, camera } = game;
  const ox = camera.x - VIEW_W / 2;
  const oy = camera.y - VIEW_H / 2;
  for (const s of world.structures) {
    const sx = s.x - ox;
    const sy = s.y - oy;
    if (sx < -260 || sx > VIEW_W + 260 || sy < -260 || sy > VIEW_H + 260) continue;
    if (s.kind === 'campfire') drawCampfire(ctx, sx, sy, game);
    else if (s.kind === 'spikes') drawSpikes(ctx, sx, sy, s, dark);
  }
}

function drawCampfire(ctx, sx, sy, game) {
  const flick = Math.sin(game.time * 9) * 2 + Math.sin(game.time * 23) * 1.2;
  ctx.fillStyle = '#6b6f75';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 8, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(sx - 22, sy + 4);
  ctx.lineTo(sx + 22, sy + 10);
  ctx.moveTo(sx + 22, sy + 4);
  ctx.lineTo(sx - 22, sy + 10);
  ctx.stroke();
  ctx.fillStyle = '#ff9d2e';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 34 - flick);
  ctx.quadraticCurveTo(sx + 16, sy - 10, sx, sy + 4);
  ctx.quadraticCurveTo(sx - 16, sy - 10, sx, sy - 34 - flick);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 20 - flick * 0.6);
  ctx.quadraticCurveTo(sx + 9, sy - 6, sx, sy + 4);
  ctx.quadraticCurveTo(sx - 9, sy - 6, sx, sy - 20 - flick * 0.6);
  ctx.fill();
}

function drawSpikes(ctx, sx, sy, s, dark) {
  if (s.broken) {
    ctx.fillStyle = mixColor('#8a6a3f', '#4a3a22', dark);
    ctx.fillRect(sx - 24, sy - 4, 48, 8);
    return;
  }
  ctx.fillStyle = mixColor('#c9a35f', '#7a6435', dark);
  for (let i = -2; i <= 2; i++) {
    const x = sx + i * 12;
    ctx.beginPath();
    ctx.moveTo(x - 6, sy + 12);
    ctx.lineTo(x, sy - 18);
    ctx.lineTo(x + 6, sy + 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = mixColor('#8a6a3f', '#4a3a22', dark);
  ctx.fillRect(sx - 26, sy + 8, 52, 5);
}

function drawNodes(ctx, game, dark) {
  const { world, camera } = game;
  const ox = camera.x - VIEW_W / 2;
  const oy = camera.y - VIEW_H / 2;
  const list = [...world.nodes].sort((a, b) => a.y - b.y);
  for (const n of list) {
    const sx = n.x - ox;
    const sy = n.y - oy;
    if (sx < -90 || sx > VIEW_W + 90 || sy < -110 || sy > VIEW_H + 90) continue;
    if (n.kind === 'tree') drawTree(ctx, sx, sy, n, dark, game.time);
    else if (n.kind === 'rock') drawRock(ctx, sx, sy, n, dark);
    else if (n.kind === 'bush') drawBush(ctx, sx, sy, n, dark);
    else drawGrassTuft(ctx, sx, sy, n, dark);
    if (n.amount <= 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('regrows at dawn', sx, sy + 26);
    }
  }
}

function drawTree(ctx, sx, sy, n, dark, time) {
  const sway = Math.sin(time * 0.8 + n.sway) * 2;
  const s = n.size;
  ctx.fillStyle = mixColor('#6b4a2b', '#2e2013', dark);
  ctx.fillRect(sx - 5 * s, sy - 26 * s, 10 * s, 28 * s);
  const greens = ['#2e6b34', '#3a7d3c', '#27602e'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = mixColor(greens[i], '#122b16', dark);
    ctx.beginPath();
    ctx.moveTo(sx + sway * (i + 1) * 0.3 - (30 - i * 6) * s, sy - (18 + i * 20) * s);
    ctx.lineTo(sx + sway * (i + 1) * 0.3, sy - (52 + i * 20) * s);
    ctx.lineTo(sx + sway * (i + 1) * 0.3 + (30 - i * 6) * s, sy - (18 + i * 20) * s);
    ctx.closePath();
    ctx.fill();
  }
  if (n.amount < n.max) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx - 16 * s, sy - 30 * s, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - 21 * s, sy - 30 * s);
    ctx.lineTo(sx - 11 * s, sy - 30 * s);
    ctx.stroke();
  }
}

function drawRock(ctx, sx, sy, n, dark) {
  const s = n.size;
  ctx.fillStyle = mixColor('#9aa3ad', '#4a5058', dark);
  ctx.beginPath();
  ctx.moveTo(sx - 26 * s, sy + 6);
  ctx.lineTo(sx - 18 * s, sy - 20 * s);
  ctx.lineTo(sx + 6 * s, sy - 26 * s);
  ctx.lineTo(sx + 26 * s, sy + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(sx - 18 * s, sy - 20 * s);
  ctx.lineTo(sx + 6 * s, sy - 26 * s);
  ctx.lineTo(sx + 2 * s, sy - 8 * s);
  ctx.lineTo(sx - 12 * s, sy - 6 * s);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, sx, sy, n, dark) {
  const s = n.size;
  ctx.fillStyle = mixColor('#3f7d3a', '#1c3d1e', dark);
  for (const [dx, dy, r] of [[-12, 0, 13], [0, -8, 15], [12, 0, 13], [0, 4, 12]]) {
    ctx.beginPath();
    ctx.arc(sx + dx * s, sy + dy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (n.amount > 0) {
    ctx.fillStyle = '#d94f6a';
    for (let i = 0; i < n.amount; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 11 * s, sy - 4 + Math.sin(a) * 7 * s, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGrassTuft(ctx, sx, sy, n, dark) {
  ctx.strokeStyle = mixColor('#c9b458', '#6b6132', dark);
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(sx + i * 5, sy + 6);
    ctx.quadraticCurveTo(sx + i * 6, sy - 10, sx + i * 9, sy - 14);
    ctx.stroke();
  }
}

function drawPlayer(ctx, game) {
  const { player, camera } = game;
  const sx = player.x - (camera.x - VIEW_W / 2);
  const sy = player.y - (camera.y - VIEW_H / 2);
  const bob = player.moving ? Math.sin(player.walkPhase) * 2 : 0;
  const flash = player.hurtFlash > 0;
  ctx.save();
  ctx.translate(sx, sy + bob * 0.4);
  ctx.scale(1.35, 1.35);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 20, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = flash ? '#ff6b5e' : '#3e6b8f';
  ctx.beginPath();
  ctx.moveTo(-15, 18);
  ctx.quadraticCurveTo(-18, -6, -8, -12);
  ctx.lineTo(8, -12);
  ctx.quadraticCurveTo(18, -6, 15, 18);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = flash ? '#ff8a7a' : '#2c4f6e';
  ctx.beginPath();
  ctx.arc(0, -18, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(player.facing * 3, -17, 7, 0, Math.PI * 2);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(player.facing * 3 - 4, -19, 2.5, 3);
  ctx.fillRect(player.facing * 3 + 2, -19, 2.5, 3);
  // Lantern in hand, swinging as Wren walks.
  const swing = player.moving ? Math.sin(player.walkPhase) * 4 : 0;
  const lx = player.facing * 20;
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.facing * 12, -2);
  ctx.lineTo(lx + swing * 0.4, 6);
  ctx.stroke();
  ctx.fillStyle = '#3a2c18';
  ctx.fillRect(lx + swing * 0.4 - 5, 4, 10, 12);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(lx + swing * 0.4, 10, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Swing arc when gathering or attacking: a short arc in front of Wren.
  if (player.swing > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 42, player.facing > 0 ? -1.1 : Math.PI - 1.1, player.facing > 0 ? 1.1 : Math.PI + 1.1);
    ctx.stroke();
  }
  ctx.restore();
  // Gather progress ring over the node being worked, in screen coords so it
  // sits exactly above the bush, tree or rock Wren is working on.
  if (player.gatherNode && player.gather > 0) {
    const n = player.gatherNode;
    const nx = n.x - (camera.x - VIEW_W / 2);
    const ny = n.y - (camera.y - VIEW_H / 2) - 56;
    ctx.fillStyle = 'rgba(10,16,12,0.55)';
    ctx.beginPath();
    ctx.arc(nx, ny, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(nx, ny, 16, -Math.PI / 2, -Math.PI / 2 + (1 - player.gather / 0.55) * Math.PI * 2);
    ctx.stroke();
  }
}

function drawWolves(ctx, game) {
  const { camera } = game;
  for (const w of game.wolves) {
    if (w.dead) continue;
    const sx = w.x - (camera.x - VIEW_W / 2);
    const sy = w.y - (camera.y - VIEW_H / 2);
    if (sx < -80 || sx > VIEW_W + 80 || sy < -80 || sy > VIEW_H + 80) continue;
    const run = Math.sin(w.runPhase) * 3;
    const fear = w.state === 'fear';
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1.25, 1.25);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: a low shadow shape, hackles up when afraid.
    ctx.fillStyle = w.flash > 0 ? '#8a8f99' : fear ? '#3d3a4d' : '#23232e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.lineTo(-36, 6 + run);
    ctx.lineTo(-22, 8);
    ctx.closePath();
    ctx.fill();
    const dir = game.player.x >= w.x ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(dir * 14, -8);
    ctx.lineTo(dir * 30, -14);
    ctx.lineTo(dir * 30, 2);
    ctx.lineTo(dir * 14, 4);
    ctx.closePath();
    ctx.fill();
    // Ears.
    ctx.beginPath();
    ctx.moveTo(dir * 18, -14);
    ctx.lineTo(dir * 22, -26);
    ctx.lineTo(dir * 26, -14);
    ctx.closePath();
    ctx.fill();
    // Glowing eyes: the first thing you see at night.
    ctx.fillStyle = fear ? '#ffd23e' : '#ff4d3d';
    ctx.beginPath();
    ctx.arc(dir * 24, -10, 2.6, 0, Math.PI * 2);
    ctx.arc(dir * 24, -4, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = w.flash > 0 ? '#8a8f99' : '#23232e';
    ctx.lineWidth = 4;
    for (const lx of [-14, -4, 6, 14]) {
      ctx.beginPath();
      ctx.moveTo(lx, 8);
      ctx.lineTo(lx + run * (lx < 0 ? -0.5 : 0.5), 16);
      ctx.stroke();
    }
    ctx.restore();
    if (w.howlTimer > 1.6 && w.howlTimer < 2.4) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = 'italic 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('awooo…', sx, sy - 34);
    }
  }
}

function drawParticles(ctx, game) {
  const { camera } = game;
  for (const p of game.particles) {
    const sx = p.x - (camera.x - VIEW_W / 2);
    const sy = p.y - (camera.y - VIEW_H / 2);
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.kind === 'leaf' ? '#7fb069' : p.kind === 'spark' ? '#ffb347' : p.kind === 'stone' ? '#c7ccd1' : '#e8e8e8';
    ctx.fillRect(sx - p.size / 2, sy - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawLighting(ctx, game, dark) {
  if (dark <= 0.02) return;
  // The dark is painted on its own canvas first: punching light holes with
  // destination-out on the main canvas would erase the world underneath.
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = VIEW_W;
    lightCanvas.height = VIEW_H;
  }
  const lctx = lightCanvas.getContext('2d');
  lctx.clearRect(0, 0, VIEW_W, VIEW_H);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(6,10,24,${(dark * 0.82).toFixed(3)})`;
  lctx.fillRect(0, 0, VIEW_W, VIEW_H);
  lctx.globalCompositeOperation = 'destination-out';
  const holes = lightHoles(game);
  for (const h of holes) {
    const g = lctx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    lctx.fill();
  }
  ctx.save();
  ctx.drawImage(lightCanvas, 0, 0);
  ctx.restore();
  // Warm tint over each fire, drawn back on top of the dark.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const h of holes) {
    if (!h.warm) continue;
    const g = ctx.createRadialGradient(h.x, h.y, 8, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(255,150,40,0.20)');
    g.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function lightHoles(game) {
  const { player, camera, world } = game;
  const ox = camera.x - VIEW_W / 2;
  const oy = camera.y - VIEW_H / 2;
  const holes = [];
  const flick = Math.sin(game.time * 9) * 8;
  holes.push({ x: player.x - ox, y: player.y - oy, r: 130, warm: true });
  if (player.torch) holes.push({ x: player.x - ox, y: player.y - oy, r: 210, warm: true });
  for (const s of world.structures) {
    if (s.kind === 'campfire' && s.lit) {
      holes.push({ x: s.x - ox, y: s.y - oy, r: 280 + flick, warm: true });
    }
  }
  return holes;
}

function drawWeather(ctx, game) {
  const { world } = game;
  if (world.rain > 0.05) {
    ctx.strokeStyle = `rgba(180,200,230,${(world.rain * 0.5).toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const x = ((i * 197 + game.time * 260) % (VIEW_W + 40)) - 20;
      const y = ((i * 131 + game.time * 420) % (VIEW_H + 40)) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
    }
    ctx.stroke();
  }
  if (world.weather === 'fog') {
    ctx.fillStyle = 'rgba(200,205,215,0.10)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawThreatArrows(ctx, game) {
  if (game.state !== 'play' && game.state !== 'shot') return;
  const { player, camera } = game;
  ctx.save();
  for (const w of game.wolves) {
    if (w.dead) continue;
    const sx = w.x - (camera.x - VIEW_W / 2);
    const sy = w.y - (camera.y - VIEW_H / 2);
    if (sx > -20 && sx < VIEW_W + 20 && sy > -20 && sy < VIEW_H + 20) continue;
    const cx = Math.max(30, Math.min(VIEW_W - 30, sx));
    const cy = Math.max(30, Math.min(VIEW_H - 30, sy));
    const a = Math.atan2(sy - cy, sx - cx);
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = '#ff4d3d';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.save();
  }
  ctx.restore();
  void player;
}

// ---- the HUD, painted in the same art as the world ----

function drawHud(ctx, game) {
  if (game.state === 'title') return;
  const { player, world } = game;
  const night = isNight(world);
  ctx.save();
  // Top-left: health and hunger.
  bar(ctx, 18, 16, 220, 20, player.health / 100, '#c0392b', '#e74c3c', '♥ Health');
  bar(ctx, 18, 42, 220, 20, player.hunger / 100, '#b97a1e', '#f39c12', '🍖 Hunger');
  // Top-center: the day and the clock.
  ctx.fillStyle = 'rgba(10,16,12,0.62)';
  roundRect(ctx, VIEW_W / 2 - 130, 12, 260, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#f5edd8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${world.day} of 5`, VIEW_W / 2, 34);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = night ? '#9db8ff' : '#ffd23e';
  ctx.fillText(`${night ? '☾ Night' : '☀ Day'}  ${clockLabel(world)}${world.weather === 'rain' ? '  ·  rain' : world.weather === 'fog' ? '  ·  fog' : ''}`, VIEW_W / 2, 56);
  // Top-right: wolves left tonight.
  const alive = game.wolves.filter((w) => !w.dead).length;
  ctx.fillStyle = 'rgba(10,16,12,0.62)';
  roundRect(ctx, VIEW_W - 258, 12, 240, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#ffb3a7';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(night ? `🐺 ${alive} gloomhound${alive === 1 ? '' : 's'} near` : '🐺 They hunt at night', VIEW_W - 138, 34);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#f5edd8';
  ctx.fillText(player.torch ? `Torch lit · ${Math.ceil(player.torchFuel)}s` : 'No torch lit', VIEW_W - 138, 55);
  // Bottom-left: the pack (inventory).
  ctx.fillStyle = 'rgba(10,16,12,0.62)';
  roundRect(ctx, 18, VIEW_H - 86, 330, 68, 10);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = '#f5edd8';
  ctx.fillText('Pack', 30, VIEW_H - 64);
  let ix = 30;
  for (const item of ['wood', 'stone', 'berry', 'fiber', 'meal']) {
    ctx.fillStyle = ITEM_COLORS[item];
    ctx.beginPath();
    ctx.arc(ix + 8, VIEW_H - 40, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5edd8';
    ctx.font = '15px Georgia, serif';
    ctx.fillText(`${player.inv[item]}`, ix + 20, VIEW_H - 35);
    ctx.fillStyle = 'rgba(245,237,216,0.6)';
    ctx.font = '11px Georgia, serif';
    ctx.fillText(ITEM_NAMES[item], ix, VIEW_H - 18);
    ix += 64;
  }
  // Bottom-right: the workbench (crafting).
  ctx.fillStyle = 'rgba(10,16,12,0.62)';
  roundRect(ctx, VIEW_W - 348, VIEW_H - 86, 330, 68, 10);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = '#f5edd8';
  ctx.fillText('Craft  [1] Fire  [2] Torch  [3] Spikes  [4] Meal', VIEW_W - 336, VIEW_H - 64);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = 'rgba(245,237,216,0.75)';
  ctx.fillText('Click / Space: gather & fight   ·   Q: eat berry   ·   E: eat meal', VIEW_W - 336, VIEW_H - 42);
  ctx.fillText('WASD / arrows: move   ·   M: mute   ·   Esc: pause', VIEW_W - 336, VIEW_H - 24);
  // Objective line, under the clock.
  ctx.textAlign = 'center';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillStyle = 'rgba(245,237,216,0.9)';
  ctx.fillText(game.objective, VIEW_W / 2, 84);
  // Toast message.
  if (game.toast && game.toastTimer > 0) {
    ctx.globalAlpha = Math.min(1, game.toastTimer * 2);
    ctx.fillStyle = 'rgba(10,16,12,0.7)';
    const w = ctx.measureText(game.toast).width + 28;
    roundRect(ctx, VIEW_W / 2 - w / 2, VIEW_H - 140, w, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '15px Georgia, serif';
    ctx.fillText(game.toast, VIEW_W / 2, VIEW_H - 119);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, dark, light, label) {
  ctx.fillStyle = 'rgba(10,16,12,0.62)';
  roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 8);
  ctx.fill();
  ctx.fillStyle = dark;
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = light;
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(6, w * Math.max(0, frac)), h, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${label}  ${Math.ceil(Math.max(0, frac) * 100)}`, x + 8, y + h - 6);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(8,14,10,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERVALE', VIEW_W / 2, 220);
  ctx.fillStyle = '#f5edd8';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('Survive the Long Night', VIEW_W / 2, 262);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = 'rgba(245,237,216,0.9)';
  ctx.fillText('You are Wren, lantern-keeper of a valley the sun is leaving.', VIEW_W / 2, 330);
  ctx.fillText('Gather wood, stone, berries and fiber by day. Build a campfire,', VIEW_W / 2, 358);
  ctx.fillText('raise spike fences, cook hot meals — and when the gloomhounds', VIEW_W / 2, 386);
  ctx.fillText('come at night, keep the fire between you and their glowing eyes.', VIEW_W / 2, 414);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Survive 5 nights to see the dawn.  Click or press Enter to begin.', VIEW_W / 2, 480);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(245,237,216,0.75)';
  ctx.fillText('WASD move · Click / Space gather & fight · 1-4 craft · Q eat berry · E eat meal', VIEW_W / 2, 540);
  ctx.fillText(`Best: survived ${game.best} night${game.best === 1 ? '' : 's'}`, VIEW_W / 2, 580);
  void dayProgress;
}

function drawPaused(ctx, game) {
  ctx.fillStyle = 'rgba(8,14,10,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5edd8';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Press Esc to return to the valley.', VIEW_W / 2, VIEW_H / 2 + 30);
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(10,4,4,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('The night took Wren.', VIEW_W / 2, 300);
  ctx.fillStyle = '#f5edd8';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(game.deathCause, VIEW_W / 2, 350);
  ctx.fillText(`You survived ${game.world.day - 1} night${game.world.day - 1 === 1 ? '' : 's'} and gathered ${game.gathered} things.`, VIEW_W / 2, 388);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Press R to try again — the valley remembers nothing.', VIEW_W / 2, 460);
}

function drawVictory(ctx, game) {
  ctx.fillStyle = 'rgba(20,26,12,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('Dawn breaks over Embervale!', VIEW_W / 2, 300);
  ctx.fillStyle = '#f5edd8';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Five nights survived. The gloomhounds are gone, the fire still burns,', VIEW_W / 2, 352);
  ctx.fillText(`and Wren is still standing — with ${game.gathered} things gathered along the way.`, VIEW_W / 2, 384);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Press R to play again.', VIEW_W / 2, 460);
}

function drawShotCaption(ctx, game) {
  if (!game.shotLabel) return;
  ctx.save();
  ctx.fillStyle = 'rgba(10,16,12,0.66)';
  const w = ctx.measureText(game.shotLabel).width + 30;
  roundRect(ctx, 18, VIEW_H - 130, w, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(game.shotLabel, 33, VIEW_H - 109);
  ctx.restore();
}
