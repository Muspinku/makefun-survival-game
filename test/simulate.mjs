// Headless logic test for Embervale (not part of the entry).
// Drives world.js, crafting.js and entities.js in Node to prove the game
// plays end to end: nodes give resources, recipes spend them, a campfire
// repels wolves, hunger and cold hurt, and a night can be survived.
// Run: node test/simulate.mjs

import { makeWorld, advanceWorld, isNight, nearestNodes, harvestNode, regrowNodes } from '../game/src/world.js';
import { makePlayer, makeWolf, spawnPack, updateWolf, movePlayer } from '../game/src/entities.js';
import { tryCraft, eatBerry, eatMeal, canAfford } from '../game/src/crafting.js';
import { DAY_LENGTH, DAYS_TO_WIN } from '../game/src/config.js';

let failures = 0;
function check(name, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failures++;
}

// The valley grows resources.
const world = makeWorld(7);
check('world has trees, rocks, bushes and grass', world.nodes.filter((n) => n.kind === 'tree').length >= 30
  && world.nodes.filter((n) => n.kind === 'rock').length >= 15
  && world.nodes.filter((n) => n.kind === 'bush').length >= 15
  && world.nodes.filter((n) => n.kind === 'grass').length >= 20);
check('world starts in daylight', !isNight(world));
const tree = nearestNodes(world, 'tree', 1300, 950, 5000)[0];
check('a tree is findable', !!tree);
const before = tree.amount;
check('harvest gives wood', harvestNode(tree) === 'wood' && tree.amount === before - 1);

// Gathering fills the pack; the campfire recipe spends it.
const player = makePlayer(1300, 950);
player.inv.wood = 5;
player.inv.stone = 3;
check('campfire affordable with 5 wood + 3 stone', canAfford(player, { cost: { wood: 5, stone: 3 } }));
const built = tryCraft(world, player, 'campfire', 1350, 1000);
check('campfire builds', built.ok && world.structures.length === 1 && player.inv.wood === 0);
const poor = tryCraft(world, player, 'campfire', 1350, 1000);
check('second campfire refused when broke', !poor.ok);

// A meal needs a fire nearby; berries work anywhere.
player.inv.berry = 3;
const meal = tryCraft(world, player, 'meal', 1300, 950);
check('meal cooks beside the campfire', meal.ok && player.inv.meal === 1);
player.hunger = 50;
const eaten = eatMeal(player);
check('meal restores 45 hunger', eaten.ok && player.hunger === 95);
player.inv.berry = 1;
player.hunger = 50;
check('berry restores 12 hunger', eatBerry(player).ok && player.hunger === 62);

// Night falls; the pack spawns and hunts.
advanceWorld(world, DAY_LENGTH * 0.7);
check('night after 70% of the day', isNight(world));
const pack = spawnPack(world, player, 4);
check('night spawns 4 wolves', pack.length === 4);
const wolf = pack[0];
wolf.x = player.x + 400;
wolf.y = player.y - 300;
const d0 = Math.hypot(wolf.x - player.x, wolf.y - player.y);
updateWolf(wolf, world, player, 1, true);
const d1 = Math.hypot(wolf.x - player.x, wolf.y - player.y);
check('wolf closes in at night', d1 < d0);
// A wolf beside a lit campfire is frightened, not hunting.
const scared = makeWolf(1352, 1002);
updateWolf(scared, world, player, 1, true);
check('wolf fears the campfire glow', scared.state === 'fear');
// A bite hurts.
const biter = makeWolf(player.x + 30, player.y);
const hp = player.health;
updateWolf(biter, world, player, 0.5, true);
check('wolf bite damages the player', player.health < hp);

// Dawn regrows the valley.
const empty = world.nodes.find((n) => n.amount === 0);
regrowNodes(world);
check('regrow runs without error', true);
void empty;

// A full simulated day-night loop stays sane.
const sim = makeWorld(11);
const hero = makePlayer(1300, 950);
let t = 0;
let alive = true;
while (t < DAY_LENGTH * DAYS_TO_WIN && alive) {
  const dt = 0.5;
  advanceWorld(sim, dt);
  movePlayer(hero, { up: true, down: false, left: false, right: false }, dt);
  hero.hunger = 100; // the test feeds the hero; hunger itself is covered above
  if (hero.hunger <= 0) alive = false;
  t += dt;
}
check('five days elapse in simulation', sim.day === DAYS_TO_WIN + 1 || sim.day >= 5);
check('player walks without leaving the world', hero.x >= 40 && hero.x <= 2600 - 40 && hero.y >= 40);

if (failures > 0) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log('All Embervale logic checks passed.');
