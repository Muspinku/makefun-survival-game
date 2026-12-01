// Embervale — the pack and the workbench: the inventory, the four recipes
// and the trade-offs they force (wood spent on a fence is wood not spent on
// a fire; berries eaten raw are berries not cooked into a meal).
// One clear job: what Wren carries, what each craft costs, and whether a
// craft is possible right now.

import { RECIPES, MEAL_HUNGER, BERRY_HUNGER, CAMPFIRE_RADIUS } from './config.js';

export const ITEM_NAMES = {
  wood: 'Wood', stone: 'Stone', berry: 'Berry', fiber: 'Fiber', meal: 'Meal',
};

export const ITEM_COLORS = {
  wood: '#b07a3e', stone: '#9aa3ad', berry: '#d94f6a', fiber: '#c9b458', meal: '#e8a34c',
};

export function canAfford(player, recipe) {
  return Object.entries(recipe.cost).every(([item, n]) => (player.inv[item] || 0) >= n);
}

export function missingFor(player, recipe) {
  return Object.entries(recipe.cost)
    .filter(([item, n]) => (player.inv[item] || 0) < n)
    .map(([item, n]) => `${ITEM_NAMES[item]} ${player.inv[item] || 0}/${n}`);
}

/** A meal may only be cooked beside a lit campfire. */
export function mealBlocked(world, player) {
  const near = world.structures.some(
    (s) => s.kind === 'campfire' && s.lit && Math.hypot(s.x - player.x, s.y - player.y) < CAMPFIRE_RADIUS,
  );
  return !near;
}

/**
 * Try to craft `key` ('campfire' | 'torch' | 'spikes' | 'meal') at (x, y).
 * Returns { ok, message } and, on success, spends the cost and places the
 * structure (or the meal, or the lit torch) in the world.
 */
export function tryCraft(world, player, key, x, y) {
  const recipe = RECIPES[key];
  if (!recipe) return { ok: false, message: 'No such recipe.' };
  if (!canAfford(player, recipe)) {
    return { ok: false, message: `Need ${missingFor(player, recipe).join(', ')}.` };
  }
  if (key === 'meal' && mealBlocked(world, player)) {
    return { ok: false, message: 'Cook beside a lit campfire.' };
  }
  for (const [item, n] of Object.entries(recipe.cost)) player.inv[item] -= n;
  if (key === 'campfire') {
    world.structures.push({ kind: 'campfire', x, y, lit: true, flame: 0 });
  } else if (key === 'spikes') {
    world.structures.push({ kind: 'spikes', x, y, hits: 0, broken: false, spent: false });
  } else if (key === 'torch') {
    player.torch = true;
    player.torchFuel = 75;
  } else if (key === 'meal') {
    player.inv.meal += 1;
  }
  return { ok: true, message: `${recipe.name} ready.` };
}

export function eatBerry(player) {
  if ((player.inv.berry || 0) <= 0) return { ok: false, message: 'No berries.' };
  if (player.hunger >= 100) return { ok: false, message: 'Already full.' };
  player.inv.berry -= 1;
  player.hunger = Math.min(100, player.hunger + BERRY_HUNGER);
  return { ok: true, message: 'Ate a berry. +12 hunger.' };
}

export function eatMeal(player) {
  if ((player.inv.meal || 0) <= 0) return { ok: false, message: 'No meals.' };
  if (player.hunger >= 100) return { ok: false, message: 'Already full.' };
  player.inv.meal -= 1;
  player.hunger = Math.min(100, player.hunger + MEAL_HUNGER);
  return { ok: true, message: 'Ate a hot meal. +45 hunger.' };
}

export function inventoryCount(player) {
  return Object.values(player.inv).reduce((a, b) => a + b, 0);
}
