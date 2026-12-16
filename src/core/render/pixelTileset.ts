import { TILE_SIZE, type TileType } from '../world/ashfordMap';

export type RegionPaletteId =
  | 'meadow'
  | 'sylvan'
  | 'forge'
  | 'harbor'
  | 'dungeon'
  | 'nocturnia'
  | 'grog_krag'
  | 'ignis_abyss';

export function getRegionPalette(zoneId: string): RegionPaletteId {
  if (zoneId === 'sylvanreach' || zoneId === 'whispering_woods') return 'sylvan';
  if (zoneId === 'ironhold' || zoneId === 'scorched_crags') return 'forge';
  if (zoneId === 'shadowport') return 'harbor';
  if (zoneId === 'nocturnia') return 'nocturnia';
  if (zoneId === 'grog_krag') return 'grog_krag';
  if (zoneId === 'ignis_abyss') return 'ignis_abyss';
  if (
    zoneId.startsWith('dungeon_') ||
    zoneId === 'abyssal_rift' ||
    zoneId === 'town_jail' ||
    zoneId === 'ashford_sewers'
  ) {
    return 'dungeon';
  }
  return 'meadow';
}

interface PaletteColors {
  grassBase: string;
  grassDark: string;
  grassLight: string;
  grassHighlight: string;
  dirtBase: string;
  dirtDark: string;
  dirtLight: string;
  stoneBase: string;
  stoneDark: string;
  stoneLight: string;
  waterDeep: string;
  waterMid: string;
  waterFoam: string;
  flowerColors: string[];
}

const PALETTES: Record<RegionPaletteId, PaletteColors> = {
  meadow: {
    grassBase: '#569E3B',
    grassDark: '#417D2B',
    grassLight: '#78BD4C',
    grassHighlight: '#96D463',
    dirtBase: '#D49B4B',
    dirtDark: '#B87D32',
    dirtLight: '#E6B76C',
    stoneBase: '#B8AFA6',
    stoneDark: '#7C736B',
    stoneLight: '#D9D1C7',
    waterDeep: '#2D6B94',
    waterMid: '#438AB8',
    waterFoam: '#CBEBFA',
    flowerColors: ['#FFFDF5', '#F7D046', '#F28CA8', '#6EB5E5'],
  },
  sylvan: {
    grassBase: '#488C3A',
    grassDark: '#346B2A',
    grassLight: '#68AC4D',
    grassHighlight: '#88C967',
    dirtBase: '#C4904B',
    dirtDark: '#9E6E30',
    dirtLight: '#DBA965',
    stoneBase: '#9FA399',
    stoneDark: '#6A6E65',
    stoneLight: '#C5C9BE',
    waterDeep: '#2A6E7A',
    waterMid: '#3E8F9C',
    waterFoam: '#CCF2F0',
    flowerColors: ['#F49AC1', '#D3A4F5', '#FFFDF5', '#F7D046'],
  },
  forge: {
    grassBase: '#6E7A48',
    grassDark: '#525C33',
    grassLight: '#89965B',
    grassHighlight: '#A3B072',
    dirtBase: '#9C7B5B',
    dirtDark: '#785B40',
    dirtLight: '#B89674',
    stoneBase: '#877F79',
    stoneDark: '#57514D',
    stoneLight: '#ABA39C',
    waterDeep: '#32485C',
    waterMid: '#496782',
    waterFoam: '#B4CBE0',
    flowerColors: ['#E68A3E', '#D95338', '#F2C94C'],
  },
  harbor: {
    grassBase: '#3E6E52',
    grassDark: '#2B503B',
    grassLight: '#558C6B',
    grassHighlight: '#70AA87',
    dirtBase: '#827364',
    dirtDark: '#615447',
    dirtLight: '#9E8E7D',
    stoneBase: '#6B7482',
    stoneDark: '#474F59',
    stoneLight: '#8E97A6',
    waterDeep: '#1E3C5C',
    waterMid: '#2E5882',
    waterFoam: '#9CC4E4',
    flowerColors: ['#7EC8E3', '#C9A4E8', '#E6D690'],
  },
  dungeon: {
    grassBase: '#454840',
    grassDark: '#31332D',
    grassLight: '#5B5E54',
    grassHighlight: '#727569',
    dirtBase: '#59504A',
    dirtDark: '#3E3733',
    dirtLight: '#736860',
    stoneBase: '#5C5754',
    stoneDark: '#3A3634',
    stoneLight: '#7A7470',
    waterDeep: '#1E2C3A',
    waterMid: '#2D4154',
    waterFoam: '#7999B5',
    flowerColors: ['#9E4757', '#7A689C'],
  },
  nocturnia: {
    grassBase: '#332942',
    grassDark: '#241C30',
    grassLight: '#493B5E',
    grassHighlight: '#614F7A',
    dirtBase: '#593A4D',
    dirtDark: '#3E2736',
    dirtLight: '#754E66',
    stoneBase: '#4E4661',
    stoneDark: '#312B40',
    stoneLight: '#6F6487',
    waterDeep: '#421220',
    waterMid: '#6E1E34',
    waterFoam: '#C94A6A',
    flowerColors: ['#C94A6A', '#9E7BB5', '#E8DFCA'],
  },
  grog_krag: {
    grassBase: '#8A673D',
    grassDark: '#694C2B',
    grassLight: '#A8804F',
    grassHighlight: '#C29863',
    dirtBase: '#B57845',
    dirtDark: '#8C592E',
    dirtLight: '#CF925D',
    stoneBase: '#786D63',
    stoneDark: '#524942',
    stoneLight: '#998C80',
    waterDeep: '#364A42',
    waterMid: '#4C665B',
    waterFoam: '#9CB8AA',
    flowerColors: ['#D96B27', '#E6B76C', '#8B2635'],
  },
  ignis_abyss: {
    grassBase: '#2E2023',
    grassDark: '#1F1417',
    grassLight: '#452E32',
    grassHighlight: '#613E42',
    dirtBase: '#4D332E',
    dirtDark: '#33201C',
    dirtLight: '#6E4840',
    stoneBase: '#3E3338',
    stoneDark: '#241C20',
    stoneLight: '#5C4B52',
    waterDeep: '#B82E14',
    waterMid: '#E66B27',
    waterFoam: '#F7D046',
    flowerColors: ['#E66B27', '#F7D046', '#9E2B3B'],
  },
};

const tileCache = new Map<string, HTMLCanvasElement>();

function bakeCanvas(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    draw(ctx);
  }
  return c;
}

function getCachedTile(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  const existing = tileCache.get(key);
  if (existing) return existing;
  const baked = bakeCanvas(w, h, draw);
  tileCache.set(key, baked);
  return baked;
}

function getGrassSprite(palette: RegionPaletteId, variant: number): HTMLCanvasElement {
  return getCachedTile(`grass:${palette}:${variant}`, TILE_SIZE, TILE_SIZE, (ctx) => {
    const p = PALETTES[palette];
    ctx.fillStyle = p.grassBase;
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

    // Subtle 16-bit dither patches
    ctx.fillStyle = p.grassDark;
    const seed = variant * 13;
    for (let i = 0; i < 6; i++) {
      const bx = ((seed + i * 11) % 26) + 2;
      const by = ((seed + i * 17) % 26) + 2;
      ctx.fillRect(bx, by, 3, 2);
      ctx.fillRect(bx + 1, by - 1, 1, 1);
    }

    ctx.fillStyle = p.grassLight;
    for (let i = 0; i < 5; i++) {
      const lx = ((seed + i * 7 + 5) % 26) + 2;
      const ly = ((seed + i * 13 + 3) % 26) + 2;
      ctx.fillRect(lx, ly, 2, 2);
      ctx.fillRect(lx, ly - 1, 1, 1);
    }

    // Tufted grass blades with crisp highlight
    if (variant % 2 === 0) {
      const tx = 6 + ((variant * 5) % 16);
      const ty = 8 + ((variant * 7) % 14);
      ctx.fillStyle = p.grassDark;
      ctx.fillRect(tx, ty + 2, 5, 2);
      ctx.fillStyle = p.grassHighlight;
      ctx.fillRect(tx + 1, ty, 1, 3);
      ctx.fillRect(tx + 3, ty + 1, 1, 2);
    }

    // Tiny wildflowers on some variants
    if (variant === 1 || variant === 3 || variant === 5) {
      const fx = 5 + ((variant * 9) % 20);
      const fy = 6 + ((variant * 11) % 18);
      const col = p.flowerColors[variant % p.flowerColors.length];
      ctx.fillStyle = '#241C18';
      ctx.fillRect(fx, fy + 1, 3, 3);
      ctx.fillStyle = p.grassDark;
      ctx.fillRect(fx + 1, fy + 3, 1, 2);
      ctx.fillStyle = col;
      ctx.fillRect(fx, fy, 3, 3);
      ctx.fillStyle = '#F7D046';
      ctx.fillRect(fx + 1, fy + 1, 1, 1);
    }
  });
}

function getDirtSprite(
  palette: RegionPaletteId,
  variant: number,
  nGrass: boolean,
  sGrass: boolean,
  wGrass: boolean,
  eGrass: boolean
): HTMLCanvasElement {
  const mask = `${nGrass ? 1 : 0}${sGrass ? 1 : 0}${wGrass ? 1 : 0}${eGrass ? 1 : 0}`;
  return getCachedTile(
    `dirt:${palette}:${variant}:${mask}`,
    TILE_SIZE,
    TILE_SIZE,
    (ctx) => {
      const p = PALETTES[palette];
      ctx.fillStyle = p.dirtBase;
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

      // Warm pebble & texture dithering
      ctx.fillStyle = p.dirtDark;
      for (let i = 0; i < 6; i++) {
        const px = ((variant * 9 + i * 13) % 26) + 3;
        const py = ((variant * 15 + i * 7) % 26) + 3;
        ctx.fillRect(px, py, 3, 2);
      }
      ctx.fillStyle = p.dirtLight;
      for (let i = 0; i < 4; i++) {
        const lx = ((variant * 7 + i * 11 + 4) % 24) + 4;
        const ly = ((variant * 5 + i * 17 + 2) % 24) + 4;
        ctx.fillRect(lx, ly, 2, 2);
      }

      // Auto-tile grassy edge transitions
      const drawBorderEdge = (side: 'n' | 's' | 'w' | 'e') => {
        ctx.fillStyle = p.dirtDark;
        if (side === 'n') ctx.fillRect(0, 4, TILE_SIZE, 2);
        if (side === 's') ctx.fillRect(0, TILE_SIZE - 6, TILE_SIZE, 2);
        if (side === 'w') ctx.fillRect(4, 0, 2, TILE_SIZE);
        if (side === 'e') ctx.fillRect(TILE_SIZE - 6, 0, 2, TILE_SIZE);

        ctx.fillStyle = p.grassBase;
        if (side === 'n') ctx.fillRect(0, 0, TILE_SIZE, 4);
        if (side === 's') ctx.fillRect(0, TILE_SIZE - 4, TILE_SIZE, 4);
        if (side === 'w') ctx.fillRect(0, 0, 4, TILE_SIZE);
        if (side === 'e') ctx.fillRect(TILE_SIZE - 4, 0, 4, TILE_SIZE);

        ctx.fillStyle = p.grassLight;
        for (let i = 1; i < TILE_SIZE - 2; i += 4) {
          if (side === 'n') ctx.fillRect(i, 3, 2, 2);
          if (side === 's') ctx.fillRect(i, TILE_SIZE - 5, 2, 2);
          if (side === 'w') ctx.fillRect(3, i, 2, 2);
          if (side === 'e') ctx.fillRect(TILE_SIZE - 5, i, 2, 2);
        }
      };

      if (nGrass) drawBorderEdge('n');
      if (sGrass) drawBorderEdge('s');
      if (wGrass) drawBorderEdge('w');
      if (eGrass) drawBorderEdge('e');
    }
  );
}

function getCobbleSprite(palette: RegionPaletteId, variant: number): HTMLCanvasElement {
  return getCachedTile(`cobble:${palette}:${variant}`, TILE_SIZE, TILE_SIZE, (ctx) => {
    const p = PALETTES[palette];
    // Mortar background
    ctx.fillStyle = '#4B443E';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

    const stones = [
      { x: 1, y: 1, w: 14, h: 13 },
      { x: 17, y: 1, w: 14, h: 10 },
      { x: 1, y: 16, w: 11, h: 14 },
      { x: 14, y: 13, w: 17, h: 10 },
      { x: 14, y: 25, w: 17, h: 6 },
    ];
    stones.forEach((st, idx) => {
      const shade = (idx + variant) % 3;
      ctx.fillStyle = '#241C18';
      ctx.fillRect(st.x, st.y, st.w, st.h);
      ctx.fillStyle = shade === 0 ? p.stoneBase : shade === 1 ? p.stoneDark : p.stoneBase;
      ctx.fillRect(st.x + 1, st.y + 1, st.w - 2, st.h - 2);
      ctx.fillStyle = p.stoneLight;
      ctx.fillRect(st.x + 1, st.y + 1, st.w - 3, 2);
    });
  });
}

function getWallCliffSprite(
  palette: RegionPaletteId,
  hasGrassTop: boolean
): HTMLCanvasElement {
  return getCachedTile(
    `wall:${palette}:${hasGrassTop ? 1 : 0}`,
    TILE_SIZE,
    TILE_SIZE,
    (ctx) => {
      const p = PALETTES[palette];
      ctx.fillStyle = '#241C18';
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

      // Stone blocks with crisp 16-bit bevels
      ctx.fillStyle = p.stoneDark;
      ctx.fillRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);

      const blocks = [
        { x: 1, y: 10, w: 14, h: 10 },
        { x: 17, y: 10, w: 14, h: 10 },
        { x: 1, y: 21, w: 9, h: 10 },
        { x: 12, y: 21, w: 19, h: 10 },
      ];
      for (const b of blocks) {
        ctx.fillStyle = p.stoneBase;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = p.stoneLight;
        ctx.fillRect(b.x, b.y, b.w, 2);
        ctx.fillStyle = '#241C18';
        ctx.fillRect(b.x, b.y + b.h - 1, b.w, 1);
      }

      if (hasGrassTop) {
        // Grassy overhanging cliff lip
        ctx.fillStyle = '#241C18';
        ctx.fillRect(0, 9, TILE_SIZE, 2);
        ctx.fillStyle = p.grassBase;
        ctx.fillRect(0, 0, TILE_SIZE, 9);
        ctx.fillStyle = p.grassLight;
        ctx.fillRect(0, 0, TILE_SIZE, 3);
        ctx.fillStyle = p.grassDark;
        for (let x = 2; x < TILE_SIZE; x += 6) {
          ctx.fillRect(x, 7, 3, 3);
        }
      } else {
        ctx.fillStyle = p.stoneBase;
        ctx.fillRect(1, 1, TILE_SIZE - 2, 8);
        ctx.fillStyle = p.stoneLight;
        ctx.fillRect(1, 1, TILE_SIZE - 2, 2);
      }
    }
  );
}

function getWaterSprite(palette: RegionPaletteId, frame: number): HTMLCanvasElement {
  return getCachedTile(`water:${palette}:${frame}`, TILE_SIZE, TILE_SIZE, (ctx) => {
    const p = PALETTES[palette];
    ctx.fillStyle = p.waterDeep;
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

    ctx.fillStyle = p.waterMid;
    ctx.fillRect(0, 4, TILE_SIZE, 24);

    // Shimmering wave highlights
    const shift = frame * 4;
    ctx.fillStyle = p.waterFoam;
    ctx.fillRect((4 + shift) % 24, 8, 8, 2);
    ctx.fillRect((16 - shift + 24) % 24, 20, 7, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect((6 + shift) % 26, 8, 2, 1);
  });
}

function getFenceSprite(
  hasLeft: boolean,
  hasRight: boolean,
  hasUp: boolean,
  hasDown: boolean
): HTMLCanvasElement {
  const key = `fence:${hasLeft ? 1 : 0}${hasRight ? 1 : 0}${hasUp ? 1 : 0}${hasDown ? 1 : 0}`;
  return getCachedTile(key, TILE_SIZE, TILE_SIZE, (ctx) => {
    // Ground drop shadow
    ctx.fillStyle = 'rgba(24, 18, 14, 0.35)';
    ctx.fillRect(2, 23, TILE_SIZE - 4, 5);

    // Horizontal rails
    const drawRail = (rx: number, rw: number) => {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(rx, 10, rw, 6);
      ctx.fillRect(rx, 18, rw, 6);
      ctx.fillStyle = '#8C5E3C';
      ctx.fillRect(rx, 11, rw, 4);
      ctx.fillRect(rx, 19, rw, 4);
      ctx.fillStyle = '#B8845A';
      ctx.fillRect(rx, 11, rw, 1);
      ctx.fillRect(rx, 19, rw, 1);
    };

    if (hasLeft) drawRail(0, 16);
    if (hasRight) drawRail(16, 16);
    if (!hasLeft && !hasRight) drawRail(3, 26);

    // Vertical post if connected vertically
    if (hasUp) {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(12, 0, 8, 12);
      ctx.fillStyle = '#754C2E';
      ctx.fillRect(13, 0, 6, 12);
    }
    if (hasDown) {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(12, 20, 8, 12);
      ctx.fillStyle = '#754C2E';
      ctx.fillRect(13, 20, 6, 12);
    }

    // Center post with crisp dark outline
    ctx.fillStyle = '#241C18';
    ctx.fillRect(11, 5, 10, 22);
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(12, 6, 8, 20);
    ctx.fillStyle = '#A6754E';
    ctx.fillRect(13, 6, 6, 3);
    ctx.fillStyle = '#D1A075';
    ctx.fillRect(13, 6, 4, 1);
  });
}

export function drawPixelTile(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  px: number,
  py: number,
  tx: number,
  ty: number,
  grid: TileType[][],
  palette: RegionPaletteId,
  timeMs: number
) {
  const variant = Math.abs(tx * 31 + ty * 17) % 6;

  if (tile === 'grass' || tile === 'fence') {
    ctx.drawImage(getGrassSprite(palette, variant), px, py);
    return;
  }

  if (tile === 'dirt') {
    const nGrass = grid[ty - 1]?.[tx] === 'grass';
    const sGrass = grid[ty + 1]?.[tx] === 'grass';
    const wGrass = grid[ty]?.[tx - 1] === 'grass';
    const eGrass = grid[ty]?.[tx + 1] === 'grass';
    ctx.drawImage(
      getDirtSprite(palette, variant, nGrass, sGrass, wGrass, eGrass),
      px,
      py
    );
    return;
  }

  if (tile === 'wilds_path') {
    ctx.drawImage(getCobbleSprite(palette, variant), px, py);
    return;
  }

  if (tile === 'wall') {
    const hasGrassTop = grid[ty - 1]?.[tx] === 'grass';
    ctx.drawImage(getWallCliffSprite(palette, hasGrassTop), px, py);
    return;
  }

  if (tile === 'water') {
    const frame = Math.floor(timeMs / 420) % 3;
    ctx.drawImage(getWaterSprite(palette, frame), px, py);
    return;
  }

  // Building / dungeon special tiles draw a base ground first
  if (
    tile === 'tavern_wall' ||
    tile === 'tavern_roof' ||
    tile === 'tavern_door' ||
    tile === 'warehouse_roof' ||
    tile === 'warehouse_wall' ||
    tile === 'kiln' ||
    tile === 'stall'
  ) {
    ctx.drawImage(getCobbleSprite(palette, variant), px, py);
    return;
  }

  if (tile === 'spike_trap') {
    ctx.drawImage(getCobbleSprite('dungeon', variant), px, py);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
    ctx.fillStyle = '#332C28';
    ctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
    const armed = Math.floor(timeMs / 1400) % 2 === 1;
    for (const ox of [8, 16, 24]) {
      for (const oy of [8, 16, 24]) {
        if (armed) {
          ctx.fillStyle = '#241C18';
          ctx.fillRect(px + ox - 2, py + oy - 6, 4, 8);
          ctx.fillStyle = '#D9D1C7';
          ctx.fillRect(px + ox - 1, py + oy - 5, 2, 6);
          ctx.fillStyle = '#A62C3B';
          ctx.fillRect(px + ox - 1, py + oy - 6, 2, 2);
        } else {
          ctx.fillStyle = '#14100E';
          ctx.fillRect(px + ox - 1, py + oy - 1, 3, 3);
        }
      }
    }
    return;
  }

  if (tile === 'chasm') {
    ctx.fillStyle = '#0D0A09';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#3A3430';
    ctx.fillRect(px, py, TILE_SIZE, 3);
    ctx.fillRect(px, py, 3, TILE_SIZE);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(px + 3, py + 3, TILE_SIZE - 3, 2);
    return;
  }

  if (tile === 'dungeon_gate') {
    ctx.drawImage(getCobbleSprite('dungeon', variant), px, py);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(px, py + 10, TILE_SIZE, 10);
    for (let bx = 3; bx < TILE_SIZE; bx += 6) {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(px + bx, py, 4, TILE_SIZE);
      ctx.fillStyle = '#8A847D';
      ctx.fillRect(px + bx + 1, py + 1, 2, TILE_SIZE - 2);
    }
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(px + 2, py + 12, TILE_SIZE - 4, 4);
  }
}

export function drawFenceTileYSorted(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  tx: number,
  ty: number,
  grid: TileType[][]
) {
  const hasLeft = grid[ty]?.[tx - 1] === 'fence';
  const hasRight = grid[ty]?.[tx + 1] === 'fence';
  const hasUp = grid[ty - 1]?.[tx] === 'fence';
  const hasDown = grid[ty + 1]?.[tx] === 'fence';
  ctx.drawImage(getFenceSprite(hasLeft, hasRight, hasUp, hasDown), px, py);
}
