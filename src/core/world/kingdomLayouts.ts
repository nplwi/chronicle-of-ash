import type { TileType } from './ashfordMap';

export const KINGDOM_COLS = 64;
export const KINGDOM_ROWS = 48;

function makeGrid(fill: TileType = 'grass'): TileType[][] {
  return Array.from({ length: KINGDOM_ROWS }, () =>
    Array.from({ length: KINGDOM_COLS }, () => fill)
  );
}

function rect(
  grid: TileType[][],
  x: number,
  y: number,
  w: number,
  h: number,
  tile: TileType
) {
  for (let row = Math.max(0, y); row < Math.min(KINGDOM_ROWS, y + h); row++) {
    for (let col = Math.max(0, x); col < Math.min(KINGDOM_COLS, x + w); col++) {
      grid[row][col] = tile;
    }
  }
}

function borderWalls(grid: TileType[][], wallTile: TileType = 'wall') {
  rect(grid, 0, 0, KINGDOM_COLS, 1, wallTile);
  rect(grid, 0, KINGDOM_ROWS - 1, KINGDOM_COLS, 1, wallTile);
  rect(grid, 0, 0, 1, KINGDOM_ROWS, wallTile);
  rect(grid, KINGDOM_COLS - 1, 0, 1, KINGDOM_ROWS, wallTile);
}

function building(
  grid: TileType[][],
  x: number,
  y: number,
  w: number,
  h: number,
  roof: TileType,
  wall: TileType,
  doorX?: number
) {
  rect(grid, x, y, w, Math.max(1, h - 1), roof);
  rect(grid, x, y + h - 1, w, 1, wall);
  if (doorX !== undefined) {
    grid[y + h - 1][doorX] = 'tavern_door';
  }
}

function baseAvenues(grid: TileType[][], roadTile: TileType = 'dirt') {
  // 3-tile-wide North-South Main Avenue (x: 30..32)
  rect(grid, 30, 1, 3, KINGDOM_ROWS - 2, roadTile);
  // 3-tile-wide East-West Main Avenue (y: 22..24)
  rect(grid, 1, 22, KINGDOM_COLS - 2, 3, roadTile);
}

function stampEstateYard(
  grid: TileType[][],
  doorTx: number,
  doorTy: number,
  yardGround: TileType = 'grass'
) {
  // Clear 7x6 yard pad around the 5x4 Player Manor
  rect(grid, doorTx - 3, doorTy - 3, 7, 6, yardGround);
  // Cobblestone walkway from front porch south to road
  rect(grid, doorTx, doorTy, 1, 4, 'wilds_path');
  rect(grid, doorTx - 1, doorTy, 3, 1, 'wilds_path');
  // Tidy fenced front yard with open front gate at doorTx
  for (let fx = doorTx - 3; fx <= doorTx + 3; fx++) {
    if (fx === doorTx) continue;
    if (doorTy + 2 < KINGDOM_ROWS - 1) {
      grid[doorTy + 2][fx] = 'fence';
    }
  }
}

/** 1. Kingdom of Ashford (64x48) */
export function buildAshfordKingdomGrid(): TileType[][] {
  const g = makeGrid('grass');
  borderWalls(g, 'wall');
  baseAvenues(g, 'dirt');

  // Central Stone Plaza
  rect(g, 25, 18, 13, 11, 'wilds_path');
  rect(g, 29, 21, 5, 5, 'dirt');

  // Royal Castle Promenade (North)
  rect(g, 22, 4, 19, 12, 'wilds_path');
  building(g, 26, 4, 11, 4, 'tavern_roof', 'tavern_wall', 31);
  rect(g, 24, 9, 15, 3, 'wilds_path');

  // Market Row (West-Center)
  rect(g, 8, 16, 15, 5, 'dirt');
  building(g, 10, 13, 5, 3, 'warehouse_roof', 'warehouse_wall');
  building(g, 17, 13, 5, 3, 'warehouse_roof', 'warehouse_wall');

  // Tavern & Residential Ward (Northwest)
  building(g, 8, 5, 7, 4, 'tavern_roof', 'tavern_wall', 11);
  rect(g, 6, 10, 12, 2, 'dirt');
  rect(g, 5, 4, 16, 1, 'fence');

  // Knight Training Courtyard (Northeast)
  rect(g, 42, 6, 16, 12, 'dirt');
  rect(g, 41, 5, 18, 1, 'fence');
  rect(g, 41, 18, 18, 1, 'fence');
  rect(g, 41, 6, 1, 12, 'fence');
  rect(g, 58, 6, 1, 12, 'fence');
  rect(g, 42, 11, 2, 3, 'dirt'); // Courtyard gate opening

  // Artisan & Forge Quarter (East)
  rect(g, 44, 26, 14, 12, 'dirt');
  building(g, 47, 27, 7, 3, 'warehouse_roof', 'warehouse_wall');
  rect(g, 55, 28, 2, 2, 'kiln');

  // Outer Farmland / Orchard Wing & Riverbank (Southwest)
  rect(g, 4, 28, 18, 14, 'grass');
  rect(g, 6, 30, 14, 1, 'fence');
  rect(g, 6, 40, 14, 1, 'fence');
  rect(g, 3, 41, 10, 4, 'water'); // Ashford Riverbank
  rect(g, 14, 32, 4, 6, 'dirt');

  // South Gate & East Gate Road Openings
  rect(g, 30, 46, 3, 2, 'wilds_path');
  rect(g, 62, 22, 2, 3, 'wilds_path');
  stampEstateYard(g, 16, 9, 'grass');

  return g;
}

/** 2. Ironhold Clan-Hold (64x48) */
export function buildIronholdKingdomGrid(): TileType[][] {
  const g = makeGrid('wilds_path');
  borderWalls(g, 'wall');
  baseAvenues(g, 'dirt');

  // Magma Channels with Great Stone Bridges
  rect(g, 2, 32, 60, 4, 'water');
  rect(g, 29, 32, 5, 4, 'wilds_path'); // Central Great Stone Bridge
  rect(g, 12, 32, 3, 4, 'wilds_path'); // West Bridge
  rect(g, 48, 32, 3, 4, 'wilds_path'); // East Bridge

  // Runic Pillar Hall (North-Center)
  rect(g, 22, 4, 19, 13, 'wilds_path');
  building(g, 27, 4, 9, 4, 'warehouse_roof', 'warehouse_wall', 31);
  for (const px of [24, 38]) {
    for (const py of [8, 12]) {
      g[py][px] = 'wall';
    }
  }

  // Deep-Forge Foundry Hall (East)
  rect(g, 42, 10, 17, 11, 'dirt');
  building(g, 46, 8, 8, 3, 'warehouse_roof', 'warehouse_wall');
  rect(g, 44, 14, 2, 2, 'kiln');
  rect(g, 55, 14, 2, 2, 'kiln');

  // Clan Commons & Tavern (West)
  building(g, 8, 8, 8, 4, 'tavern_roof', 'tavern_wall', 12);
  rect(g, 6, 14, 14, 7, 'dirt');

  // Central Market Plaza
  rect(g, 25, 19, 13, 9, 'wilds_path');
  rect(g, 27, 21, 9, 5, 'dirt');

  // Southern Quarry & Golem Sentinel Yard
  rect(g, 8, 38, 48, 7, 'grass');
  rect(g, 26, 38, 11, 7, 'dirt');
  rect(g, 30, 45, 3, 2, 'wilds_path');
  stampEstateYard(g, 16, 15, 'dirt');

  return g;
}

/** 3. Sylvanreach Elven Court (64x48) */
export function buildSylvanreachKingdomGrid(): TileType[][] {
  const g = makeGrid('grass');
  borderWalls(g, 'wall');
  baseAvenues(g, 'dirt');

  // Starlight River & Moon-Root Walkways
  rect(g, 4, 29, 56, 3, 'water');
  rect(g, 29, 29, 5, 3, 'wilds_path'); // Central Moon-Root Bridge
  rect(g, 14, 29, 3, 3, 'wilds_path');
  rect(g, 46, 29, 3, 3, 'wilds_path');

  // Elder Canopy Court (North)
  rect(g, 23, 5, 17, 11, 'wilds_path');
  building(g, 27, 4, 9, 4, 'warehouse_roof', 'warehouse_wall', 31);

  // Starlight Glade Gardens (West)
  rect(g, 6, 6, 14, 14, 'grass');
  rect(g, 8, 18, 12, 3, 'dirt');
  building(g, 9, 8, 7, 4, 'tavern_roof', 'tavern_wall', 12);

  // Archery & Arcane Pavilion (East)
  rect(g, 42, 7, 16, 13, 'dirt');
  building(g, 46, 6, 7, 3, 'warehouse_roof', 'warehouse_wall');
  rect(g, 42, 6, 16, 1, 'fence');

  // Central Market Glade
  rect(g, 25, 19, 13, 8, 'wilds_path');

  // Southern Herb Gardens
  rect(g, 10, 35, 44, 10, 'grass');
  rect(g, 28, 35, 7, 10, 'dirt');
  stampEstateYard(g, 16, 16, 'grass');

  return g;
}

/** 4. Nocturnia Blood-Dominion (64x48) */
export function buildNocturniaKingdomGrid(): TileType[][] {
  const g = makeGrid('grass');
  borderWalls(g, 'wall');
  baseAvenues(g, 'dirt');

  // Vampire/Skeleton Grand Keep (North)
  rect(g, 22, 4, 19, 11, 'wilds_path');
  building(g, 26, 4, 11, 4, 'tavern_roof', 'tavern_wall', 31);

  // Bone-Cathedral Plaza with Blood Fountain
  rect(g, 24, 18, 15, 11, 'wilds_path');
  rect(g, 29, 21, 5, 5, 'water'); // Blood Fountain basin
  rect(g, 27, 20, 9, 1, 'wilds_path');
  rect(g, 27, 26, 9, 1, 'wilds_path');

  // Crimson Rose Courtyard (West)
  rect(g, 6, 8, 14, 12, 'dirt');
  building(g, 8, 6, 8, 4, 'tavern_roof', 'tavern_wall', 12);
  rect(g, 6, 28, 16, 12, 'grass');
  rect(g, 8, 30, 12, 1, 'fence');

  // Alchemy & Necromancy Cloister (East)
  rect(g, 43, 8, 15, 13, 'wilds_path');
  building(g, 46, 7, 8, 3, 'warehouse_roof', 'warehouse_wall');
  rect(g, 44, 28, 14, 12, 'dirt');

  // South Gate toward Whispering Woods
  rect(g, 30, 45, 3, 3, 'wilds_path');
  stampEstateYard(g, 16, 13, 'grass');

  return g;
}

/** 5. Grog-Krag War-Horde (64x48) */
export function buildGrogKragKingdomGrid(): TileType[][] {
  const g = makeGrid('grass');
  borderWalls(g, 'wall');
  // Spiked timber palisade inner ring
  rect(g, 2, 2, KINGDOM_COLS - 4, 1, 'fence');
  rect(g, 2, KINGDOM_ROWS - 3, KINGDOM_COLS - 4, 1, 'fence');
  baseAvenues(g, 'dirt');

  // North Gate toward Scorched Crags
  rect(g, 30, 1, 3, 3, 'wilds_path');

  // Ogre/Goblin Warchief Citadel (West-North)
  rect(g, 7, 6, 15, 12, 'dirt');
  building(g, 9, 5, 9, 4, 'tavern_roof', 'tavern_wall', 13);

  // Sunken Pit-Fighter Arena (Enclosed Stone Ring with North Gate)
  rect(g, 24, 18, 15, 12, 'wall');
  rect(g, 25, 19, 13, 10, 'dirt');
  rect(g, 30, 18, 3, 1, 'wilds_path');

  // Scrap-Iron Forge & War-Camp Commons (East)
  rect(g, 43, 8, 15, 13, 'dirt');
  building(g, 46, 7, 8, 3, 'warehouse_roof', 'warehouse_wall');
  rect(g, 55, 10, 2, 2, 'kiln');

  // Beast-Tamer Pens (South-West & South-East)
  rect(g, 7, 30, 16, 12, 'dirt');
  rect(g, 7, 30, 16, 1, 'fence');
  rect(g, 7, 41, 16, 1, 'fence');
  rect(g, 42, 30, 15, 12, 'dirt');
  stampEstateYard(g, 17, 33, 'dirt');

  return g;
}

/** 6. Abyssal Citadel of Ignis (64x48) */
export function buildIgnisAbyssKingdomGrid(): TileType[][] {
  const g = makeGrid('grass');
  borderWalls(g, 'wall');

  // Outer Lava Lake Moats with Obsidian Causeways
  rect(g, 2, 3, 60, 4, 'water');
  rect(g, 2, 41, 60, 4, 'water');
  rect(g, 2, 3, 4, 42, 'water');
  rect(g, 58, 3, 4, 42, 'water');

  baseAvenues(g, 'wilds_path');
  // North & South Obsidian Causeway Bridges over Lava
  rect(g, 29, 1, 5, 8, 'wilds_path');
  rect(g, 29, 40, 5, 7, 'wilds_path');

  // Archdemon / Minotaur Inner Sanctum (North-Center)
  rect(g, 22, 9, 19, 9, 'wilds_path');
  building(g, 26, 8, 11, 4, 'tavern_roof', 'tavern_wall', 31);

  // Hellfire Crucible Plaza (Center)
  rect(g, 24, 19, 15, 10, 'wilds_path');
  rect(g, 28, 22, 7, 4, 'dirt');

  // Horned Monolith Courtyard (West)
  rect(g, 8, 11, 13, 11, 'wilds_path');
  for (const mx of [10, 18]) {
    for (const my of [13, 19]) {
      g[my][mx] = 'wall';
    }
  }

  // Hellfire Forge & Bazaar (East)
  rect(g, 43, 11, 13, 14, 'dirt');
  building(g, 45, 10, 8, 3, 'warehouse_roof', 'warehouse_wall');
  rect(g, 44, 15, 2, 2, 'kiln');

  // Southern Bastion Walkways
  rect(g, 10, 30, 16, 9, 'dirt');
  rect(g, 38, 30, 16, 9, 'dirt');
  stampEstateYard(g, 22, 33, 'dirt');

  return g;
}
