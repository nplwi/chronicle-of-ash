import type { InventoryItem } from '../types/saveSlot';

export function getTierBorderColor(item: InventoryItem): string {
  if (
    item.templateId.includes('abyssal') ||
    item.templateId.includes('demon') ||
    item.templateId === 'cursed_relic' ||
    item.templateId === 'ancient_core'
  ) {
    return '#8B2635';
  }
  if (item.tier === 4) return '#D4A84F';
  if (item.tier === 3) return '#4E7AA8';
  if (item.tier === 2) return '#8C9BA5';
  if (item.equipSlot) return '#6E6A63';
  if (item.category === 'book') return '#7A5C29';
  if (item.category === 'consumable') return '#4A7352';
  return '#7C736B';
}

export function getTierTextColor(item: InventoryItem): string {
  if (
    item.templateId.includes('abyssal') ||
    item.templateId.includes('demon')
  ) {
    return '#B53344';
  }
  if (item.tier === 4) return '#A67C37';
  if (item.tier === 3) return '#2C4D75';
  if (item.tier === 2) return '#4B5563';
  return '#1E1B18';
}

type PxFn = (x: number, y: number, w: number, h: number, color: string) => void;

const iconCache24 = new Map<string, HTMLCanvasElement>();

function applyOutline24(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.getImageData(0, 0, 24, 24);
  const d = img.data;
  const isOpaque = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= 24 || y >= 24) return false;
    return d[(y * 24 + x) * 4 + 3] > 20;
  };
  const outlineCoords: [number, number][] = [];
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      if (isOpaque(x, y)) continue;
      if (
        isOpaque(x - 1, y) ||
        isOpaque(x + 1, y) ||
        isOpaque(x, y - 1) ||
        isOpaque(x, y + 1)
      ) {
        outlineCoords.push([x, y]);
      }
    }
  }
  for (const [ox, oy] of outlineCoords) {
    const idx = (oy * 24 + ox) * 4;
    d[idx] = 20; // #14100E
    d[idx + 1] = 16;
    d[idx + 2] = 14;
    d[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

function bake24(key: string, draw: (px: PxFn) => void): HTMLCanvasElement {
  const cached = iconCache24.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    const px: PxFn = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    draw(px);
    applyOutline24(c);
  }
  iconCache24.set(key, c);
  return c;
}

function drawDiagonalSword(
  px: PxFn,
  bladeDark: string,
  bladeMid: string,
  bladeLight: string,
  guardCol: string,
  gripCol: string,
  wide = false,
  jagged = false
) {
  // Pommel + Leather Grip (bottom-left)
  px(3, 19, 2, 2, guardCol);
  px(4, 17, 2, 2, gripCol);
  px(6, 15, 2, 2, gripCol);
  // Crossguard
  px(5, 11, 2, 2, guardCol);
  px(7, 13, 2, 2, guardCol);
  px(9, 15, 2, 2, guardCol);
  px(11, 17, 2, 2, guardCol);
  // Wide diagonal blade (up-right)
  const steps = 9;
  for (let i = 0; i < steps; i++) {
    const bx = 9 + i;
    const by = 13 - i;
    px(bx, by, wide ? 3 : 2, wide ? 3 : 2, bladeDark);
    px(bx, by, 2, 1, bladeMid);
    px(bx, by - 1, 1, 1, bladeLight);
  }
  if (jagged) {
    px(12, 8, 2, 2, '#E66B27');
    px(15, 5, 2, 2, '#F7D046');
    px(18, 4, 2, 2, '#E66B27');
  } else {
    px(18, 3, 2, 2, bladeLight);
    px(19, 3, 1, 1, '#FFFDF5');
  }
}

function drawDiagonalShaft(px: PxFn, woodDark: string, woodLight: string) {
  for (let i = 0; i < 12; i++) {
    px(4 + i, 18 - i, 2, 2, woodDark);
    px(4 + i, 18 - i, 1, 1, woodLight);
  }
}

export function drawItemPixelIcon(
  ctx: CanvasRenderingContext2D,
  item: InventoryItem,
  size = 24
) {
  const tpl = item.templateId;
  const baked = bake24(`item:${tpl}`, (px) => {
    // ==========================================
    // 0. ROYAL QUARTERMASTER SIGNATURE GEAR
    // ==========================================
    if (tpl === 'ashford_royal_greatsword') {
      drawDiagonalSword(px, '#7D8FA3', '#CBD8E6', '#FFFDF5', '#D49B4B', '#6E4C2B', true, false);
      px(3, 19, 2, 2, '#4E8AE6');
      px(8, 12, 2, 2, '#F7D046');
      return;
    }
    if (tpl === 'ignis_hellfire_blade') {
      drawDiagonalSword(px, '#3A1216', '#9E2B3B', '#F7BA4F', '#C99E4C', '#211812', true, true);
      px(14, 7, 2, 2, '#FFFDF5');
      return;
    }
    if (tpl === 'grog_krag_war_cleaver') {
      drawDiagonalShaft(px, '#6E4C2B', '#A87948');
      px(11, 3, 9, 8, '#5D646B');
      px(12, 4, 7, 6, '#96A0AB');
      px(17, 4, 3, 6, '#E2E9F0');
      px(11, 8, 2, 2, '#D9D2C5');
      return;
    }
    if (tpl === 'sylvan_starlight_bow') {
      px(6, 3, 4, 3, '#A8B8D0');
      px(4, 6, 3, 12, '#CBD8E6');
      px(6, 18, 4, 3, '#A8B8D0');
      px(10, 4, 1, 16, '#E2F5FF');
      px(5, 11, 13, 2, '#6EB5E5');
      px(16, 10, 3, 4, '#FFFDF5');
      return;
    }
    if (tpl === 'dwarven_runic_plate') {
      px(5, 5, 14, 14, '#5C646B');
      px(4, 6, 16, 5, '#8A96A3');
      px(6, 6, 12, 12, '#7B858F');
      px(5, 5, 14, 2, '#D49B4B');
      px(10, 9, 4, 5, '#4FD1C5');
      px(11, 10, 2, 3, '#FFFDF5');
      return;
    }
    if (tpl === 'nocturnia_crimson_cloak') {
      px(6, 3, 12, 5, '#4A1219');
      px(4, 7, 16, 13, '#6E1A26');
      px(6, 8, 12, 12, '#9E2B3B');
      px(9, 7, 6, 12, '#211812');
      px(10, 7, 4, 2, '#F7BA4F');
      return;
    }

    // ==========================================
    // 0B. RACIAL QUEST HEIRLOOM REWARDS
    // ==========================================
    if (tpl === 'ring_first_crown' || tpl === 'goblin_shadow_ring') {
      const band = tpl === 'ring_first_crown' ? '#D49B4B' : '#5D646B';
      const gem = tpl === 'ring_first_crown' ? '#4E8AE6' : '#96D463';
      px(6, 7, 12, 12, band);
      px(9, 10, 6, 6, '#211812');
      px(9, 4, 6, 5, gem);
      px(11, 5, 2, 2, '#FFFDF5');
      return;
    }
    if (tpl === 'dwarven_master_hammer') {
      drawDiagonalShaft(px, '#6E4C2B', '#A87948');
      px(11, 4, 9, 7, '#7B858F');
      px(12, 5, 7, 5, '#CBD8E6');
      px(14, 6, 3, 3, '#4FD1C5');
      return;
    }
    if (tpl === 'golem_rune_core_amulet' || tpl === 'vampiric_fang_amulet' || tpl === 'horn_minotaur_king') {
      px(7, 4, 10, 3, '#C99E4C');
      px(6, 6, 2, 4, '#C99E4C');
      px(16, 6, 2, 4, '#C99E4C');
      const coreCol =
        tpl === 'golem_rune_core_amulet'
          ? '#4FD1C5'
          : tpl === 'vampiric_fang_amulet'
            ? '#B53344'
            : '#E6B76C';
      px(8, 9, 8, 10, '#2E2620');
      px(9, 10, 6, 8, coreCol);
      px(11, 11, 2, 2, '#FFFDF5');
      return;
    }
    if (tpl === 'elven_starlight_circlet' || tpl === 'crown_of_ignis') {
      const metal = tpl === 'elven_starlight_circlet' ? '#CBD8E6' : '#C99E4C';
      const gem = tpl === 'elven_starlight_circlet' ? '#6EB5E5' : '#E66B27';
      px(4, 11, 16, 5, metal);
      px(5, 7, 3, 5, metal);
      px(10, 5, 4, 7, metal);
      px(16, 7, 3, 5, metal);
      px(11, 9, 2, 4, gem);
      px(11, 10, 1, 1, '#FFFDF5');
      return;
    }
    if (tpl === 'lich_bone_grimoire') {
      px(5, 4, 14, 16, '#3D2B42');
      px(6, 5, 12, 14, '#5A3F61');
      px(9, 8, 6, 6, '#E8DFCA');
      px(10, 10, 1, 2, '#4FD1C5');
      px(13, 10, 1, 2, '#4FD1C5');
      return;
    }
    if (tpl === 'ogre_warlord_guard') {
      px(5, 4, 14, 16, '#5D646B');
      px(7, 6, 10, 12, '#877F79');
      px(10, 9, 4, 6, '#D49B4B');
      px(3, 10, 2, 4, '#CBD8E6');
      px(19, 10, 2, 4, '#CBD8E6');
      return;
    }

    // ==========================================
    // 0C. ARENA, NIGHT BROKER & GUILD RANK ITEMS
    // ==========================================
    if (tpl === 'royal_pardon_scroll') {
      px(5, 4, 14, 16, '#EFE6D5');
      px(4, 4, 16, 3, '#D49B4B');
      px(4, 17, 16, 3, '#D49B4B');
      px(7, 9, 10, 2, '#5C5346');
      px(7, 12, 7, 2, '#5C5346');
      px(13, 13, 4, 4, '#8B2635');
      return;
    }
    if (tpl === 'arena_iron_helm') {
      px(5, 5, 14, 14, '#5D646B');
      px(6, 6, 12, 10, '#8A96A3');
      px(9, 11, 6, 6, '#14100E');
      px(11, 3, 2, 4, '#8B2635');
      return;
    }
    if (tpl === 'arena_champion_axe') {
      drawDiagonalShaft(px, '#5E3D25', '#8C5E3C');
      px(10, 3, 10, 9, '#4E565E');
      px(11, 4, 8, 7, '#CBD8E6');
      px(17, 5, 3, 5, '#8B2635');
      return;
    }
    if (tpl === 'guild_cloak_d' || tpl === 'guild_cloak_b' || tpl === 'guild_cloak_s') {
      const main =
        tpl === 'guild_cloak_s'
          ? '#8B2635'
          : tpl === 'guild_cloak_b'
            ? '#3B6291'
            : '#754C2E';
      const trim =
        tpl === 'guild_cloak_s'
          ? '#F7D046'
          : tpl === 'guild_cloak_b'
            ? '#CBD8E6'
            : '#D49B4B';
      px(6, 3, 12, 5, trim);
      px(4, 7, 16, 13, main);
      px(8, 7, 8, 12, trim);
      px(10, 9, 4, 3, '#FFFDF5');
      return;
    }

    // ==========================================
    // 0D. BATTLE PET EGGS & VOW RING
    // ==========================================
    if (
      tpl === 'egg_emerald_slime' ||
      tpl === 'egg_baby_drake' ||
      tpl === 'egg_moon_owl'
    ) {
      const shell =
        tpl === 'egg_emerald_slime'
          ? '#3A8E4C'
          : tpl === 'egg_baby_drake'
            ? '#9E2B3B'
            : '#CBD8E6';
      const spot =
        tpl === 'egg_emerald_slime'
          ? '#96D463'
          : tpl === 'egg_baby_drake'
            ? '#F7BA4F'
            : '#6EB5E5';
      px(7, 5, 10, 14, shell);
      px(6, 8, 12, 9, shell);
      px(9, 7, 3, 3, spot);
      px(12, 12, 3, 3, spot);
      px(9, 6, 2, 2, '#FFFDF5');
      return;
    }
    if (tpl === 'bait_shadow_cat') {
      px(5, 10, 14, 7, '#2B2436');
      px(7, 8, 10, 5, '#4A3B61');
      px(14, 11, 2, 2, '#F7D046');
      px(4, 11, 3, 4, '#6EB5E5');
      return;
    }
    if (tpl === 'vow_ring') {
      px(6, 7, 12, 12, '#F7D046');
      px(9, 10, 6, 6, '#211812');
      px(9, 4, 6, 5, '#F49AC1');
      px(11, 5, 2, 2, '#FFFDF5');
      return;
    }

    // ==========================================
    // 1. MAIN HAND (45-deg Diagonal Orientation)
    // ==========================================
    if (tpl === 'rusty_shortsword') {
      drawDiagonalSword(px, '#6B5A4E', '#8F7D70', '#B8A89C', '#754C2E', '#4F3422');
      return;
    }
    if (tpl === 'iron_longsword') {
      drawDiagonalSword(px, '#7A828C', '#B8BEC4', '#FFFDF5', '#D49B4B', '#5E3D25');
      return;
    }
    if (tpl === 'steel_greatsword') {
      drawDiagonalSword(
        px,
        '#3B598A',
        '#7FA6D1',
        '#FFFDF5',
        '#D49B4B',
        '#2C4D75',
        true
      );
      return;
    }
    if (tpl === 'abyssal_demonblade') {
      drawDiagonalSword(
        px,
        '#471019',
        '#A62C3B',
        '#F7BA4F',
        '#D49B4B',
        '#2B1328',
        true,
        true
      );
      return;
    }
    if (tpl === 'rusty_hatchet') {
      drawDiagonalShaft(px, '#6E452B', '#9E6E49');
      px(13, 4, 6, 7, '#7A7470');
      px(15, 5, 4, 5, '#B8BEC4');
      px(17, 5, 2, 5, '#FFFDF5');
      return;
    }
    if (tpl === 'heavy_greataxe') {
      drawDiagonalShaft(px, '#5E3D25', '#8C5E3C');
      px(10, 3, 10, 8, '#59606B');
      px(11, 4, 8, 6, '#B8BEC4');
      px(10, 4, 2, 6, '#FFFDF5');
      px(18, 4, 2, 6, '#FFFDF5');
      return;
    }
    if (tpl === 'chipped_pickaxe') {
      drawDiagonalShaft(px, '#6E452B', '#9E6E49');
      px(10, 3, 9, 3, '#7A828C');
      px(12, 3, 5, 2, '#B8BEC4');
      px(18, 5, 3, 5, '#7A828C');
      px(19, 6, 2, 3, '#D9D1C7');
      px(9, 4, 3, 2, '#D9D1C7');
      return;
    }
    if (tpl === 'broom') {
      drawDiagonalShaft(px, '#6E452B', '#9E6E49');
      // Flared golden straw bristles at bottom-left
      px(3, 15, 6, 6, '#B87D32');
      px(4, 16, 4, 5, '#D49B4B');
      px(2, 18, 4, 4, '#E6B76C');
      px(6, 14, 3, 2, '#8B2635');
      return;
    }
    if (tpl === 'fishing_rod') {
      for (let i = 0; i < 13; i++) {
        px(3 + i, 19 - i, 2, 2, '#754C2E');
        px(3 + i, 19 - i, 1, 1, '#A6754E');
      }
      px(16, 7, 1, 9, '#CBEBFA');
      px(15, 16, 3, 2, '#D93848');
      px(15, 18, 3, 1, '#FFFDF5');
      return;
    }
    if (tpl === 'elven_bow') {
      px(6, 4, 3, 3, '#754C2E');
      px(8, 6, 3, 3, '#A6754E');
      px(10, 8, 3, 8, '#D49B4B');
      px(8, 15, 3, 3, '#A6754E');
      px(6, 17, 3, 3, '#754C2E');
      px(6, 5, 1, 14, '#FFFDF5');
      return;
    }
    if (tpl === 'apprentice_oak_staff') {
      drawDiagonalShaft(px, '#5E3D25', '#8C5E3C');
      px(14, 3, 6, 6, '#2C4D75');
      px(15, 4, 4, 4, '#4FD1C5');
      px(16, 4, 2, 2, '#FFFDF5');
      return;
    }

    // ==========================================
    // 2. OFF HAND
    // ==========================================
    if (tpl === 'wooden_buckler') {
      px(5, 5, 14, 14, '#754C2E');
      px(6, 6, 12, 12, '#A6754E');
      px(10, 10, 4, 4, '#B8BEC4');
      px(11, 11, 2, 2, '#FFFDF5');
      return;
    }
    if (tpl === 'iron_buckler') {
      px(5, 4, 14, 16, '#59606B');
      px(6, 5, 12, 13, '#8E949E');
      px(10, 7, 4, 9, '#D49B4B');
      px(8, 10, 8, 3, '#D49B4B');
      return;
    }
    if (tpl === 'dwarven_tower_shield') {
      px(4, 3, 16, 18, '#4B525C');
      px(5, 4, 14, 16, '#7A828C');
      px(6, 5, 12, 3, '#B8BEC4');
      px(9, 7, 6, 10, '#D49B4B');
      px(11, 9, 2, 6, '#FFFDF5');
      return;
    }
    if (tpl === 'parrying_dagger') {
      drawDiagonalSword(px, '#7A828C', '#C9C4BA', '#FFFDF5', '#59606B', '#47362B');
      return;
    }
    if (tpl === 'arcane_grimoire') {
      px(4, 3, 16, 18, '#54121B');
      px(6, 4, 13, 16, '#8B2635');
      px(5, 4, 2, 16, '#D49B4B');
      px(9, 8, 7, 8, '#F7BA4F');
      px(11, 10, 3, 4, '#FFFDF5');
      return;
    }

    // ==========================================
    // 3. HEAD
    // ==========================================
    if (tpl === 'cloth_hood') {
      px(7, 4, 10, 4, '#6E6559');
      px(5, 7, 14, 12, '#8C8173');
      px(8, 11, 8, 7, '#2E2621');
      return;
    }
    if (tpl === 'boiled_leather_cap') {
      px(5, 6, 14, 11, '#754C2E');
      px(6, 7, 12, 6, '#A6754E');
      px(6, 14, 12, 3, '#5E3D25');
      return;
    }
    if (tpl === 'iron_nasal_helm') {
      px(5, 5, 14, 11, '#7A828C');
      px(6, 6, 12, 5, '#C9C4BA');
      px(10, 12, 4, 7, '#59606B');
      px(6, 14, 4, 3, '#2E2621');
      px(14, 14, 4, 3, '#2E2621');
      return;
    }
    if (tpl === 'dwarven_full_helm') {
      px(2, 4, 4, 6, '#EFE6D5');
      px(18, 4, 4, 6, '#EFE6D5');
      px(5, 5, 14, 14, '#6B727D');
      px(6, 6, 12, 6, '#A8AEB5');
      px(8, 12, 8, 4, '#241C18');
      px(10, 6, 4, 12, '#D49B4B');
      return;
    }
    if (tpl === 'archmage_circlet') {
      px(4, 9, 16, 6, '#B88635');
      px(5, 10, 14, 4, '#F7D046');
      px(10, 7, 4, 6, '#4FD1C5');
      px(11, 8, 2, 2, '#FFFDF5');
      return;
    }
    if (tpl === 'demonbone_visage') {
      px(3, 3, 4, 7, '#EFE6D5');
      px(17, 3, 4, 7, '#EFE6D5');
      px(5, 6, 14, 13, '#6E1D2A');
      px(6, 7, 12, 7, '#A62C3B');
      px(8, 12, 3, 3, '#F7D046');
      px(13, 12, 3, 3, '#F7D046');
      return;
    }

    // ==========================================
    // 4. BODY
    // ==========================================
    if (tpl === 'tattered_cloth_outfit') {
      px(4, 4, 16, 5, '#8C8173');
      px(6, 5, 12, 14, '#A69A8A');
      px(9, 4, 6, 3, '#5C5346');
      px(8, 14, 4, 3, '#6E6559');
      return;
    }
    if (tpl === 'leather_jerkin') {
      px(4, 4, 16, 6, '#754C2E');
      px(6, 5, 12, 14, '#8C5E3C');
      px(7, 6, 10, 5, '#B8845A');
      px(6, 14, 12, 2, '#473020');
      px(11, 14, 2, 2, '#D49B4B');
      return;
    }
    if (tpl === 'silk_scholar_robes') {
      px(4, 4, 16, 6, '#2C4D75');
      px(6, 5, 12, 15, '#3B6291');
      px(9, 5, 6, 15, '#6EB5E5');
      px(6, 13, 12, 2, '#D49B4B');
      return;
    }
    if (tpl === 'chainmail_hauberk') {
      px(4, 4, 16, 6, '#59606B');
      px(6, 5, 12, 14, '#7A828C');
      for (let y = 6; y < 18; y += 3) {
        for (let x = 7; x < 17; x += 3) {
          px(x, y, 2, 2, '#B8BEC4');
        }
      }
      return;
    }
    if (tpl === 'iron_cuirass') {
      px(3, 4, 18, 7, '#7A828C');
      px(6, 5, 12, 14, '#9E9990');
      px(7, 6, 10, 6, '#E6E2D8');
      px(6, 14, 12, 3, '#D49B4B');
      return;
    }
    if (tpl === 'abyssal_armor') {
      px(3, 4, 18, 7, '#471019');
      px(6, 5, 12, 14, '#7A1F2D');
      px(7, 6, 10, 6, '#A62C3B');
      px(10, 8, 4, 5, '#E66B27');
      px(11, 9, 2, 3, '#F7D046');
      return;
    }

    // ==========================================
    // 5. HANDS
    // ==========================================
    if (tpl === 'cloth_wraps') {
      px(4, 7, 6, 10, '#C8BFA8');
      px(14, 7, 6, 10, '#C8BFA8');
      px(5, 10, 4, 2, '#8C8173');
      px(15, 10, 4, 2, '#8C8173');
      return;
    }
    if (tpl === 'leather_work_gloves') {
      px(3, 6, 7, 11, '#754C2E');
      px(14, 6, 7, 11, '#754C2E');
      px(4, 7, 5, 7, '#A6754E');
      px(15, 7, 5, 7, '#A6754E');
      return;
    }
    if (tpl === 'iron_gauntlets') {
      px(3, 6, 7, 12, '#6B727D');
      px(14, 6, 7, 12, '#6B727D');
      px(4, 7, 5, 6, '#C9C4BA');
      px(15, 7, 5, 6, '#C9C4BA');
      return;
    }
    if (tpl === 'steel_vambraces') {
      px(3, 5, 7, 13, '#3B598A');
      px(14, 5, 7, 13, '#3B598A');
      px(4, 6, 5, 7, '#8FB5D9');
      px(15, 6, 5, 7, '#8FB5D9');
      px(4, 14, 5, 2, '#D49B4B');
      px(15, 14, 5, 2, '#D49B4B');
      return;
    }
    if (tpl === 'runic_mage_gloves') {
      px(3, 6, 7, 12, '#54121B');
      px(14, 6, 7, 12, '#54121B');
      px(5, 9, 3, 4, '#4FD1C5');
      px(16, 9, 3, 4, '#4FD1C5');
      return;
    }

    // ==========================================
    // 6. LEGS
    // ==========================================
    if (
      tpl === 'patched_breeches' ||
      tpl === 'leather_leggings' ||
      tpl === 'chainmail_chausses' ||
      tpl === 'steel_plate_greaves' ||
      tpl === 'shadowstep_trousers'
    ) {
      const col =
        tpl === 'patched_breeches'
          ? '#756858'
          : tpl === 'leather_leggings'
            ? '#8C5E3C'
            : tpl === 'chainmail_chausses'
              ? '#7A828C'
              : tpl === 'steel_plate_greaves'
                ? '#4E7AA8'
                : '#332C38';
      const hi =
        tpl === 'steel_plate_greaves'
          ? '#D49B4B'
          : tpl === 'shadowstep_trousers'
            ? '#8B2635'
            : '#C9C4BA';
      px(5, 4, 14, 5, col);
      px(5, 9, 5, 11, col);
      px(14, 9, 5, 11, col);
      px(6, 5, 12, 2, hi);
      return;
    }

    // ==========================================
    // 7. FEET
    // ==========================================
    if (
      tpl === 'worn_sandals' ||
      tpl === 'traveler_boots' ||
      tpl === 'iron_sabaton' ||
      tpl === 'elven_swiftboots' ||
      tpl === 'dwarven_heavy_boots'
    ) {
      const col =
        tpl === 'worn_sandals'
          ? '#A6754E'
          : tpl === 'traveler_boots'
            ? '#754C2E'
            : tpl === 'iron_sabaton'
              ? '#8E949E'
              : tpl === 'elven_swiftboots'
                ? '#3D7A52'
                : '#59606B';
      const trim =
        tpl === 'elven_swiftboots' || tpl === 'dwarven_heavy_boots'
          ? '#D49B4B'
          : '#FFFDF5';
      const topY = tpl === 'worn_sandals' ? 13 : 8;
      px(3, topY, 6, 18 - topY, col);
      px(3, 15, 8, 4, col);
      px(13, topY, 6, 18 - topY, col);
      px(13, 15, 8, 4, col);
      px(4, topY + 1, 4, 2, trim);
      px(14, topY + 1, 4, 2, trim);
      return;
    }

    // ==========================================
    // 8. ACCESSORY
    // ==========================================
    if (
      tpl === 'copper_luck_ring' ||
      tpl === 'merchant_signet' ||
      tpl === 'ring_pack_mule'
    ) {
      const band =
        tpl === 'copper_luck_ring'
          ? '#C97B4B'
          : tpl === 'merchant_signet'
            ? '#D49B4B'
            : '#8E949E';
      const gem =
        tpl === 'copper_luck_ring'
          ? '#4B943D'
          : tpl === 'merchant_signet'
            ? '#F7D046'
            : '#8C5E3C';
      px(6, 8, 12, 11, band);
      px(9, 11, 6, 5, '#241C18');
      px(9, 5, 6, 5, gem);
      px(10, 6, 2, 2, '#FFFDF5');
      return;
    }
    if (
      tpl === 'vitality_blood_amulet' ||
      tpl === 'mana_crystal_pendant' ||
      tpl === 'demon_heart_talisman'
    ) {
      const chain = tpl === 'mana_crystal_pendant' ? '#C9C4BA' : '#D49B4B';
      const gem =
        tpl === 'vitality_blood_amulet'
          ? '#B53344'
          : tpl === 'mana_crystal_pendant'
            ? '#3B6291'
            : '#E66B27';
      px(7, 4, 10, 2, chain);
      px(6, 6, 2, 4, chain);
      px(16, 6, 2, 4, chain);
      px(7, 10, 10, 10, gem);
      px(9, 12, 4, 4, '#FFFDF5');
      return;
    }

    // ==========================================
    // 9. CONSUMABLES, FOOD, FISH & POTIONS
    // ==========================================
    if (tpl === 'stale_bread') {
      px(3, 9, 18, 8, '#B87D32');
      px(5, 7, 14, 7, '#D49B4B');
      px(7, 8, 3, 2, '#F7D046');
      px(12, 8, 3, 2, '#F7D046');
      return;
    }
    if (tpl === 'tavern_stew' || tpl === 'hearty_stew' || tpl === 'abyssal_broth') {
      const broth =
        tpl === 'abyssal_broth'
          ? '#4FD1C5'
          : tpl === 'hearty_stew'
            ? '#D95338'
            : '#B54434';
      px(4, 11, 16, 7, '#754C2E');
      px(6, 16, 12, 3, '#5E3D25');
      px(5, 9, 14, 4, broth);
      px(9, 5, 2, 3, '#FFFDF5');
      px(14, 4, 2, 3, '#FFFDF5');
      return;
    }
    if (tpl === 'linen_bandage') {
      px(5, 6, 14, 12, '#EFE6D5');
      px(10, 8, 4, 8, '#B53344');
      px(8, 10, 8, 4, '#B53344');
      return;
    }
    if (
      tpl === 'healing_potion' ||
      tpl === 'stamina_draught' ||
      tpl === 'mana_elixir' ||
      tpl === 'blood_vial' ||
      tpl === 'ogre_mutagen'
    ) {
      const liq =
        tpl === 'healing_potion' || tpl === 'blood_vial'
          ? '#C93A4D'
          : tpl === 'stamina_draught' || tpl === 'ogre_mutagen'
            ? '#4B943D'
            : '#3B6291';
      px(9, 3, 6, 3, '#A6754E');
      px(10, 6, 4, 3, '#CBEBFA');
      px(5, 9, 14, 11, liq);
      px(7, 11, 3, 5, '#FFFDF5');
      return;
    }
    if (
      tpl === 'river_minnow' ||
      tpl === 'ash_trout' ||
      tpl === 'silver_salmon' ||
      tpl === 'abyssal_eel' ||
      tpl === 'grilled_trout' ||
      tpl === 'spiced_salmon'
    ) {
      const body =
        tpl === 'abyssal_eel'
          ? '#4FD1C5'
          : tpl === 'grilled_trout'
            ? '#D49B4B'
            : tpl === 'spiced_salmon'
              ? '#E87A5D'
              : tpl === 'silver_salmon'
                ? '#C9D4DE'
                : '#7A8C99';
      px(3, 9, 4, 6, body);
      px(6, 7, 13, 10, body);
      px(9, 10, 6, 3, '#F28CA8');
      px(16, 9, 2, 2, '#241C18');
      return;
    }
    if (tpl === 'root_turnip') {
      px(9, 3, 6, 5, '#4B943D');
      px(6, 8, 12, 10, '#EAE2D3');
      px(7, 8, 10, 4, '#C98EC4');
      return;
    }

    // ==========================================
    // 10. SKILL BOOKS (Hardcover Tome + Emblem)
    // ==========================================
    if (item.category === 'book') {
      const coverMap: Record<string, { cover: string; emblem: string }> = {
        book_blades: { cover: '#8B2635', emblem: '#FFFDF5' },
        book_heavy_smash: { cover: '#6E452B', emblem: '#F7BA4F' },
        book_bargain: { cover: '#A67C37', emblem: '#F7D046' },
        book_flame: { cover: '#B54434', emblem: '#E66B27' },
        book_necromancy: { cover: '#3D2B52', emblem: '#EFE6D5' },
        book_smithing: { cover: '#59606B', emblem: '#D9D1C7' },
        book_alchemy: { cover: '#3A5A40', emblem: '#4FD1C5' },
        book_evasion: { cover: '#2C4D75', emblem: '#CBEBFA' },
        book_stealth: { cover: '#383330', emblem: '#B53344' },
        book_iron_stomach: { cover: '#754C2E', emblem: '#96D463' },
        book_whirlwind: { cover: '#7A5C29', emblem: '#F7BA4F' },
        book_shadow_dash: { cover: '#2B2238', emblem: '#9E5CC9' },
        book_frost_nova: { cover: '#233D5E', emblem: '#4FD1C5' },
        book_sanctuary: { cover: '#3A5A40', emblem: '#FFFDF5' },
        book_venom_strike: { cover: '#2D4732', emblem: '#96D463' },
      };
      const cfg = coverMap[tpl] ?? { cover: '#3B598A', emblem: '#D49B4B' };
      px(5, 3, 14, 18, cfg.cover);
      px(5, 3, 3, 18, '#D49B4B');
      px(10, 8, 6, 8, cfg.emblem);
      px(12, 10, 2, 4, '#FFFDF5');
      return;
    }

    // ==========================================
    // 11. MATERIALS, DROPS & CATALYSTS
    // ==========================================
    if (tpl === 'bog_iron_ore') {
      px(4, 6, 16, 13, '#6B655E');
      px(6, 7, 12, 8, '#8C847C');
      px(7, 9, 4, 4, '#C98A5B');
      px(13, 12, 4, 4, '#4FD1C5');
      return;
    }
    if (tpl === 'timber') {
      px(3, 8, 18, 9, '#754C2E');
      px(4, 6, 14, 7, '#8C5E3C');
      px(4, 9, 4, 5, '#D49B4B');
      px(5, 11, 2, 2, '#5E3D25');
      return;
    }
    if (tpl.startsWith('seed_')) {
      const accent =
        tpl === 'seed_crimson_herb'
          ? '#D94352'
          : tpl === 'seed_moonleaf'
            ? '#88D4E8'
            : tpl === 'seed_ember_root'
              ? '#E66B27'
              : tpl === 'seed_nightshade'
                ? '#9B6EE8'
                : '#D17BFF';
      px(6, 7, 12, 13, '#8C5E3C');
      px(8, 5, 8, 3, '#A67C37');
      px(9, 10, 6, 7, accent);
      return;
    }
    if (
      tpl === 'crimson_herb' ||
      tpl === 'moonleaf' ||
      tpl === 'ember_root' ||
      tpl === 'nightshade_lotus' ||
      tpl === 'void_blossom'
    ) {
      const leaf =
        tpl === 'crimson_herb'
          ? '#C93A4D'
          : tpl === 'moonleaf'
            ? '#7BCFE0'
            : tpl === 'ember_root'
              ? '#E66B27'
              : tpl === 'nightshade_lotus'
                ? '#7E4BC4'
                : '#B983FF';
      px(10, 13, 4, 7, '#346B2A');
      px(5, 6, 6, 7, leaf);
      px(13, 5, 6, 7, leaf);
      px(9, 4, 6, 5, '#F7D046');
      return;
    }
    if (tpl === 'wild_herbs') {
      px(10, 12, 4, 8, '#346B2A');
      px(5, 6, 6, 7, '#4B943D');
      px(13, 5, 6, 7, '#68AC4D');
      px(10, 4, 4, 4, '#F7D046');
      return;
    }
    if (tpl === 'wild_game_meat') {
      px(4, 7, 13, 10, '#B53344');
      px(6, 9, 6, 4, '#E89B9B');
      px(16, 10, 5, 4, '#EFE6D5');
      return;
    }
    if (tpl === 'rat_pelt') {
      px(4, 5, 16, 14, '#7A6855');
      px(7, 7, 10, 10, '#948272');
      return;
    }
    if (tpl === 'ash_gel') {
      px(5, 7, 14, 12, '#6E6A63');
      px(7, 9, 6, 5, '#A6A096');
      px(11, 12, 4, 4, '#E66B27');
      return;
    }
    if (tpl === 'wolf_fang') {
      px(8, 4, 7, 16, '#EFE6D5');
      px(10, 14, 4, 6, '#FFFDF5');
      return;
    }
    if (tpl === 'wyvern_scale') {
      px(5, 4, 14, 16, '#3A7D54');
      px(7, 6, 10, 8, '#68AC4D');
      return;
    }
    if (tpl === 'monster_core') {
      px(6, 6, 12, 12, '#B53344');
      px(8, 8, 8, 8, '#E66B27');
      px(10, 10, 4, 4, '#FFFDF5');
      return;
    }
    if (tpl === 'cursed_relic') {
      px(6, 3, 12, 18, '#3D2B52');
      px(10, 6, 4, 12, '#D49B4B');
      px(8, 10, 8, 3, '#D49B4B');
      return;
    }
    if (tpl === 'cursed_skull') {
      px(5, 4, 14, 13, '#EFE6D5');
      px(7, 9, 3, 3, '#241C18');
      px(14, 9, 3, 3, '#241C18');
      px(8, 15, 8, 4, '#C7BFB2');
      return;
    }
    if (tpl === 'minotaur_horn') {
      px(5, 5, 9, 14, '#754C2E');
      px(12, 4, 7, 8, '#EFE6D5');
      return;
    }
    if (tpl === 'ancient_core') {
      px(4, 4, 16, 16, '#2C4D75');
      px(6, 6, 12, 12, '#4FD1C5');
      px(9, 9, 6, 6, '#FFFDF5');
      return;
    }

    px(6, 6, 12, 12, '#A67C37');
  });

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(baked, 0, 0, size, size);
}

export function drawSkillEmblemIcon(
  ctx: CanvasRenderingContext2D,
  skillId: string,
  size = 24
) {
  const baked = bake24(`skill:${skillId}`, (px) => {
    if (skillId === 'heavy_smash') {
      px(3, 16, 18, 4, '#E66B27');
      px(10, 6, 4, 14, '#8C5E3C');
      px(5, 3, 14, 7, '#B8BEC4');
      px(7, 4, 8, 3, '#FFFDF5');
      return;
    }
    if (skillId === 'fireball') {
      px(5, 5, 14, 14, '#B53344');
      px(7, 7, 10, 10, '#E66B27');
      px(9, 9, 6, 6, '#F7D046');
      px(10, 10, 4, 4, '#FFFDF5');
      return;
    }
    if (skillId === 'dark_necromancy') {
      px(5, 4, 14, 15, '#6E3B8A');
      px(7, 6, 10, 9, '#EFE6D5');
      px(8, 9, 3, 3, '#241C18');
      px(13, 9, 3, 3, '#241C18');
      px(9, 15, 6, 3, '#9E5CC9');
      return;
    }
    if (skillId === 'evasion' || skillId === 'stealth') {
      px(4, 6, 15, 3, '#4FD1C5');
      px(3, 11, 17, 3, '#3B6291');
      px(6, 16, 13, 3, '#CBEBFA');
      return;
    }
    if (skillId === 'whirlwind_cleave') {
      px(5, 5, 14, 3, '#B8BEC4');
      px(16, 6, 3, 12, '#FFFDF5');
      px(5, 16, 13, 3, '#D49B4B');
      px(5, 7, 3, 10, '#8FB5D9');
      px(10, 10, 4, 4, '#F7BA4F');
      return;
    }
    if (skillId === 'shadow_dash') {
      px(3, 12, 6, 4, '#4A2563');
      px(8, 9, 6, 5, '#6E3B8A');
      px(13, 5, 6, 7, '#9E5CC9');
      px(15, 7, 2, 2, '#FFFDF5');
      return;
    }
    if (skillId === 'frost_nova') {
      px(10, 3, 4, 18, '#4FD1C5');
      px(3, 10, 18, 4, '#4FD1C5');
      px(6, 6, 12, 12, '#6EB5E5');
      px(9, 9, 6, 6, '#FFFDF5');
      return;
    }
    if (skillId === 'sanctuary_mend') {
      px(9, 4, 6, 16, '#4B943D');
      px(4, 9, 16, 6, '#4B943D');
      px(10, 6, 4, 12, '#96D463');
      px(6, 10, 12, 4, '#96D463');
      px(11, 11, 2, 2, '#FFFDF5');
      return;
    }
    if (skillId === 'venom_volley') {
      for (let i = 0; i < 11; i++) {
        px(4 + i, 18 - i, 2, 2, '#754C2E');
      }
      px(14, 4, 6, 6, '#4B943D');
      px(16, 5, 3, 3, '#96D463');
      px(12, 14, 2, 3, '#96D463');
      return;
    }
    px(6, 6, 12, 12, '#D49B4B');
    px(10, 8, 4, 8, '#FFFDF5');
    px(8, 10, 8, 4, '#FFFDF5');
  });

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(baked, 0, 0, size, size);
}
