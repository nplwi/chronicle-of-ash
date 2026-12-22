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
  | 'town_hall'
  | 'royal_quartermaster'
  | 'jail_cot'
  | 'jail_door'
  | 'companion'
  | 'citizen'
  | 'racial_quest_npc'
  | 'estate_door'
  | 'estate_exit'
  | 'estate_blueprint'
  | 'estate_bed'
  | 'estate_spouse'
  | 'estate_mannequin'
  | 'estate_hearth'
  | 'ancient_obelisk'
  | 'arena_master'
  | 'night_broker'
  | 'spire_gate'
  | 'spire_stairs'
  | 'spire_shrine'
  | 'spire_chest'
  | 'garden_plot';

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

// 32 cols x 22 rows — Structured 4-District Ashford Layout:
// North: Overland Gate (x=14..17) & Town Hall (x=20)
// Center: Cobblestone Town Square Plaza (x=12..19, y=5..9)
// West: Tavern & Residential Ward (x=3..10) w/ continuous fence & entry gate
// East: Market Row (y=5..7) & Artisan Forge Quarter (y=9..12)
// South: Riverbank Fishing Pier (SW), Woodlot Grove, Quarry Outcrop (SE)
const RAW_MAP: string[] = [
  '################################',
  '#..TTTTTTT....pppp.......RRRR..#',
  '#..TTTTTTT....pppp.......RRRR..#',
  '#..WWWWWWW....pppp.......BBBB..#',
  '#..WWWDWWW....pppp.............#',
  '#..,,,,,,,,,,,,,,,,,,..M.M.....#',
  '#..,,,,,,,,pppppppp,,,,,,,,,,,,#',
  '#..ff,,ff..pppppppp..,,,,,,,,,,#',
  '#..........pppppppp..,,,.......#',
  '#..........pppppppp..,,,,,,,,,p#',
  '#..........,,,,,,,,...K.K,,,,,p#',
  '#..............,,,...,,,,,,,,,p#',
  '#..............,,,...,,,,,,,,,p#',
  '#....fffff.....,,,.............#',
  '#..............................#',
  '#..............................#',
  '#..............................#',
  '#..............................#',
  '#~~~...........................#',
  '#~~~......................###..#',
  '#~~~......................###..#',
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
  '~': 'water',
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
    subtitle: 'Inn & Tavern — Rest, cook hearth meals, or hire companions',
    tx: 6.5,
    ty: 4.5,
    strikeable: false,
    solidRadius: 0,
  },
  {
    id: 'gate_guard',
    kind: 'npc',
    name: 'Watchman Bram',
    subtitle: 'North Gate Sentry',
    tx: 13.5,
    ty: 3.5,
    strikeable: false,
    solidRadius: 11,
  },
  {
    id: 'dirt_pile_1',
    kind: 'job_sweep',
    name: 'Plaza Ash Sweep',
    subtitle: 'Odd Job — Sweep Streets (+2h, -15 STA, 8-14g)',
    tx: 13.5,
    ty: 8.5,
    strikeable: false,
    solidRadius: 0,
  },
  {
    id: 'dirt_pile_2',
    kind: 'job_sweep',
    name: 'Market Avenue Sweep',
    subtitle: 'Odd Job — Sweep Streets (+2h, -15 STA, 8-14g)',
    tx: 21.5,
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
    ty: 4.5,
    strikeable: false,
    solidRadius: 12,
  },
  {
    id: 'market_stall',
    kind: 'market',
    name: 'General Merchant Stall',
    subtitle: 'Sell ore/timber/herbs & buy starter tools',
    tx: 23.5,
    ty: 5.5,
    strikeable: false,
    solidRadius: 12,
  },
  {
    id: 'charcoal_sacks',
    kind: 'job_charcoal',
    name: 'Kiln Charcoal Sacks',
    subtitle: 'Odd Job — Stack Charcoal (+2h, -18 STA, 10-15g)',
    tx: 23.5,
    ty: 11.5,
    strikeable: false,
    solidRadius: 10,
  },
  {
    id: 'tree_1',
    kind: 'tree',
    name: 'Ash-Wood Birch',
    subtitle: 'Woodlot — Strike [Click/J] or [E] to chop',
    tx: 6.5,
    ty: 15.0,
    strikeable: true,
    solidRadius: 12,
  },
  {
    id: 'tree_2',
    kind: 'tree',
    name: 'Ash-Wood Pine',
    subtitle: 'Woodlot — Strike [Click/J] or [E] to chop',
    tx: 9.0,
    ty: 16.0,
    strikeable: true,
    solidRadius: 12,
  },
  {
    id: 'tree_3',
    kind: 'tree',
    name: 'Gnarled Ash-Oak',
    subtitle: 'Woodlot — Strike [Click/J] or [E] to chop',
    tx: 7.5,
    ty: 17.5,
    strikeable: true,
    solidRadius: 12,
  },
  {
    id: 'ore_vein_1',
    kind: 'ore',
    name: 'Bog-Iron Vein',
    subtitle: 'Quarry Outcrop — Strike [Click/J] or [E] to mine',
    tx: 25.5,
    ty: 17.5,
    strikeable: true,
    solidRadius: 12,
  },
  {
    id: 'ore_vein_2',
    kind: 'ore',
    name: 'Deep Shale Vein',
    subtitle: 'Quarry Outcrop — Strike [Click/J] or [E] to mine',
    tx: 28.5,
    ty: 17.5,
    strikeable: true,
    solidRadius: 12,
  },
  {
    id: 'herb_1',
    kind: 'herb',
    name: 'Wild Herb Patch',
    subtitle: 'Meadow Grove — Strike [Click/J] or [E] to gather',
    tx: 11.5,
    ty: 16.5,
    strikeable: true,
    solidRadius: 0,
  },
  {
    id: 'herb_2',
    kind: 'herb',
    name: 'Marsh-Mint Cluster',
    subtitle: 'Meadow Grove — Strike [Click/J] or [E] to gather',
    tx: 13.5,
    ty: 17.5,
    strikeable: true,
    solidRadius: 0,
  },
  {
    id: 'wilds_sign',
    kind: 'wilds',
    name: 'East Gate Signpost -> Wilds',
    subtitle: 'East: Ashford Sewers (Lv.1-5) -> Whispering Woods (Lv.5-15)',
    tx: 28.5,
    ty: 9.5,
    strikeable: false,
    solidRadius: 10,
  },
];

export const PLAYER_SPAWN = {
  x: 15.5 * TILE_SIZE,
  y: 7.5 * TILE_SIZE,
};
