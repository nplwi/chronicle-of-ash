import { ANCIENT_OBELISKS } from '../data/obelisks';
import {
  TILE_SIZE,
  type TileType,
  type WorldEntity,
} from './ashfordMap';
import {
  buildAshfordKingdomGrid,
  buildGrogKragKingdomGrid,
  buildIgnisAbyssKingdomGrid,
  buildIronholdKingdomGrid,
  buildNocturniaKingdomGrid,
  buildSylvanreachKingdomGrid,
  KINGDOM_COLS,
  KINGDOM_ROWS,
} from './kingdomLayouts';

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
    '~': 'water',
  };
  return rows.map((r) => r.split('').map((ch) => map[ch] ?? 'grass'));
}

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
    cols: KINGDOM_COLS,
    rows: KINGDOM_ROWS,
    grid: buildAshfordKingdomGrid(),
    entities: [
      { id: 'ashford_tavern', kind: 'tavern', name: 'The Charcoal Hearth', subtitle: 'Tavern Ward — Rest, Hearth Cooking & Companions', tx: 11.5, ty: 9.5, strikeable: false, solidRadius: 12 },
      { id: 'ashford_town_hall', kind: 'town_hall', name: 'Ashford Castle & Town Hall', subtitle: 'Royal Promenade — Retire & Enshrine (Lv. 15+)', tx: 31.5, ty: 8.5, strikeable: false, solidRadius: 12 },
      { id: 'ashford_quartermaster', kind: 'royal_quartermaster', name: 'Quartermaster Vance', subtitle: 'Royal Armory — Exclusive Human Kin & Honored Stock', tx: 27.5, ty: 10.5, strikeable: false, solidRadius: 11 },
      { id: 'quest_cedric', kind: 'racial_quest_npc', name: 'Sir Cedric', subtitle: 'Royal Marshal — Human Bloodline Quest', tx: 35.5, ty: 10.5, strikeable: false, solidRadius: 11 },
      { id: 'captain_aldric', kind: 'trainer_captain', name: 'Captain Aldric', subtitle: 'Knight Courtyard — Combat Training Quest', tx: 49.5, ty: 11.5, strikeable: false, solidRadius: 11 },
      { id: 'gate_guard', kind: 'npc', name: 'Watchman Bram', subtitle: 'North Gate Sentry & Caravan Guide', tx: 29.5, ty: 14.5, strikeable: false, solidRadius: 11 },
      { id: 'scholar_elara', kind: 'scholar', name: 'Scholar Elara', subtitle: 'Bookstore & Archives — Skill Books', tx: 21.5, ty: 17.5, strikeable: false, solidRadius: 11 },
      { id: 'market_stall', kind: 'market', name: 'General Merchant Stall', subtitle: 'Market Row — Sell Goods & Buy Starter Tools', tx: 13.5, ty: 17.5, strikeable: false, solidRadius: 12 },
      { id: 'ashford_player_stall', kind: 'player_stall', name: 'Player Merchant Stall', subtitle: 'Market Row — Buy Deed & Sell Goods Daily', tx: 19.5, ty: 17.5, strikeable: false, solidRadius: 11 },
      { id: 'ashford_chest', kind: 'storage_chest', name: 'Personal Storage Chest', subtitle: 'Market Row — Buy Deed & Store Items', tx: 9.5, ty: 17.5, strikeable: false, solidRadius: 10 },
      { id: 'ashford_estate', kind: 'estate_door', name: 'Ashford Townhouse', subtitle: 'Personal Estate — Enter or Purchase Deed (250g)', tx: 16.5, ty: 9.5, strikeable: false, solidRadius: 11 },
      { id: 'ashford_locked_chest', kind: 'locked_chest', name: 'Locked Merchant Strongbox', subtitle: 'Market Row — Lockpick while Sneaking (Risk of Infamy & Guard Aggro)', tx: 22.5, ty: 14.5, strikeable: false, solidRadius: 9 },
      { id: 'ashford_bounty', kind: 'bounty_board', name: 'Town Bounty Board', subtitle: 'Central Stone Plaza — Accept Hunting Contracts', tx: 31.5, ty: 20.5, strikeable: false, solidRadius: 9 },
      { id: 'ashford_caravan', kind: 'overland_gate', name: 'Overland Travel Gate', subtitle: 'North Promenade — Fast Travel Across Kingdoms', tx: 31.5, ty: 3.0, strikeable: false, solidRadius: 10 },
      { id: 'blacksmith_torin', kind: 'trainer_smith', name: 'Master Torin', subtitle: 'Forge Quarter — Smithing Training Quest', tx: 48.5, ty: 31.5, strikeable: false, solidRadius: 11 },
      { id: 'ashford_anvil', kind: 'anvil', name: 'Blacksmithing Anvil', subtitle: 'Forge Quarter — Forge & Repair Gear', tx: 51.5, ty: 31.5, strikeable: false, solidRadius: 10 },
      { id: 'ashford_alchemy', kind: 'alchemy_table', name: 'Alchemy Table', subtitle: 'Forge Quarter — Brew Potions & Enchant', tx: 46.5, ty: 34.5, strikeable: false, solidRadius: 10 },
      { id: 'charcoal_sacks', kind: 'job_charcoal', name: 'Kiln Charcoal Sacks', subtitle: 'Odd Job — Stack Charcoal (+2h, -18 STA, 10-15g)', tx: 54.5, ty: 31.5, strikeable: false, solidRadius: 10 },
      { id: 'dirt_pile_1', kind: 'job_sweep', name: 'Plaza Ash Sweep', subtitle: 'Odd Job — Sweep Streets (+2h, -15 STA, 8-14g)', tx: 28.5, ty: 25.5, strikeable: false, solidRadius: 0 },
      { id: 'dirt_pile_2', kind: 'job_sweep', name: 'Market Avenue Sweep', subtitle: 'Odd Job — Sweep Streets (+2h, -15 STA, 8-14g)', tx: 16.5, ty: 19.5, strikeable: false, solidRadius: 0 },
      { id: 'warehouse_crates', kind: 'job_haul', name: 'Warehouse Crates', subtitle: 'Odd Job — Haul Crates (+3h, -25 STA, 15-22g)', tx: 45.5, ty: 28.5, strikeable: false, solidRadius: 12 },
      { id: 'tree_1', kind: 'tree', name: 'Orchard Ash-Birch', subtitle: 'Orchard Wing — Strike [Click/J] or [E] to chop', tx: 8.5, ty: 33.5, strikeable: true, solidRadius: 12 },
      { id: 'tree_2', kind: 'tree', name: 'Orchard Ash-Pine', subtitle: 'Orchard Wing — Strike [Click/J] or [E] to chop', tx: 11.5, ty: 35.5, strikeable: true, solidRadius: 12 },
      { id: 'ore_1', kind: 'ore', name: 'Quarry Bog-Iron Vein', subtitle: 'East Quarry — Strike [Click/J] or [E] to mine', tx: 57.5, ty: 35.5, strikeable: true, solidRadius: 13 },
      { id: 'herb_1', kind: 'herb', name: 'Orchard Wild Herbs', subtitle: 'Orchard Wing — Strike [Click/J] or [E] to forage', tx: 16.5, ty: 38.5, strikeable: true, solidRadius: 0 },
      { id: 'ashford_fishing_spot', kind: 'fishing_spot', name: 'Ashford Riverbank', subtitle: 'Cast Fishing Rod [E] to catch river fish', tx: 13.5, ty: 41.5, strikeable: false, solidRadius: 10 },
      { id: 'ashford_sign_east', kind: 'wilds', name: 'East Gate Signpost', subtitle: 'East Road -> Whispering Woods (Lv. 5–15)', tx: 60.0, ty: 21.5, strikeable: false, solidRadius: 9 },
      { id: 'ashford_sign_south', kind: 'wilds', name: 'South Gate Signpost', subtitle: 'South Culvert -> Ashford Sewers (Lv. 1–5)', tx: 29.5, ty: 44.5, strikeable: false, solidRadius: 9 },
    ],
    defaultSpawn: { x: 31.5 * TILE_SIZE, y: 23.5 * TILE_SIZE },
    ambientBg: '#2A2521',
    portals: [
      {
        id: 'to_sewers',
        label: 'Ashford Sewers & Brush (Lv. 1-5)',
        tx: 31.5,
        ty: 46.0,
        targetZoneId: 'ashford_sewers',
        targetSpawnTx: 3.5,
        targetSpawnTy: 2.5,
      },
      {
        id: 'to_woods_east',
        label: 'Whispering Woods (Lv. 5-15)',
        tx: 62.0,
        ty: 23.5,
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
    entities: [
      {
        id: 'sewers_sign_west',
        kind: 'wilds',
        name: 'Culvert Signpost',
        subtitle: 'North: Ashford | East: Whispering Woods (Lv. 5–15)',
        tx: 5.5,
        ty: 2.5,
        strikeable: false,
        solidRadius: 9,
      },
    ],
    defaultSpawn: { x: 3.5 * TILE_SIZE, y: 2.5 * TILE_SIZE },
    ambientBg: '#1D221E',
    portals: [
      {
        id: 'sewers_to_town',
        label: 'Return to Ashford Outskirts',
        tx: 3.5,
        ty: 1.5,
        targetZoneId: 'ashford_outskirts',
        targetSpawnTx: 31.5,
        targetSpawnTy: 43.5,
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
      {
        id: 'dungeon_forgotten_crypt',
        kind: 'dungeon_entrance',
        name: 'Forgotten Crypt (5 Floors)',
        subtitle: 'Procedural Dungeon (Lv. 8–18) — Descend [E]',
        tx: 20.5,
        ty: 5.5,
        strikeable: false,
        solidRadius: 12,
      },
      {
        id: 'woods_sign_east',
        kind: 'wilds',
        name: 'Forest Milepost',
        subtitle: 'West: Ashford | North: Nocturnia | East: Scorched Crags & Crypt',
        tx: 22.5,
        ty: 3.5,
        strikeable: false,
        solidRadius: 9,
      },
      {
        id: 'woods_sign_north',
        kind: 'wilds',
        name: 'Twilight Road Signpost',
        subtitle: 'North Road -> Nocturnia Blood-Dominion (Vampire / Skeleton)',
        tx: 11.5,
        ty: 2.0,
        strikeable: false,
        solidRadius: 9,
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
        targetSpawnTx: 59.5,
        targetSpawnTy: 23.5,
      },
      {
        id: 'woods_to_nocturnia',
        label: 'Nocturnia Blood-Dominion',
        tx: 13.5,
        ty: 1.5,
        targetZoneId: 'nocturnia',
        targetSpawnTx: 31.5,
        targetSpawnTy: 44.0,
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
        tx: 18.5,
        ty: 8.5,
        strikeable: true,
        solidRadius: 13,
      },
      {
        id: 'dungeon_abyssal_sanctum',
        kind: 'dungeon_entrance',
        name: 'Abyssal Sanctum (5 Floors)',
        subtitle: 'Procedural Dungeon (Lv. 20–36) — Descend [E]',
        tx: 19.5,
        ty: 5.5,
        strikeable: false,
        solidRadius: 12,
      },
      {
        id: 'crags_sign_east',
        kind: 'wilds',
        name: 'Cinder Milepost',
        subtitle: 'West: Woods | South: Grog-Krag | East: Abyssal Rift & Sanctum',
        tx: 22.5,
        ty: 3.5,
        strikeable: false,
        solidRadius: 9,
      },
      {
        id: 'crags_sign_south',
        kind: 'wilds',
        name: 'War-Horde Signpost',
        subtitle: 'South Pass -> Grog-Krag War-Horde (Ogre / Goblin)',
        tx: 11.5,
        ty: 8.5,
        strikeable: false,
        solidRadius: 9,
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
        id: 'crags_to_grog_krag',
        label: 'Grog-Krag War-Horde',
        tx: 13.5,
        ty: 9.5,
        targetZoneId: 'grog_krag',
        targetSpawnTx: 31.5,
        targetSpawnTy: 3.5,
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
      { archetypeId: 'minotaur', tx: 6.5, ty: 6.5 },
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
    entities: [
      {
        id: 'rift_blood_altar',
        kind: 'blood_altar',
        name: 'Ancient Bloodline Altar',
        subtitle: 'Race Metamorphosis — Transform into 9 Races',
        tx: 12.5,
        ty: 4.5,
        strikeable: false,
        solidRadius: 12,
      },
      {
        id: 'rift_sign_south',
        kind: 'wilds',
        name: 'Obsidian Gatepost',
        subtitle: 'Deep South -> Abyssal Citadel of Ignis (Archdemon / Minotaur)',
        tx: 10.5,
        ty: 7.5,
        strikeable: false,
        solidRadius: 9,
      },
      {
        id: 'rift_spire_gate',
        kind: 'spire_gate',
        name: 'Endless Spire Gate',
        subtitle: 'Abyssal Tower — Infinite Floors, 5-Floor Bosses & Leaderboard',
        tx: 16.5,
        ty: 2.5,
        strikeable: false,
        solidRadius: 11,
      },
    ],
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
      {
        id: 'rift_to_ignis',
        label: 'Abyssal Citadel of Ignis',
        tx: 12.5,
        ty: 8.5,
        targetZoneId: 'ignis_abyss',
        targetSpawnTx: 31.5,
        targetSpawnTy: 3.5,
      },
    ],
    monsterSpawns: [
      { archetypeId: 'lesser_demon', tx: 9.5, ty: 2.5 },
      { archetypeId: 'lesser_demon', tx: 9.5, ty: 7.5 },
      { archetypeId: 'archdemon_boss', tx: 17.5, ty: 4.5 },
    ],
  },

  ironhold: {
    id: 'ironhold',
    name: 'Ironhold',
    levelRange: 'Dwarven Fortress',
    region: 'Northern Peaks',
    cols: KINGDOM_COLS,
    rows: KINGDOM_ROWS,
    grid: buildIronholdKingdomGrid(),
    entities: [
      { id: 'ironhold_tavern', kind: 'tavern', name: 'The Slag & Tankard', subtitle: 'Clan Commons — Rest, Hearth Cooking & Companions', tx: 12.5, ty: 13.5, strikeable: false, solidRadius: 11 },
      { id: 'ironhold_chest', kind: 'storage_chest', name: 'Vault Storage Chest', subtitle: 'Clan Commons — Store & Withdraw Items', tx: 8.5, ty: 16.5, strikeable: false, solidRadius: 10 },
      { id: 'ironhold_estate', kind: 'estate_door', name: 'Ironhold Stone Manor', subtitle: 'Personal Estate — Enter or Purchase Deed (250g)', tx: 16.5, ty: 15.5, strikeable: false, solidRadius: 11 },
      { id: 'ironhold_quartermaster', kind: 'royal_quartermaster', name: 'Thane Forgemaster', subtitle: 'Runic Pillar Hall — Exclusive Dwarf/Golem & Honored Stock', tx: 31.5, ty: 10.5, strikeable: false, solidRadius: 11 },
      { id: 'quest_thorgar', kind: 'racial_quest_npc', name: 'Master Thorgar', subtitle: 'High Guildmaster — Dwarf Bloodline Quest', tx: 26.5, ty: 10.5, strikeable: false, solidRadius: 11 },
      { id: 'quest_vael', kind: 'racial_quest_npc', name: 'Runesmith Vael', subtitle: 'Sentinel Architect — Golem Bloodline Quest', tx: 36.5, ty: 10.5, strikeable: false, solidRadius: 11 },
      { id: 'ironhold_market', kind: 'market', name: 'Ironhold Forge-Market', subtitle: 'Central Plaza — Cheap Ores & Weapons · Costly Wood & Food', tx: 27.5, ty: 22.5, strikeable: false, solidRadius: 12 },
      { id: 'ironhold_bounty', kind: 'bounty_board', name: 'Ironhold Bounty Board', subtitle: 'Central Plaza — Accept Hunting Contracts', tx: 35.5, ty: 22.5, strikeable: false, solidRadius: 9 },
      { id: 'ironhold_anvil', kind: 'anvil', name: 'Great Runed Anvil', subtitle: 'Deep-Forge Foundry — Forge & Repair Weapons/Armor', tx: 49.5, ty: 12.5, strikeable: false, solidRadius: 11 },
      { id: 'ironhold_ore', kind: 'ore', name: 'Deep Quarry Mithril Vein', subtitle: 'Southern Quarry — Strike [Click/J] or [E]', tx: 20.5, ty: 40.5, strikeable: true, solidRadius: 12 },
      { id: 'ironhold_ore_2', kind: 'ore', name: 'Rich Bog-Iron Seam', subtitle: 'Southern Quarry — Strike [Click/J] or [E]', tx: 42.5, ty: 40.5, strikeable: true, solidRadius: 12 },
      { id: 'ironhold_gate', kind: 'overland_gate', name: 'Overland Travel Gate', subtitle: 'South Bridge Gate — Fast Travel Across Kingdoms', tx: 31.5, ty: 44.5, strikeable: false, solidRadius: 10 },
    ],
    defaultSpawn: { x: 31.5 * TILE_SIZE, y: 17.0 * TILE_SIZE },
    ambientBg: '#232220',
    portals: [],
    monsterSpawns: [],
  },

  sylvanreach: {
    id: 'sylvanreach',
    name: 'Sylvanreach',
    levelRange: 'Elven Canopy',
    region: 'Verdant Hollow',
    cols: KINGDOM_COLS,
    rows: KINGDOM_ROWS,
    grid: buildSylvanreachKingdomGrid(),
    entities: [
      { id: 'sylvan_tavern', kind: 'tavern', name: 'Moonleaf Sanctuary', subtitle: 'Starlight Glade — Rest, Hearth Cooking & Companions', tx: 12.5, ty: 13.5, strikeable: false, solidRadius: 11 },
      { id: 'sylvan_chest', kind: 'storage_chest', name: 'Canopy Hollow Chest', subtitle: 'Starlight Glade — Store & Withdraw Items', tx: 9.5, ty: 16.5, strikeable: false, solidRadius: 10 },
      { id: 'sylvan_estate', kind: 'estate_door', name: 'Starlight Tree-Villa', subtitle: 'Personal Estate — Enter or Purchase Deed (250g)', tx: 16.5, ty: 16.5, strikeable: false, solidRadius: 11 },
      { id: 'sylvan_quartermaster', kind: 'royal_quartermaster', name: 'Starwarden Aelar', subtitle: 'Elder Canopy Court — Exclusive Elf Kin & Honored Stock', tx: 31.5, ty: 10.5, strikeable: false, solidRadius: 11 },
      { id: 'quest_sylvara', kind: 'racial_quest_npc', name: 'Lady Sylvara', subtitle: 'Moon-Weaver — Elf Bloodline Quest', tx: 35.5, ty: 10.5, strikeable: false, solidRadius: 11 },
      { id: 'sylvan_market', kind: 'market', name: 'Canopy Bowyer & Market', subtitle: 'Central Glade — Cheap Timber, Herbs & Bows · Costly Metal', tx: 27.5, ty: 22.5, strikeable: false, solidRadius: 12 },
      { id: 'sylvan_bounty', kind: 'bounty_board', name: 'Canopy Bounty Board', subtitle: 'Central Glade — Accept Hunting Contracts', tx: 35.5, ty: 22.5, strikeable: false, solidRadius: 9 },
      { id: 'sylvan_alchemy', kind: 'alchemy_table', name: 'Elven Apothecary Table', subtitle: 'Arcane Pavilion — Brew Potions, Tonics & Mutagens', tx: 49.5, ty: 11.5, strikeable: false, solidRadius: 11 },
      { id: 'sylvan_tree', kind: 'tree', name: 'Silver-Ash Tree', subtitle: 'Southern Glade — Strike [Click/J] or [E]', tx: 18.5, ty: 39.5, strikeable: true, solidRadius: 12 },
      { id: 'sylvan_herb', kind: 'herb', name: 'Sun-Leaf Herb Bed', subtitle: 'Southern Glade — Strike [Click/J] or [E]', tx: 42.5, ty: 38.5, strikeable: true, solidRadius: 0 },
      { id: 'sylvan_gate', kind: 'overland_gate', name: 'Overland Travel Gate', subtitle: 'South Gate — Fast Travel Across Kingdoms', tx: 31.5, ty: 44.5, strikeable: false, solidRadius: 10 },
    ],
    defaultSpawn: { x: 31.5 * TILE_SIZE, y: 17.0 * TILE_SIZE },
    ambientBg: '#1D2920',
    portals: [],
    monsterSpawns: [],
  },

  shadowport: {
    id: 'shadowport',
    name: 'Shadowport',
    levelRange: 'Lawless Harbor',
    region: 'Smuggler Coast',
    cols: 24,
    rows: 14,
    grid: buildGrid([
      '########################',
      '#......................#',
      '#..,,,,,,,,,,,,,,,,,,..#',
      '#..,,,,,,pppppp,,,,,,..#',
      '#..,,,,,,pppppp,,,,,,..#',
      '#..,,,,,,pppppp,,,,,,..#',
      '#..,,,,,,pppppp,,,,,,..#',
      '#........pppppp........#',
      '#~~~.....,,,,,,........#',
      '#~~~......pppp.........#',
      '#~~~......pppp.........#',
      '#~~~...................#',
      '#~~~...................#',
      '########################',
    ]),
    entities: [
      {
        id: 'shadow_market',
        kind: 'market',
        name: 'Black-Market Fence',
        subtitle: 'Market Row — Forbidden Skill Books & Monster Cores',
        tx: 11.5,
        ty: 3.5,
        strikeable: false,
        solidRadius: 12,
      },
      {
        id: 'shadow_altar',
        kind: 'blood_altar',
        name: 'Alchemical Bloodline Vat',
        subtitle: 'Race Metamorphosis — Transform into 9 Races',
        tx: 18.5,
        ty: 5.5,
        strikeable: false,
        solidRadius: 12,
      },
      {
        id: 'shadow_alchemy',
        kind: 'alchemy_table',
        name: 'Smuggler Alchemy Table',
        subtitle: 'Artisan Ward — Brew Potions, Tonics & Mutagens',
        tx: 18.5,
        ty: 8.5,
        strikeable: false,
        solidRadius: 11,
      },
      {
        id: 'shadow_tavern',
        kind: 'tavern',
        name: 'The Drowned Rat Inn',
        subtitle: 'Harbor Ward — Welcomes Monsters & Undead',
        tx: 5.5,
        ty: 4.5,
        strikeable: false,
        solidRadius: 11,
      },
      {
        id: 'shadow_gate',
        kind: 'overland_gate',
        name: 'Overland Travel Gate',
        subtitle: 'South Gate — Travel to Ashford, Ironhold, or Sylvanreach',
        tx: 11.5,
        ty: 11.0,
        strikeable: false,
        solidRadius: 10,
      },
      {
        id: 'shadow_bounty',
        kind: 'bounty_board',
        name: 'Harbor Bounty Board',
        subtitle: 'Central Plaza — Accept Hunting Contracts',
        tx: 11.5,
        ty: 5.5,
        strikeable: false,
        solidRadius: 9,
      },
      {
        id: 'shadow_chest',
        kind: 'storage_chest',
        name: 'Smuggler Storage Chest',
        subtitle: 'Market Row — Store & Withdraw Items',
        tx: 15.5,
        ty: 3.5,
        strikeable: false,
        solidRadius: 10,
      },
      {
        id: 'shadow_fishing_spot',
        kind: 'fishing_spot',
        name: 'Shadowport Black Pier',
        subtitle: 'Cast Fishing Rod [E] for rare eels & salmon',
        tx: 4.5,
        ty: 10.5,
        strikeable: false,
        solidRadius: 10,
      },
      {
        id: 'shadowport_estate',
        kind: 'estate_door',
        name: 'Coastal Harbor Cottage',
        subtitle: 'Personal Estate — Enter or Purchase Deed (250g)',
        tx: 16.5,
        ty: 10.5,
        strikeable: false,
        solidRadius: 11,
      },
      {
        id: 'shadow_night_broker',
        kind: 'night_broker',
        name: 'Nocturnal Night Broker',
        subtitle: 'Hidden Dock Alcove (21:00–04:00 Only) — Catalysts & Blind Auction',
        tx: 19.5,
        ty: 11.5,
        strikeable: false,
        solidRadius: 11,
      },
    ],
    defaultSpawn: { x: 11.5 * TILE_SIZE, y: 7.5 * TILE_SIZE },
    ambientBg: '#191821',
    portals: [],
    monsterSpawns: [],
  },

  nocturnia: {
    id: 'nocturnia',
    name: 'Nocturnia',
    levelRange: 'Blood-Dominion',
    region: 'Eternal Twilight Citadel',
    cols: KINGDOM_COLS,
    rows: KINGDOM_ROWS,
    grid: buildNocturniaKingdomGrid(),
    entities: [
      { id: 'nocturnia_tavern', kind: 'tavern', name: 'Crimson Throne Hall', subtitle: 'Grand Keep — Free Rest for Vampire & Skeleton Kin', tx: 31.5, ty: 9.5, strikeable: false, solidRadius: 11 },
      { id: 'nocturnia_quartermaster', kind: 'royal_quartermaster', name: 'Countess Carmilla', subtitle: 'Blood-Dominion Armory — Vampire/Skeleton & Honored Stock', tx: 27.5, ty: 11.5, strikeable: false, solidRadius: 11 },
      { id: 'quest_vespera', kind: 'racial_quest_npc', name: 'Lady Vespera', subtitle: 'Crimson Spire — Vampire Bloodline Quest', tx: 35.5, ty: 11.5, strikeable: false, solidRadius: 11 },
      { id: 'quest_moros', kind: 'racial_quest_npc', name: 'Arch-Lich Moros', subtitle: 'Crypt-Keeper — Skeleton Bloodline Quest', tx: 45.5, ty: 13.5, strikeable: false, solidRadius: 11 },
      { id: 'nocturnia_market', kind: 'market', name: 'Crimson Spire Merchant', subtitle: 'Crimson Rose Courtyard — Blood Vials, Dark Tomes & Relics', tx: 12.5, ty: 11.5, strikeable: false, solidRadius: 12 },
      { id: 'nocturnia_chest', kind: 'storage_chest', name: 'Crypt Storage Chest', subtitle: 'Crimson Rose Courtyard — Store & Withdraw Items', tx: 8.5, ty: 13.5, strikeable: false, solidRadius: 10 },
      { id: 'nocturnia_estate', kind: 'estate_door', name: 'Crimson Manor Gate', subtitle: 'Personal Estate — Enter or Purchase Deed (250g)', tx: 16.5, ty: 13.5, strikeable: false, solidRadius: 11 },
      { id: 'nocturnia_altar', kind: 'blood_altar', name: 'Sanguine Bloodline Altar', subtitle: 'Necromancy Cloister — Race Metamorphosis', tx: 49.5, ty: 11.5, strikeable: false, solidRadius: 12 },
      { id: 'nocturnia_alchemy', kind: 'alchemy_table', name: 'Twilight Alchemy Table', subtitle: 'Necromancy Cloister — Brew Potions & Enchant Gear', tx: 53.5, ty: 14.5, strikeable: false, solidRadius: 11 },
      { id: 'nocturnia_bounty', kind: 'bounty_board', name: 'Dominion Bounty Board', subtitle: 'Bone-Cathedral Plaza — Accept Hunting Contracts', tx: 35.5, ty: 19.5, strikeable: false, solidRadius: 9 },
      { id: 'nocturnia_gate', kind: 'overland_gate', name: 'Overland Travel Gate', subtitle: 'West Avenue — Fast Travel Across Kingdoms', tx: 12.5, ty: 23.5, strikeable: false, solidRadius: 10 },
      { id: 'nocturnia_sign_south', kind: 'wilds', name: 'Twilight Gate Signpost', subtitle: 'South Road -> Whispering Woods (Lv. 5–15)', tx: 29.5, ty: 44.5, strikeable: false, solidRadius: 9 },
    ],
    defaultSpawn: { x: 31.5 * TILE_SIZE, y: 27.5 * TILE_SIZE },
    ambientBg: '#1D1424',
    portals: [
      {
        id: 'nocturnia_to_woods',
        label: 'Whispering Woods (Lv. 5-15)',
        tx: 31.5,
        ty: 46.0,
        targetZoneId: 'whispering_woods',
        targetSpawnTx: 13.5,
        targetSpawnTy: 2.5,
      },
    ],
    monsterSpawns: [],
  },

  grog_krag: {
    id: 'grog_krag',
    name: 'Grog-Krag',
    levelRange: 'War-Horde Fortress',
    region: 'Iron-Tusk Crags',
    cols: KINGDOM_COLS,
    rows: KINGDOM_ROWS,
    grid: buildGrogKragKingdomGrid(),
    entities: [
      { id: 'grog_tavern', kind: 'tavern', name: 'Warchief Longhouse', subtitle: 'Warchief Citadel — Free Rest for Ogre & Goblin Kin', tx: 13.5, ty: 10.5, strikeable: false, solidRadius: 11 },
      { id: 'grog_quartermaster', kind: 'royal_quartermaster', name: 'Warchief Grimgor', subtitle: 'Warchief Citadel — Ogre/Goblin & Honored Stock', tx: 17.5, ty: 12.5, strikeable: false, solidRadius: 11 },
      { id: 'quest_korg', kind: 'racial_quest_npc', name: 'Warlord Korg', subtitle: 'Pit-Champion — Ogre Bloodline Quest', tx: 10.5, ty: 12.5, strikeable: false, solidRadius: 11 },
      { id: 'quest_snag', kind: 'racial_quest_npc', name: 'Snag the Clever', subtitle: 'Master Raider — Goblin Bloodline Quest', tx: 45.5, ty: 14.5, strikeable: false, solidRadius: 11 },
      { id: 'grog_market', kind: 'market', name: 'War-Horde Quarter-Stall', subtitle: 'Pit-Fighter Plaza — Cheap Meats, Heavy Axes & Mutagens', tx: 26.5, ty: 16.0, strikeable: false, solidRadius: 12 },
      { id: 'grog_bounty', kind: 'bounty_board', name: 'War-Pit Arena Board', subtitle: 'Pit-Fighter Arena — Accept Hunting Contracts', tx: 36.5, ty: 16.0, strikeable: false, solidRadius: 9 },
      { id: 'grog_arena_master', kind: 'arena_master', name: 'Arena Master Krag', subtitle: 'War-Pit Arena — 3 Wave Survival Tiers (Free for Ogre/Goblin)', tx: 31.5, ty: 15.5, strikeable: false, solidRadius: 11 },
      { id: 'grog_chest', kind: 'storage_chest', name: 'Horde Loot Chest', subtitle: 'Beast-Pen Wing — Store & Withdraw Items', tx: 11.5, ty: 33.5, strikeable: false, solidRadius: 10 },
      { id: 'grog_estate', kind: 'estate_door', name: 'Warchief War-Hall', subtitle: 'Personal Estate — Enter or Purchase Deed (250g)', tx: 17.5, ty: 33.5, strikeable: false, solidRadius: 11 },
      { id: 'grog_anvil', kind: 'anvil', name: 'Scrap-Iron Forge', subtitle: 'War-Camp Commons — Forge & Repair Heavy Gear', tx: 49.5, ty: 12.5, strikeable: false, solidRadius: 11 },
      { id: 'grog_gate', kind: 'overland_gate', name: 'Overland Travel Gate', subtitle: 'South Gate — Fast Travel Across Kingdoms', tx: 31.5, ty: 42.5, strikeable: false, solidRadius: 10 },
      { id: 'grog_sign_north', kind: 'wilds', name: 'Palisade Gate Signpost', subtitle: 'North Pass -> Scorched Crags (Lv. 15–30)', tx: 29.5, ty: 4.5, strikeable: false, solidRadius: 9 },
    ],
    defaultSpawn: { x: 31.5 * TILE_SIZE, y: 17.0 * TILE_SIZE },
    ambientBg: '#2A2118',
    portals: [
      {
        id: 'grog_to_crags',
        label: 'Scorched Crags (Lv. 15-30)',
        tx: 31.5,
        ty: 2.0,
        targetZoneId: 'scorched_crags',
        targetSpawnTx: 13.5,
        targetSpawnTy: 8.5,
      },
    ],
    monsterSpawns: [],
  },

  ignis_abyss: {
    id: 'ignis_abyss',
    name: 'Ignis Citadel',
    levelRange: 'Abyssal Stronghold',
    region: 'Volcanic Rift',
    cols: KINGDOM_COLS,
    rows: KINGDOM_ROWS,
    grid: buildIgnisAbyssKingdomGrid(),
    entities: [
      { id: 'ignis_tavern', kind: 'tavern', name: 'Obsidian Throne Citadel', subtitle: 'Inner Sanctum — Free Rest for Archdemon & Minotaur Kin', tx: 31.5, ty: 12.5, strikeable: false, solidRadius: 11 },
      { id: 'ignis_quartermaster', kind: 'royal_quartermaster', name: 'Vaelor, Ash-Quartermaster', subtitle: 'Inner Sanctum — Archdemon/Minotaur & Honored Stock', tx: 27.5, ty: 14.5, strikeable: false, solidRadius: 11 },
      { id: 'quest_zarathos', kind: 'racial_quest_npc', name: 'High Overlord Zarathos', subtitle: 'Citadel Sovereign — Archdemon Bloodline Quest', tx: 35.5, ty: 14.5, strikeable: false, solidRadius: 11 },
      { id: 'quest_tauron', kind: 'racial_quest_npc', name: 'Horn-General Tauron', subtitle: 'Vanguard Commander — Minotaur Bloodline Quest', tx: 18.5, ty: 15.5, strikeable: false, solidRadius: 11 },
      { id: 'ignis_market', kind: 'market', name: 'Obsidian Bazaar', subtitle: 'Hellfire Crucible — Monster Cores, Relics & Abyssal Wares', tx: 27.5, ty: 22.5, strikeable: false, solidRadius: 12 },
      { id: 'ignis_bounty', kind: 'bounty_board', name: 'Abyssal Hunt Board', subtitle: 'Hellfire Crucible — Accept Hunting Contracts', tx: 35.5, ty: 22.5, strikeable: false, solidRadius: 9 },
      { id: 'ignis_anvil', kind: 'anvil', name: 'Hellfire Forge', subtitle: 'East Bastion — Forge & Enchant Abyssal Gear', tx: 49.5, ty: 14.5, strikeable: false, solidRadius: 11 },
      { id: 'ignis_altar', kind: 'blood_altar', name: 'Infernal Bloodline Brazier', subtitle: 'Horned Monolith Courtyard — Race Metamorphosis', tx: 14.5, ty: 15.5, strikeable: false, solidRadius: 12 },
      { id: 'ignis_chest', kind: 'storage_chest', name: 'Obsidian Vault Chest', subtitle: 'South Bastion — Store & Withdraw Items', tx: 16.5, ty: 33.5, strikeable: false, solidRadius: 10 },
      { id: 'ignis_estate', kind: 'estate_door', name: 'Obsidian Sanctum Villa', subtitle: 'Personal Estate — Enter or Purchase Deed (250g)', tx: 22.5, ty: 33.5, strikeable: false, solidRadius: 11 },
      { id: 'ignis_gate', kind: 'overland_gate', name: 'Overland Travel Gate', subtitle: 'South Causeway — Fast Travel Across Kingdoms', tx: 31.5, ty: 44.5, strikeable: false, solidRadius: 10 },
      { id: 'ignis_sign_north', kind: 'wilds', name: 'Obsidian Causeway Signpost', subtitle: 'North Bridge -> Abyssal Rift (Lv. 30+)', tx: 29.5, ty: 4.5, strikeable: false, solidRadius: 9 },
    ],
    defaultSpawn: { x: 31.5 * TILE_SIZE, y: 17.0 * TILE_SIZE },
    ambientBg: '#261210',
    portals: [
      {
        id: 'ignis_to_rift',
        label: 'Abyssal Rift (Lv. 30+)',
        tx: 31.5,
        ty: 2.0,
        targetZoneId: 'abyssal_rift',
        targetSpawnTx: 12.5,
        targetSpawnTy: 7.5,
      },
    ],
    monsterSpawns: [],
  },

  town_jail: {
    id: 'town_jail',
    name: 'Ashford Town Jail',
    levelRange: 'Prison Cell',
    region: 'Gatehouse Dungeon',
    cols: 16,
    rows: 12,
    grid: buildGrid([
      '################',
      '#,,,,,,,,,,,,,,#',
      '#,,#####,,,,,,,#',
      '#,,#,,,#,,,,,,,#',
      '#,,#,,,#,,,,,,,#',
      '#,,#,,,#,,,,,,,#',
      '#,,##f##,,,,,,,#',
      '#,,,,,,,,,,,,,,#',
      '#,,,,,,,,,,,,,,#',
      '#,,,,,,,,,,,,pp#',
      '#,,,,,,,,,,,,pp#',
      '################',
    ]),
    entities: [
      {
        id: 'jail_cot',
        kind: 'jail_cot',
        name: 'Straw Prison Cot',
        subtitle: 'Serve Sentence (12–48h) to clear Wanted status',
        tx: 3.5,
        ty: 3.5,
        strikeable: false,
        solidRadius: 10,
      },
      {
        id: 'jail_rocks',
        kind: 'jail_rocks',
        name: 'Cell Quarry Stone',
        subtitle: 'Break Rocks (-10 STA) to reduce sentence & Infamy',
        tx: 5.5,
        ty: 3.5,
        strikeable: false,
        solidRadius: 10,
      },
      {
        id: 'jail_door',
        kind: 'jail_door',
        name: 'Iron Cell Door',
        subtitle: 'Lockpick & Stealth Escape (DEX + Stealth)',
        tx: 5.0,
        ty: 6.0,
        strikeable: false,
        solidRadius: 0,
      },
      {
        id: 'jail_warden',
        kind: 'jail_warden',
        name: 'Warden Hark',
        subtitle: 'Pay Bail / Bribe Warden for immediate release',
        tx: 9.5,
        ty: 4.5,
        strikeable: false,
        solidRadius: 11,
      },
      {
        id: 'jail_sewer_grate',
        kind: 'sewer_grate',
        name: 'Secret Sewer Drain',
        subtitle: 'Escape into Ashford Sewers & Brush',
        tx: 13.5,
        ty: 9.5,
        strikeable: false,
        solidRadius: 0,
      },
    ],
    defaultSpawn: { x: 4.5 * TILE_SIZE, y: 4.5 * TILE_SIZE },
    ambientBg: '#161514',
    portals: [],
    monsterSpawns: [],
  },

  player_estate: {
    id: 'player_estate',
    name: 'Personal Estate Interior',
    levelRange: 'Private Sanctuary',
    region: 'Home & Workshop',
    cols: 18,
    rows: 14,
    grid: buildGrid([
      '##################',
      '#pppppppppppppppp#',
      '#pp,,,,,,,,,,,,pp#',
      '#pp,,,,,,,,,,,,pp#',
      '#pp,,pppppppp,,pp#',
      '#pp,,pppppppp,,pp#',
      '#pp,,pppppppp,,pp#',
      '#pp,,pppppppp,,pp#',
      '#pp,,,,,,,,,,,,pp#',
      '#pp,,,,,,,,,,,,pp#',
      '#pp,,,,pppp,,,,pp#',
      '#pppppppppppppppp#',
      '#ppppppdppppppppp#',
      '##################',
    ]),
    entities: [
      { id: 'estate_blueprint', kind: 'estate_blueprint', name: 'Estate Steward & Blueprints', subtitle: 'Purchase & Install Home Upgrades', tx: 9.0, ty: 6.5, strikeable: false, solidRadius: 12 },
      { id: 'estate_vault_chest', kind: 'storage_chest', name: 'Personal Estate Vault', subtitle: 'Shared Family Storage Across Kingdoms', tx: 4.5, ty: 4.5, strikeable: false, solidRadius: 10 },
      { id: 'estate_bed', kind: 'estate_bed', name: 'Royal Canopy Bed', subtitle: 'Free 100% Rest + Well-Rested Buff (12h)', tx: 4.5, ty: 9.5, strikeable: false, solidRadius: 12 },
      { id: 'estate_mannequin', kind: 'estate_mannequin', name: 'Armory Mannequin & Rack', subtitle: 'Save & Swap Loadout A / Loadout B', tx: 13.5, ty: 9.5, strikeable: false, solidRadius: 11 },
      { id: 'estate_anvil', kind: 'anvil', name: 'Private Estate Anvil', subtitle: 'Artisan Workshop (+10% Material Refund)', tx: 12.5, ty: 4.0, strikeable: false, solidRadius: 10 },
      { id: 'estate_alchemy', kind: 'alchemy_table', name: 'Private Alchemy Table', subtitle: 'Artisan Workshop (+10% Material Refund)', tx: 14.5, ty: 4.0, strikeable: false, solidRadius: 10 },
      { id: 'estate_hearth', kind: 'estate_hearth', name: 'Private Cooking Hearth', subtitle: 'Cook Meals & Buffs at Home', tx: 13.5, ty: 6.0, strikeable: false, solidRadius: 11 },
      { id: 'garden_plot_0', kind: 'garden_plot', name: 'Herb Plot I', subtitle: 'Alchemy Garden — Plant, Water & Harvest [E]', tx: 3.5, ty: 2.3, strikeable: false, solidRadius: 0 },
      { id: 'garden_plot_1', kind: 'garden_plot', name: 'Herb Plot II', subtitle: 'Alchemy Garden — Plant, Water & Harvest [E]', tx: 5.0, ty: 2.3, strikeable: false, solidRadius: 0 },
      { id: 'garden_plot_2', kind: 'garden_plot', name: 'Herb Plot III', subtitle: 'Alchemy Garden — Plant, Water & Harvest [E]', tx: 6.5, ty: 2.3, strikeable: false, solidRadius: 0 },
      { id: 'garden_plot_3', kind: 'garden_plot', name: 'Herb Plot IV', subtitle: 'Alchemy Garden — Plant, Water & Harvest [E]', tx: 3.5, ty: 3.5, strikeable: false, solidRadius: 0 },
      { id: 'garden_plot_4', kind: 'garden_plot', name: 'Herb Plot V', subtitle: 'Alchemy Garden — Plant, Water & Harvest [E]', tx: 5.0, ty: 3.5, strikeable: false, solidRadius: 0 },
      { id: 'garden_plot_5', kind: 'garden_plot', name: 'Herb Plot VI', subtitle: 'Alchemy Garden — Plant, Water & Harvest [E]', tx: 6.5, ty: 3.5, strikeable: false, solidRadius: 0 },
      { id: 'estate_exit', kind: 'estate_exit', name: 'Exit to Town', subtitle: 'Return to Exterior House Porch', tx: 7.5, ty: 12.0, strikeable: false, solidRadius: 0 },
    ],
    defaultSpawn: { x: 8.5 * TILE_SIZE, y: 10.5 * TILE_SIZE },
    ambientBg: '#1E1712',
    portals: [],
    monsterSpawns: [],
  },

  endless_spire: {
    id: 'endless_spire',
    name: 'Endless Spire',
    levelRange: 'Infinite Tower',
    region: 'Abyssal Horizon',
    cols: 32,
    rows: 24,
    grid: (() => {
      const cols = 32;
      const rows = 24;
      const g: TileType[][] = Array.from({ length: rows }, (_, y) =>
        Array.from({ length: cols }, (_, x) => {
          if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) return 'wall';
          if (x === 1 || y === 1 || x === cols - 2 || y === rows - 2) return 'wall';
          if (
            (x >= 13 && x <= 18 && y >= 2 && y <= 21) ||
            (x >= 4 && x <= 27 && y >= 7 && y <= 17)
          ) {
            return 'wilds_path';
          }
          return 'dirt';
        })
      );
      // Four symmetrical stone pillars for tactical cover
      g[9][9] = 'wall';
      g[9][22] = 'wall';
      g[15][9] = 'wall';
      g[15][22] = 'wall';
      return g;
    })(),
    entities: [
      {
        id: 'spire_stairs_up',
        kind: 'spire_stairs',
        name: 'Ascension Staircase',
        subtitle: 'Clear all foes to ascend or extract [E]',
        tx: 16.0,
        ty: 3.5,
        strikeable: false,
        solidRadius: 10,
      },
      {
        id: 'spire_boss_chest',
        kind: 'spire_chest',
        name: 'Spire Warden Chest',
        subtitle: 'Boss Floor Treasure — Claim Rewards [E]',
        tx: 12.5,
        ty: 4.5,
        strikeable: false,
        solidRadius: 10,
      },
      {
        id: 'spire_recovery_shrine',
        kind: 'spire_shrine',
        name: 'Recovery Shrine',
        subtitle: 'Restore 50% HP/MP or Claim Spire Boon [E]',
        tx: 19.5,
        ty: 4.5,
        strikeable: false,
        solidRadius: 10,
      },
    ],
    defaultSpawn: { x: 16.0 * TILE_SIZE, y: 19.5 * TILE_SIZE },
    ambientBg: '#120E18',
    portals: [],
    monsterSpawns: [],
  },
};

function clear3x3Around(zone: ZoneDefinition, cx: number, cy: number) {
  const tx0 = Math.floor(cx);
  const ty0 = Math.floor(cy);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tx = tx0 + dx;
      const ty = ty0 + dy;
      if (tx <= 0 || ty <= 0 || tx >= zone.cols - 1 || ty >= zone.rows - 1) {
        continue;
      }
      const cur = zone.grid[ty]?.[tx];
      if (cur && cur !== 'grass' && cur !== 'dirt' && cur !== 'wilds_path') {
        zone.grid[ty][tx] = 'dirt';
      }
    }
  }
}

for (const zone of Object.values(WORLD_ZONES)) {
  for (const portal of zone.portals) {
    clear3x3Around(zone, portal.tx, portal.ty);
    const targetZone = WORLD_ZONES[portal.targetZoneId];
    if (targetZone) {
      clear3x3Around(targetZone, portal.targetSpawnTx, portal.targetSpawnTy);
    }
  }
}

const OBELISK_COORDS: Record<string, { tx: number; ty: number }> = {
  ashford_outskirts: { tx: 5.5, ty: 6.5 },
  whispering_woods: { tx: 5.5, ty: 10.5 },
  scorched_crags: { tx: 4.5, ty: 2.5 },
  abyssal_rift: { tx: 20.5, ty: 2.5 },
  ironhold: { tx: 5.5, ty: 42.5 },
  sylvanreach: { tx: 54.5, ty: 38.5 },
  nocturnia: { tx: 54.5, ty: 36.5 },
  grog_krag: { tx: 52.5, ty: 36.5 },
  ignis_abyss: { tx: 11.5, ty: 35.5 },
  shadowport: { tx: 19.5, ty: 10.5 },
};

for (const ob of ANCIENT_OBELISKS) {
  const z = WORLD_ZONES[ob.zoneId];
  const pos = OBELISK_COORDS[ob.zoneId];
  if (z && pos) {
    clear3x3Around(z, pos.tx, pos.ty);
    z.entities.push({
      id: ob.id,
      kind: 'ancient_obelisk',
      name: ob.name,
      subtitle: `Ancient Relic (${ob.bonusLabel}) — Inspect [E]`,
      tx: pos.tx,
      ty: pos.ty,
      strikeable: false,
      solidRadius: 10,
    });
  }
}
