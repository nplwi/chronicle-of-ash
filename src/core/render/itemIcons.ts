import type { InventoryItem } from '../types/saveSlot';

export function getTierBorderColor(item: InventoryItem): string {
  if (item.templateId.includes('abyssal') || item.templateId.includes('demon')) {
    return '#8B2635';
  }
  if (item.tier === 4) return '#D4A84F'; // Masterwork Gold
  if (item.tier === 3) return '#A67C37'; // Fine Brass
  if (item.tier === 2) return '#8C9BA5'; // Sturdy Steel
  return '#6E6A63'; // Crude Iron
}

export function drawItemPixelIcon(
  ctx: CanvasRenderingContext2D,
  item: InventoryItem,
  size = 24
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);

  const s = size / 16; // scale factor for 16x16 grid
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x * s),
      Math.round(y * s),
      Math.max(1, Math.round(w * s)),
      Math.max(1, Math.round(h * s))
    );
  };

  const slot = item.equipSlot;
  const tpl = item.templateId;

  if (slot === 'mainHand') {
    if (item.toolKind === 'bow') {
      px(5, 2, 2, 2, '#8A6548');
      px(7, 3, 2, 10, '#A37C5B');
      px(5, 12, 2, 2, '#8A6548');
      px(4, 3, 1, 10, '#EAE2D3');
    } else if (item.toolKind === 'staff') {
      px(7, 4, 2, 11, '#5E422E');
      px(6, 2, 4, 3, '#D96B27');
      px(7, 3, 2, 1, '#F2A649');
    } else if (item.toolKind === 'axe' || item.toolKind === 'hatchet') {
      px(7, 3, 2, 11, '#5E422E');
      px(8, 3, 5, 5, '#B8BEC4');
      px(11, 4, 2, 4, '#EAE2D3');
    } else if (item.toolKind === 'pickaxe') {
      px(7, 4, 2, 10, '#5E422E');
      px(3, 3, 10, 2, '#8C9298');
      px(3, 5, 2, 2, '#B8BEC4');
      px(11, 5, 2, 2, '#B8BEC4');
    } else if (item.toolKind === 'broom') {
      px(7, 2, 2, 9, '#6B4C35');
      px(5, 10, 6, 4, '#C9A86A');
    } else {
      // Sword
      const blade = tpl.includes('abyssal')
        ? '#8B2635'
        : item.tier === 3
          ? '#D6D2C9'
          : '#A8AEB5';
      px(7, 2, 2, 9, blade);
      px(5, 10, 6, 2, '#A67C37');
      px(7, 12, 2, 3, '#5E422E');
    }
    return;
  }

  if (slot === 'offHand') {
    if (tpl.includes('grimoire')) {
      px(3, 3, 10, 10, '#54121B');
      px(4, 4, 8, 8, '#8B2635');
      px(6, 6, 4, 4, '#F2A649');
    } else if (tpl.includes('dagger')) {
      px(7, 3, 2, 7, '#B8BEC4');
      px(5, 10, 6, 2, '#6E6A63');
      px(7, 12, 2, 2, '#5E422E');
    } else {
      // Shield
      const body = tpl.includes('wooden') ? '#8A6548' : '#7C848C';
      px(3, 3, 10, 9, body);
      px(5, 12, 6, 2, body);
      px(6, 5, 4, 5, '#A67C37');
    }
    return;
  }

  if (slot === 'head') {
    const col = tpl.includes('cloth')
      ? '#6E6254'
      : tpl.includes('leather')
        ? '#6B4C35'
        : tpl.includes('circlet')
          ? '#C99E4C'
          : tpl.includes('demon')
            ? '#8B2635'
            : '#8C9298';
    px(4, 4, 8, 7, col);
    px(3, 6, 10, 5, col);
    if (tpl.includes('demon')) {
      px(3, 2, 2, 3, '#EAE2D3');
      px(11, 2, 2, 3, '#EAE2D3');
    } else if (tpl.includes('circlet')) {
      px(7, 5, 2, 2, '#4B86B4');
    } else {
      px(5, 8, 6, 2, '#1E1B18');
    }
    return;
  }

  if (slot === 'body') {
    const col = tpl.includes('robe')
      ? '#314455'
      : tpl.includes('leather')
        ? '#6B4C35'
        : tpl.includes('abyssal')
          ? '#6E1D2A'
          : tpl.includes('cloth')
            ? '#8F826F'
            : '#8C9298';
    px(3, 3, 10, 10, col);
    px(2, 4, 12, 4, col);
    px(6, 3, 4, 2, '#1E1B18');
    px(5, 9, 6, 2, '#A67C37');
    return;
  }

  if (slot === 'hands') {
    const col = tpl.includes('cloth')
      ? '#C8BFA8'
      : tpl.includes('leather')
        ? '#6B4C35'
        : tpl.includes('mage')
          ? '#314455'
          : '#8C9298';
    px(3, 5, 4, 7, col);
    px(9, 5, 4, 7, col);
    px(3, 10, 4, 2, '#A67C37');
    px(9, 10, 4, 2, '#A67C37');
    return;
  }

  if (slot === 'legs') {
    const col = tpl.includes('shadow')
      ? '#2E2B33'
      : tpl.includes('leather')
        ? '#6B4C35'
        : tpl.includes('cloth') || tpl.includes('patched')
          ? '#7C6A52'
          : '#8C9298';
    px(4, 3, 8, 4, col);
    px(4, 7, 3, 7, col);
    px(9, 7, 3, 7, col);
    return;
  }

  if (slot === 'feet') {
    const col = tpl.includes('elven')
      ? '#3A5A40'
      : tpl.includes('sandals')
        ? '#8A6548'
        : tpl.includes('traveler')
          ? '#6B4C35'
          : '#8C9298';
    px(3, 5, 4, 7, col);
    px(3, 10, 6, 3, col);
    px(9, 5, 4, 7, col);
    px(9, 10, 6, 3, col);
    return;
  }

  if (slot === 'accessory') {
    const col = tpl.includes('copper')
      ? '#B87333'
      : tpl.includes('silver') || tpl.includes('signet')
        ? '#D6D2C9'
        : tpl.includes('demon')
          ? '#8B2635'
          : '#A67C37';
    px(5, 4, 6, 8, col);
    px(6, 5, 4, 6, '#1E1B18');
    if (tpl.includes('crystal')) px(7, 3, 2, 3, '#4B86B4');
    if (tpl.includes('blood') || tpl.includes('demon')) px(7, 3, 2, 3, '#8B2635');
    return;
  }

  if (item.category === 'book') {
    px(3, 3, 10, 11, '#8B2635');
    px(4, 4, 8, 9, '#A67C37');
    px(5, 5, 6, 7, '#F4EFE6');
    return;
  }

  if (item.category === 'consumable') {
    if (tpl === 'monster_core') {
      px(5, 4, 6, 8, '#8B2635');
      px(6, 5, 4, 6, '#F2A649');
    } else if (tpl.includes('bread') || tpl.includes('stew')) {
      px(3, 6, 10, 6, '#A67C37');
      px(4, 5, 8, 4, '#C99E4C');
    } else {
      px(6, 3, 4, 3, '#C8BFA8');
      px(5, 6, 6, 7, '#8B2635');
    }
    return;
  }

  // Materials / Misc
  px(4, 5, 8, 7, '#7C7870');
  px(6, 6, 4, 4, '#A67C37');
}
