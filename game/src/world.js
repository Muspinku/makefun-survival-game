// Embervale — the valley itself: its trees, rocks, berry bushes and grass,
// its pond and standing stones, the day-night clock and the weather.
// One clear job: build the world from a seed and answer what the light,
// the hour and the sky are doing right now.

import {
  WORLD_W, WORLD_H, DAY_LENGTH, DAY_FRACTION,
  TREE_COUNT, ROCK_COUNT, BUSH_COUNT, GRASS_COUNT,
} from './config.js';
import { makeRandom } from './random.js';

export function makeWorld(seed) {
  const rng = makeRandom(seed);
  const world = {
    seed,
    rng,
    day: 1,
    time: 18,
    weather: 'clear',
    weatherTimer: 55,
    rain: 0,
    nodes: [],
    structures: [],
    pond: { x: WORLD_W * 0.74, y: WORLD_H * 0.3, r: 150 },
    stones: [],
  };
  scatterNodes(world, rng);
  placeStandingStones(world, rng);
  return world;
}

function scatterNodes(world, rng) {
  const spots = [];
  const farFrom = (x, y, min) => spots.every((s) => (s.x - x) ** 2 + (s.y - y) ** 2 > min * min);
  const place = (kind, count, minGap) => {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 40) {
      tries++;
      const x = rng.range(90, WORLD_W - 90);
      const y = rng.range(90, WORLD_H - 90);
      const dPond = Math.hypot(x - world.pond.x, y - world.pond.y);
      if (dPond < world.pond.r + 70) continue;
      if (Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < 190) continue;
      if (!farFrom(x, y, minGap)) continue;
      spots.push({ x, y });
      world.nodes.push({
        kind,
        x,
        y,
        amount: kind === 'tree' ? 3 : kind === 'rock' ? 3 : kind === 'bush' ? 3 : 2,
        max: kind === 'tree' ? 3 : kind === 'rock' ? 3 : kind === 'bush' ? 3 : 2,
        sway: rng.range(0, Math.PI * 2),
        size: rng.range(0.85, 1.25),
      });
      placed++;
    }
  };
  place('tree', TREE_COUNT, 96);
  place('rock', ROCK_COUNT, 110);
  place('bush', BUSH_COUNT, 100);
  place('grass', GRASS_COUNT, 70);
}

function placeStandingStones(world, rng) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + rng.range(-0.2, 0.2);
    world.stones.push({
      x: WORLD_W / 2 + Math.cos(a) * 210,
      y: WORLD_H / 2 + Math.sin(a) * 170,
      h: rng.range(46, 78),
      tilt: rng.range(-0.12, 0.12),
    });
  }
}

/** 0..1 through the day: 0 is dawn, DAY_FRACTION is dusk. */
export function dayProgress(world) {
  return world.time / DAY_LENGTH;
}

export function isNight(world) {
  return dayProgress(world) >= DAY_FRACTION;
}

/** 0 at noon, 1 at deep night: how dark the world is. */
export function darkness(world) {
  const p = dayProgress(world);
  if (p < 0.55) return 0;
  if (p < DAY_FRACTION) return (p - 0.55) / (DAY_FRACTION - 0.55) * 0.55;
  if (p < 0.86) return 0.55 + (p - DAY_FRACTION) / 0.2 * 0.45;
  return 1 - (p - 0.86) / 0.14 * 0.55;
}

export function clockLabel(world) {
  const p = dayProgress(world);
  const hour = Math.floor(6 + p * 18) % 24;
  const min = Math.floor(((6 + p * 18) % 1) * 60);
  return `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function advanceWorld(world, dt) {
  world.time += dt;
  if (world.time >= DAY_LENGTH) {
    world.time -= DAY_LENGTH;
    world.day += 1;
  }
  world.weatherTimer -= dt;
  if (world.weatherTimer <= 0) {
    world.weatherTimer = world.rng.range(40, 90);
    world.weather = world.rng.pick(['clear', 'clear', 'clear', 'rain', 'fog', 'wind']);
  }
  const target = world.weather === 'rain' ? 1 : 0;
  world.rain += (target - world.rain) * Math.min(1, dt * 0.8);
}

/** Nodes of a kind, nearest first to (x, y). */
export function nearestNodes(world, kind, x, y, maxDist) {
  return world.nodes
    .filter((n) => n.kind === kind && n.amount > 0 && Math.hypot(n.x - x, n.y - y) <= maxDist)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
}

/** A node gives one unit of its resource and shrinks; empty ones regrow. */
export function harvestNode(node) {
  if (node.amount <= 0) return null;
  node.amount -= 1;
  return node.kind === 'tree' ? 'wood' : node.kind === 'rock' ? 'stone' : node.kind === 'bush' ? 'berry' : 'fiber';
}

/** At each dawn, empty nodes grow one unit back. */
export function regrowNodes(world) {
  for (const n of world.nodes) {
    if (n.amount < n.max && world.rng.next() < 0.6) n.amount += 1;
  }
}
