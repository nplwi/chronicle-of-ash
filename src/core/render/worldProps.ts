import { TILE_SIZE, type TileType, type WorldEntity } from '../world/ashfordMap';
import type { RegionPaletteId } from './pixelTileset';

const propCache = new Map<string, HTMLCanvasElement>();

function getCachedProp(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  const existing = propCache.get(key);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    draw(ctx);
  }
  propCache.set(key, c);
  return c;
}

function getTreeSprite(palette: RegionPaletteId, variant: number): HTMLCanvasElement {
  return getCachedProp(`tree:${palette}:${variant}`, 48, 56, (ctx) => {
    // Ground drop-shadow
    ctx.fillStyle = 'rgba(24, 18, 14, 0.34)';
    ctx.beginPath();
    ctx.ellipse(24, 48, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk + exposed roots with #241C18 outline
    ctx.fillStyle = '#241C18';
    ctx.fillRect(19, 28, 10, 21);
    ctx.fillRect(16, 44, 16, 5);
    ctx.fillStyle = '#6E492F';
    ctx.fillRect(20, 29, 8, 19);
    ctx.fillRect(17, 45, 14, 3);
    ctx.fillStyle = '#8F6342';
    ctx.fillRect(21, 30, 3, 16);

    if (palette === 'sylvan') {
      // Vibrant Sakura / Blossom Tree
      const drawCluster = (cx: number, cy: number, r: number) => {
        ctx.fillStyle = '#241C18';
        ctx.beginPath();
        ctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#C96A8F';
        ctx.beginPath();
        ctx.arc(cx, cy + 1, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#E88FB2';
        ctx.beginPath();
        ctx.arc(cx - 1, cy - 1, r - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F7BDD4';
        ctx.fillRect(cx - 4, cy - r + 2, 5, 3);
      };
      drawCluster(16, 22, 10);
      drawCluster(32, 22, 10);
      drawCluster(24, 14, 12);
    } else if (palette === 'forge' || palette === 'dungeon') {
      // Layered Pine Tree
      const tiers = [
        { y: 24, w: 30 },
        { y: 16, w: 24 },
        { y: 8, w: 16 },
      ];
      for (const t of tiers) {
        ctx.fillStyle = '#241C18';
        ctx.fillRect(24 - t.w / 2 - 1, t.y, t.w + 2, 11);
        ctx.fillStyle = palette === 'dungeon' ? '#2A4236' : '#2D593A';
        ctx.fillRect(24 - t.w / 2, t.y + 1, t.w, 9);
        ctx.fillStyle = palette === 'dungeon' ? '#3E614E' : '#457D53';
        ctx.fillRect(24 - t.w / 2 + 2, t.y + 1, t.w - 4, 4);
      }
    } else {
      // Lush 16-bit Full-Canopy Oak Tree
      const drawCluster = (cx: number, cy: number, r: number) => {
        ctx.fillStyle = '#241C18';
        ctx.beginPath();
        ctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2F6B2E';
        ctx.beginPath();
        ctx.arc(cx, cy + 1, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4B943D';
        ctx.beginPath();
        ctx.arc(cx - 1, cy - 1, r - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#75BD52';
        ctx.fillRect(cx - 4, cy - r + 2, 6, 3);
      };
      drawCluster(15, 22, 10);
      drawCluster(33, 22, 10);
      drawCluster(24, 14, 12);
      // Tiny golden apples / acorns
      if (variant % 2 === 0) {
        ctx.fillStyle = '#D94B43';
        ctx.fillRect(15, 21, 3, 3);
        ctx.fillRect(30, 18, 3, 3);
      }
    }
  });
}

function getStructureTileSprite(
  tile: TileType,
  palette: RegionPaletteId
): HTMLCanvasElement {
  return getCachedProp(`struct:${tile}:${palette}`, TILE_SIZE, TILE_SIZE, (ctx) => {
    if (tile === 'tavern_roof' || tile === 'warehouse_roof') {
      const isTerracotta = tile === 'tavern_roof';
      const dark = isTerracotta ? '#732929' : '#2D5242';
      const base = isTerracotta ? '#A8423B' : '#42755E';
      const light = isTerracotta ? '#CF6457' : '#639C81';

      ctx.fillStyle = '#241C18';
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = base;
      ctx.fillRect(0, 1, TILE_SIZE, TILE_SIZE - 2);
      // Shingled rows
      for (let y = 3; y < TILE_SIZE - 2; y += 7) {
        ctx.fillStyle = dark;
        ctx.fillRect(0, y + 4, TILE_SIZE, 2);
        ctx.fillStyle = light;
        for (let x = (y % 14 === 3 ? 2 : 6); x < TILE_SIZE - 2; x += 8) {
          ctx.fillRect(x, y, 5, 2);
        }
      }
      // Timber eave trim
      ctx.fillStyle = '#5C3D28';
      ctx.fillRect(0, TILE_SIZE - 4, TILE_SIZE, 3);
      ctx.fillStyle = '#241C18';
      ctx.fillRect(0, TILE_SIZE - 1, TILE_SIZE, 1);
    } else if (tile === 'tavern_wall' || tile === 'warehouse_wall') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = tile === 'tavern_wall' ? '#EADBC4' : '#C9BCAA';
      ctx.fillRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
      // Timber framing beams
      ctx.fillStyle = '#5C3D28';
      ctx.fillRect(0, 0, 4, TILE_SIZE);
      ctx.fillRect(TILE_SIZE - 4, 0, 4, TILE_SIZE);
      ctx.fillRect(0, 0, TILE_SIZE, 3);
      ctx.fillRect(0, TILE_SIZE - 4, TILE_SIZE, 4);
      // Paned glowing window
      ctx.fillStyle = '#241C18';
      ctx.fillRect(9, 7, 14, 14);
      ctx.fillStyle = '#F7BA4F';
      ctx.fillRect(10, 8, 12, 12);
      ctx.fillStyle = '#FFF3B0';
      ctx.fillRect(11, 9, 4, 4);
      ctx.fillStyle = '#5C3D28';
      ctx.fillRect(15, 8, 2, 12);
      ctx.fillRect(10, 13, 12, 2);
      // Window box with flowers
      ctx.fillStyle = '#754C2E';
      ctx.fillRect(8, 21, 16, 4);
      ctx.fillStyle = '#4B943D';
      ctx.fillRect(9, 19, 14, 3);
      ctx.fillStyle = '#E85D75';
      ctx.fillRect(11, 18, 3, 2);
      ctx.fillRect(18, 18, 3, 2);
    } else if (tile === 'tavern_door') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#EADBC4';
      ctx.fillRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.fillStyle = '#241C18';
      ctx.fillRect(6, 3, 20, 27);
      ctx.fillStyle = '#6E452B';
      ctx.fillRect(8, 5, 16, 25);
      ctx.fillStyle = '#8F5E3D';
      ctx.fillRect(9, 6, 6, 23);
      ctx.fillStyle = '#F2C94C';
      ctx.fillRect(20, 16, 3, 3);
      // Hanging lantern
      ctx.fillStyle = '#F7BA4F';
      ctx.fillRect(2, 6, 4, 5);
    } else if (tile === 'kiln') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(2, 4, 28, 26);
      ctx.fillStyle = '#7C736B';
      ctx.fillRect(4, 6, 24, 22);
      ctx.fillStyle = '#A3998E';
      ctx.fillRect(6, 7, 16, 6);
      ctx.fillStyle = '#241C18';
      ctx.fillRect(10, 17, 12, 11);
      ctx.fillStyle = '#E66B27';
      ctx.fillRect(12, 20, 8, 7);
      ctx.fillStyle = '#F7D046';
      ctx.fillRect(14, 22, 4, 4);
    } else if (tile === 'stall') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(1, 2, 30, 28);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#B53344' : '#F4EFE6';
        ctx.fillRect(2 + i * 7, 3, 7, 13);
      }
      ctx.fillStyle = '#5C3D28';
      ctx.fillRect(2, 16, 28, 3);
      ctx.fillStyle = '#8C5E3C';
      ctx.fillRect(3, 19, 26, 10);
      ctx.fillStyle = '#D49B4B';
      ctx.fillRect(6, 21, 6, 5);
      ctx.fillStyle = '#4B943D';
      ctx.fillRect(18, 21, 7, 5);
    }
  });
}

export function drawStructureTileYSorted(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  px: number,
  py: number,
  tx: number,
  ty: number,
  palette: RegionPaletteId,
  timeMs: number
) {
  ctx.drawImage(getStructureTileSprite(tile, palette), px, py);

  // Brick chimney with rising pixel smoke puffs on tavern roof
  if (tile === 'tavern_roof' && tx === 4 && ty === 2) {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(px + 18, py - 6, 10, 12);
    ctx.fillStyle = '#8F3D38';
    ctx.fillRect(px + 19, py - 5, 8, 10);
    for (let i = 0; i < 3; i++) {
      const phase = ((timeMs / 900 + i * 0.33) % 1);
      const sy = py - 9 - phase * 18;
      const sx = px + 22 + Math.sin(phase * 4 + i) * 3;
      const alpha = (1 - phase) * 0.65;
      ctx.fillStyle = `rgba(244, 239, 230, ${alpha})`;
      ctx.fillRect(Math.round(sx), Math.round(sy), 5, 4);
    }
  }
}

export function drawWorldProp(
  ctx: CanvasRenderingContext2D,
  entity: WorldEntity,
  timeMs: number,
  isHighlighted: boolean,
  hitFlash: boolean,
  palette: RegionPaletteId
) {
  const cx = Math.round(entity.tx * TILE_SIZE);
  const cy = Math.round(entity.ty * TILE_SIZE);

  if (entity.kind === 'tree') {
    if (hitFlash) {
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(cx - 12, cy - 32, 24, 34);
    } else {
      const sway = Math.round(Math.sin(timeMs / 650 + entity.tx) * 1);
      const treeImg = getTreeSprite(palette, Math.round(entity.tx) % 3);
      ctx.drawImage(treeImg, cx - 24 + sway, cy - 42);
    }
  } else if (entity.kind === 'ore') {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 9, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hitFlash ? '#FFFDF5' : '#241C18';
    ctx.fillRect(cx - 12, cy - 8, 24, 18);
    ctx.fillRect(cx - 8, cy - 13, 16, 6);
    if (!hitFlash) {
      ctx.fillStyle = '#6B655E';
      ctx.fillRect(cx - 11, cy - 7, 22, 16);
      ctx.fillRect(cx - 7, cy - 12, 14, 6);
      ctx.fillStyle = '#999187';
      ctx.fillRect(cx - 8, cy - 10, 10, 5);
      // Shimmering iron/crystal flecks
      const glint = Math.floor(timeMs / 350) % 2 === 0;
      ctx.fillStyle = glint ? '#6EB5E5' : '#D49B4B';
      ctx.fillRect(cx - 6, cy - 3, 4, 4);
      ctx.fillRect(cx + 3, cy + 1, 5, 4);
      ctx.fillStyle = '#FFFDF5';
      if (glint) ctx.fillRect(cx - 5, cy - 2, 2, 2);
    }
  } else if (entity.kind === 'herb') {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 7, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hitFlash ? '#FFFDF5' : '#241C18';
    ctx.fillRect(cx - 9, cy - 6, 18, 14);
    if (!hitFlash) {
      ctx.fillStyle = '#387D3A';
      ctx.fillRect(cx - 8, cy - 5, 16, 12);
      ctx.fillStyle = '#62B352';
      ctx.fillRect(cx - 6, cy - 4, 10, 6);
      ctx.fillStyle = '#D94B6A';
      ctx.fillRect(cx - 5, cy - 1, 3, 3);
      ctx.fillRect(cx + 2, cy - 3, 3, 3);
      ctx.fillStyle = '#6EB5E5';
      ctx.fillRect(cx, cy + 2, 3, 3);
    }
  } else if (entity.kind === 'tavern' || entity.kind === 'town_hall') {
    const isHall = entity.kind === 'town_hall';
    ctx.fillStyle = 'rgba(24, 18, 14, 0.35)';
    ctx.fillRect(cx - 17, cy + 6, 34, 6);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 16, cy - 22, 32, 31);
    // Roof
    ctx.fillStyle = isHall ? '#8B2635' : '#B54434';
    ctx.fillRect(cx - 15, cy - 21, 30, 11);
    ctx.fillStyle = isHall ? '#B33B4C' : '#D96452';
    ctx.fillRect(cx - 14, cy - 20, 28, 4);
    // Wall
    ctx.fillStyle = '#EADBC4';
    ctx.fillRect(cx - 14, cy - 10, 28, 18);
    // Door + glowing window
    ctx.fillStyle = '#6E452B';
    ctx.fillRect(cx - 4, cy - 2, 8, 10);
    ctx.fillStyle = '#F7BA4F';
    ctx.fillRect(cx - 11, cy - 7, 5, 5);
    ctx.fillRect(cx + 6, cy - 7, 5, 5);
    if (isHall) {
      ctx.fillStyle = '#D49B4B';
      ctx.fillRect(cx - 2, cy - 26, 4, 5);
    }
  } else if (entity.kind === 'market') {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.3)';
    ctx.fillRect(cx - 15, cy + 6, 30, 5);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 15, cy - 15, 30, 23);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#B53344' : '#F4EFE6';
      ctx.fillRect(cx - 14 + i * 7, cy - 14, 7, 9);
    }
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(cx - 14, cy - 5, 28, 12);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx - 11, cy - 3, 6, 5);
    ctx.fillStyle = '#6EB5E5';
    ctx.fillRect(cx + 4, cy - 3, 6, 5);
  } else if (entity.kind === 'anvil') {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.3)';
    ctx.fillRect(cx - 12, cy + 5, 24, 5);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 11, cy - 7, 22, 14);
    ctx.fillStyle = '#5C5754';
    ctx.fillRect(cx - 10, cy - 6, 20, 5);
    ctx.fillStyle = '#8C847C';
    ctx.fillRect(cx - 8, cy - 6, 14, 2);
    ctx.fillStyle = '#3A3634';
    ctx.fillRect(cx - 6, cy - 1, 12, 7);
  } else if (entity.kind === 'alchemy_table') {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.3)';
    ctx.fillRect(cx - 13, cy + 5, 26, 5);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 12, cy - 6, 24, 14);
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(cx - 11, cy - 5, 22, 12);
    ctx.fillStyle = '#4B943D';
    ctx.fillRect(cx - 8, cy - 11, 5, 6);
    ctx.fillStyle = '#B53344';
    ctx.fillRect(cx + 2, cy - 10, 5, 5);
  } else if (entity.kind === 'bounty_board') {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.28)';
    ctx.fillRect(cx - 12, cy + 6, 24, 4);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 12, cy - 16, 24, 23);
    ctx.fillStyle = '#6E452B';
    ctx.fillRect(cx - 11, cy - 15, 22, 14);
    ctx.fillStyle = '#F4EFE6';
    ctx.fillRect(cx - 8, cy - 13, 6, 8);
    ctx.fillRect(cx + 1, cy - 12, 7, 7);
    ctx.fillStyle = '#B53344';
    ctx.fillRect(cx - 6, cy - 14, 2, 2);
    ctx.fillRect(cx + 3, cy - 13, 2, 2);
  } else if (
    entity.kind === 'storage_chest' ||
    entity.kind === 'locked_chest' ||
    entity.kind === 'dungeon_chest' ||
    entity.kind === 'spire_chest'
  ) {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.3)';
    ctx.fillRect(cx - 11, cy + 4, 22, 5);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 10, cy - 8, 20, 14);
    ctx.fillStyle = entity.kind === 'locked_chest' ? '#4F3524' : '#7A4E2F';
    ctx.fillRect(cx - 9, cy - 7, 18, 12);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx - 9, cy - 7, 18, 3);
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
  } else if (entity.kind === 'fishing_spot') {
    ctx.fillStyle = '#2D6B94';
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#CBEBFA';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 7 + Math.sin(timeMs / 350) * 2, 0, Math.PI * 2);
    ctx.stroke();
    // Wooden pier planks
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 14, cy - 13, 18, 6);
    ctx.fillStyle = '#8C5E3C';
    ctx.fillRect(cx - 13, cy - 12, 16, 4);
  } else if (entity.kind === 'job_sweep') {
    ctx.fillStyle = '#B87D32';
    ctx.fillRect(cx - 8, cy - 2, 16, 8);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx - 5, cy - 4, 10, 5);
    ctx.fillStyle = '#5C4430';
    ctx.fillRect(cx + 3, cy - 1, 3, 2);
  } else if (entity.kind === 'job_haul') {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.3)';
    ctx.fillRect(cx - 11, cy + 5, 22, 5);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 10, cy - 9, 20, 16);
    ctx.fillStyle = '#9E6E3E';
    ctx.fillRect(cx - 9, cy - 8, 18, 14);
    ctx.fillStyle = '#6E452B';
    ctx.fillRect(cx - 9, cy - 2, 18, 2);
    ctx.fillRect(cx - 1, cy - 8, 2, 14);
  } else if (entity.kind === 'job_charcoal') {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.28)';
    ctx.fillRect(cx - 10, cy + 4, 20, 5);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 9, cy - 6, 18, 12);
    ctx.fillStyle = '#3B3632';
    ctx.fillRect(cx - 8, cy - 5, 16, 10);
    ctx.fillStyle = '#D96B27';
    ctx.fillRect(cx - 2, cy - 1, 3, 3);
  } else if (entity.kind === 'overland_gate' || entity.kind === 'wilds') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 13, cy - 18, 26, 26);
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(cx - 12, cy - 17, 24, 11);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx - 9, cy - 14, 18, 2);
    ctx.fillRect(cx - 7, cy - 10, 14, 2);
    ctx.fillStyle = '#5C3D28';
    ctx.fillRect(cx - 2, cy - 6, 4, 14);
  } else if (entity.kind === 'blood_altar') {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.35)';
    ctx.fillRect(cx - 13, cy + 5, 26, 5);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 12, cy - 10, 24, 17);
    ctx.fillStyle = '#4A4240';
    ctx.fillRect(cx - 11, cy - 9, 22, 15);
    ctx.fillStyle = '#A62C3B';
    ctx.fillRect(cx - 6, cy - 6, 12, 6);
    const pulse = Math.floor(timeMs / 300) % 2 === 0;
    ctx.fillStyle = pulse ? '#F25C6E' : '#C93A4D';
    ctx.fillRect(cx - 3, cy - 5, 6, 4);
  } else if (entity.kind === 'player_stall') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 13, cy - 12, 26, 20);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3A7D44' : '#F4EFE6';
      ctx.fillRect(cx - 12 + i * 6, cy - 11, 6, 7);
    }
    ctx.fillStyle = '#8C5E3C';
    ctx.fillRect(cx - 12, cy - 4, 24, 10);
  } else if (entity.kind === 'spire_gate' || entity.kind === 'spire_stairs') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 15, cy - 19, 30, 29);
    ctx.fillStyle = '#4B3E5E';
    ctx.fillRect(cx - 14, cy - 18, 28, 27);
    ctx.fillStyle = '#181124';
    ctx.fillRect(cx - 9, cy - 12, 18, 21);
    const pulse = Math.floor(timeMs / 280) % 2 === 0;
    ctx.fillStyle = pulse ? '#B983FF' : '#7E4BC4';
    ctx.fillRect(cx - 6, cy - 9, 12, 15);
    ctx.fillStyle = '#F7D046';
    ctx.fillRect(cx - 12, cy - 16, 4, 3);
    ctx.fillRect(cx + 8, cy - 16, 4, 3);
  } else if (entity.kind === 'spire_shrine') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 12, cy - 14, 24, 22);
    ctx.fillStyle = '#52657A';
    ctx.fillRect(cx - 11, cy - 13, 22, 20);
    const pulse = Math.floor(timeMs / 320) % 2 === 0;
    ctx.fillStyle = pulse ? '#6FE3C1' : '#3A9D82';
    ctx.fillRect(cx - 5, cy - 9, 10, 10);
  } else if (entity.kind === 'dungeon_entrance') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 15, cy - 17, 30, 27);
    ctx.fillStyle = '#5C5754';
    ctx.fillRect(cx - 14, cy - 16, 28, 25);
    ctx.fillStyle = '#120E0D';
    ctx.fillRect(cx - 9, cy - 10, 18, 19);
    ctx.fillStyle = '#A62C3B';
    ctx.fillRect(cx - 12, cy - 19, 24, 3);
  } else if (entity.kind === 'dungeon_lever') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 8, cy - 3, 16, 12);
    ctx.fillStyle = '#5C5754';
    ctx.fillRect(cx - 7, cy - 2, 14, 10);
    const pulled = entity.name.includes('Pulled');
    ctx.fillStyle = pulled ? '#4B943D' : '#B53344';
    ctx.fillRect(pulled ? cx + 2 : cx - 5, cy - 12, 3, 11);
  } else if (entity.kind === 'dungeon_stairs') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 13, cy - 11, 26, 22);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#7A7470' : '#57514D';
      ctx.fillRect(cx - 11 + i * 2, cy - 9 + i * 4, 22 - i * 4, 4);
    }
  } else if (entity.kind === 'dungeon_exit') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 11, cy - 15, 22, 24);
    ctx.fillStyle = '#F4EFE6';
    ctx.fillRect(cx - 7, cy - 11, 14, 18);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx + 3, cy - 3, 3, 3);
  } else if (entity.kind === 'jail_rocks') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 10, cy - 6, 20, 14);
    ctx.fillStyle = '#6B655E';
    ctx.fillRect(cx - 9, cy - 5, 18, 12);
  } else if (entity.kind === 'jail_cot') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 12, cy - 6, 24, 14);
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(cx - 11, cy - 5, 22, 12);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx - 9, cy - 4, 18, 9);
    ctx.fillStyle = '#EFE6D5';
    ctx.fillRect(cx - 8, cy - 3, 5, 6);
  } else if (entity.kind === 'jail_door') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 11, cy - 10, 22, 18);
    ctx.fillStyle = '#6B727D';
    for (let bx = -8; bx <= 6; bx += 5) {
      ctx.fillRect(cx + bx, cy - 9, 2, 16);
    }
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx + 4, cy - 2, 4, 4);
  } else if (entity.kind === 'sewer_grate') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 11, cy - 7, 22, 14);
    ctx.fillStyle = '#5C5754';
    for (let i = -8; i <= 6; i += 4) {
      ctx.fillRect(cx + i, cy - 6, 2, 12);
    }
  } else if (entity.kind === 'royal_quartermaster') {
    // Regal brass-trimmed quartermaster banner & armor rack
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 12, cy - 18, 24, 24);
    ctx.fillStyle = '#6E1A26';
    ctx.fillRect(cx - 11, cy - 17, 22, 22);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx - 11, cy - 17, 22, 3);
    ctx.fillRect(cx - 4, cy - 11, 8, 8);
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(cx - 2, cy - 9, 4, 4);
  } else if (entity.kind === 'estate_door' || entity.kind === 'estate_exit') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 11, cy - 16, 22, 22);
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(cx - 9, cy - 14, 18, 19);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx - 7, cy - 12, 14, 4);
    ctx.fillRect(cx + 4, cy - 4, 3, 3);
  } else if (entity.kind === 'estate_blueprint') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 13, cy - 10, 26, 18);
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(cx - 12, cy - 9, 24, 16);
    ctx.fillStyle = '#3B6291';
    ctx.fillRect(cx - 9, cy - 7, 18, 10);
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(cx - 7, cy - 5, 14, 1);
    ctx.fillRect(cx - 7, cy - 2, 10, 1);
  } else if (entity.kind === 'estate_bed') {
    // Royal Canopy Bed
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 14, cy - 14, 28, 24);
    ctx.fillStyle = '#5E3D25';
    ctx.fillRect(cx - 13, cy - 13, 26, 22);
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(cx - 11, cy - 5, 22, 12);
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(cx - 9, cy - 11, 18, 5);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx - 13, cy - 13, 3, 3);
    ctx.fillRect(cx + 10, cy - 13, 3, 3);
  } else if (entity.kind === 'estate_mannequin') {
    // Armory Mannequin & Weapon Rack
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 10, cy - 16, 20, 22);
    ctx.fillStyle = '#6E4C2B';
    ctx.fillRect(cx - 2, cy - 14, 4, 18);
    ctx.fillStyle = '#96A0AB';
    ctx.fillRect(cx - 7, cy - 11, 14, 9);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx - 7, cy - 5, 14, 2);
  } else if (entity.kind === 'estate_hearth') {
    // Private Cooking Hearth
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 13, cy - 14, 26, 20);
    ctx.fillStyle = '#5C5754';
    ctx.fillRect(cx - 12, cy - 13, 24, 18);
    ctx.fillStyle = '#E66B27';
    ctx.fillRect(cx - 6, cy - 4, 12, 7);
    ctx.fillStyle = '#F7D046';
    ctx.fillRect(cx - 3, cy - 2, 6, 4);
  } else if (entity.kind === 'ancient_obelisk') {
    // Glowing Runic Ancient Obelisk
    ctx.fillStyle = 'rgba(20, 14, 10, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14100E';
    ctx.fillRect(cx - 9, cy - 28, 18, 34);
    ctx.fillRect(cx - 6, cy - 33, 12, 6);
    ctx.fillStyle = '#5C5754';
    ctx.fillRect(cx - 7, cy - 26, 14, 30);
    ctx.fillRect(cx - 4, cy - 31, 8, 5);
    const pulse = Math.floor(timeMs / 260) % 2 === 0;
    ctx.fillStyle = pulse ? '#4FD1C5' : '#F7D046';
    ctx.fillRect(cx - 2, cy - 22, 4, 5);
    ctx.fillRect(cx - 2, cy - 13, 4, 6);
    ctx.fillRect(cx - 2, cy - 4, 4, 4);
  } else if (entity.kind === 'arena_master') {
    // Grog-Krag Arena Master Banner & Iron War-Post
    ctx.fillStyle = '#14100E';
    ctx.fillRect(cx - 12, cy - 22, 24, 28);
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(cx - 10, cy - 20, 20, 18);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx - 6, cy - 16, 12, 4);
    ctx.fillRect(cx - 2, cy - 12, 4, 8);
  } else if (entity.kind === 'night_broker') {
    // Shadowport Nocturnal Alcove Stall (Lantern-lit Violet Awning)
    ctx.fillStyle = '#14100E';
    ctx.fillRect(cx - 14, cy - 16, 28, 22);
    ctx.fillStyle = '#3D2459';
    ctx.fillRect(cx - 13, cy - 15, 26, 8);
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(cx - 12, cy - 7, 24, 12);
    ctx.fillStyle = '#C94A6A';
    ctx.fillRect(cx - 10, cy - 15, 4, 8);
    ctx.fillRect(cx + 6, cy - 15, 4, 8);
    ctx.fillStyle = '#F7D046';
    ctx.fillRect(cx + 9, cy - 6, 3, 4);
  }

  if (isHighlighted) {
    const bob = Math.sin(timeMs / 180) * 2;
    const badgeY = cy - 34 + bob;
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 10, badgeY - 9, 20, 16);
    ctx.fillStyle = '#F4EFE6';
    ctx.fillRect(cx - 9, badgeY - 8, 18, 14);
    ctx.strokeStyle = '#D49B4B';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 8.5, badgeY - 7.5, 17, 13);
    ctx.fillStyle = '#241C18';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', cx, badgeY - 1);
  }
}

interface EstateTheme {
  wall: string;
  wallShade: string;
  trim: string;
  roof: string;
  roofDark: string;
  roofHighlight: string;
  door: string;
  windowGlow: string;
  lantern: string;
  hornedEaves?: boolean;
}

const ESTATE_THEMES: Record<string, EstateTheme> = {
  ashford_outskirts: {
    wall: '#EFE6D5',
    wallShade: '#D6C8B0',
    trim: '#6E4C2B',
    roof: '#8B2635',
    roofDark: '#5C1822',
    roofHighlight: '#B53B4D',
    door: '#754C2E',
    windowGlow: '#F7D046',
    lantern: '#FFB347',
  },
  ironhold: {
    wall: '#78726B',
    wallShade: '#57514D',
    trim: '#433F3C',
    roof: '#4C5661',
    roofDark: '#2E343B',
    roofHighlight: '#707E8C',
    door: '#5E3D25',
    windowGlow: '#4FD1C5',
    lantern: '#4FD1C5',
  },
  sylvanreach: {
    wall: '#D6D2C7',
    wallShade: '#B3AEA2',
    trim: '#7D7668',
    roof: '#3A5A40',
    roofDark: '#243B28',
    roofHighlight: '#569E3B',
    door: '#6E5A44',
    windowGlow: '#8CE0FF',
    lantern: '#6EB5E5',
  },
  nocturnia: {
    wall: '#4A4059',
    wallShade: '#312A3E',
    trim: '#1E1926',
    roof: '#2D243B',
    roofDark: '#1A1424',
    roofHighlight: '#6E1E34',
    door: '#3B1822',
    windowGlow: '#E64965',
    lantern: '#E64965',
  },
  grog_krag: {
    wall: '#8C673D',
    wallShade: '#694C2B',
    trim: '#47321A',
    roof: '#5C4430',
    roofDark: '#3B2B1E',
    roofHighlight: '#8F6A4A',
    door: '#472B1A',
    windowGlow: '#F7BA4F',
    lantern: '#E66B27',
  },
  ignis_abyss: {
    wall: '#33262B',
    wallShade: '#1F161A',
    trim: '#D49B4B',
    roof: '#24181D',
    roofDark: '#140C0F',
    roofHighlight: '#9E2B3B',
    door: '#4A181F',
    windowGlow: '#FF6B35',
    lantern: '#FF6B35',
    hornedEaves: true,
  },
  shadowport: {
    wall: '#6E5843',
    wallShade: '#4E3D2E',
    trim: '#36291E',
    roof: '#3C5466',
    roofDark: '#243542',
    roofHighlight: '#587A94',
    door: '#4E3824',
    windowGlow: '#7EC8E3',
    lantern: '#4FD1C5',
  },
};

export function drawPlayerEstateExterior(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  zoneId: string,
  timeMs: number,
  estateOwned: boolean,
  playerName: string,
  isDarkOrNight: boolean,
  isHighlighted: boolean
) {
  const t = ESTATE_THEMES[zoneId] ?? ESTATE_THEMES.ashford_outskirts;

  // Ground drop shadow
  ctx.fillStyle = 'rgba(20, 14, 10, 0.34)';
  ctx.fillRect(cx - 76, cy - 6, 152, 12);

  // Exterior Walls (144x44)
  ctx.fillStyle = '#14100E';
  ctx.fillRect(cx - 73, cy - 48, 146, 46);
  ctx.fillStyle = t.wall;
  ctx.fillRect(cx - 71, cy - 46, 142, 42);
  ctx.fillStyle = t.wallShade;
  ctx.fillRect(cx - 71, cy - 12, 142, 8);

  // Corner & Center Timber/Stone Pillars
  ctx.fillStyle = t.trim;
  ctx.fillRect(cx - 71, cy - 46, 6, 42);
  ctx.fillRect(cx + 65, cy - 46, 6, 42);
  ctx.fillRect(cx - 20, cy - 46, 4, 42);
  ctx.fillRect(cx + 16, cy - 46, 4, 42);

  // Lit Windows (Left & Right)
  const lit = estateOwned || isDarkOrNight;
  for (const wx of [cx - 52, cx + 34]) {
    ctx.fillStyle = '#14100E';
    ctx.fillRect(wx - 1, cy - 36, 20, 18);
    ctx.fillStyle = lit ? t.windowGlow : '#36414D';
    ctx.fillRect(wx + 1, cy - 34, 16, 14);
    ctx.fillStyle = t.trim;
    ctx.fillRect(wx + 8, cy - 34, 2, 14);
    ctx.fillRect(wx + 1, cy - 28, 16, 2);
  }

  // Stone/Brick Chimney + Animated Smoke Puffs when owned
  ctx.fillStyle = '#14100E';
  ctx.fillRect(cx + 38, cy - 106, 16, 24);
  ctx.fillStyle = '#6B655E';
  ctx.fillRect(cx + 40, cy - 104, 12, 20);
  ctx.fillStyle = '#4A4540';
  ctx.fillRect(cx + 39, cy - 106, 14, 4);
  if (estateOwned) {
    for (let i = 0; i < 3; i++) {
      const phase = ((timeMs / 1000 + i * 0.65) % 2) / 2;
      const sy = cy - 108 - phase * 22;
      const sx = cx + 45 + Math.sin(timeMs / 400 + i) * 3;
      const alpha = (1 - phase) * 0.55;
      ctx.fillStyle = `rgba(244, 239, 230, ${alpha})`;
      ctx.fillRect(Math.round(sx - 3), Math.round(sy), 6, 5);
    }
  }

  // Pitched Shingled Roof & Overhanging Eaves (156x46)
  ctx.fillStyle = '#14100E';
  ctx.fillRect(cx - 79, cy - 92, 158, 46);
  ctx.fillStyle = t.roof;
  ctx.fillRect(cx - 77, cy - 90, 154, 42);
  // Shingle rows & ridge highlight
  ctx.fillStyle = t.roofHighlight;
  ctx.fillRect(cx - 75, cy - 90, 150, 5);
  ctx.fillStyle = t.roofDark;
  for (let ry = cy - 80; ry <= cy - 54; ry += 8) {
    ctx.fillRect(cx - 77, ry, 154, 2);
  }
  ctx.fillRect(cx - 79, cy - 48, 158, 4);

  if (t.hornedEaves) {
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(cx - 82, cy - 95, 5, 8);
    ctx.fillRect(cx + 77, cy - 95, 5, 8);
  }

  // Front Porch Step & Reinforced Entry Door
  ctx.fillStyle = '#14100E';
  ctx.fillRect(cx - 22, cy - 5, 44, 10);
  ctx.fillStyle = '#8A7F74';
  ctx.fillRect(cx - 20, cy - 3, 40, 7);

  ctx.fillStyle = '#14100E';
  ctx.fillRect(cx - 14, cy - 36, 28, 32);
  ctx.fillStyle = t.door;
  ctx.fillRect(cx - 12, cy - 34, 24, 29);
  ctx.fillStyle = '#D49B4B';
  ctx.fillRect(cx + 6, cy - 20, 3, 4);
  ctx.fillRect(cx - 10, cy - 32, 20, 2);

  // Wall Lantern Sconce & Potted Shrubs
  const flicker = Math.floor(timeMs / 180) % 2 === 0;
  ctx.fillStyle = '#14100E';
  ctx.fillRect(cx - 24, cy - 28, 6, 8);
  ctx.fillStyle = flicker ? t.lantern : '#F7D046';
  ctx.fillRect(cx - 23, cy - 26, 4, 5);

  for (const sx of [cx - 32, cx + 24]) {
    ctx.fillStyle = '#14100E';
    ctx.fillRect(sx, cy - 10, 10, 10);
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(sx + 1, cy - 5, 8, 4);
    ctx.fillStyle = '#3A5A40';
    ctx.fillRect(sx + 1, cy - 10, 8, 6);
    ctx.fillStyle = '#F28CA8';
    ctx.fillRect(sx + 3, cy - 9, 2, 2);
  }

  // Brass Crest Sign / Ownership Plaque
  ctx.fillStyle = '#14100E';
  ctx.fillRect(cx + 16, cy - 24, 14, 11);
  ctx.fillStyle = estateOwned ? '#D49B4B' : '#8B2635';
  ctx.fillRect(cx + 17, cy - 23, 12, 9);
  ctx.fillStyle = '#FFFDF5';
  ctx.fillRect(cx + 19, cy - 20, 8, 2);
  ctx.fillRect(cx + 19, cy - 17, 6, 1);

  if (isHighlighted) {
    const bob = Math.sin(timeMs / 180) * 2;
    const label = estateOwned ? `${playerName}'s Estate` : 'For Sale (250g)';
    ctx.font = 'bold 9px monospace';
    const tw = Math.max(76, ctx.measureText(label).width + 14);
    const badgeY = cy - 48 + bob;
    ctx.fillStyle = '#14100E';
    ctx.fillRect(cx - tw / 2, badgeY - 10, tw, 18);
    ctx.fillStyle = '#F4EFE6';
    ctx.fillRect(cx - tw / 2 + 1, badgeY - 9, tw - 2, 16);
    ctx.fillStyle = estateOwned ? '#3A5A40' : '#8B2635';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`[E] ${label}`, cx, badgeY - 1);
  }
}
