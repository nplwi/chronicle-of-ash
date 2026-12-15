export const TILE_SIZE = 32;
export const MAP_COLS = 32;
export const MAP_ROWS = 22;

export type TileType =
  | 'grass'
  | 'dirt'
  | 'fence'
  | 'wall'
  | 'tavern_wall'
  | 'tavern_roof'
  | 'tavern_door'
  | 'warehouse_roof'
  | 'warehouse_wall'
  | 'kiln'
  | 'stall'
  | 'wilds_path'
  | 'spike_trap'
  | 'chasm'
  | 'dungeon_gate'
  | 'water';

/**
 * Tile collision rules:
 * - 'open': walkable on ground
 * - 'low': blocked on ground, jumpable via Spacebar (2.5D Z-axis hop)
 * - 'solid': always blocked
 */
export type TileCollision = 'open' | 'low' | 'solid';

export const TILE_COLLISION: Record<TileType, TileCollision> = {
  grass: 'open',
  dirt: 'open',
  wilds_path: 'open',
  tavern_door: 'open',
  fence: 'low',
  wall: 'solid',
  tavern_wall: 'solid',
  tavern_roof: 'solid',
  warehouse_roof: 'solid',
  warehouse_wall: 'solid',
  kiln: 'solid',
  stall: 'solid',
  spike_trap: 'open',
  chasm: 'open',
  dungeon_gate: 'solid',
  water: 'solid',
};

export type EntityKind =
  | 'npc'
  | 'scholar'
  | 'trainer_captain'
  | 'trainer_smith'
  | 'anvil'
  | 'alchemy_table'
  | 'overland_gate'
  | 'blood_altar'
  | 'storage_chest'
  | 'player_stall'
  | 'bounty_board'
  | 'locked_chest'
  | 'jail_rocks'
  | 'jail_warden'
  | 'sewer_grate'
  | 'job_sweep'
  | 'job_haul'
  | 'job_charcoal'
  | 'tavern'
  | 'market'
  | 'tree'
  | 'ore'
  | 'herb'
  | 'wilds'
  | 'dungeon_entrance'
  | 'dungeon_lever'
  | 'dungeon_stairs'
  | 'dungeon_chest'
  | 'dungeon_exit'
  | 'fishing_spot'
  | 'town_hall';

export interface WorldEntity {
  id: string;
  kind: EntityKind;
  name: string;
  subtitle: string;
  tx: number;
  ty: number;
  strikeable: boolean;
  solidRadius: number;
}

// 32 cols x 22 rows
// . = grass, , = dirt road, f = wooden fence (jumpable), # = stone wall
// T = tavern roof, W = tavern wall, D = tavern door
// R = warehouse roof, B = warehouse wall
// K = charcoal kiln, M = merchant stall, p = path to wilds
const RAW_MAP: string[] = [
  '################################',
  '#...TTTTTTT....###,,,,###......#',
  '#...TTTTTTT....#.#,,,,#.#.RRRR.#',
  '#...WWWWWWW....#.#,,,,#.#.RRRR.#',
  '#...WWWDDWW....###,,,,###.BBBB.#',
  '#...,,,,,,,.......,,,,.........#',
  '#..,,,,,,,,,,,,,,,....M........#',
  '#..,,,fffff,,,,,,,.............#',
  '#..,,,............,,,....,,,...#',
  '#..,,,...K...K....,,,....,,,...#',
  '#..,,,............,,,..f.,,,...#',
  '#..,,,,,,,,,,,,,,,,,,,,,,......#',
  '#......,,,.....................#',
  '#......,,,......fffff..........#',
  '#......,,,.....................#',
  '#..pppp,,,.....................#',
  '#..pppp...............ffff.....#',
  '#..pppp........................#',
  '#..............................#',
  '#..............................#',
  '#..............................#',
  '################################',
];

const CHAR_TO_TILE: Record<string, TileType> = {
  '.': 'grass',
  ',': 'dirt',
  f: 'fence',
  '#': 'wall',
  T: 'tavern_roof',
  W: 'tavern_wall',
  D: 'tavern_door',
  R: 'warehouse_roof',
  B: 'warehouse_wall',
  K: 'kiln',
  M: 'stall',
  p: 'wilds_path',
};

export const ASHFORD_GRID: TileType[][] = RAW_MAP.map((row) =>
  row
    .slice(0, MAP_COLS)
    .split('')
    .map((ch) => CHAR_TO_TILE[ch] ?? 'grass')
);

export const INITIAL_WORLD_ENTITIES: WorldEntity[] = [
  {
    id: 'tavern_door',
    kind: 'tavern',
    name: 'The Cindered Tankard',
    subtitle: 'Inn & Tavern — Rest, rent a bed, or buy hot stew',
    tx: 7.5,
    ty: 4.5,
    strikeable: false,
    solidRadius: 0,
  },
  {
    id: 'gate_guard',
    kind: 'npc',
    name: 'Watchman Bram',
    subtitle: 'Town Gate Sentry',
    tx: 16.5,
    ty: 5.5,
    strikeable: false,
    solidRadius: 11,
  },
  {
    id: 'dirt_pile_1',
    kind: 'job_sweep',
    name: 'Ash-Choked Gate Road',
    subtitle: 'Odd Job — Sweep Streets (+2h, -15 STA, 8-14g)',
    tx: 19.5,
    ty: 5.5,
    strikeable: false,
    solidRadius: 0,
  },
  {
    id: 'dirt_pile_2',
    kind: 'job_sweep',
    name: 'Drifted Cobble Ash',
    subtitle: 'Odd Job — Sweep Streets (+2h, -15 STA, 8-14g)',
    tx: 11.5,
    ty: 6.5,
    strikeable: false,
    solidRadius: 0,
  },
  {
    id: 'warehouse_crates',
    kind: 'job_haul',
    name: 'Warehouse Crates',
    subtitle: 'Odd Job — Haul Crates (+3h, -25 STA, 15-22g)',
    tx: 27.5,
    ty: 5.5,
    strikeable: false,
    solidRadius: 13,
  },
  {
    id: 'market_stall',
    kind: 'market',
    name: 'General Merchant Stall',
    subtitle: 'Sell ore/timber/herbs & buy starter tools',
    tx: 22.5,
    ty: 6.5,
    strikeable: false,
    solidRadius: 14,
  },
  {
    id: 'charcoal_sacks',
    kind: 'job_charcoal',
    name: 'Kiln Charcoal Sacks',
    subtitle: 'Odd Job — Stack Charcoal (+2h, -18 STA, 10-15g)',
    tx: 11.5,
    ty: 9.5,
    strikeable: false,
    solidRadius: 11,
  },
  {
    id: 'tree_1',
    kind: 'tree',
    name: 'Ash-Wood Birch',
    subtitle: 'Timber — Strike [Click/J] or [E] to chop',
    tx: 4.5,
    ty: 12.5,
    strikeable: true,
    solidRadius: 13,
  },
  {
    id: 'tree_2',
    kind: 'tree',
    name: 'Ash-Wood Pine',
    subtitle: 'Timber — Strike [Click/J] or [E] to chop',
    tx: 13.5,
    ty: 14.5,
    strikeable: true,
    solidRadius: 13,
  },
  {
    id: 'tree_3',
    kind: 'tree',
    name: 'Gnarled Ash-Oak',
    subtitle: 'Timber — Strike [Click/J] or [E] to chop',
    tx: 26.5,
    ty: 15.5,
    strikeable: true,
    solidRadius: 13,
  },
  {
    id: 'ore_vein_1',
    kind: 'ore',
    name: 'Bog-Iron Vein',
    subtitle: 'Mineral — Strike [Click/J] or [E] to mine',
    tx: 22.5,
    ty: 13.5,
    strikeable: true,
    solidRadius: 13,
  },
  {
    id: 'ore_vein_2',
    kind: 'ore',
    name: 'Deep Shale Vein',
    subtitle: 'Mineral — Strike [Click/J] or [E] to mine',
    tx: 28.5,
    ty: 18.5,
    strikeable: true,
    solidRadius: 13,
  },
  {
    id: 'herb_1',
    kind: 'herb',
    name: 'Wild Herb Patch',
    subtitle: 'Forage — Strike [Click/J] or [E] to gather',
    tx: 11.5,
    ty: 17.5,
    strikeable: true,
    solidRadius: 0,
  },
  {
    id: 'herb_2',
    kind: 'herb',
    name: 'Marsh-Mint Cluster',
    subtitle: 'Forage — Strike [Click/J] or [E] to gather',
    tx: 18.5,
    ty: 18.5,
    strikeable: true,
    solidRadius: 0,
  },
  {
    id: 'wilds_sign',
    kind: 'wilds',
    name: 'Path to the Wilds',
    subtitle: 'Weathered Mile-Marker — Scout the Grey Marches',
    tx: 4.5,
    ty: 16.5,
    strikeable: false,
    solidRadius: 10,
  },
];

export const PLAYER_SPAWN = {
  x: 13.5 * TILE_SIZE,
  y: 6.5 * TILE_SIZE,
};
