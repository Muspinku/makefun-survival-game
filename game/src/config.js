// Embervale — every number the game tunes by.
// One clear job: the constants for the world, the player, the day-night
// rhythm, the wolves, the hunger and the crafting costs, in one place so a
// balance change never means hunting through the logic.

export const WORLD_W = 2600;
export const WORLD_H = 1900;
export const VIEW_W = 1280;
export const VIEW_H = 800;

// A full day lasts 150 seconds: 100 s of daylight, 50 s of night.
export const DAY_LENGTH = 150;
export const DAY_FRACTION = 0.66;
export const DAYS_TO_WIN = 5;

// The player: Wren, the lantern-keeper.
export const PLAYER_SPEED = 215;
export const PLAYER_RADIUS = 20;
export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_MAX_HUNGER = 100;
export const HUNGER_DRAIN_DAY = 0.55;
export const HUNGER_DRAIN_NIGHT = 0.9;
export const STARVE_DAMAGE = 2.2;
export const COLD_DAMAGE = 3.0;
export const COLD_RADIUS = 240;
export const GATHER_RANGE = 96;
export const GATHER_TIME = 0.55;
export const ATTACK_RANGE = 74;
export const ATTACK_DAMAGE = 34;
export const ATTACK_COOLDOWN = 0.42;

// Gloomhounds: the night's threat.
export const WOLF_SPEED = 168;
export const WOLF_SPEED_DAY = 96;
export const WOLF_RADIUS = 22;
export const WOLF_MAX_HEALTH = 70;
export const WOLF_BITE = 12;
export const WOLF_BITE_COOLDOWN = 1.1;
export const WOLF_FEAR_RADIUS = 190;
export const WOLVES_PER_NIGHT = 4;

// What the valley holds, and what each thing gives.
export const TREE_WOOD = 3;
export const ROCK_STONE = 3;
export const BUSH_BERRIES = 3;
export const GRASS_FIBER = 2;
export const TREE_COUNT = 46;
export const ROCK_COUNT = 24;
export const BUSH_COUNT = 22;
export const GRASS_COUNT = 30;
export const RESPAWN_DAY = 3;

// Crafting: what each build costs, and what it does.
export const RECIPES = {
  campfire: { name: 'Campfire', key: '1', cost: { wood: 5, stone: 3 }, desc: 'Light + warmth. Wolves fear its glow.' },
  torch: { name: 'Torch', key: '2', cost: { wood: 2, fiber: 1 }, desc: 'Carry light. Wolves keep their distance.' },
  spikes: { name: 'Spike fence', key: '3', cost: { wood: 4 }, desc: 'Wounds wolves that charge through it.' },
  meal: { name: 'Cooked meal', key: '4', cost: { berry: 3 }, desc: 'Needs a campfire near. Restores 45 hunger.' },
};
export const MEAL_HUNGER = 45;
export const BERRY_HUNGER = 12;
export const SPIKE_DAMAGE = 26;
export const TORCH_RADIUS = 150;
export const CAMPFIRE_RADIUS = 260;
