// Embervale — posed states for screenshots.
// One clear job: build a fixed, readable game state for each `?shot=` name,
// from the game's own state and drawing code, so every screenshot is a real
// render of the game — the bright camp at day, the wolf attack at night, a
// gather in progress, and a storm at dusk.
//
// The poses are deterministic: the same shot always builds the same picture.

import { makeWolf } from './entities.js';

function setScene(game, day, time, weather) {
  game.world.day = day;
  game.world.time = time;
  game.world.weather = weather;
  game.world.rain = weather === 'rain' ? 1 : 0;
  game.state = 'shot';
}

function placePlayer(game, x, y, inv) {
  game.player.x = x;
  game.player.y = y;
  game.player.vx = 0;
  game.player.vy = 0;
  Object.assign(game.player.inv, inv);
  game.camera.x = x;
  game.camera.y = y;
}

function addCampfire(game, x, y) {
  game.world.structures.push({ kind: 'campfire', x, y, lit: true, flame: 0 });
}

function addSpikes(game, x, y) {
  game.world.structures.push({ kind: 'spikes', x, y, hits: 0, broken: false, spent: false });
}

function addWolf(game, x, y, state) {
  const w = makeWolf(x, y);
  w.state = state || 'hunt';
  w.howlTimer = 0;
  game.wolves.push(w);
  return w;
}

export function poseForShot(game, shot) {
  game.wolves = [];
  game.world.structures = [];
  game.particles = [];
  game.toast = '';
  game.toastTimer = 0;
  const cx = 1300;
  const cy = 950;

  if (shot === 'cover') {
    // Bright day: Wren at a finished camp — fire lit, fence raised, pack
    // full, a tree half-chopped and a gloomhound watching from the trees.
    setScene(game, 2, 30, 'clear');
    placePlayer(game, cx, cy, { wood: 8, stone: 5, berry: 6, fiber: 4, meal: 1 });
    game.player.health = 100;
    game.player.hunger = 78;
    addCampfire(game, cx + 130, cy + 90);
    addSpikes(game, cx - 190, cy + 40);
    addSpikes(game, cx - 190, cy + 110);
    const w = addWolf(game, cx + 330, cy - 160, 'stalk');
    w.health = 70;
    game.objective = 'Gather by daylight — the hounds come at dusk.';
    game.shotLabel = 'Day 2 — campfire lit, fence raised, the valley provides.';
    return;
  }

  if (shot === 'night') {
    // Deep night: three gloomhounds circle the fire while Wren holds the
    // torch, the campfire's glow the only warm light for miles.
    setScene(game, 3, 122, 'clear');
    placePlayer(game, cx, cy, { wood: 4, stone: 2, berry: 3, fiber: 1, meal: 2 });
    game.player.health = 71;
    game.player.hunger = 54;
    game.player.torch = true;
    game.player.torchFuel = 58;
    addCampfire(game, cx - 40, cy + 120);
    addSpikes(game, cx - 260, cy - 30);
    addWolf(game, cx + 260, cy - 190, 'hunt');
    addWolf(game, cx - 300, cy + 210, 'hunt');
    const close = addWolf(game, cx + 150, cy + 190, 'hunt');
    close.health = 36;
    close.flash = 0.2;
    game.objective = 'Stay by the fire! The gloomhounds are hunting.';
    game.shotLabel = 'Night 3 — the gloomhounds circle the fire.';
    return;
  }

  if (shot === 'gather') {
    // Morning: Wren gathering berries, a pine half-chopped beside the pond,
    // the pack already heavy with wood and stone.
    setScene(game, 1, 22, 'clear');
    placePlayer(game, cx + 40, cy + 30, { wood: 9, stone: 6, berry: 4, fiber: 5, meal: 0 });
    game.player.health = 96;
    game.player.hunger = 82;
    const bush = game.world.nodes.find((n) => n.kind === 'bush' && n.amount > 0);
    if (bush) {
      game.player.x = bush.x - 70;
      game.player.y = bush.y + 20;
      game.player.gatherNode = bush;
      game.player.gather = 0.28;
      game.camera.x = game.player.x;
      game.camera.y = game.player.y;
    }
    addCampfire(game, cx - 260, cy + 190);
    game.objective = 'Gather by daylight — the hounds come at dusk.';
    game.shotLabel = 'Gather by day — wood, stone and berries become fire and food.';
    return;
  }

  if (shot === 'storm') {
    // Dusk storm: rain, fog, a broken fence and two wolves closing in while
    // Wren's health and hunger both run low.
    setScene(game, 4, 96, 'rain');
    placePlayer(game, cx, cy, { wood: 2, stone: 1, berry: 1, fiber: 0, meal: 1 });
    game.player.health = 58;
    game.player.hunger = 41;
    game.player.torch = true;
    game.player.torchFuel = 22;
    addCampfire(game, cx + 60, cy + 150);
    const broken = { kind: 'spikes', x: cx - 230, y: cy + 60, hits: 2, broken: true, spent: true };
    game.world.structures.push(broken);
    addSpikes(game, cx - 230, cy - 10);
    addWolf(game, cx - 330, cy - 160, 'hunt');
    addWolf(game, cx + 300, cy + 240, 'hunt');
    game.objective = 'Hold the fence until dawn — night 4 is almost here.';
    game.shotLabel = 'Dusk storm — hold the fence until dawn.';
    return;
  }

  // Unknown shot: the bright camp, like the cover.
  poseForShot(game, 'cover');
}
