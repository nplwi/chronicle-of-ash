import {
  ASHFORD_GRID,
  INITIAL_WORLD_ENTITIES,
  MAP_COLS,
  MAP_ROWS,
  PLAYER_SPAWN,
  TILE_SIZE,
  type TileType,
  type WorldEntity,
} from './ashfordMap';

export interface ZonePortal {
  id: string;
  label: string;
  tx: number;
  ty: number;
  targetZoneId: string;
  targetSpawnTx: number;
  targetSpawnTy: number;
}

export interface MonsterSpawnDef {
  archetypeId: string;
  tx: number;
  ty: number;
}

export interface ZoneDefinition {
  id: string;
  name: string;
  levelRange: string;
  region: string;
  cols: number;
  rows: number;
  grid: TileType[][];
  entities: WorldEntity[];
  portals: ZonePortal[];
  monsterSpawns: MonsterSpawnDef[];
  defaultSpawn: { x: number; y: number };
  ambientBg: string;
}

function buildGrid(rows: string[]): TileType[][] {
  const map: Record<string, TileType> = {
    '.': 'grass',
    ',': 'dirt',
    f: 'fence',
    '#': 'wall',
    p: 'wilds_path',
  };
  return rows.map((r) => r.split('').map((ch) => map[ch] ?? 'grass'));
}

// Extended Ashford entities with Bookstore Scholar, Guard Captain Aldric, and Blacksmith Torin
const ASHFORD_ENTITIES: WorldEntity[] = [
  ...INITIAL_WORLD_ENTITIES,
  {
    id: 'scholar_npc',
    kind: 'scholar',
    name: "Scholar Veren's Bookstall",
    subtitle: 'Bookstore — Buy Skill Books [Manuals & Primers]',
    tx: 9.5,
    ty: 5.5,
    strikeable: false,
    solidRadius: 11,
  },
  {
    id: 'captain_aldric',
    kind: 'trainer_captain',
    name: 'Captain Aldric',
    subtitle: 'Guard Captain — Combat Training Quest',
    tx: 16.5,
    ty: 8.5,
    strikeable: false,
    solidRadius: 11,
  },
  {
    id: 'blacksmith_torin',
    kind: 'trainer_smith',
    name: 'Master Torin',
    subtitle: 'Village Blacksmith — Smithing Training Quest',
    tx: 25.5,
    ty: 9.5,
    strikeable: false,
    solidRadius: 11,
  },
];

const SEWERS_GRID = buildGrid([
  '########################',
  '#,,,,..............,,,,#',
  '#,,,,..fff......fff,,,,#',
  '#......fff......fff....#',
  '#..,,,,,,,,,,,,,,,,,,..#',
  '#..,,,............,,,..#',
  '#..,,,...######...,,,..#',
  '#..,,,...#....#...,,,..#',
  '#..,,,............,,,..#',
  '#..,,,,,,,,,,,,,,,,,,..#',
  '#......fff......fff....#',
  '#..pppp............pppp#',
  '#..pppp............pppp#',
  '########################',
]);

const WOODS_GRID = buildGrid([
  '##########################',
  '#..,,,,,,,,,,,,,,,,,,,,..#',
  '#..,,,....f......f..,,,..#',
  '#..,,,..............,,,..#',
  '#pppp,,,...####...,,,pppp#',
  '#pppp,,,...#..#...,,,pppp#',
  '#..,,,..............,,,..#',
  '#..,,,..ffff..ffff..,,,..#',
  '#..,,,,,,,,,,,,,,,,,,,,..#',
  '#........................#',
  '#....f..............f....#',
  '#........................#',
  '##########################',
]);

const CRAGS_GRID = buildGrid([
  '##########################',
  '#..,,,,,,,,,,,,,,,,,,,,..#',
  '#..,,,..####..####..,,,..#',
  '#..,,,..............,,,..#',
  '#pppp,,,..........,,,pppp#',
  '#pppp,,,...####...,,,pppp#',
  '#..,,,..............,,,..#',
  '#..,,,..####..####..,,,..#',
  '#..,,,,,,,,,,,,,,,,,,,,..#',
  '#........................#',
  '##########################',
]);

const RIFT_GRID = buildGrid([
  '########################',
  '#,,,,,,,,,,,,,,,,,,,,,,#',
  '#,,,................,,,#',
  '#,,,...##......##...,,,#',
  '#pppp..............pppp#',
  '#pppp..............pppp#',
  '#,,,...##......##...,,,#',
  '#,,,................,,,#',
  '#,,,,,,,,,,,,,,,,,,,,,,#',
  '########################',
]);

export const WORLD_ZONES: Record<string, ZoneDefinition> = {
  ashford_outskirts: {
    id: 'ashford_outskirts',
    name: 'Ashford Outskirts & Town Gate',
    levelRange: 'Safe Zone',
    region: 'The Grey Marches',
    cols: MAP_COLS,
    rows: MAP_ROWS,
    grid: ASHFORD_GRID,
    entities: ASHFORD_ENTITIES,
    defaultSpawn: PLAYER_SPAWN,
    ambientBg: '#2A2521',
    portals: [
      {
        id: 'to_sewers',
        label: 'Ashford Sewers & Brush (Lv. 1-5)',
        tx: 4.5,
        ty: 17.5,
        targetZoneId: 'ashford_sewers',
        targetSpawnTx: 3.5,
        targetSpawnTy: 2.5,
      },
      {
        id: 'to_woods_east',
        label: 'Whispering Woods (Lv. 5-15)',
        tx: 29.5,
        ty: 11.5,
        targetZoneId: 'whispering_woods',
        targetSpawnTx: 2.5,
        targetSpawnTy: 4.5,
      },
    ],
    monsterSpawns: [],
  },

  ashford_sewers: {
    id: 'ashford_sewers',
    name: 'Ashford Sewers & Brush',
    levelRange: 'Lv. 1–5',
    region: 'Sub-Gate Culverts',
    cols: 24,
    rows: 14,
    grid: SEWERS_GRID,
    entities: [],
    defaultSpawn: { x: 3.5 * TILE_SIZE, y: 2.5 * TILE_SIZE },
    ambientBg: '#1D221E',
    portals: [
      {
        id: 'sewers_to_town',
        label: 'Return to Ashford Outskirts',
        tx: 3.5,
        ty: 1.5,
        targetZoneId: 'ashford_outskirts',
        targetSpawnTx: 4.5,
        targetSpawnTy: 16.0,
      },
      {
        id: 'sewers_to_woods',
        label: 'Whispering Woods (Lv. 5-15)',
        tx: 21.5,
        ty: 11.5,
        targetZoneId: 'whispering_woods',
        targetSpawnTx: 2.5,
        targetSpawnTy: 4.5,
      },
    ],
    monsterSpawns: [
      { archetypeId: 'giant_rat', tx: 8.5, ty: 4.5 },
      { archetypeId: 'giant_rat', tx: 16.5, ty: 4.5 },
      { archetypeId: 'ash_slime', tx: 12.5, ty: 9.5 },
      { archetypeId: 'giant_rat', tx: 7.5, ty: 9.5 },
      { archetypeId: 'ash_slime', tx: 18.5, ty: 8.5 },
    ],
  },

  whispering_woods: {
    id: 'whispering_woods',
    name: 'Whispering Woods',
    levelRange: 'Lv. 5–15',
    region: 'Eastern Borderlands',
    cols: 26,
    rows: 13,
    grid: WOODS_GRID,
    entities: [
      {
        id: 'woods_herb',
        kind: 'herb',
        name: 'Moon-Mint Patch',
        subtitle: 'Forage — Strike [Click/J] or [E]',
        tx: 13.5,
        ty: 9.5,
        strikeable: true,
        solidRadius: 0,
      },
    ],
    defaultSpawn: { x: 2.5 * TILE_SIZE, y: 4.5 * TILE_SIZE },
    ambientBg: '#1B241C',
    portals: [
      {
        id: 'woods_to_town',
        label: 'Return to Ashford Outskirts',
        tx: 1.5,
        ty: 4.5,
        targetZoneId: 'ashford_outskirts',
        targetSpawnTx: 28.0,
        targetSpawnTy: 11.5,
      },
      {
        id: 'woods_to_crags',
        label: 'Scorched Crags (Lv. 15-30)',
        tx: 24.5,
        ty: 4.5,
        targetZoneId: 'scorched_crags',
        targetSpawnTx: 2.5,
        targetSpawnTy: 4.5,
      },
    ],
    monsterSpawns: [
      { archetypeId: 'dire_wolf', tx: 8.5, ty: 3.5 },
      { archetypeId: 'dire_wolf', tx: 16.5, ty: 3.5 },
      { archetypeId: 'goblin_scout', tx: 11.5, ty: 8.5 },
      { archetypeId: 'forest_bandit', tx: 19.5, ty: 7.5 },
      { archetypeId: 'goblin_scout', tx: 21.5, ty: 2.5 },
    ],
  },

  scorched_crags: {
    id: 'scorched_crags',
    name: 'Scorched Crags',
    levelRange: 'Lv. 15–30',
    region: 'Cinder Wastes',
    cols: 26,
    rows: 11,
    grid: CRAGS_GRID,
    entities: [
      {
        id: 'crags_ore',
        kind: 'ore',
        name: 'Deep Cinder Vein',
        subtitle: 'Mineral — Strike [Click/J] or [E]',
        tx: 13.5,
        ty: 8.5,
        strikeable: true,
        solidRadius: 13,
      },
    ],
    defaultSpawn: { x: 2.5 * TILE_SIZE, y: 4.5 * TILE_SIZE },
    ambientBg: '#291D1A',
    portals: [
      {
        id: 'crags_to_woods',
        label: 'Whispering Woods (Lv. 5-15)',
        tx: 1.5,
        ty: 4.5,
        targetZoneId: 'whispering_woods',
        targetSpawnTx: 23.0,
        targetSpawnTy: 4.5,
      },
      {
        id: 'crags_to_rift',
        label: 'Abyssal Rift (Lv. 30+)',
        tx: 24.5,
        ty: 4.5,
        targetZoneId: 'abyssal_rift',
        targetSpawnTx: 2.5,
        targetSpawnTy: 4.5,
      },
    ],
    monsterSpawns: [
      { archetypeId: 'crag_ogre', tx: 9.5, ty: 3.5 },
      { archetypeId: 'stone_golem', tx: 16.5, ty: 3.5 },
      { archetypeId: 'wyvern', tx: 20.5, ty: 6.5 },
      { archetypeId: 'crag_ogre', tx: 11.5, ty: 7.5 },
    ],
  },

  abyssal_rift: {
    id: 'abyssal_rift',
    name: 'Abyssal Rift',
    levelRange: 'Lv. 30+ (Boss)',
    region: 'The Sundered Kiln',
    cols: 24,
    rows: 10,
    grid: RIFT_GRID,
    entities: [],
    defaultSpawn: { x: 2.5 * TILE_SIZE, y: 4.5 * TILE_SIZE },
    ambientBg: '#1F1115',
    portals: [
      {
        id: 'rift_to_crags',
        label: 'Scorched Crags (Lv. 15-30)',
        tx: 1.5,
        ty: 4.5,
        targetZoneId: 'scorched_crags',
        targetSpawnTx: 23.0,
        targetSpawnTy: 4.5,
      },
    ],
    monsterSpawns: [
      { archetypeId: 'lesser_demon', tx: 9.5, ty: 2.5 },
      { archetypeId: 'lesser_demon', tx: 9.5, ty: 7.5 },
      { archetypeId: 'archdemon_boss', tx: 17.5, ty: 4.5 },
    ],
  },
};
