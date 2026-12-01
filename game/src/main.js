// Embervale — the game loop: states, hunger and cold, the night's pack,
// gathering and fighting, crafting keys, and the win and the loss.
// One clear job: own the game object and step it forward one frame at a time.

import { VIEW_W, VIEW_H, DAY_LENGTH, DAYS_TO_WIN, GATHER_RANGE, GATHER_TIME,
  ATTACK_RANGE, ATTACK_DAMAGE, ATTACK_COOLDOWN, HUNGER_DRAIN_DAY,
  HUNGER_DRAIN_NIGHT, STARVE_DAMAGE, COLD_DAMAGE, COLD_RADIUS,
  WOLVES_PER_NIGHT, CAMPFIRE_RADIUS, PLAYER_MAX_HEALTH } from './config.js';
import { makeWorld, advanceWorld, isNight, regrowNodes, nearestNodes, harvestNode } from './world.js';
import { makePlayer, makeWolf, spawnPack, movePlayer, updateWolf, makeParticles, burst, updateParticles } from './entities.js';
import { tryCraft, eatBerry, eatMeal } from './crafting.js';
import { makeInput, wasPressed, clearPresses } from './input.js';
import { ensureAudio, playSound, setNightDrone, toggleMute } from './audio.js';
import { makeCamera, updateCamera, render } from './render.js';
import { poseForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

function loadBest() {
  try { return Number(localStorage.getItem('embervale-best') || 0) || 0; } catch { return 0; }
}
function saveBest(n) {
  try { localStorage.setItem('embervale-best', String(n)); } catch { /* private mode */ }
}

export function newGame() {
  const world = makeWorld(seed);
  const game = {
    state: 'title',
    world,
    player: makePlayer(1300, 950),
    wolves: [],
    particles: makeParticles(),
    camera: makeCamera(),
    time: 0,
    toast: '',
    toastTimer: 0,
    objective: 'Gather by daylight — the hounds come at dusk.',
    gathered: 0,
    kills: 0,
    deathCause: '',
    best: loadBest(),
    nightSpawned: false,
    wasNight: false,
    lastDay: 1,
    shotLabel: '',
  };
  game.camera.x = game.player.x;
  game.camera.y = game.player.y;
  return game;
}

let game = newGame();
const input = makeInput(canvas);

function showToast(message) {
  game.toast = message;
  game.toastTimer = 3;
}

function startPlay() {
  ensureAudio();
  game.state = 'play';
  clearPresses(input);
  showToast('Day 1 — gather wood, stone and berries before dusk.');
}

function restart() {
  const keepBest = game.best;
  game = newGame();
  game.best = keepBest;
  game.state = 'play';
  showToast('Day 1 — gather wood, stone and berries before dusk.');
}

function nearestFireDistance(x, y) {
  let best = Infinity;
  for (const s of game.world.structures) {
    if (s.kind === 'campfire' && s.lit) best = Math.min(best, Math.hypot(s.x - x, s.y - y));
  }
  return best;
}

function nearestWolfInRange(range) {
  let best = null;
  let bestD = Infinity;
  for (const w of game.wolves) {
    if (w.dead) continue;
    const d = Math.hypot(w.x - game.player.x, w.y - game.player.y);
    if (d < range && d < bestD) { best = w; bestD = d; }
  }
  return best;
}

function nearestNodeInRange(range) {
  for (const kind of ['tree', 'rock', 'bush', 'grass']) {
    const found = nearestNodes(game.world, kind, game.player.x, game.player.y, range);
    if (found.length > 0) return found[0];
  }
  return null;
}

function doGatherOrAttack(dt) {
  const p = game.player;
  // A wolf in reach is fought first: the swing is an attack.
  const wolf = nearestWolfInRange(ATTACK_RANGE + 20);
  if (wolf) {
    if (p.swing <= 0) {
      p.swing = ATTACK_COOLDOWN;
      p.facing = wolf.x >= p.x ? 1 : -1;
      wolf.health -= ATTACK_DAMAGE;
      wolf.flash = 0.25;
      wolf.x += (wolf.x - p.x) / Math.max(1, Math.hypot(wolf.x - p.x, wolf.y - p.y)) * 46;
      wolf.y += (wolf.y - p.y) / Math.max(1, Math.hypot(wolf.x - p.x, wolf.y - p.y)) * 46;
      burst(game.particles, wolf.x, wolf.y, 'spark', 8);
      playSound('chop');
      if (wolf.health <= 0) {
        wolf.dead = true;
        showToast('Gloomhound driven off!');
      }
    }
    p.gather = 0;
    p.gatherNode = null;
    return;
  }
  const node = nearestNodeInRange(GATHER_RANGE);
  if (!node) {
    p.gather = 0;
    p.gatherNode = null;
    return;
  }
  if (p.gatherNode !== node) {
    p.gatherNode = node;
    p.gather = GATHER_TIME;
  }
  p.gather -= dt;
  if (p.swing <= 0) p.swing = 0.3;
  if (p.gather <= 0) {
    const item = harvestNode(node);
    if (item) {
      game.player.inv[item] += 1;
      game.gathered += 1;
      burst(game.particles, node.x, node.y - 20, node.kind === 'rock' ? 'stone' : node.kind === 'tree' ? 'leaf' : 'spark', 10);
      playSound(node.kind === 'rock' ? 'chop' : 'pickup');
      showToast(`+1 ${item === 'wood' ? 'wood' : item === 'stone' ? 'stone' : item === 'berry' ? 'berries' : 'fiber'}`);
    }
    p.gather = 0;
    p.gatherNode = null;
  }
}

function updatePlay(dt) {
  const p = game.player;
  const w = game.world;
  const night = isNight(w);
  advanceWorld(w, dt);
  game.time += dt;
  if (game.toastTimer > 0) game.toastTimer -= dt;

  // Dawn: a new day, the nodes regrow, the pack is gone.
  if (w.day !== game.lastDay) {
    game.lastDay = w.day;
    game.nightSpawned = false;
    regrowNodes(w);
    game.wolves = game.wolves.filter((wolf) => !wolf.dead);
    if (w.day > DAYS_TO_WIN) {
      game.state = 'win';
      game.best = Math.max(game.best, DAYS_TO_WIN);
      saveBest(game.best);
      playSound('win');
      return;
    }
    showToast(`Dawn of day ${w.day} — the valley regrows.`);
  }

  // Dusk: the pack arrives.
  if (night && !game.nightSpawned) {
    game.nightSpawned = true;
    const pack = spawnPack(w, p, WOLVES_PER_NIGHT + w.day - 1);
    game.wolves.push(...pack);
    playSound('howl');
    showToast(`Night ${w.day} — ${pack.length} gloomhounds are hunting!`);
  }
  if (night !== game.wasNight) {
    game.wasNight = night;
    setNightDrone(night);
    game.objective = night
      ? 'Stay by the fire! The gloomhounds are hunting.'
      : 'Gather by daylight — the hounds come at dusk.';
  }

  movePlayer(p, input, dt);
  updateCamera(game.camera, p, dt);

  // Hunger always falls; faster at night. Starving hurts.
  p.hunger -= (night ? HUNGER_DRAIN_NIGHT : HUNGER_DRAIN_DAY) * dt;
  if (p.hunger <= 0) {
    p.hunger = 0;
    p.health -= STARVE_DAMAGE * dt;
    game.deathCause = 'Wren starved in the dark valley.';
  }
  // Cold bites at night, away from every fire, without a torch.
  if (night && !p.torch && nearestFireDistance(p.x, p.y) > COLD_RADIUS) {
    p.health -= COLD_DAMAGE * dt;
    game.deathCause = 'Wren froze in the dark, far from any fire.';
    if (Math.random() < dt * 2) showToast('You are freezing — get to a fire!');
  }
  // The wolves hunt.
  for (const wolf of game.wolves) {
    const event = updateWolf(wolf, w, p, dt, night);
    if (event === 'bite') {
      playSound('hurt');
      showToast('A gloomhound bit you!');
      game.deathCause = 'A gloomhound dragged Wren down in the dark.';
    }
    if (wolf.dead && !wolf.counted) {
      wolf.counted = true;
      game.kills += 1;
    }
  }
  game.wolves = game.wolves.filter((wolf) => !wolf.dead || wolf.counted);
  updateParticles(game.particles, dt);

  // Hold click or Space to gather — or to fight.
  if (input.mouseDown || input.space) doGatherOrAttack(dt);
  else { p.gather = 0; p.gatherNode = null; }

  // Crafting keys: build in front of Wren.
  const bx = p.x + p.facing * 56;
  const by = p.y + 30;
  for (const [code, key] of [['Digit1', 'campfire'], ['Digit2', 'torch'], ['Digit3', 'spikes'], ['Digit4', 'meal']]) {
    if (wasPressed(input, code)) {
      const res = tryCraft(w, p, key, bx, by);
      showToast(res.message);
      playSound(res.ok ? 'craft' : 'error');
      if (res.ok && key === 'campfire') burst(game.particles, bx, by, 'spark', 14);
    }
  }
  if (wasPressed(input, 'KeyQ')) {
    const res = eatBerry(p);
    showToast(res.message);
    playSound(res.ok ? 'eat' : 'error');
  }
  if (wasPressed(input, 'KeyE')) {
    const res = eatMeal(p);
    showToast(res.message);
    playSound(res.ok ? 'eat' : 'error');
  }
  if (wasPressed(input, 'KeyM')) {
    const m = toggleMute();
    showToast(m ? 'Sound off.' : 'Sound on.');
  }
  if (wasPressed(input, 'Escape')) {
    game.state = 'paused';
    clearPresses(input);
  }

  if (p.health <= 0) {
    p.health = 0;
    game.state = 'over';
    game.best = Math.max(game.best, w.day - 1);
    saveBest(game.best);
    setNightDrone(false);
    if (!game.deathCause) game.deathCause = 'The valley kept Wren.';
  }
}

function updateTitle(dt) {
  game.time += dt;
  game.world.time = 30 + Math.sin(game.time * 0.05) * 4;
  updateCamera(game.camera, game.player, dt);
  if (wasPressed(input, 'Enter') || input.clickedAt) startPlay();
}

function updatePaused() {
  if (wasPressed(input, 'Escape') || wasPressed(input, 'Enter')) {
    game.state = 'play';
    clearPresses(input);
  }
}

function updateOver() {
  if (wasPressed(input, 'KeyR')) restart();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.state === 'title') updateTitle(dt);
  else if (game.state === 'play') updatePlay(dt);
  else if (game.state === 'paused') updatePaused();
  else if (game.state === 'over' || game.state === 'win') updateOver();
  else if (game.state === 'shot') game.time += dt;
  render(ctx, game);
  requestAnimationFrame(frame);
}

if (shotName) {
  poseForShot(game, shotName);
  game.best = 4;
} else {
  document.getElementById('status').textContent = 'Embervale loaded. Press Enter to play.';
}
requestAnimationFrame(frame);
