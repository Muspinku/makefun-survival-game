// Embervale — the living things: Wren the lantern-keeper, the gloomhounds
// that hunt at night, and the sparks, leaves and splinters they throw off.
// One clear job: how each creature moves, fights, fears fire and dies.

import {
  WORLD_W, WORLD_H, PLAYER_SPEED, PLAYER_RADIUS, PLAYER_MAX_HEALTH,
  WOLF_SPEED, WOLF_SPEED_DAY, WOLF_RADIUS, WOLF_MAX_HEALTH, WOLF_BITE,
  WOLF_BITE_COOLDOWN, WOLF_FEAR_RADIUS, SPIKE_DAMAGE,
} from './config.js';

export function makePlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, radius: PLAYER_RADIUS,
    facing: 1, moving: false, walkPhase: 0,
    health: PLAYER_MAX_HEALTH, hunger: 82,
    torch: false, torchFuel: 0,
    swing: 0, swingTarget: null, hurtFlash: 0, gather: 0, gatherNode: null,
    inv: { wood: 0, stone: 0, berry: 2, fiber: 0, meal: 0 },
  };
}

export function makeWolf(x, y) {
  return {
    x, y, vx: 0, vy: 0, radius: WOLF_RADIUS,
    health: WOLF_MAX_HEALTH, biteTimer: 0, howlTimer: 2 + Math.random() * 4,
    state: 'stalk', fear: 0, flash: 0, dead: false, runPhase: Math.random() * 6,
  };
}

/** Spawn the night's pack at the world's edge, away from the campfire. */
export function spawnPack(world, player, count) {
  const pack = [];
  for (let i = 0; i < count; i++) {
    const edge = i % 4;
    const x = edge === 0 ? 60 : edge === 1 ? WORLD_W - 60 : 120 + Math.random() * (WORLD_W - 240);
    const y = edge === 2 ? 60 : edge === 3 ? WORLD_H - 60 : 120 + Math.random() * (WORLD_H - 240);
    const w = makeWolf(x, y);
    // Never drop a wolf on top of the player.
    if (Math.hypot(w.x - player.x, w.y - player.y) < 500) {
      w.x = (w.x + 900) % WORLD_W;
      w.y = (w.y + 700) % WORLD_H;
    }
    pack.push(w);
  }
  return pack;
}

export function movePlayer(player, input, dt) {
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  player.moving = len > 0;
  if (len > 0) {
    dx /= len;
    dy /= len;
    player.x += dx * PLAYER_SPEED * dt;
    player.y += dy * PLAYER_SPEED * dt;
    player.facing = dx !== 0 ? Math.sign(dx) : player.facing;
    player.walkPhase += dt * 11;
  }
  player.x = Math.max(40, Math.min(WORLD_W - 40, player.x));
  player.y = Math.max(40, Math.min(WORLD_H - 40, player.y));
  if (player.swing > 0) player.swing -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  // Gather progress only ticks in doGatherOrAttack, never here, so a gather
  // always takes its full GATHER_TIME.
  if (player.torch) {
    player.torchFuel -= dt;
    if (player.torchFuel <= 0) player.torch = false;
  }
}

function nearestFire(world, x, y) {
  let best = Infinity;
  for (const s of world.structures) {
    if (s.kind !== 'campfire' || !s.lit) continue;
    best = Math.min(best, Math.hypot(s.x - x, s.y - y));
  }
  return best;
}

function nearestSpike(world, wolf) {
  for (const s of world.structures) {
    if (s.kind !== 'spikes') continue;
    if (Math.hypot(s.x - wolf.x, s.y - wolf.y) < 46) return s;
  }
  return null;
}

export function updateWolf(wolf, world, player, dt, night) {
  if (wolf.dead) return;
  if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
  if (wolf.howlTimer > 0) wolf.howlTimer -= dt;
  if (wolf.flash > 0) wolf.flash -= dt;
  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const dist = Math.hypot(dx, dy) || 1;
  const fireDist = nearestFire(world, wolf.x, wolf.y);
  const speed = night ? WOLF_SPEED : WOLF_SPEED_DAY;
  // Fire frightens: a wolf inside a campfire's glow backs away from it.
  if (fireDist < WOLF_FEAR_RADIUS || (player.torch && dist < 150)) {
    wolf.state = 'fear';
    wolf.fear = Math.max(wolf.fear, 0.6);
    const fx = wolf.x - player.x;
    const fy = wolf.y - player.y;
    const fl = Math.hypot(fx, fy) || 1;
    wolf.x += (fx / fl) * speed * 0.7 * dt;
    wolf.y += (fy / fl) * speed * 0.7 * dt;
  } else if (wolf.fear > 0) {
    wolf.fear -= dt;
    wolf.state = 'stalk';
  } else {
    wolf.state = dist < 420 || night ? 'hunt' : 'stalk';
    const chase = wolf.state === 'hunt' ? 1 : 0.45;
    wolf.x += (dx / dist) * speed * chase * dt;
    wolf.y += (dy / dist) * speed * chase * dt;
    wolf.runPhase += dt * 10;
  }
  wolf.x = Math.max(30, Math.min(WORLD_W - 30, wolf.x));
  wolf.y = Math.max(30, Math.min(WORLD_H - 30, wolf.y));
  // Spikes wound a wolf that charges through them.
  const spike = nearestSpike(world, wolf);
  if (spike && !spike.spent) {
    spike.spent = true;
    spike.hits = (spike.hits || 0) + 1;
    wolf.health -= SPIKE_DAMAGE;
    wolf.flash = 0.3;
    if (wolf.health <= 0) wolf.dead = true;
    if (spike.hits >= 2) spike.broken = true;
  }
  // A bite lands when the wolf reaches Wren.
  if (dist < wolf.radius + player.radius + 4 && wolf.biteTimer <= 0 && player.hurtFlash <= 0) {
    wolf.biteTimer = WOLF_BITE_COOLDOWN;
    player.health -= WOLF_BITE;
    player.hurtFlash = 0.5;
    return 'bite';
  }
  return null;
}

// ---- particles: sparks, leaves, splinters, bloodless puffs ----

export function makeParticles() {
  return [];
}

export function burst(particles, x, y, kind, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 130;
    particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      life: 0.5 + Math.random() * 0.5, max: 1, kind,
      size: 2 + Math.random() * 4,
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}
