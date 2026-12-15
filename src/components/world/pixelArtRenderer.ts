import type { BodyArmorTier } from '../../core/engine/derivedStats';
import type {
  EnchantmentKind,
  RaceId,
  ToolKind,
} from '../../core/types/saveSlot';
import {
  TILE_SIZE,
  type TileType,
  type WorldEntity,
} from '../../core/world/ashfordMap';

export type FacingDir = 'down' | 'up' | 'left' | 'right';

export interface PlayerRenderState {
  x: number;
  y: number;
  z: number;
  facing: FacingDir;
  isMoving: boolean;
  race: RaceId;
  attackProgress: number; // 0 = idle, 0..1 = swinging
  equippedTool: ToolKind | null;
  bodyArmorTier?: BodyArmorTier;
  hasShield?: boolean;
  weaponEnchantment?: EnchantmentKind | null;
  isSneaking?: boolean;
}

interface RacePalette {
  skin: string;
  hair: string;
  accent: string;
}

const RACE_PALETTES: Record<RaceId, RacePalette> = {
  human: { skin: '#DFB995', hair: '#4B3626', accent: '#8B2635' },
  vampire: { skin: '#E6DDD8', hair: '#1E1B18', accent: '#8B2635' },
  dwarf: { skin: '#D4A582', hair: '#8A4F2B', accent: '#A67C37' },
  elf: { skin: '#E5CFAF', hair: '#D9C27E', accent: '#3A5A40' },
  ogre: { skin: '#7C8B5C', hair: '#2B2421', accent: '#6B4C35' },
  goblin: { skin: '#678C4D', hair: '#2E3B25', accent: '#A67C37' },
  skeleton: { skin: '#EAE4D7', hair: '#C8BFA8', accent: '#8B2635' },
  minotaur: { skin: '#6B442E', hair: '#2B2421', accent: '#8B2635' },
  golem: { skin: '#7C7870', hair: '#57534C', accent: '#D96B27' },
};

export function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  px: number,
  py: number,
  tx: number,
  ty: number,
  timeMs = 0
) {
  const s = TILE_SIZE;
  const hash = (tx * 37 + ty * 17) % 7;

  if (tile === 'grass' || tile === 'fence') {
    ctx.fillStyle = '#5B7553';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#4A6243';
    ctx.fillRect(px + ((hash * 5) % 24) + 2, py + ((hash * 3) % 22) + 4, 3, 2);
    ctx.fillStyle = '#6D8963';
    ctx.fillRect(px + ((hash * 7) % 22) + 4, py + ((hash * 11) % 20) + 6, 2, 3);

    if (tile === 'fence') {
      ctx.fillStyle = 'rgba(30,27,24,0.25)';
      ctx.fillRect(px, py + 22, s, 4);
      ctx.fillStyle = '#6B4C35';
      ctx.fillRect(px, py + 11, s, 4);
      ctx.fillRect(px, py + 19, s, 4);
      ctx.fillStyle = '#8A6548';
      ctx.fillRect(px, py + 11, s, 2);
      ctx.fillRect(px, py + 19, s, 2);
      ctx.fillStyle = '#593D28';
      ctx.fillRect(px + 3, py + 6, 5, 19);
      ctx.fillRect(px + 20, py + 6, 5, 19);
      ctx.fillStyle = '#A37C5B';
      ctx.fillRect(px + 4, py + 6, 3, 2);
      ctx.fillRect(px + 21, py + 6, 3, 2);
    }
    return;
  }

  if (tile === 'dirt' || tile === 'wilds_path') {
    ctx.fillStyle = tile === 'wilds_path' ? '#968166' : '#A48F73';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#8C785E';
    ctx.fillRect(px + ((hash * 4) % 24) + 3, py + ((hash * 6) % 24) + 3, 3, 2);
    ctx.fillStyle = '#B7A287';
    ctx.fillRect(px + ((hash * 9) % 22) + 5, py + ((hash * 5) % 22) + 5, 2, 2);
    return;
  }

  if (tile === 'wall') {
    ctx.fillStyle = '#57534C';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#6E6A63';
    ctx.fillRect(px + 1, py + 2, 14, 12);
    ctx.fillRect(px + 17, py + 2, 14, 12);
    ctx.fillRect(px + 8, py + 16, 16, 13);
    ctx.fillRect(px + 1, py + 16, 5, 13);
    ctx.fillRect(px + 26, py + 16, 5, 13);
    ctx.fillStyle = '#8A857C';
    ctx.fillRect(px, py, s, 3);
    ctx.fillStyle = '#3E3A35';
    ctx.fillRect(px, py + s - 3, s, 3);
    return;
  }

  if (tile === 'tavern_roof' || tile === 'warehouse_roof') {
    const isWarehouse = tile === 'warehouse_roof';
    ctx.fillStyle = isWarehouse ? '#4B3E33' : '#56272C';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = isWarehouse ? '#635243' : '#6E353B';
    ctx.fillRect(px + 1, py + 2, 14, 12);
    ctx.fillRect(px + 17, py + 2, 14, 12);
    ctx.fillRect(px + 1, py + 17, 14, 12);
    ctx.fillRect(px + 17, py + 17, 14, 12);
    ctx.fillStyle = isWarehouse ? '#7A6552' : '#8B4A50';
    ctx.fillRect(px, py, s, 2);
    return;
  }

  if (tile === 'tavern_wall' || tile === 'tavern_door' || tile === 'warehouse_wall') {
    ctx.fillStyle = tile === 'warehouse_wall' ? '#B9AE9A' : '#D6CBB8';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#5E422E';
    ctx.fillRect(px, py, s, 4);
    ctx.fillRect(px, py + s - 4, s, 4);
    ctx.fillRect(px, py, 4, s);
    ctx.fillRect(px + s - 4, py, 4, s);

    if (tile === 'tavern_door') {
      ctx.fillStyle = '#4A2E1B';
      ctx.fillRect(px + 7, py + 5, 18, 27);
      ctx.fillStyle = '#6B4429';
      ctx.fillRect(px + 9, py + 7, 14, 25);
      ctx.fillStyle = '#D4A84F';
      ctx.fillRect(px + 19, py + 18, 3, 3);
    } else if (tile === 'tavern_wall') {
      ctx.fillStyle = '#3A322B';
      ctx.fillRect(px + 10, py + 10, 12, 10);
      ctx.fillStyle = '#E8B85D';
      ctx.fillRect(px + 12, py + 12, 8, 6);
    } else {
      // Warehouse double timber brace
      ctx.fillStyle = '#6E523B';
      ctx.fillRect(px + 6, py + 8, 20, 4);
      ctx.fillRect(px + 6, py + 18, 20, 4);
    }
    return;
  }

  if (tile === 'kiln') {
    ctx.fillStyle = '#A48F73';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#4F4944';
    ctx.fillRect(px + 3, py + 6, 26, 23);
    ctx.fillRect(px + 7, py + 2, 18, 6);
    ctx.fillStyle = '#665E57';
    ctx.fillRect(px + 5, py + 8, 22, 14);
    ctx.fillStyle = '#2A2522';
    ctx.fillRect(px + 11, py + 18, 10, 11);
    ctx.fillStyle = '#D96B27';
    ctx.fillRect(px + 13, py + 21, 6, 7);
    ctx.fillStyle = '#F2A649';
    ctx.fillRect(px + 14, py + 23, 4, 4);
    return;
  }

  if (tile === 'stall') {
    ctx.fillStyle = '#A48F73';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#6B4C35';
    ctx.fillRect(px + 2, py + 18, 28, 12);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#8B2635' : '#EAE2D3';
      ctx.fillRect(px + 2 + i * 7, py + 3, 7, 13);
    }
    ctx.fillStyle = '#593D28';
    ctx.fillRect(px + 2, py + 15, 28, 3);
  } else if (tile === 'spike_trap') {
    ctx.fillStyle = '#4B4640';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#2B2623';
    ctx.fillRect(px + 3, py + 3, s - 6, s - 6);
    const armed = Math.floor(timeMs / 1400) % 2 === 1;
    const offsets = [7, 15, 23];
    for (const ox of offsets) {
      for (const oy of offsets) {
        if (armed) {
          ctx.fillStyle = '#C8C2B8';
          ctx.fillRect(px + ox - 1, py + oy - 5, 3, 7);
          ctx.fillStyle = '#8B2635';
          ctx.fillRect(px + ox, py + oy - 6, 1, 2);
        } else {
          ctx.fillStyle = '#14110F';
          ctx.fillRect(px + ox - 1, py + oy - 1, 3, 3);
        }
      }
    }
  } else if (tile === 'chasm') {
    ctx.fillStyle = '#0D0B0A';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#2C2724';
    ctx.fillRect(px, py, s, 3);
    ctx.fillRect(px, py, 3, s);
    ctx.fillStyle = '#1B1614';
    ctx.fillRect(px + 6, py + 8, s - 12, s - 14);
  } else if (tile === 'dungeon_gate') {
    ctx.fillStyle = '#38332F';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#6E6A63';
    for (let bx = 4; bx < s; bx += 6) {
      ctx.fillRect(px + bx, py + 1, 3, s - 2);
    }
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(px + 2, py + 12, s - 4, 4);
  } else if (tile === 'water') {
    ctx.fillStyle = '#2B4C65';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#3D6A8A';
    const wave = Math.sin(timeMs / 450 + tx) * 2;
    ctx.fillRect(px + 4 + wave, py + 8, 10, 2);
    ctx.fillRect(px + 14 - wave, py + 20, 10, 2);
  }
}

export function drawEntity(
  ctx: CanvasRenderingContext2D,
  entity: WorldEntity,
  timeMs: number,
  isHighlighted: boolean,
  hitFlash: boolean
) {
  const cx = Math.round(entity.tx * TILE_SIZE);
  const cy = Math.round(entity.ty * TILE_SIZE);

  if (entity.kind !== 'job_sweep' && entity.kind !== 'herb') {
    ctx.fillStyle = 'rgba(30, 27, 24, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 10, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (entity.kind === 'tree') {
    ctx.fillStyle = hitFlash ? '#F4EFE6' : '#5E422E';
    ctx.fillRect(cx - 4, cy - 4, 8, 15);
    ctx.fillStyle = hitFlash ? '#F4EFE6' : '#3A5A40';
    ctx.fillRect(cx - 13, cy - 22, 26, 20);
    ctx.fillRect(cx - 9, cy - 27, 18, 6);
    ctx.fillStyle = hitFlash ? '#F4EFE6' : '#4E7555';
    ctx.fillRect(cx - 9, cy - 20, 14, 12);
  } else if (entity.kind === 'ore') {
    ctx.fillStyle = hitFlash ? '#F4EFE6' : '#57534C';
    ctx.fillRect(cx - 11, cy - 6, 22, 16);
    ctx.fillRect(cx - 7, cy - 11, 14, 6);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(cx - 5, cy - 5, 4, 4);
    ctx.fillRect(cx + 3, cy - 1, 5, 4);
  } else if (entity.kind === 'herb') {
    ctx.fillStyle = hitFlash ? '#F4EFE6' : '#3A5A40';
    ctx.fillRect(cx - 7, cy - 2, 5, 6);
    ctx.fillRect(cx + 1, cy - 4, 5, 7);
    ctx.fillRect(cx - 3, cy + 1, 6, 5);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(cx - 5, cy - 3, 2, 2);
    ctx.fillRect(cx + 3, cy - 5, 2, 2);
  } else if (entity.kind === 'job_sweep') {
    // Ash & dirt pile on road
    ctx.fillStyle = '#6E6458';
    ctx.fillRect(cx - 10, cy + 1, 20, 7);
    ctx.fillRect(cx - 6, cy - 3, 12, 5);
    ctx.fillStyle = '#4F4944';
    ctx.fillRect(cx - 4, cy + 2, 7, 3);
    ctx.fillRect(cx + 4, cy + 4, 4, 2);
  } else if (entity.kind === 'job_haul') {
    // Stacked wooden crates
    ctx.fillStyle = '#7A583B';
    ctx.fillRect(cx - 12, cy - 4, 12, 13);
    ctx.fillRect(cx, cy - 2, 12, 11);
    ctx.fillRect(cx - 6, cy - 14, 11, 10);
    ctx.strokeStyle = '#4A321F';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 11.5, cy - 3.5, 11, 12);
    ctx.strokeRect(cx + 0.5, cy - 1.5, 11, 10);
    ctx.strokeRect(cx - 5.5, cy - 13.5, 10, 9);
  } else if (entity.kind === 'job_charcoal') {
    ctx.fillStyle = '#7C6A52';
    ctx.fillRect(cx - 11, cy - 4, 10, 13);
    ctx.fillRect(cx + 1, cy - 2, 10, 11);
    ctx.fillStyle = '#2B2623';
    ctx.fillRect(cx - 8, cy - 6, 5, 3);
    ctx.fillRect(cx + 3, cy - 4, 5, 3);
  } else if (entity.kind === 'wilds') {
    ctx.fillStyle = '#5E422E';
    ctx.fillRect(cx - 2, cy - 14, 4, 24);
    ctx.fillStyle = '#8A6548';
    ctx.fillRect(cx - 11, cy - 12, 18, 7);
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(cx - 8, cy - 10, 10, 2);
  } else if (entity.kind === 'npc') {
    ctx.fillStyle = '#3E4A59';
    ctx.fillRect(cx - 6, cy - 4, 12, 13);
    ctx.fillStyle = '#DFB995';
    ctx.fillRect(cx - 5, cy - 13, 10, 9);
    ctx.fillStyle = '#6E6A63';
    ctx.fillRect(cx - 6, cy - 16, 12, 5);
    ctx.fillStyle = '#5E422E';
    ctx.fillRect(cx + 7, cy - 18, 2, 27);
    ctx.fillStyle = '#B8B4AC';
    ctx.fillRect(cx + 6, cy - 22, 4, 5);
  } else if (entity.kind === 'scholar') {
    // Scholar Veren in ink-blue robe + book stack
    ctx.fillStyle = '#314455';
    ctx.fillRect(cx - 7, cy - 4, 14, 14);
    ctx.fillStyle = '#DFB995';
    ctx.fillRect(cx - 5, cy - 13, 10, 9);
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(cx - 5, cy - 15, 10, 3);
    // Book stack beside scholar
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(cx + 8, cy + 2, 7, 4);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(cx + 8, cy - 2, 7, 4);
  } else if (entity.kind === 'trainer_captain') {
    // Captain Aldric in crimson cloak & steel helm
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(cx - 7, cy - 4, 14, 14);
    ctx.fillStyle = '#DFB995';
    ctx.fillRect(cx - 5, cy - 13, 10, 9);
    ctx.fillStyle = '#8C8881';
    ctx.fillRect(cx - 6, cy - 16, 12, 5);
    ctx.fillStyle = '#D6D2C9';
    ctx.fillRect(cx + 8, cy - 10, 2, 14);
  } else if (entity.kind === 'trainer_smith') {
    ctx.fillStyle = '#6B4C35';
    ctx.fillRect(cx - 7, cy - 4, 14, 14);
    ctx.fillStyle = '#DFB995';
    ctx.fillRect(cx - 5, cy - 13, 10, 9);
    ctx.fillStyle = '#3B322A';
    ctx.fillRect(cx - 5, cy - 15, 10, 4);
    ctx.fillStyle = '#57534C';
    ctx.fillRect(cx + 7, cy - 8, 5, 4);
    ctx.fillStyle = '#5E422E';
    ctx.fillRect(cx + 9, cy - 4, 2, 10);
  } else if (entity.kind === 'anvil') {
    ctx.fillStyle = '#5E422E';
    ctx.fillRect(cx - 8, cy + 2, 16, 8);
    ctx.fillStyle = '#4F4C48';
    ctx.fillRect(cx - 10, cy - 6, 20, 8);
    ctx.fillStyle = '#7C7870';
    ctx.fillRect(cx - 12, cy - 8, 24, 4);
  } else if (entity.kind === 'alchemy_table') {
    ctx.fillStyle = '#6B4C35';
    ctx.fillRect(cx - 11, cy - 3, 22, 12);
    ctx.fillStyle = '#3A5A40';
    ctx.fillRect(cx - 7, cy - 9, 5, 6);
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(cx + 2, cy - 10, 5, 7);
    ctx.fillStyle = '#D96B27';
    ctx.fillRect(cx - 1, cy - 7, 2, 4);
  } else if (entity.kind === 'overland_gate') {
    ctx.fillStyle = '#5E422E';
    ctx.fillRect(cx - 12, cy - 14, 4, 22);
    ctx.fillRect(cx + 8, cy - 14, 4, 22);
    ctx.fillStyle = '#8A6548';
    ctx.fillRect(cx - 14, cy - 16, 28, 5);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(cx - 4, cy - 14, 8, 2);
  } else if (entity.kind === 'blood_altar') {
    const pulse = 0.6 + 0.4 * Math.sin(timeMs / 240);
    ctx.fillStyle = '#3E3A35';
    ctx.fillRect(cx - 12, cy - 6, 24, 16);
    ctx.fillStyle = `rgba(139, 38, 53, ${pulse})`;
    ctx.fillRect(cx - 7, cy - 10, 14, 10);
    ctx.fillStyle = '#F2A649';
    ctx.fillRect(cx - 2, cy - 7, 4, 4);
  } else if (entity.kind === 'storage_chest') {
    ctx.fillStyle = '#6B4C35';
    ctx.fillRect(cx - 10, cy - 4, 20, 13);
    ctx.fillStyle = '#8A6548';
    ctx.fillRect(cx - 10, cy - 7, 20, 5);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(cx - 2, cy - 3, 4, 4);
  } else if (entity.kind === 'player_stall') {
    ctx.fillStyle = '#6B4C35';
    ctx.fillRect(cx - 12, cy + 1, 24, 9);
    ctx.fillStyle = '#3A5A40';
    ctx.fillRect(cx - 12, cy - 10, 24, 9);
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(cx - 6, cy - 10, 6, 9);
    ctx.fillRect(cx + 6, cy - 10, 6, 9);
  } else if (entity.kind === 'bounty_board') {
    ctx.fillStyle = '#5E422E';
    ctx.fillRect(cx - 10, cy - 14, 20, 16);
    ctx.fillRect(cx - 2, cy + 2, 4, 9);
    ctx.fillStyle = '#F4EFE6';
    ctx.fillRect(cx - 8, cy - 12, 7, 9);
    ctx.fillRect(cx + 1, cy - 10, 7, 8);
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(cx - 6, cy - 10, 3, 2);
  } else if (entity.kind === 'locked_chest') {
    ctx.fillStyle = '#4A321F';
    ctx.fillRect(cx - 9, cy - 3, 18, 12);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(cx - 9, cy - 5, 18, 3);
    ctx.fillStyle = '#F2A649';
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
  } else if (entity.kind === 'jail_rocks') {
    ctx.fillStyle = '#6E6A63';
    ctx.fillRect(cx - 11, cy - 4, 14, 11);
    ctx.fillRect(cx - 2, cy - 9, 12, 10);
    ctx.fillStyle = '#8A857C';
    ctx.fillRect(cx - 7, cy - 6, 8, 5);
  } else if (entity.kind === 'jail_warden') {
    ctx.fillStyle = '#3E4A59';
    ctx.fillRect(cx - 7, cy - 4, 14, 14);
    ctx.fillStyle = '#DFB995';
    ctx.fillRect(cx - 5, cy - 13, 10, 9);
    ctx.fillStyle = '#57534C';
    ctx.fillRect(cx - 6, cy - 16, 12, 4);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(cx + 6, cy - 4, 4, 5); // keyring
  } else if (entity.kind === 'sewer_grate') {
    ctx.fillStyle = '#2A2522';
    ctx.fillRect(cx - 10, cy - 6, 20, 12);
    ctx.fillStyle = '#6E6A63';
    for (let i = -8; i <= 6; i += 4) {
      ctx.fillRect(cx + i, cy - 6, 2, 12);
    }
  } else if (entity.kind === 'dungeon_entrance') {
    ctx.fillStyle = '#3F3A35';
    ctx.fillRect(cx - 14, cy - 16, 28, 26);
    ctx.fillStyle = '#181412';
    ctx.fillRect(cx - 9, cy - 10, 18, 20);
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(cx - 12, cy - 18, 24, 3);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(cx - 2, cy - 19, 4, 4);
  } else if (entity.kind === 'dungeon_lever') {
    ctx.fillStyle = '#4B4640';
    ctx.fillRect(cx - 7, cy - 2, 14, 10);
    const pulled = entity.name.includes('Pulled');
    ctx.fillStyle = pulled ? '#3A5A40' : '#8B2635';
    ctx.fillRect(pulled ? cx + 2 : cx - 5, cy - 12, 3, 11);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(pulled ? cx + 1 : cx - 6, cy - 14, 5, 4);
  } else if (entity.kind === 'dungeon_stairs') {
    ctx.fillStyle = '#221E1B';
    ctx.fillRect(cx - 12, cy - 10, 24, 20);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#6E6A63' : '#524E48';
      ctx.fillRect(cx - 10 + i * 2, cy - 8 + i * 4, 20 - i * 4, 4);
    }
  } else if (entity.kind === 'dungeon_chest') {
    ctx.fillStyle = '#593D28';
    ctx.fillRect(cx - 10, cy - 8, 20, 14);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(cx - 10, cy - 8, 20, 3);
    ctx.fillRect(cx - 2, cy - 3, 4, 5);
  } else if (entity.kind === 'dungeon_exit') {
    ctx.fillStyle = '#593D28';
    ctx.fillRect(cx - 10, cy - 14, 20, 22);
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(cx - 6, cy - 10, 12, 16);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(cx + 3, cy - 2, 2, 3);
  } else if (entity.kind === 'fishing_spot') {
    ctx.fillStyle = '#2B4C65';
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92C5EB';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 7 + Math.sin(timeMs / 350) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#6B4C35';
    ctx.fillRect(cx - 12, cy - 12, 16, 4);
  } else if (entity.kind === 'town_hall') {
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(cx - 15, cy - 20, 30, 10);
    ctx.fillStyle = '#D8CFC0';
    ctx.fillRect(cx - 13, cy - 10, 26, 18);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(cx - 5, cy - 2, 10, 10);
    ctx.fillRect(cx - 2, cy - 24, 4, 5);
  }

  if (isHighlighted) {
    const bob = Math.sin(timeMs / 180) * 2;
    const badgeY = cy - 32 + bob;
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(cx - 9, badgeY - 8, 18, 14);
    ctx.strokeStyle = '#A67C37';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 9.5, badgeY - 8.5, 19, 15);
    ctx.fillStyle = '#F4EFE6';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', cx, badgeY - 1);
  }
}

function drawToolSprite(
  ctx: CanvasRenderingContext2D,
  tool: ToolKind,
  x: number,
  y: number
) {
  ctx.fillStyle = '#6B4C35';
  ctx.fillRect(x, y - 1, 10, 2);

  if (tool === 'hatchet') {
    ctx.fillStyle = '#8C8881';
    ctx.fillRect(x + 8, y - 4, 4, 6);
    ctx.fillStyle = '#B8B4AC';
    ctx.fillRect(x + 11, y - 4, 2, 5);
  } else if (tool === 'pickaxe') {
    ctx.fillStyle = '#8C8881';
    ctx.fillRect(x + 8, y - 6, 3, 12);
    ctx.fillStyle = '#B8B4AC';
    ctx.fillRect(x + 10, y - 6, 2, 3);
    ctx.fillRect(x + 10, y + 3, 2, 3);
  } else if (tool === 'broom') {
    ctx.fillStyle = '#C9A86A';
    ctx.fillRect(x + 9, y - 4, 6, 8);
    ctx.fillStyle = '#8A6548';
    ctx.fillRect(x + 8, y - 4, 2, 8);
  } else if (tool === 'sword') {
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(x + 3, y - 3, 2, 6);
    ctx.fillStyle = '#D6D2C9';
    ctx.fillRect(x + 5, y - 1.5, 12, 3);
  } else if (tool === 'axe') {
    ctx.fillStyle = '#5E422E';
    ctx.fillRect(x, y - 1.5, 14, 3);
    ctx.fillStyle = '#B8B4AC';
    ctx.fillRect(x + 10, y - 6, 5, 12);
  } else if (tool === 'staff') {
    ctx.fillStyle = '#4A321F';
    ctx.fillRect(x - 2, y - 1.5, 16, 3);
    ctx.fillStyle = '#D96B27';
    ctx.fillRect(x + 13, y - 3, 4, 6);
  } else if (tool === 'bow') {
    ctx.strokeStyle = '#8A6548';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 2, y, 8, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = '#EAE2D3';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 7);
    ctx.lineTo(x + 6, y + 7);
    ctx.stroke();
  } else if (tool === 'rod') {
    ctx.fillStyle = '#7A5434';
    ctx.fillRect(x - 1, y - 1, 16, 2);
    ctx.strokeStyle = '#DCE4EA';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 15, y);
    ctx.lineTo(x + 15, y + 8);
    ctx.stroke();
  }
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerRenderState,
  timeMs: number
) {
  const palette = RACE_PALETTES[player.race] ?? RACE_PALETTES.human;
  const gx = Math.round(player.x);
  const gy = Math.round(player.y);

  const shadowScale = Math.max(0.55, 1 - player.z / 45);
  ctx.fillStyle = 'rgba(30, 27, 24, 0.35)';
  ctx.beginPath();
  ctx.ellipse(
    gx,
    gy + 10,
    9 * shadowScale,
    4 * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  const walkBob = player.isMoving ? Math.abs(Math.sin(timeMs / 95)) * 2 : 0;
  const sneakDrop = player.isSneaking ? 3 : 0;
  const drawY = Math.round(gy - player.z - walkBob + sneakDrop);

  ctx.save();
  if (player.isSneaking) {
    ctx.globalAlpha = 0.72;
  }

  const stride = player.isMoving ? Math.sin(timeMs / 95) * 2.5 : 0;
  ctx.fillStyle = '#3B322A';
  ctx.fillRect(gx - 5, Math.round(drawY + 5 + stride), 4, 5);
  ctx.fillRect(gx + 1, Math.round(drawY + 5 - stride), 4, 5);

  const isLarge = player.race === 'ogre' || player.race === 'minotaur' || player.race === 'golem';
  const bodyW = isLarge ? 16 : 12;
  const halfB = bodyW / 2;

  // Paper-doll Body Armor Tier
  const torsoColor =
    player.bodyArmorTier === 'iron'
      ? '#8C9298'
      : player.bodyArmorTier === 'leather'
        ? '#5E422E'
        : player.race === 'golem'
          ? '#57534C'
          : player.race === 'skeleton'
            ? '#D6D0C4'
            : '#8F826F';

  ctx.fillStyle = torsoColor;
  ctx.fillRect(gx - halfB, drawY - 4, bodyW, 10);
  if (player.bodyArmorTier === 'iron') {
    ctx.fillStyle = '#B8BEC4';
    ctx.fillRect(gx - halfB + 2, drawY - 3, bodyW - 4, 3);
  } else if (player.bodyArmorTier === 'leather') {
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(gx - halfB + 2, drawY - 2, 2, 2);
    ctx.fillRect(gx + halfB - 4, drawY - 2, 2, 2);
  }
  ctx.fillStyle = palette.accent;
  ctx.fillRect(gx - halfB, drawY + 2, bodyW, 2);
  if (player.race === 'golem') {
    ctx.fillStyle = '#D96B27';
    ctx.fillRect(gx - 2, drawY - 2, 4, 4);
  }

  ctx.fillStyle = palette.skin;
  ctx.fillRect(gx - 5, drawY - 13, 10, 9);

  // Elf/Goblin pointed ears
  if (player.race === 'elf' || player.race === 'goblin') {
    ctx.fillRect(gx - 7, drawY - 11, 2, 3);
    ctx.fillRect(gx + 5, drawY - 11, 2, 3);
  }
  // Minotaur horns
  if (player.race === 'minotaur') {
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(gx - 8, drawY - 15, 3, 4);
    ctx.fillRect(gx + 5, drawY - 15, 3, 4);
  }
  // Dwarf beard
  if (player.race === 'dwarf' && player.facing !== 'up') {
    ctx.fillStyle = palette.hair;
    ctx.fillRect(gx - 4, drawY - 6, 8, 5);
  }

  ctx.fillStyle = palette.hair;
  ctx.fillRect(gx - 5, drawY - 15, 10, 4);

  if (player.facing !== 'up') {
    ctx.fillStyle = player.race === 'vampire' ? '#8B2635' : '#1E1B18';
    if (player.facing === 'down') {
      ctx.fillRect(gx - 3, drawY - 9, 2, 2);
      ctx.fillRect(gx + 1, drawY - 9, 2, 2);
    } else if (player.facing === 'left') {
      ctx.fillRect(gx - 4, drawY - 9, 2, 2);
    } else {
      ctx.fillRect(gx + 2, drawY - 9, 2, 2);
    }
  }

  // Off-hand Shield Paper-Doll
  if (player.hasShield) {
    const sx = player.facing === 'left' ? gx + 5 : gx - 9;
    ctx.fillStyle = '#6E747A';
    ctx.fillRect(sx, drawY - 3, 5, 7);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(sx + 1, drawY - 1, 3, 3);
  }

  // Idle equipped tool visible in hand (with optional enchantment glow)
  if (player.attackProgress === 0 && player.equippedTool) {
    ctx.save();
    const handX = player.facing === 'left' ? gx - 7 : gx + 6;
    ctx.translate(handX, drawY);
    if (player.facing === 'left') {
      ctx.scale(-1, 1);
    }
    ctx.rotate(-0.35);
    if (player.weaponEnchantment) {
      const glow =
        player.weaponEnchantment === 'fire'
          ? 'rgba(217, 107, 39, 0.55)'
          : player.weaponEnchantment === 'frost'
            ? 'rgba(116, 185, 255, 0.55)'
            : player.weaponEnchantment === 'holy'
              ? 'rgba(242, 166, 73, 0.65)'
              : 'rgba(139, 38, 53, 0.6)';
      ctx.fillStyle = glow;
      ctx.fillRect(2, -5, 16, 10);
    }
    drawToolSprite(ctx, player.equippedTool, 0, 0);
    ctx.restore();
  }

  // Attack / Tool Swing & Crescent Slash Arc
  if (player.attackProgress > 0) {
    const angleBase =
      player.facing === 'right'
        ? 0
        : player.facing === 'down'
          ? Math.PI / 2
          : player.facing === 'left'
            ? Math.PI
            : -Math.PI / 2;

    const swingOffset = (player.attackProgress - 0.5) * 1.5;
    const angle = angleBase + swingOffset;

    ctx.save();
    ctx.translate(gx, drawY);
    ctx.rotate(angle);

    if (player.equippedTool) {
      drawToolSprite(ctx, player.equippedTool, 6, 0);
    } else {
      ctx.fillStyle = palette.skin;
      ctx.fillRect(7, -2.5, 6, 5);
    }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle =
      player.weaponEnchantment === 'fire'
        ? `rgba(217, 107, 39, ${0.95 - player.attackProgress * 0.6})`
        : player.weaponEnchantment === 'frost'
          ? `rgba(116, 185, 255, ${0.95 - player.attackProgress * 0.6})`
          : player.weaponEnchantment === 'holy'
            ? `rgba(242, 166, 73, ${0.95 - player.attackProgress * 0.6})`
            : `rgba(244, 239, 230, ${0.9 - player.attackProgress * 0.7})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx, drawY, 21, angleBase - 0.8, angleBase + 0.8);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawTownGuard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hasTorch: boolean,
  hostile: boolean,
  timeMs: number
) {
  const gx = Math.round(x);
  const gy = Math.round(y);
  const bob = Math.sin(timeMs / 130 + gx) * 1.2;
  const drawY = Math.round(gy + bob);

  ctx.fillStyle = 'rgba(30, 27, 24, 0.35)';
  ctx.beginPath();
  ctx.ellipse(gx, gy + 9, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hostile ? '#8B2635' : '#3E4A59';
  ctx.fillRect(gx - 6, drawY - 4, 12, 11);
  ctx.fillStyle = '#DFB995';
  ctx.fillRect(gx - 4, drawY - 12, 8, 8);
  ctx.fillStyle = '#6E6A63';
  ctx.fillRect(gx - 5, drawY - 15, 10, 4);

  // Spear
  ctx.fillStyle = '#5E422E';
  ctx.fillRect(gx + 7, drawY - 16, 2, 24);
  ctx.fillStyle = '#B8B4AC';
  ctx.fillRect(gx + 6, drawY - 20, 4, 4);

  // Torch at night
  if (hasTorch) {
    ctx.fillStyle = '#5E422E';
    ctx.fillRect(gx - 9, drawY - 6, 2, 8);
    const flicker = Math.sin(timeMs / 90 + gx) * 1.2;
    ctx.fillStyle = '#D96B27';
    ctx.fillRect(gx - 10, drawY - 10 + flicker, 4, 4);
    ctx.fillStyle = '#F2A649';
    ctx.fillRect(gx - 9, drawY - 9 + flicker, 2, 2);
  }
}

export interface MonsterRenderState {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  colorPrimary: string;
  colorSecondary: string;
  name: string;
  level: number;
  isBoss?: boolean;
  windupProgress: number; // 0..1 when telegraphing attack
  attackKind: 'melee' | 'projectile' | 'slam';
  attackRange: number;
  hitFlash: boolean;
}

export function drawPortal(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  label: string,
  timeMs: number
) {
  const cx = Math.round(tx * TILE_SIZE);
  const cy = Math.round(ty * TILE_SIZE);
  const pulse = 0.65 + 0.35 * Math.sin(timeMs / 260);

  ctx.save();
  ctx.strokeStyle = `rgba(166, 124, 55, ${pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 13, 8, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = `rgba(139, 38, 53, ${0.35 * pulse})`;
  ctx.fill();

  ctx.fillStyle = '#F4EFE6';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy - 13);
  ctx.restore();
}

export function drawMonster(
  ctx: CanvasRenderingContext2D,
  m: MonsterRenderState,
  timeMs: number
) {
  const gx = Math.round(m.x);
  const gy = Math.round(m.y);
  const r = m.radius;

  // Telegraph ring for slam or melee windup
  if (m.windupProgress > 0) {
    ctx.save();
    if (m.attackKind === 'slam') {
      ctx.strokeStyle = 'rgba(139, 38, 53, 0.9)';
      ctx.fillStyle = `rgba(139, 38, 53, ${0.15 + m.windupProgress * 0.25})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, m.attackRange, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Inner expanding ring
      ctx.strokeStyle = 'rgba(242, 166, 73, 0.9)';
      ctx.beginPath();
      ctx.arc(gx, gy, m.attackRange * m.windupProgress, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(242, 166, 73, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Shadow
  ctx.fillStyle = 'rgba(20, 18, 16, 0.4)';
  ctx.beginPath();
  ctx.ellipse(gx, gy + r - 1, r, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = Math.sin(timeMs / 160 + gx) * 1.5;
  const bodyY = Math.round(gy - r * 0.5 + bob);

  // Body
  ctx.fillStyle = m.hitFlash ? '#F4EFE6' : m.colorPrimary;
  ctx.fillRect(gx - r, bodyY - r * 0.7, r * 2, r * 1.6);
  ctx.fillStyle = m.hitFlash ? '#F4EFE6' : m.colorSecondary;
  ctx.fillRect(gx - r + 3, bodyY - r * 0.5, r * 2 - 6, 4);

  // Boss horns
  if (m.isBoss) {
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(gx - r - 2, bodyY - r - 5, 5, 8);
    ctx.fillRect(gx + r - 3, bodyY - r - 5, 5, 8);
  }

  // Eyes
  ctx.fillStyle = m.windupProgress > 0 ? '#F2A649' : '#EAE2D3';
  ctx.fillRect(gx - 4, bodyY - 2, 3, 3);
  ctx.fillRect(gx + 2, bodyY - 2, 3, 3);

  // HP Bar
  const barW = Math.max(24, r * 2.2);
  const barX = gx - barW / 2;
  const barY = bodyY - r - 10;
  ctx.fillStyle = '#1E1B18';
  ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
  ctx.fillStyle = '#8B2635';
  ctx.fillRect(barX, barY, Math.round((m.hp / m.maxHp) * barW), 3);

  // Name/Level tag
  ctx.fillStyle = m.isBoss ? '#F2A649' : '#F4EFE6';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`Lv.${m.level} ${m.name}`, gx, barY - 3);
}

export function drawProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  radius = 4
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(Math.round(x), Math.round(y), radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#F4EFE6';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function drawCompanion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  role: 'shieldbearer' | 'archer' | 'mage',
  name: string,
  timeMs: number
) {
  const gx = Math.round(x);
  const gy = Math.round(y);
  const bob = Math.sin(timeMs / 140 + gx) * 1.2;
  const drawY = Math.round(gy + bob);

  ctx.fillStyle = 'rgba(30, 27, 24, 0.3)';
  ctx.beginPath();
  ctx.ellipse(gx, gy + 9, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const tunic =
    role === 'shieldbearer'
      ? '#4F5D6B'
      : role === 'archer'
        ? '#3A5A40'
        : '#8B2635';

  ctx.fillStyle = tunic;
  ctx.fillRect(gx - 5, drawY - 4, 10, 10);
  ctx.fillStyle = '#DFB995';
  ctx.fillRect(gx - 4, drawY - 12, 8, 8);
  ctx.fillStyle = '#4B3626';
  ctx.fillRect(gx - 4, drawY - 14, 8, 3);

  ctx.fillStyle = '#EAE2D3';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(name.split(' ')[0] ?? role, gx, drawY - 17);
}
