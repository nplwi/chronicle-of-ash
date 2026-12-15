import type { BodyArmorTier } from '../engine/derivedStats';
import type {
  CompanionRole,
  EnchantmentKind,
  RaceId,
  ToolKind,
} from '../types/saveSlot';
import type { EntityKind } from '../world/ashfordMap';
import {
  resolveNpcProfile,
  type NpcOutfitStyle,
  type NpcVisualProfile,
} from './npcVisualProfiles';

export type FacingDir = 'down' | 'up' | 'left' | 'right';

export interface PlayerChibiState {
  x: number;
  y: number;
  z: number;
  facing: FacingDir;
  isMoving: boolean;
  race: RaceId;
  attackProgress: number;
  equippedTool: ToolKind | null;
  bodyArmorTier?: BodyArmorTier;
  hasShield?: boolean;
  weaponEnchantment?: EnchantmentKind | null;
  isSneaking?: boolean;
}

interface RacePalette {
  skin: string;
  skinShade: string;
  hair: string;
  hairLight: string;
  tunic: string;
  tunicShade: string;
}

const RACE_PALETTES: Record<RaceId, RacePalette> = {
  human: {
    skin: '#F0C8A0',
    skinShade: '#D1A075',
    hair: '#593B28',
    hairLight: '#7D553B',
    tunic: '#4A7352',
    tunicShade: '#325238',
  },
  vampire: {
    skin: '#EFE6E1',
    skinShade: '#C9BCB6',
    hair: '#1E1818',
    hairLight: '#473B3B',
    tunic: '#8B2635',
    tunicShade: '#5C1620',
  },
  dwarf: {
    skin: '#E6B58E',
    skinShade: '#C28D65',
    hair: '#A6562E',
    hairLight: '#CC7345',
    tunic: '#A67C37',
    tunicShade: '#75541F',
  },
  elf: {
    skin: '#F2D8B8',
    skinShade: '#D4B38E',
    hair: '#E6CC75',
    hairLight: '#FAF0B4',
    tunic: '#3D7A52',
    tunicShade: '#265436',
  },
  ogre: {
    skin: '#869C5E',
    skinShade: '#627541',
    hair: '#2E2522',
    hairLight: '#4A3D38',
    tunic: '#754C2E',
    tunicShade: '#4F321D',
  },
  goblin: {
    skin: '#6EA34E',
    skinShade: '#4D7535',
    hair: '#2B3822',
    hairLight: '#465938',
    tunic: '#8C6E3B',
    tunicShade: '#5E4924',
  },
  skeleton: {
    skin: '#F2ECE1',
    skinShade: '#C7BFB2',
    hair: '#C7BFB2',
    hairLight: '#FFFDF5',
    tunic: '#4F4844',
    tunicShade: '#332E2B',
  },
  minotaur: {
    skin: '#7A4C32',
    skinShade: '#54321E',
    hair: '#2B221E',
    hairLight: '#473932',
    tunic: '#8B2635',
    tunicShade: '#5C1620',
  },
  golem: {
    skin: '#8C867E',
    skinShade: '#635E58',
    hair: '#544F4A',
    hairLight: '#D96B27',
    tunic: '#57524C',
    tunicShade: '#3B3732',
  },
};

function drawToolSprite(
  ctx: CanvasRenderingContext2D,
  tool: ToolKind,
  x: number,
  y: number,
  angle: number,
  enchantment?: EnchantmentKind | null
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  if (enchantment) {
    const auraColor =
      enchantment === 'fire'
        ? 'rgba(235, 102, 43, 0.55)'
        : enchantment === 'frost'
          ? 'rgba(110, 181, 229, 0.55)'
          : enchantment === 'lifesteal'
            ? 'rgba(166, 44, 59, 0.55)'
            : 'rgba(247, 208, 70, 0.6)';
    ctx.fillStyle = auraColor;
    ctx.fillRect(1, -5, 16, 10);
  }

  if (tool === 'sword') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(-2, -2, 18, 4);
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(-1, -1, 4, 2);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(3, -3, 2, 6);
    ctx.fillStyle = '#E6E2D8';
    ctx.fillRect(5, -1, 10, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(6, -1, 8, 1);
  } else if (tool === 'axe') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(-1, -2, 16, 4);
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(0, -1, 12, 2);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(9, -6, 7, 11);
    ctx.fillStyle = '#C9C4BA';
    ctx.fillRect(10, -5, 5, 9);
  } else if (tool === 'hatchet') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(-1, -1, 13, 3);
    ctx.fillStyle = '#8C5E3C';
    ctx.fillRect(0, 0, 10, 2);
    ctx.fillStyle = '#B8B2A8';
    ctx.fillRect(8, -4, 4, 5);
  } else if (tool === 'pickaxe') {
    ctx.fillStyle = '#8C5E3C';
    ctx.fillRect(0, -1, 12, 2);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(10, -6, 4, 12);
    ctx.fillStyle = '#9E9990';
    ctx.fillRect(11, -5, 2, 10);
  } else if (tool === 'broom') {
    ctx.fillStyle = '#8C5E3C';
    ctx.fillRect(-1, -1, 13, 2);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(11, -3, 4, 6);
  } else if (tool === 'staff') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(-2, -2, 18, 4);
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(-1, -1, 14, 2);
    ctx.fillStyle = '#F7BA4F';
    ctx.fillRect(13, -3, 4, 6);
  } else if (tool === 'bow') {
    ctx.strokeStyle = '#241C18';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(2, 0, 8, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = '#A6754E';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(2, 0, 8, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = '#F4EFE6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(6, -7);
    ctx.lineTo(6, 7);
    ctx.stroke();
  } else if (tool === 'rod') {
    ctx.fillStyle = '#754C2E';
    ctx.fillRect(0, -1, 15, 2);
    ctx.strokeStyle = '#CBEBFA';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(15, 8);
    ctx.stroke();
  }

  ctx.restore();
}

function drawChibiBase(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  facing: FacingDir,
  isMoving: boolean,
  timeMs: number,
  colors: {
    skin: string;
    skinShade: string;
    hair: string;
    hairLight: string;
    tunic: string;
    tunicShade: string;
    pants?: string;
  },
  options?: {
    sneak?: boolean;
    wideBody?: boolean;
    race?: RaceId;
  }
) {
  const px = Math.round(x);
  const py = Math.round(y);
  const walkPhase = isMoving ? Math.sin(timeMs / 95) : 0;
  const bob = isMoving ? Math.abs(Math.sin(timeMs / 95)) * 1.5 : 0;
  const crouchOffset = options?.sneak ? 3 : 0;
  const drawY = Math.round(py - z - bob + crouchOffset);

  // Oval ground drop shadow
  const shadowScale = Math.max(0.55, 1 - z / 38);
  ctx.fillStyle = 'rgba(24, 18, 14, 0.36)';
  ctx.beginPath();
  ctx.ellipse(px, py + 7, 9 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const bw = options?.wideBody ? 14 : 10;
  const bx = px - bw / 2;

  // Boots / Legs with walk stride
  const leftLegY = drawY + 2 + (isMoving && walkPhase > 0 ? -1 : 0);
  const rightLegY = drawY + 2 + (isMoving && walkPhase < 0 ? -1 : 0);
  ctx.fillStyle = '#241C18';
  ctx.fillRect(px - 5, leftLegY, 4, 6);
  ctx.fillRect(px + 1, rightLegY, 4, 6);
  ctx.fillStyle = colors.pants ?? '#47362B';
  ctx.fillRect(px - 4, leftLegY, 2, 3);
  ctx.fillRect(px + 2, rightLegY, 2, 3);
  ctx.fillStyle = '#2E221B';
  ctx.fillRect(px - 4, leftLegY + 3, 3, 2);
  ctx.fillRect(px + 1, rightLegY + 3, 3, 2);

  // Tunic / Torso with #241C18 outline & warm top highlight
  ctx.fillStyle = '#241C18';
  ctx.fillRect(bx - 1, drawY - 8, bw + 2, 11);
  ctx.fillStyle = colors.tunicShade;
  ctx.fillRect(bx, drawY - 7, bw, 9);
  ctx.fillStyle = colors.tunic;
  ctx.fillRect(bx, drawY - 7, bw, 6);
  // Belt
  ctx.fillStyle = '#473020';
  ctx.fillRect(bx, drawY - 1, bw, 2);
  ctx.fillStyle = '#D49B4B';
  ctx.fillRect(px - 1, drawY - 1, 2, 2);

  // Chibi Head (proportionally expressive 16-bit style)
  const hx = px - 6;
  const hy = drawY - 20;
  ctx.fillStyle = '#241C18';
  ctx.fillRect(hx - 1, hy - 1, 14, 13);
  ctx.fillStyle = colors.skinShade;
  ctx.fillRect(hx, hy, 12, 11);
  ctx.fillStyle = colors.skin;
  ctx.fillRect(hx, hy, 12, 9);

  // Shaded Hair / Helmet Cap
  ctx.fillStyle = '#241C18';
  ctx.fillRect(hx - 1, hy - 2, 14, 6);
  ctx.fillStyle = colors.hair;
  ctx.fillRect(hx, hy - 1, 12, 5);
  ctx.fillStyle = colors.hairLight;
  ctx.fillRect(hx + 2, hy, 7, 2);

  if (facing === 'up') {
    ctx.fillStyle = colors.hair;
    ctx.fillRect(hx, hy, 12, 9);
  } else if (facing === 'left') {
    ctx.fillStyle = colors.hair;
    ctx.fillRect(hx + 7, hy, 5, 8);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(px - 4, hy + 5, 2, 3);
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(px - 4, hy + 5, 1, 1);
  } else if (facing === 'right') {
    ctx.fillStyle = colors.hair;
    ctx.fillRect(hx, hy, 5, 8);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(px + 2, hy + 5, 2, 3);
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(px + 3, hy + 5, 1, 1);
  } else {
    // Expressive eyes facing down
    const eyeColor =
      options?.race === 'vampire'
        ? '#D93848'
        : options?.race === 'golem'
          ? '#F7BA4F'
          : '#241C18';
    ctx.fillStyle = eyeColor;
    ctx.fillRect(px - 4, hy + 5, 2, 3);
    ctx.fillRect(px + 2, hy + 5, 2, 3);
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(px - 4, hy + 5, 1, 1);
    ctx.fillRect(px + 2, hy + 5, 1, 1);
  }

  // Racial horns / pointed ears
  if (options?.race === 'elf' || options?.race === 'goblin') {
    ctx.fillStyle = '#241C18';
    ctx.fillRect(hx - 3, hy + 4, 3, 3);
    ctx.fillRect(hx + 12, hy + 4, 3, 3);
    ctx.fillStyle = colors.skin;
    ctx.fillRect(hx - 2, hy + 5, 2, 1);
    ctx.fillRect(hx + 12, hy + 5, 2, 1);
  } else if (options?.race === 'minotaur') {
    ctx.fillStyle = '#E6DDD0';
    ctx.fillRect(hx - 3, hy - 3, 3, 4);
    ctx.fillRect(hx + 12, hy - 3, 3, 4);
  }
}

export function drawChibiPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerChibiState,
  timeMs: number
) {
  const pal = RACE_PALETTES[player.race] ?? RACE_PALETTES.human;
  let tunic = pal.tunic;
  let tunicShade = pal.tunicShade;

  if (player.bodyArmorTier === 'leather') {
    tunic = '#8C5E3C';
    tunicShade = '#5E3D25';
  } else if (player.bodyArmorTier === 'iron') {
    tunic = '#9E9990';
    tunicShade = '#6B665E';
  }

  if (player.isSneaking) {
    ctx.save();
    ctx.globalAlpha = 0.72;
  }

  drawChibiBase(
    ctx,
    player.x,
    player.y,
    player.z,
    player.facing,
    player.isMoving,
    timeMs,
    {
      ...pal,
      tunic,
      tunicShade,
    },
    {
      sneak: player.isSneaking,
      wideBody: player.race === 'ogre' || player.race === 'golem',
      race: player.race,
    }
  );

  // Off-hand shield
  if (player.hasShield) {
    const sx = player.facing === 'right' ? player.x - 9 : player.x + 5;
    const sy = Math.round(player.y - player.z - 6);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(sx - 1, sy - 1, 7, 9);
    ctx.fillStyle = '#8C5E3C';
    ctx.fillRect(sx, sy, 5, 7);
    ctx.fillStyle = '#D49B4B';
    ctx.fillRect(sx + 1, sy + 2, 3, 3);
  }

  // Equipped weapon/tool
  if (player.equippedTool) {
    const baseAngles: Record<FacingDir, number> = {
      right: 0,
      down: Math.PI / 2,
      left: Math.PI,
      up: -Math.PI / 2,
    };
    const swingAngle =
      player.attackProgress > 0
        ? (player.attackProgress - 0.5) * 1.9
        : 0.35;
    const angle = baseAngles[player.facing] + swingAngle;
    const handX =
      player.x +
      (player.facing === 'left' ? -6 : player.facing === 'right' ? 6 : 5);
    const handY = Math.round(player.y - player.z - 4);
    drawToolSprite(
      ctx,
      player.equippedTool,
      handX,
      handY,
      angle,
      player.weaponEnchantment
    );
  }

  if (player.isSneaking) {
    ctx.restore();
  }
}

const OUTFIT_COLORS: Record<
  NpcOutfitStyle,
  { main: string; shade: string; trim: string }
> = {
  plate_knight: { main: '#8E949E', shade: '#59606B', trim: '#D49B4B' },
  leather_ranger: { main: '#3D7A52', shade: '#244D32', trim: '#8C5E3C' },
  scholar_robe: { main: '#3B598A', shade: '#23385C', trim: '#D49B4B' },
  blacksmith_apron: { main: '#6E452B', shade: '#472B1A', trim: '#7A7470' },
  tavern_keeper: { main: '#A6423B', shade: '#6E2621', trim: '#F4EFE6' },
  merchant_vest: { main: '#8C6239', shade: '#593C20', trim: '#D49B4B' },
  occult_cloak: { main: '#4A2545', shade: '#2B1328', trim: '#A62C3B' },
};

const namedNpcCache = new Map<string, HTMLCanvasElement>();
const portraitCache = new Map<string, HTMLCanvasElement>();

function bakeOffscreen(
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

function getBakedNamedNpc(
  profile: NpcVisualProfile,
  step: 0 | 1
): HTMLCanvasElement {
  const key = `npc:${profile.id}:${step}`;
  const cached = namedNpcCache.get(key);
  if (cached) return cached;

  const baked = bakeOffscreen(32, 34, (ctx) => {
    const cx = 16;
    const baseY = 25;
    const outfit = OUTFIT_COLORS[profile.outfitStyle];
    const isFemale = profile.gender === 'female';
    const isDwarf = profile.race === 'dwarf';
    const bw = isDwarf ? 12 : isFemale ? 9 : 11;
    const bx = cx - Math.floor(bw / 2);

    // Legs / Boots with walk stride
    const lOff = step === 1 ? -1 : 0;
    const rOff = step === 1 ? 1 : 0;
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 5, baseY + 1 + lOff, 4, 6);
    ctx.fillRect(cx + 1, baseY + 1 + rOff, 4, 6);
    ctx.fillStyle = '#3B2B22';
    ctx.fillRect(cx - 4, baseY + 2 + lOff, 2, 4);
    ctx.fillRect(cx + 2, baseY + 2 + rOff, 2, 4);

    // Outfit / Tunic / Robe
    const tunicH =
      profile.outfitStyle === 'scholar_robe' ||
      profile.outfitStyle === 'occult_cloak'
        ? 12
        : 10;
    ctx.fillStyle = '#241C18';
    ctx.fillRect(bx - 1, baseY - 9, bw + 2, tunicH + 1);
    ctx.fillStyle = outfit.shade;
    ctx.fillRect(bx, baseY - 8, bw, tunicH - 1);
    ctx.fillStyle = outfit.main;
    ctx.fillRect(bx, baseY - 8, bw, 6);
    // Belt / Trim / Apron
    ctx.fillStyle = outfit.trim;
    ctx.fillRect(bx, baseY - 2, bw, 2);
    if (profile.outfitStyle === 'blacksmith_apron') {
      ctx.fillStyle = '#472B1A';
      ctx.fillRect(cx - 3, baseY - 7, 6, 9);
    }

    // Head
    const hx = cx - 6;
    const hy = baseY - 20;
    ctx.fillStyle = '#241C18';
    ctx.fillRect(hx - 1, hy - 1, 14, 13);
    ctx.fillStyle = profile.skinShade;
    ctx.fillRect(hx, hy, 12, 11);
    ctx.fillStyle = profile.skinTone;
    ctx.fillRect(hx, hy, 12, 9);

    // Pointed Elf Ears
    if (profile.race === 'elf') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(hx - 3, hy + 4, 3, 3);
      ctx.fillRect(hx + 12, hy + 4, 3, 3);
      ctx.fillStyle = profile.skinTone;
      ctx.fillRect(hx - 2, hy + 5, 2, 1);
      ctx.fillRect(hx + 12, hy + 5, 2, 1);
    }

    // Hair Styles
    if (profile.hairStyle === 'hooded') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(hx - 2, hy - 3, 16, 12);
      ctx.fillStyle = outfit.main;
      ctx.fillRect(hx - 1, hy - 2, 14, 10);
      ctx.fillStyle = '#241C18';
      ctx.fillRect(hx + 1, hy + 3, 10, 7);
      ctx.fillStyle = profile.skinTone;
      ctx.fillRect(hx + 2, hy + 4, 8, 6);
    } else {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(hx - 1, hy - 2, 14, 6);
      ctx.fillStyle = profile.hairColor;
      ctx.fillRect(hx, hy - 1, 12, 5);
      ctx.fillStyle = profile.hairLight;
      ctx.fillRect(hx + 2, hy, 7, 2);

      if (profile.hairStyle === 'long_flowing') {
        ctx.fillStyle = profile.hairColor;
        ctx.fillRect(hx - 2, hy + 1, 3, 12);
        ctx.fillRect(hx + 11, hy + 1, 3, 12);
      } else if (profile.hairStyle === 'braided') {
        ctx.fillStyle = profile.hairColor;
        ctx.fillRect(hx - 1, hy + 3, 2, 10);
        ctx.fillRect(hx + 11, hy + 3, 2, 10);
        if (profile.gender === 'male') {
          // Thick Dwarven braided beard
          ctx.fillStyle = '#241C18';
          ctx.fillRect(cx - 4, hy + 8, 8, 7);
          ctx.fillStyle = profile.hairColor;
          ctx.fillRect(cx - 3, hy + 8, 6, 6);
          ctx.fillStyle = '#D49B4B';
          ctx.fillRect(cx - 2, hy + 12, 4, 2);
        }
      } else if (profile.hairStyle === 'ponytail') {
        ctx.fillStyle = profile.hairColor;
        ctx.fillRect(hx + 10, hy + 2, 4, 8);
      } else if (profile.hairStyle === 'bald_beard') {
        ctx.fillStyle = profile.skinTone;
        ctx.fillRect(hx + 2, hy - 1, 8, 3);
        ctx.fillStyle = profile.hairColor;
        ctx.fillRect(cx - 4, hy + 8, 8, 5);
      }
    }

    // Eyes + Gender framing
    ctx.fillStyle = profile.eyeColor;
    ctx.fillRect(cx - 4, hy + 5, 2, 3);
    ctx.fillRect(cx + 2, hy + 5, 2, 3);
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(cx - 4, hy + 5, 1, 1);
    ctx.fillRect(cx + 2, hy + 5, 1, 1);
    if (isFemale) {
      ctx.fillStyle = '#E89B9B';
      ctx.fillRect(cx - 5, hy + 8, 2, 1);
      ctx.fillRect(cx + 3, hy + 8, 2, 1);
    }

    // Accessories
    if (profile.accessory === 'eyepatch') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx + 1, hy + 4, 4, 4);
      ctx.fillRect(cx - 5, hy + 3, 10, 1);
    } else if (profile.accessory === 'glasses') {
      ctx.fillStyle = '#D49B4B';
      ctx.fillRect(cx - 5, hy + 5, 4, 3);
      ctx.fillRect(cx + 1, hy + 5, 4, 3);
      ctx.fillRect(cx - 1, hy + 6, 2, 1);
    } else if (profile.accessory === 'circlet') {
      ctx.fillStyle = '#F7BA4F';
      ctx.fillRect(hx + 1, hy + 1, 10, 2);
      ctx.fillStyle = '#E66B27';
      ctx.fillRect(cx - 1, hy + 1, 2, 2);
    } else if (profile.accessory === 'scarf') {
      ctx.fillStyle = '#A62C3B';
      ctx.fillRect(cx - 5, baseY - 9, 10, 3);
    } else if (profile.accessory === 'horned_helm') {
      ctx.fillStyle = '#8E949E';
      ctx.fillRect(hx, hy - 2, 12, 4);
      ctx.fillStyle = '#EFE6D5';
      ctx.fillRect(hx - 2, hy - 4, 3, 4);
      ctx.fillRect(hx + 11, hy - 4, 3, 4);
    }

    // Held Item
    if (profile.heldItem === 'tower_shield') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 10, baseY - 9, 7, 11);
      ctx.fillStyle = '#8E949E';
      ctx.fillRect(cx - 9, baseY - 8, 5, 9);
      ctx.fillStyle = '#D49B4B';
      ctx.fillRect(cx - 7, baseY - 5, 2, 3);
    } else if (profile.heldItem === 'greatsword') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx + 6, baseY - 17, 4, 16);
      ctx.fillStyle = '#E6E2D8';
      ctx.fillRect(cx + 7, baseY - 16, 2, 12);
      ctx.fillStyle = '#D49B4B';
      ctx.fillRect(cx + 5, baseY - 5, 6, 2);
    } else if (profile.heldItem === 'longbow') {
      ctx.fillStyle = '#754C2E';
      ctx.fillRect(cx + 6, baseY - 14, 2, 14);
      ctx.fillStyle = '#F4EFE6';
      ctx.fillRect(cx + 5, baseY - 13, 1, 12);
    } else if (profile.heldItem === 'arcane_staff') {
      ctx.fillStyle = '#6E452B';
      ctx.fillRect(cx + 6, baseY - 16, 2, 16);
      ctx.fillStyle = '#E66B27';
      ctx.fillRect(cx + 5, baseY - 19, 4, 4);
      ctx.fillStyle = '#F7D046';
      ctx.fillRect(cx + 6, baseY - 18, 2, 2);
    } else if (profile.heldItem === 'forging_hammer') {
      ctx.fillStyle = '#754C2E';
      ctx.fillRect(cx + 6, baseY - 12, 2, 12);
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx + 4, baseY - 15, 7, 5);
      ctx.fillStyle = '#9E9990';
      ctx.fillRect(cx + 5, baseY - 14, 5, 3);
    } else if (profile.heldItem === 'ledger_book') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx + 4, baseY - 8, 7, 8);
      ctx.fillStyle = '#8B2635';
      ctx.fillRect(cx + 5, baseY - 7, 5, 6);
      ctx.fillStyle = '#F4EFE6';
      ctx.fillRect(cx + 6, baseY - 6, 3, 4);
    }
  });

  namedNpcCache.set(key, baked);
  return baked;
}

function getBakedNpcPortrait(profile: NpcVisualProfile): HTMLCanvasElement {
  const key = `portrait:${profile.id}`;
  const cached = portraitCache.get(key);
  if (cached) return cached;

  const baked = bakeOffscreen(32, 32, (ctx) => {
    const outfit = OUTFIT_COLORS[profile.outfitStyle];
    const isFemale = profile.gender === 'female';

    // Warm parchment/oak vignette background
    ctx.fillStyle = '#2D241E';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#3E3229';
    ctx.fillRect(2, 2, 28, 28);

    // Shoulders & Outfit
    ctx.fillStyle = '#241C18';
    ctx.fillRect(4, 21, 24, 11);
    ctx.fillStyle = outfit.shade;
    ctx.fillRect(5, 22, 22, 10);
    ctx.fillStyle = outfit.main;
    ctx.fillRect(6, 22, 20, 7);
    ctx.fillStyle = outfit.trim;
    ctx.fillRect(10, 22, 12, 3);

    // Neck & Head
    ctx.fillStyle = profile.skinShade;
    ctx.fillRect(13, 18, 6, 5);
    ctx.fillStyle = '#241C18';
    ctx.fillRect(8, 5, 16, 16);
    ctx.fillStyle = profile.skinShade;
    ctx.fillRect(9, 6, 14, 14);
    ctx.fillStyle = profile.skinTone;
    ctx.fillRect(9, 6, 14, 11);

    // Elf ears
    if (profile.race === 'elf') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(5, 10, 4, 4);
      ctx.fillRect(23, 10, 4, 4);
      ctx.fillStyle = profile.skinTone;
      ctx.fillRect(6, 11, 3, 2);
      ctx.fillRect(23, 11, 3, 2);
    }

    // Hair
    if (profile.hairStyle === 'hooded') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(6, 3, 20, 15);
      ctx.fillStyle = outfit.main;
      ctx.fillRect(7, 4, 18, 13);
      ctx.fillStyle = profile.skinTone;
      ctx.fillRect(10, 9, 12, 10);
    } else {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(8, 3, 16, 7);
      ctx.fillStyle = profile.hairColor;
      ctx.fillRect(9, 4, 14, 6);
      ctx.fillStyle = profile.hairLight;
      ctx.fillRect(11, 5, 9, 2);

      if (profile.hairStyle === 'long_flowing') {
        ctx.fillStyle = profile.hairColor;
        ctx.fillRect(7, 8, 3, 15);
        ctx.fillRect(22, 8, 3, 15);
      } else if (profile.hairStyle === 'braided') {
        ctx.fillStyle = profile.hairColor;
        ctx.fillRect(7, 9, 2, 13);
        ctx.fillRect(23, 9, 2, 13);
        if (profile.gender === 'male') {
          ctx.fillStyle = profile.hairColor;
          ctx.fillRect(11, 17, 10, 8);
          ctx.fillStyle = '#D49B4B';
          ctx.fillRect(14, 22, 4, 2);
        }
      } else if (profile.hairStyle === 'bald_beard') {
        ctx.fillStyle = profile.skinTone;
        ctx.fillRect(11, 4, 10, 4);
        ctx.fillStyle = profile.hairColor;
        ctx.fillRect(10, 17, 12, 7);
      }
    }

    // Eyes & expression
    ctx.fillStyle = profile.eyeColor;
    ctx.fillRect(11, 12, 3, 3);
    ctx.fillRect(18, 12, 3, 3);
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(11, 12, 1, 1);
    ctx.fillRect(18, 12, 1, 1);
    if (isFemale) {
      ctx.fillStyle = '#E89B9B';
      ctx.fillRect(10, 15, 3, 1);
      ctx.fillRect(19, 15, 3, 1);
    }

    // Accessories
    if (profile.accessory === 'eyepatch') {
      ctx.fillStyle = '#241C18';
      ctx.fillRect(17, 11, 5, 4);
      ctx.fillRect(9, 10, 14, 1);
    } else if (profile.accessory === 'glasses') {
      ctx.fillStyle = '#D49B4B';
      ctx.fillRect(10, 12, 5, 3);
      ctx.fillRect(17, 12, 5, 3);
      ctx.fillRect(15, 13, 2, 1);
    } else if (profile.accessory === 'circlet') {
      ctx.fillStyle = '#F7BA4F';
      ctx.fillRect(9, 7, 14, 2);
      ctx.fillStyle = '#E66B27';
      ctx.fillRect(15, 7, 2, 2);
    } else if (profile.accessory === 'horned_helm') {
      ctx.fillStyle = '#8E949E';
      ctx.fillRect(8, 4, 16, 4);
      ctx.fillStyle = '#EFE6D5';
      ctx.fillRect(5, 2, 4, 5);
      ctx.fillRect(23, 2, 4, 5);
    }
  });

  portraitCache.set(key, baked);
  return baked;
}

export function drawNamedNpcPortrait(
  ctx: CanvasRenderingContext2D,
  profile: NpcVisualProfile,
  size: number
) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(getBakedNpcPortrait(profile), 0, 0, size, size);
}

export function drawChibiNpc(
  ctx: CanvasRenderingContext2D,
  kind: EntityKind,
  cx: number,
  cy: number,
  timeMs: number,
  isHighlighted: boolean,
  entityId?: string
) {
  const named = entityId ? resolveNpcProfile(entityId) : null;
  if (named) {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 7, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    const img = getBakedNamedNpc(named, 0);
    ctx.drawImage(img, Math.round(cx - 16), Math.round(cy - 26));
  } else {
    const palette =
      kind === 'scholar'
        ? {
            skin: '#F0C8A0',
            skinShade: '#D1A075',
            hair: '#D9D1C7',
            hairLight: '#FFFDF5',
            tunic: '#3B6291',
            tunicShade: '#243F61',
          }
        : kind === 'trainer_captain' || kind === 'jail_warden'
          ? {
              skin: '#E6B58E',
              skinShade: '#C28D65',
              hair: '#4B3626',
              hairLight: '#6E5039',
              tunic: '#8B2635',
              tunicShade: '#5C1620',
            }
          : kind === 'trainer_smith'
            ? {
                skin: '#E6B58E',
                skinShade: '#C28D65',
                hair: '#A6562E',
                hairLight: '#CC7345',
                tunic: '#6B655E',
                tunicShade: '#45403B',
              }
            : {
                skin: '#F0C8A0',
                skinShade: '#D1A075',
                hair: '#6E492F',
                hairLight: '#8F6342',
                tunic: '#4B8B4E',
                tunicShade: '#316134',
              };

    drawChibiBase(ctx, cx, cy, 0, 'down', false, timeMs, palette);
  }

  if (isHighlighted) {
    const bob = Math.sin(timeMs / 180) * 2;
    const badgeY = cy - 32 + bob;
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

export function drawChibiGuard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hasTorch: boolean,
  isHostile: boolean,
  timeMs: number
) {
  drawChibiBase(ctx, x, y, 0, 'down', true, timeMs, {
    skin: '#F0C8A0',
    skinShade: '#D1A075',
    hair: '#8A847D',
    hairLight: '#C9C4BA',
    tunic: isHostile ? '#A62C3B' : '#3B6291',
    tunicShade: isHostile ? '#6E1A24' : '#243F61',
  });

  if (hasTorch) {
    const tx = Math.round(x + 8);
    const ty = Math.round(y - 8);
    ctx.fillStyle = '#6E452B';
    ctx.fillRect(tx, ty, 2, 8);
    const flicker = Math.floor(timeMs / 140) % 2 === 0;
    ctx.fillStyle = flicker ? '#F7D046' : '#E66B27';
    ctx.fillRect(tx - 1, ty - 4, 4, 4);
  }
}

export function drawChibiCompanion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  role: CompanionRole,
  name: string,
  timeMs: number
) {
  const profile = resolveNpcProfile(name);
  if (profile) {
    const px = Math.round(x);
    const py = Math.round(y);
    const step = Math.floor(timeMs / 170) % 2 === 1 ? 1 : 0;
    const bob = Math.abs(Math.sin(timeMs / 95)) * 1.5;

    ctx.fillStyle = 'rgba(24, 18, 14, 0.36)';
    ctx.beginPath();
    ctx.ellipse(px, py + 7, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(
      getBakedNamedNpc(profile, step as 0 | 1),
      px - 16,
      Math.round(py - 26 - bob)
    );
  } else {
    const tunic =
      role === 'shieldbearer'
        ? '#4A7352'
        : role === 'archer'
          ? '#3D7A52'
          : '#3B6291';
    const tunicShade =
      role === 'shieldbearer'
        ? '#2F4A34'
        : role === 'archer'
          ? '#265436'
          : '#243F61';

    drawChibiBase(ctx, x, y, 0, 'down', true, timeMs, {
      skin: '#F0C8A0',
      skinShade: '#D1A075',
      hair: role === 'mage' ? '#D9D1C7' : '#593B28',
      hairLight: role === 'mage' ? '#FFFDF5' : '#7D553B',
      tunic,
      tunicShade,
    });
  }

  ctx.font = '7px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#241C18';
  ctx.fillText(name, Math.round(x) + 1, Math.round(y - 26));
  ctx.fillStyle = '#CBEBFA';
  ctx.fillText(name, Math.round(x), Math.round(y - 27));
}
