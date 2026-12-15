import type { InventoryItem } from '../types/saveSlot';

export function getTierBorderColor(item: InventoryItem): string {
  if (
    item.templateId.includes('abyssal') ||
    item.templateId.includes('demon') ||
    item.templateId === 'cursed_relic' ||
    item.templateId === 'ancient_core'
  ) {
    return '#8B2635'; // Abyssal Crimson
  }
  if (item.tier === 4) return '#D4A84F'; // Masterwork Brass/Gold
  if (item.tier === 3) return '#4E7AA8'; // Steel Blue
  if (item.tier === 2) return '#8C9BA5'; // Iron Slate
  if (item.equipSlot) return '#6E6A63'; // Crude Grey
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

export function drawItemPixelIcon(
  ctx: CanvasRenderingContext2D,
  item: InventoryItem,
  size = 24
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);

  const s = size / 16;
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x * s),
      Math.round(y * s),
      Math.max(1, Math.round(w * s)),
      Math.max(1, Math.round(h * s))
    );
  };

  const O = '#241C18';
  const tpl = item.templateId;

  // ==========================================
  // 1. MAIN HAND (Tools & Weapons)
  // ==========================================
  if (tpl === 'broom') {
    px(7, 1, 2, 10, O);
    px(7, 2, 1, 8, '#8C5E3C');
    px(4, 10, 8, 5, O);
    px(5, 11, 6, 3, '#D49B4B');
    px(6, 12, 1, 2, '#B87D32');
    px(9, 12, 1, 2, '#B87D32');
    return;
  }
  if (tpl === 'fishing_rod') {
    px(3, 11, 2, 4, O);
    px(4, 9, 2, 3, '#754C2E');
    px(5, 6, 2, 4, '#8C5E3C');
    px(7, 4, 2, 3, '#A6754E');
    px(9, 2, 3, 2, '#A6754E');
    px(12, 3, 1, 8, '#CBEBFA');
    px(11, 11, 2, 2, '#D93848');
    return;
  }
  if (tpl === 'rusty_hatchet') {
    px(6, 3, 2, 12, O);
    px(7, 4, 1, 10, '#754C2E');
    px(7, 3, 6, 6, O);
    px(8, 4, 4, 4, '#9E6E4E');
    px(11, 4, 2, 4, '#C9C4BA');
    return;
  }
  if (tpl === 'chipped_pickaxe') {
    px(7, 4, 2, 11, O);
    px(7, 5, 1, 9, '#754C2E');
    px(2, 2, 12, 3, O);
    px(3, 3, 10, 2, '#7A7470');
    px(2, 4, 2, 3, '#9E9990');
    px(12, 4, 2, 3, '#9E9990');
    return;
  }
  if (tpl === 'rusty_shortsword') {
    px(7, 3, 2, 7, O);
    px(7, 4, 1, 5, '#8F7A6E');
    px(5, 10, 6, 2, O);
    px(5, 10, 6, 1, '#754C2E');
    px(7, 12, 2, 3, '#5E422E');
    return;
  }
  if (tpl === 'iron_longsword') {
    px(7, 1, 2, 10, O);
    px(7, 2, 1, 8, '#C9C4BA');
    px(8, 2, 1, 8, '#FFFDF5');
    px(4, 10, 8, 2, O);
    px(5, 10, 6, 1, '#D49B4B');
    px(7, 12, 2, 3, '#5E422E');
    return;
  }
  if (tpl === 'steel_greatsword') {
    px(6, 1, 4, 10, O);
    px(7, 2, 2, 8, '#8FB5D9');
    px(7, 2, 1, 8, '#FFFDF5');
    px(3, 10, 10, 2, O);
    px(4, 10, 8, 1, '#4E7AA8');
    px(7, 12, 2, 3, '#241C18');
    return;
  }
  if (tpl === 'abyssal_demonblade') {
    px(6, 1, 4, 10, O);
    px(7, 2, 2, 8, '#A62C3B');
    px(5, 3, 1, 2, '#D96B27');
    px(10, 5, 1, 2, '#D96B27');
    px(3, 10, 10, 2, O);
    px(4, 10, 8, 1, '#D49B4B');
    px(7, 12, 2, 3, '#3D141C');
    return;
  }
  if (tpl === 'heavy_greataxe') {
    px(7, 2, 2, 13, O);
    px(7, 3, 1, 11, '#5E422E');
    px(3, 2, 10, 6, O);
    px(4, 3, 3, 4, '#B8BEC4');
    px(9, 3, 3, 4, '#B8BEC4');
    px(3, 3, 1, 4, '#FFFDF5');
    px(12, 3, 1, 4, '#FFFDF5');
    return;
  }
  if (tpl === 'elven_bow') {
    px(4, 2, 3, 2, O);
    px(6, 3, 3, 10, O);
    px(4, 12, 3, 2, O);
    px(5, 2, 2, 2, '#A6754E');
    px(7, 4, 2, 8, '#D49B4B');
    px(5, 12, 2, 2, '#A6754E');
    px(4, 3, 1, 10, '#FFFDF5');
    return;
  }
  if (tpl === 'apprentice_oak_staff') {
    px(7, 4, 2, 11, O);
    px(7, 5, 1, 9, '#754C2E');
    px(5, 1, 6, 4, O);
    px(6, 2, 4, 2, '#4FD1C5');
    px(7, 2, 2, 1, '#FFFDF5');
    return;
  }

  // ==========================================
  // 2. OFF HAND
  // ==========================================
  if (tpl === 'wooden_buckler') {
    px(3, 3, 10, 10, O);
    px(4, 4, 8, 8, '#8C5E3C');
    px(6, 6, 4, 4, '#A6754E');
    px(7, 7, 2, 2, '#7A7470');
    return;
  }
  if (tpl === 'iron_buckler') {
    px(3, 3, 10, 10, O);
    px(4, 4, 8, 8, '#7A828C');
    px(5, 5, 6, 6, '#A8AEB5');
    px(7, 7, 2, 2, '#D49B4B');
    return;
  }
  if (tpl === 'dwarven_tower_shield') {
    px(2, 1, 12, 14, O);
    px(3, 2, 10, 11, '#59606B');
    px(4, 3, 8, 9, '#8E949E');
    px(6, 4, 4, 7, '#D49B4B');
    return;
  }
  if (tpl === 'parrying_dagger') {
    px(7, 2, 2, 8, O);
    px(7, 3, 1, 6, '#C9C4BA');
    px(4, 9, 8, 2, O);
    px(5, 10, 6, 1, '#7A7470');
    px(7, 11, 2, 3, '#47362B');
    return;
  }
  if (tpl === 'arcane_grimoire') {
    px(3, 2, 10, 12, O);
    px(4, 3, 8, 10, '#6E1D2A');
    px(5, 4, 6, 8, '#8B2635');
    px(6, 6, 4, 4, '#F7BA4F');
    px(7, 7, 2, 2, '#FFFDF5');
    return;
  }

  // ==========================================
  // 3. HEAD
  // ==========================================
  if (tpl === 'cloth_hood') {
    px(4, 2, 8, 11, O);
    px(5, 3, 6, 9, '#7A7165');
    px(6, 5, 4, 5, '#241C18');
    return;
  }
  if (tpl === 'boiled_leather_cap') {
    px(3, 4, 10, 8, O);
    px(4, 5, 8, 6, '#8C5E3C');
    px(5, 5, 6, 3, '#A6754E');
    px(4, 10, 8, 2, '#5E3D25');
    return;
  }
  if (tpl === 'iron_nasal_helm') {
    px(3, 3, 10, 9, O);
    px(4, 4, 8, 7, '#8E949E');
    px(5, 5, 6, 3, '#C9C4BA');
    px(7, 8, 2, 5, '#6B655E');
    return;
  }
  if (tpl === 'dwarven_full_helm') {
    px(2, 3, 12, 10, O);
    px(3, 4, 10, 8, '#7A828C');
    px(2, 2, 2, 3, '#D49B4B');
    px(12, 2, 2, 3, '#D49B4B');
    px(5, 8, 6, 3, '#241C18');
    return;
  }
  if (tpl === 'archmage_circlet') {
    px(3, 6, 10, 5, O);
    px(4, 7, 8, 3, '#D49B4B');
    px(7, 5, 2, 4, '#4FD1C5');
    px(7, 6, 2, 1, '#FFFDF5');
    return;
  }
  if (tpl === 'demonbone_visage') {
    px(2, 2, 2, 4, '#EFE6D5');
    px(12, 2, 2, 4, '#EFE6D5');
    px(3, 4, 10, 9, O);
    px(4, 5, 8, 7, '#6E1D2A');
    px(5, 8, 2, 2, '#F7BA4F');
    px(9, 8, 2, 2, '#F7BA4F');
    return;
  }

  // ==========================================
  // 4. BODY
  // ==========================================
  if (tpl === 'tattered_cloth_outfit') {
    px(3, 3, 10, 10, O);
    px(4, 4, 8, 8, '#8C8173');
    px(6, 4, 4, 2, '#5C5346');
    px(5, 11, 2, 2, '#5C5346');
    return;
  }
  if (tpl === 'leather_jerkin') {
    px(3, 2, 10, 11, O);
    px(4, 3, 8, 9, '#8C5E3C');
    px(5, 4, 6, 4, '#A6754E');
    px(4, 9, 8, 2, '#473020');
    return;
  }
  if (tpl === 'silk_scholar_robes') {
    px(3, 2, 10, 12, O);
    px(4, 3, 8, 10, '#3B598A');
    px(6, 3, 4, 10, '#4E7AA8');
    px(4, 9, 8, 2, '#D49B4B');
    return;
  }
  if (tpl === 'chainmail_hauberk') {
    px(3, 2, 10, 11, O);
    px(4, 3, 8, 9, '#7A828C');
    px(5, 4, 2, 2, '#B8BEC4');
    px(9, 4, 2, 2, '#B8BEC4');
    px(7, 7, 2, 2, '#B8BEC4');
    return;
  }
  if (tpl === 'iron_cuirass') {
    px(2, 2, 12, 11, O);
    px(3, 3, 10, 9, '#9E9990');
    px(4, 4, 8, 4, '#D9D1C7');
    px(4, 9, 8, 2, '#D49B4B');
    return;
  }
  if (tpl === 'abyssal_armor') {
    px(2, 2, 12, 11, O);
    px(3, 3, 10, 9, '#5C1620');
    px(4, 4, 8, 5, '#8B2635');
    px(7, 6, 2, 3, '#E66B27');
    return;
  }

  // ==========================================
  // 5. HANDS
  // ==========================================
  if (tpl === 'cloth_wraps') {
    px(3, 5, 4, 6, O);
    px(9, 5, 4, 6, O);
    px(4, 6, 2, 4, '#C8BFA8');
    px(10, 6, 2, 4, '#C8BFA8');
    return;
  }
  if (tpl === 'leather_work_gloves') {
    px(2, 4, 5, 8, O);
    px(9, 4, 5, 8, O);
    px(3, 5, 3, 6, '#8C5E3C');
    px(10, 5, 3, 6, '#8C5E3C');
    return;
  }
  if (tpl === 'iron_gauntlets') {
    px(2, 4, 5, 8, O);
    px(9, 4, 5, 8, O);
    px(3, 5, 3, 6, '#8E949E');
    px(10, 5, 3, 6, '#8E949E');
    px(3, 5, 3, 2, '#D9D1C7');
    px(10, 5, 3, 2, '#D9D1C7');
    return;
  }
  if (tpl === 'steel_vambraces') {
    px(2, 3, 5, 9, O);
    px(9, 3, 5, 9, O);
    px(3, 4, 3, 7, '#4E7AA8');
    px(10, 4, 3, 7, '#4E7AA8');
    px(3, 8, 3, 2, '#D49B4B');
    px(10, 8, 3, 2, '#D49B4B');
    return;
  }
  if (tpl === 'runic_mage_gloves') {
    px(2, 4, 5, 8, O);
    px(9, 4, 5, 8, O);
    px(3, 5, 3, 6, '#6E1D2A');
    px(10, 5, 3, 6, '#6E1D2A');
    px(4, 7, 1, 2, '#4FD1C5');
    px(11, 7, 1, 2, '#4FD1C5');
    return;
  }

  // ==========================================
  // 6. LEGS
  // ==========================================
  if (tpl === 'patched_breeches') {
    px(3, 2, 10, 12, O);
    px(4, 3, 3, 10, '#756858');
    px(9, 3, 3, 10, '#756858');
    px(4, 3, 8, 3, '#756858');
    px(9, 8, 2, 2, '#A6754E');
    return;
  }
  if (tpl === 'leather_leggings') {
    px(3, 2, 10, 12, O);
    px(4, 3, 3, 10, '#754C2E');
    px(9, 3, 3, 10, '#754C2E');
    px(4, 3, 8, 3, '#8C5E3C');
    return;
  }
  if (tpl === 'chainmail_chausses') {
    px(3, 2, 10, 12, O);
    px(4, 3, 3, 10, '#7A828C');
    px(9, 3, 3, 10, '#7A828C');
    px(4, 3, 8, 3, '#A8AEB5');
    return;
  }
  if (tpl === 'steel_plate_greaves') {
    px(3, 2, 10, 12, O);
    px(4, 3, 3, 10, '#4E7AA8');
    px(9, 3, 3, 10, '#4E7AA8');
    px(4, 3, 8, 3, '#D49B4B');
    return;
  }
  if (tpl === 'shadowstep_trousers') {
    px(3, 2, 10, 12, O);
    px(4, 3, 3, 10, '#332C38');
    px(9, 3, 3, 10, '#332C38');
    px(4, 3, 8, 3, '#6E1D2A');
    return;
  }

  // ==========================================
  // 7. FEET
  // ==========================================
  if (tpl === 'worn_sandals') {
    px(2, 9, 5, 4, O);
    px(9, 9, 5, 4, O);
    px(3, 10, 3, 2, '#A6754E');
    px(10, 10, 3, 2, '#A6754E');
    return;
  }
  if (tpl === 'traveler_boots') {
    px(2, 5, 5, 8, O);
    px(9, 5, 5, 8, O);
    px(3, 6, 3, 6, '#754C2E');
    px(10, 6, 3, 6, '#754C2E');
    px(4, 11, 4, 2, '#473020');
    px(11, 11, 4, 2, '#473020');
    return;
  }
  if (tpl === 'iron_sabaton') {
    px(2, 5, 5, 8, O);
    px(9, 5, 5, 8, O);
    px(3, 6, 3, 6, '#8E949E');
    px(10, 6, 3, 6, '#8E949E');
    px(3, 6, 3, 2, '#D9D1C7');
    px(10, 6, 3, 2, '#D9D1C7');
    return;
  }
  if (tpl === 'elven_swiftboots') {
    px(2, 5, 5, 8, O);
    px(9, 5, 5, 8, O);
    px(3, 6, 3, 6, '#3D7A52');
    px(10, 6, 3, 6, '#3D7A52');
    px(2, 6, 2, 2, '#D49B4B');
    px(12, 6, 2, 2, '#D49B4B');
    return;
  }
  if (tpl === 'dwarven_heavy_boots') {
    px(1, 5, 6, 9, O);
    px(9, 5, 6, 9, O);
    px(2, 6, 4, 7, '#59606B');
    px(10, 6, 4, 7, '#59606B');
    px(2, 11, 4, 2, '#D49B4B');
    px(10, 11, 4, 2, '#D49B4B');
    return;
  }

  // ==========================================
  // 8. ACCESSORY
  // ==========================================
  if (tpl === 'copper_luck_ring') {
    px(4, 5, 8, 7, O);
    px(5, 6, 6, 5, '#C97B4B');
    px(6, 7, 4, 3, '#241C18');
    px(7, 4, 2, 2, '#4B943D');
    return;
  }
  if (tpl === 'merchant_signet') {
    px(4, 5, 8, 7, O);
    px(5, 6, 6, 5, '#D49B4B');
    px(6, 7, 4, 3, '#241C18');
    px(6, 4, 4, 3, '#F7D046');
    return;
  }
  if (tpl === 'ring_pack_mule') {
    px(4, 5, 8, 7, O);
    px(5, 6, 6, 5, '#8E949E');
    px(6, 7, 4, 3, '#241C18');
    px(7, 4, 2, 2, '#8C5E3C');
    return;
  }
  if (tpl === 'vitality_blood_amulet') {
    px(5, 2, 6, 4, '#D49B4B');
    px(4, 6, 8, 7, O);
    px(5, 7, 6, 5, '#B53344');
    px(6, 8, 2, 2, '#F28CA8');
    return;
  }
  if (tpl === 'mana_crystal_pendant') {
    px(5, 2, 6, 4, '#C9C4BA');
    px(5, 6, 6, 8, O);
    px(6, 7, 4, 6, '#3B6291');
    px(7, 8, 2, 3, '#6EB5E5');
    return;
  }
  if (tpl === 'demon_heart_talisman') {
    px(5, 2, 6, 4, '#D49B4B');
    px(4, 5, 8, 8, O);
    px(5, 6, 6, 6, '#6E1D2A');
    px(6, 7, 4, 4, '#E66B27');
    px(7, 8, 2, 2, '#F7D046');
    return;
  }

  // ==========================================
  // 9. CONSUMABLES, FOOD, FISH & POTIONS
  // ==========================================
  if (tpl === 'stale_bread') {
    px(2, 6, 12, 6, O);
    px(3, 7, 10, 4, '#B87D32');
    px(4, 7, 8, 2, '#D49B4B');
    px(5, 8, 2, 1, '#FFFDF5');
    return;
  }
  if (tpl === 'tavern_stew') {
    px(2, 7, 12, 6, O);
    px(3, 8, 10, 4, '#754C2E');
    px(4, 7, 8, 2, '#B54434');
    px(6, 6, 2, 1, '#D49B4B');
    return;
  }
  if (tpl === 'linen_bandage') {
    px(3, 4, 10, 8, O);
    px(4, 5, 8, 6, '#EFE6D5');
    px(7, 6, 2, 4, '#B53344');
    px(6, 7, 4, 2, '#B53344');
    return;
  }
  if (tpl === 'healing_potion') {
    px(6, 2, 4, 3, '#8C5E3C');
    px(4, 5, 8, 9, O);
    px(5, 6, 6, 7, '#B53344');
    px(6, 7, 2, 3, '#F28CA8');
    return;
  }
  if (tpl === 'stamina_draught') {
    px(6, 2, 4, 3, '#8C5E3C');
    px(4, 5, 8, 9, O);
    px(5, 6, 6, 7, '#3D7A52');
    px(6, 7, 2, 3, '#96D463');
    return;
  }
  if (tpl === 'mana_elixir') {
    px(6, 2, 4, 3, '#8C5E3C');
    px(4, 5, 8, 9, O);
    px(5, 6, 6, 7, '#2C4D75');
    px(6, 7, 2, 3, '#6EB5E5');
    return;
  }
  if (tpl === 'river_minnow') {
    px(3, 6, 9, 4, O);
    px(4, 7, 7, 2, '#9EABB8');
    px(2, 6, 2, 4, '#6E7A85');
    px(9, 7, 1, 1, O);
    return;
  }
  if (tpl === 'ash_trout') {
    px(2, 5, 11, 6, O);
    px(3, 6, 9, 4, '#7A8C99');
    px(5, 7, 4, 2, '#E88F6B');
    px(1, 5, 2, 6, '#596670');
    return;
  }
  if (tpl === 'silver_salmon') {
    px(2, 4, 12, 7, O);
    px(3, 5, 10, 5, '#C9D4DE');
    px(5, 7, 5, 2, '#F28CA8');
    px(1, 5, 2, 5, '#8C9BA5');
    return;
  }
  if (tpl === 'abyssal_eel') {
    px(2, 6, 5, 4, O);
    px(5, 4, 5, 4, O);
    px(8, 6, 6, 4, O);
    px(3, 7, 3, 2, '#3D2B52');
    px(6, 5, 3, 2, '#4FD1C5');
    px(9, 7, 4, 2, '#3D2B52');
    return;
  }
  if (tpl === 'root_turnip') {
    px(6, 2, 4, 4, '#4B943D');
    px(4, 6, 8, 7, O);
    px(5, 7, 6, 5, '#EAE2D3');
    px(5, 7, 6, 2, '#C98EC4');
    return;
  }
  if (tpl === 'grilled_trout') {
    px(2, 6, 12, 6, O);
    px(3, 7, 10, 4, '#D49B4B');
    px(5, 7, 2, 4, '#5E3D25');
    px(9, 7, 2, 4, '#5E3D25');
    return;
  }
  if (tpl === 'hearty_stew') {
    px(2, 7, 12, 6, O);
    px(3, 8, 10, 4, '#5E3D25');
    px(4, 6, 8, 3, '#D95338');
    px(6, 6, 2, 2, '#4B943D');
    return;
  }
  if (tpl === 'spiced_salmon') {
    px(2, 6, 12, 6, O);
    px(3, 7, 10, 4, '#E87A5D');
    px(5, 8, 6, 2, '#F7D046');
    return;
  }
  if (tpl === 'abyssal_broth') {
    px(2, 7, 12, 6, O);
    px(3, 8, 10, 4, '#2B1328');
    px(4, 6, 8, 3, '#4FD1C5');
    px(7, 7, 2, 2, '#FFFDF5');
    return;
  }

  // ==========================================
  // 10. SKILL BOOKS (Distinct Cover + Emblem)
  // ==========================================
  if (item.category === 'book') {
    const coverMap: Record<string, { cover: string; emblem: string }> = {
      book_blades: { cover: '#8B2635', emblem: '#E6E2D8' },
      book_heavy_smash: { cover: '#6E452B', emblem: '#D49B4B' },
      book_bargain: { cover: '#A67C37', emblem: '#F7D046' },
      book_flame: { cover: '#B54434', emblem: '#E66B27' },
      book_necromancy: { cover: '#33243B', emblem: '#EFE6D5' },
      book_smithing: { cover: '#59606B', emblem: '#D9D1C7' },
      book_alchemy: { cover: '#3A5A40', emblem: '#4FD1C5' },
      book_evasion: { cover: '#2C4D75', emblem: '#CBEBFA' },
      book_stealth: { cover: '#2B2623', emblem: '#B53344' },
      book_iron_stomach: { cover: '#754C2E', emblem: '#96D463' },
    };
    const cfg = coverMap[tpl] ?? { cover: '#3B598A', emblem: '#D49B4B' };
    px(3, 2, 10, 12, O);
    px(4, 3, 8, 10, cfg.cover);
    px(4, 3, 2, 10, O);
    px(7, 5, 4, 5, cfg.emblem);
    px(8, 6, 2, 3, '#FFFDF5');
    return;
  }

  // ==========================================
  // 11. MATERIALS, DROPS & CATALYSTS
  // ==========================================
  if (tpl === 'bog_iron_ore') {
    px(3, 4, 10, 9, O);
    px(4, 5, 8, 7, '#6B655E');
    px(5, 6, 3, 3, '#C98A5B');
    px(9, 8, 2, 2, '#D49B4B');
    return;
  }
  if (tpl === 'timber') {
    px(2, 5, 12, 7, O);
    px(3, 6, 10, 5, '#754C2E');
    px(3, 7, 3, 3, '#D49B4B');
    px(7, 7, 5, 1, '#5E3D25');
    return;
  }
  if (tpl === 'wild_herbs') {
    px(6, 9, 3, 5, '#346B2A');
    px(4, 4, 4, 5, '#4B943D');
    px(8, 3, 4, 5, '#68AC4D');
    px(7, 2, 2, 2, '#F7D046');
    return;
  }
  if (tpl === 'wild_game_meat') {
    px(3, 4, 10, 8, O);
    px(4, 5, 8, 6, '#B53344');
    px(5, 6, 4, 3, '#E89B9B');
    px(11, 7, 3, 2, '#EFE6D5');
    return;
  }
  if (tpl === 'rat_pelt') {
    px(3, 3, 10, 10, O);
    px(4, 4, 8, 8, '#7A6855');
    px(6, 6, 4, 4, '#948272');
    return;
  }
  if (tpl === 'ash_gel') {
    px(4, 4, 8, 9, O);
    px(5, 5, 6, 7, '#6E6A63');
    px(6, 6, 2, 2, '#E66B27');
    return;
  }
  if (tpl === 'wolf_fang') {
    px(5, 2, 5, 11, O);
    px(6, 3, 3, 9, '#EFE6D5');
    px(7, 9, 2, 3, '#FFFDF5');
    return;
  }
  if (tpl === 'wyvern_scale') {
    px(4, 3, 8, 10, O);
    px(5, 4, 6, 8, '#3A7D54');
    px(6, 5, 4, 4, '#68AC4D');
    return;
  }
  if (tpl === 'monster_core') {
    px(4, 4, 8, 8, O);
    px(5, 5, 6, 6, '#B53344');
    px(6, 6, 4, 4, '#E66B27');
    px(7, 7, 2, 2, '#FFFDF5');
    return;
  }
  if (tpl === 'cursed_relic') {
    px(4, 2, 8, 12, O);
    px(5, 3, 6, 10, '#3D2B52');
    px(7, 5, 2, 6, '#D49B4B');
    px(6, 7, 4, 2, '#D49B4B');
    return;
  }
  if (tpl === 'blood_vial') {
    px(6, 2, 4, 3, '#D49B4B');
    px(5, 5, 6, 9, O);
    px(6, 6, 4, 7, '#8B2635');
    px(6, 7, 2, 4, '#D93848');
    return;
  }
  if (tpl === 'ogre_mutagen') {
    px(6, 2, 4, 3, '#754C2E');
    px(4, 5, 8, 9, O);
    px(5, 6, 6, 7, '#627541');
    px(6, 7, 3, 3, '#96D463');
    return;
  }
  if (tpl === 'cursed_skull') {
    px(4, 3, 8, 9, O);
    px(5, 4, 6, 7, '#EFE6D5');
    px(6, 7, 2, 2, '#241C18');
    px(9, 7, 2, 2, '#241C18');
    px(6, 10, 4, 2, '#C7BFB2');
    return;
  }
  if (tpl === 'minotaur_horn') {
    px(4, 3, 8, 10, O);
    px(5, 4, 4, 8, '#754C2E');
    px(8, 3, 3, 5, '#EFE6D5');
    return;
  }
  if (tpl === 'ancient_core') {
    px(3, 3, 10, 10, O);
    px(4, 4, 8, 8, '#2C4D75');
    px(5, 5, 6, 6, '#4FD1C5');
    px(7, 7, 2, 2, '#FFFDF5');
    return;
  }

  // Fallback
  px(4, 4, 8, 8, O);
  px(5, 5, 6, 6, '#A67C37');
}

export function drawSkillEmblemIcon(
  ctx: CanvasRenderingContext2D,
  skillId: string,
  size = 24
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);

  const s = size / 16;
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x * s),
      Math.round(y * s),
      Math.max(1, Math.round(w * s)),
      Math.max(1, Math.round(h * s))
    );
  };
  const O = '#241C18';

  if (skillId === 'heavy_smash') {
    px(2, 11, 12, 3, '#E66B27');
    px(7, 4, 2, 10, O);
    px(7, 5, 1, 8, '#8C5E3C');
    px(3, 2, 10, 5, O);
    px(4, 3, 8, 3, '#B8BEC4');
    px(5, 3, 4, 2, '#FFFDF5');
    return;
  }

  if (skillId === 'fireball') {
    px(4, 4, 8, 8, O);
    px(3, 6, 3, 4, '#B53344');
    px(5, 5, 6, 6, '#E66B27');
    px(6, 6, 4, 4, '#F7D046');
    px(7, 7, 2, 2, '#FFFDF5');
    return;
  }

  if (skillId === 'dark_necromancy') {
    px(4, 3, 8, 9, O);
    px(5, 4, 6, 7, '#6E3B8A');
    px(6, 5, 4, 4, '#EFE6D5');
    px(6, 7, 1, 2, '#241C18');
    px(9, 7, 1, 2, '#241C18');
    px(6, 10, 4, 2, '#9E5CC9');
    return;
  }

  if (skillId === 'evasion' || skillId === 'stealth') {
    px(3, 4, 10, 2, '#4FD1C5');
    px(2, 7, 11, 2, '#3B6291');
    px(4, 10, 9, 2, '#CBEBFA');
    return;
  }

  // Generic golden skill rune
  px(4, 4, 8, 8, O);
  px(5, 5, 6, 6, '#D49B4B');
  px(7, 6, 2, 4, '#FFFDF5');
  px(6, 7, 4, 2, '#FFFDF5');
}
