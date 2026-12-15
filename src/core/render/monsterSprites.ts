export interface MonsterSpriteParams {
  archetypeId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  name: string;
  level: number;
  radius: number;
  isBoss?: boolean;
  facingRight: boolean;
  isMoving: boolean;
  windupProgress: number; // 0..1
  attackKind: 'melee' | 'projectile' | 'slam';
  attackRange: number;
  hitFlash: boolean;
  timeMs: number;
  showOverlay?: boolean;
}

type MonsterPose = 'idle' | 'step' | 'attack';

const spriteCache = new Map<string, HTMLCanvasElement>();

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

function getWhiteSilhouette(
  key: string,
  source: HTMLCanvasElement
): HTMLCanvasElement {
  const fKey = `${key}:flash`;
  const existing = spriteCache.get(fKey);
  if (existing) return existing;
  const baked = bakeCanvas(source.width, source.height, (ctx) => {
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(0, 0, source.width, source.height);
  });
  spriteCache.set(fKey, baked);
  return baked;
}

function getBakedMonster(
  id: string,
  pose: MonsterPose
): { canvas: HTMLCanvasElement; anchorY: number } {
  const key = `${id}:${pose}`;
  const cached = spriteCache.get(key);

  const isBoss =
    id === 'archdemon_boss' ||
    id === 'crypt_warden' ||
    id === 'sanctum_overlord';
  const isLarge =
    id === 'crag_ogre' ||
    id === 'minotaur' ||
    id === 'stone_golem' ||
    id === 'wyvern';

  const size = isBoss ? 44 : isLarge ? 36 : 26;
  const anchorY = isBoss ? 36 : isLarge ? 30 : 21;

  if (cached) {
    return { canvas: cached, anchorY };
  }

  const canvas = bakeCanvas(size, size, (ctx) => {
    const cx = Math.floor(size / 2);
    const cy = anchorY - 4;
    const step = pose === 'step' ? 1 : 0;
    const atk = pose === 'attack';

    if (id === 'giant_rat') {
      // Curved segmented pink tail
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 12, cy - 1, 7, 3);
      ctx.fillRect(cx - 13, cy - 4, 4, 4);
      ctx.fillStyle = '#D98A8A';
      ctx.fillRect(cx - 11, cy, 5, 1);
      ctx.fillRect(cx - 12, cy - 3, 2, 2);

      // Plump shaded grey-brown body
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 7, cy - 5, 14, 10);
      ctx.fillRect(cx + 5, cy - 3, 5, 7); // snout outline
      ctx.fillStyle = '#6E5D4F';
      ctx.fillRect(cx - 6, cy - 4, 12, 8);
      ctx.fillStyle = '#948272';
      ctx.fillRect(cx - 5, cy - 4, 9, 4);
      ctx.fillStyle = '#B5A391';
      ctx.fillRect(cx - 3, cy - 3, 5, 2);

      // Head & twitching pink ear
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx + 1, cy - 7, 4, 4);
      ctx.fillStyle = '#E89B9B';
      ctx.fillRect(cx + 2, cy - 6, 2, 2);
      ctx.fillStyle = '#857363';
      ctx.fillRect(cx + 4, cy - 2, 5, 5);
      ctx.fillStyle = '#E89B9B';
      ctx.fillRect(cx + 8, cy, 2, 2); // pink nose
      ctx.fillStyle = '#D93848';
      ctx.fillRect(cx + 5, cy - 1, 2, 2); // red eye

      // Tiny clawed paws
      ctx.fillStyle = '#E89B9B';
      ctx.fillRect(cx - 4 + step, cy + 4, 3, 2);
      ctx.fillRect(cx + 2 - step, cy + 4, 3, 2);
      return;
    }

    if (id === 'ash_slime') {
      const squashW = pose === 'step' ? 2 : atk ? -2 : 0;
      const squashH = pose === 'step' ? -2 : atk ? 3 : 0;
      const w = 16 + squashW;
      const h = 13 + squashH;
      const sx = cx - Math.floor(w / 2);
      const sy = cy + 4 - h;

      // Crisp #241C18 outline
      ctx.fillStyle = '#241C18';
      ctx.fillRect(sx - 1, sy + 2, w + 2, h - 1);
      ctx.fillRect(sx + 2, sy, w - 4, h + 1);

      // Semi-translucent dark-to-light ash-teal/charcoal jelly
      ctx.fillStyle = '#524F4A';
      ctx.fillRect(sx, sy + 2, w, h - 2);
      ctx.fillRect(sx + 2, sy + 1, w - 4, h - 1);
      ctx.fillStyle = '#7A756E';
      ctx.fillRect(sx + 1, sy + 2, w - 3, h - 4);
      ctx.fillStyle = '#A6A096';
      ctx.fillRect(sx + 3, sy + 2, w - 7, 4);

      // Internal glowing ash embers
      ctx.fillStyle = '#E66B27';
      ctx.fillRect(cx - 2, sy + 6, 3, 3);
      ctx.fillStyle = '#F7D046';
      ctx.fillRect(cx - 1, sy + 7, 1, 1);

      // Specular pixel highlight + eyes
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(sx + 3, sy + 3, 2, 2);
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 3, sy + 5, 2, 2);
      ctx.fillRect(cx + 2, sy + 5, 2, 2);
      return;
    }

    if (id === 'dire_wolf') {
      const lunge = atk ? 2 : 0;
      // Bushy tail
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 12, cy - 6, 6, 5);
      ctx.fillStyle = '#595652';
      ctx.fillRect(cx - 11, cy - 5, 4, 3);

      // Quadruped body + silver fur ruff
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 8 + lunge, cy - 6, 15, 9);
      ctx.fillStyle = '#474440';
      ctx.fillRect(cx - 7 + lunge, cy - 5, 13, 7);
      ctx.fillStyle = '#75706B';
      ctx.fillRect(cx - 6 + lunge, cy - 5, 10, 4);
      ctx.fillStyle = '#A6A098';
      ctx.fillRect(cx + 1 + lunge, cy - 6, 5, 6); // silver ruff

      // Wolf head, pointed ears, snout & amber eye
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx + 4 + lunge, cy - 11, 8, 8);
      ctx.fillRect(cx + 9 + lunge, cy - 7, 4, 4);
      ctx.fillStyle = '#595652';
      ctx.fillRect(cx + 5 + lunge, cy - 9, 6, 5);
      ctx.fillStyle = '#8C867E';
      ctx.fillRect(cx + 6 + lunge, cy - 11, 2, 3); // ear
      ctx.fillStyle = '#F7BA4F';
      ctx.fillRect(cx + 8 + lunge, cy - 8, 2, 2); // amber eye
      if (atk) {
        ctx.fillStyle = '#FFFDF5';
        ctx.fillRect(cx + 10 + lunge, cy - 5, 2, 2); // fangs
      }

      // Legs
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 6 - step, cy + 2, 3, 5);
      ctx.fillRect(cx + 3 + step + lunge, cy + 2, 3, 5);
      ctx.fillStyle = '#6E6A63';
      ctx.fillRect(cx - 5 - step, cy + 2, 1, 4);
      ctx.fillRect(cx + 4 + step + lunge, cy + 2, 1, 4);
      return;
    }

    if (id === 'goblin_scout') {
      // Pointed ears
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 9, cy - 14, 4, 4);
      ctx.fillRect(cx + 5, cy - 14, 4, 4);
      ctx.fillStyle = '#6EA34E';
      ctx.fillRect(cx - 8, cy - 13, 3, 2);
      ctx.fillRect(cx + 5, cy - 13, 3, 2);

      // Chibi head
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 6, cy - 16, 12, 10);
      ctx.fillStyle = '#4D7535';
      ctx.fillRect(cx - 5, cy - 15, 10, 8);
      ctx.fillStyle = '#6EA34E';
      ctx.fillRect(cx - 5, cy - 15, 10, 6);
      ctx.fillStyle = '#F7D046';
      ctx.fillRect(cx - 3, cy - 12, 2, 2);
      ctx.fillRect(cx + 2, cy - 12, 2, 2);

      // Tattered leather vest
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 5, cy - 6, 10, 8);
      ctx.fillStyle = '#754C2E';
      ctx.fillRect(cx - 4, cy - 5, 8, 6);
      ctx.fillStyle = '#A6754E';
      ctx.fillRect(cx - 3, cy - 5, 6, 3);

      // Legs
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 4, cy + 2 - step, 3, 4);
      ctx.fillRect(cx + 1, cy + 2 + step, 3, 4);
      ctx.fillStyle = '#4D7535';
      ctx.fillRect(cx - 3, cy + 2 - step, 1, 3);
      ctx.fillRect(cx + 2, cy + 2 + step, 1, 3);

      // Notched pixel dagger
      const dy = atk ? -8 : -4;
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx + 5, cy + dy, 7, 3);
      ctx.fillStyle = '#C9C4BA';
      ctx.fillRect(cx + 6, cy + dy + 1, 5, 1);
      return;
    }

    if (id === 'forest_bandit') {
      // Hooded cloak & head
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 6, cy - 17, 12, 11);
      ctx.fillStyle = '#2D593A';
      ctx.fillRect(cx - 5, cy - 16, 10, 9);
      ctx.fillStyle = '#457D53';
      ctx.fillRect(cx - 4, cy - 16, 8, 4);
      // Shadowed face + eyes
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 3, cy - 12, 7, 4);
      ctx.fillStyle = '#F0C8A0';
      ctx.fillRect(cx - 2, cy - 11, 5, 2);
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 1, cy - 11, 1, 2);
      ctx.fillRect(cx + 2, cy - 11, 1, 2);

      // Leather tunic & crimson scarf
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 6, cy - 6, 12, 9);
      ctx.fillStyle = '#6E452B';
      ctx.fillRect(cx - 5, cy - 5, 10, 7);
      ctx.fillStyle = '#B53344';
      ctx.fillRect(cx - 4, cy - 6, 8, 2);

      // Boots
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 4, cy + 3 - step, 3, 4);
      ctx.fillRect(cx + 1, cy + 3 + step, 3, 4);

      // Glinting iron shortsword
      const sy = atk ? -10 : -5;
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx + 5, cy + sy, 8, 3);
      ctx.fillStyle = '#E6E2D8';
      ctx.fillRect(cx + 6, cy + sy + 1, 6, 1);
      return;
    }

    if (id === 'crag_ogre') {
      // Hulking 32x32 ochre/olive frame
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 11, cy - 22, 22, 24);
      ctx.fillStyle = '#627541';
      ctx.fillRect(cx - 10, cy - 15, 20, 16);
      ctx.fillStyle = '#869C5E';
      ctx.fillRect(cx - 9, cy - 14, 18, 10);

      // Leather shoulder strap
      ctx.fillStyle = '#5E3D25';
      ctx.fillRect(cx - 9, cy - 14, 5, 14);
      ctx.fillStyle = '#8C5E3C';
      ctx.fillRect(cx - 8, cy - 13, 3, 12);

      // Head & lower tusks
      ctx.fillStyle = '#627541';
      ctx.fillRect(cx - 6, cy - 21, 12, 8);
      ctx.fillStyle = '#869C5E';
      ctx.fillRect(cx - 5, cy - 20, 10, 5);
      ctx.fillStyle = '#D93848';
      ctx.fillRect(cx - 3, cy - 18, 2, 2);
      ctx.fillRect(cx + 2, cy - 18, 2, 2);
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(cx - 4, cy - 15, 2, 2);
      ctx.fillRect(cx + 3, cy - 15, 2, 2);

      // Legs
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 8, cy + 2 - step, 6, 5);
      ctx.fillRect(cx + 2, cy + 2 + step, 6, 5);
      ctx.fillStyle = '#5E3D25';
      ctx.fillRect(cx - 7, cy + 2 - step, 4, 4);
      ctx.fillRect(cx + 3, cy + 2 + step, 4, 4);

      // Spiked wooden greatclub
      const clubY = atk ? -22 : -14;
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx + 9, cy + clubY, 7, 16);
      ctx.fillStyle = '#754C2E';
      ctx.fillRect(cx + 10, cy + clubY + 1, 5, 14);
      ctx.fillStyle = '#D9D1C7';
      ctx.fillRect(cx + 15, cy + clubY + 2, 2, 2);
      ctx.fillRect(cx + 15, cy + clubY + 7, 2, 2);
      return;
    }

    if (id === 'minotaur') {
      // Curved ivory horns
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 12, cy - 26, 6, 6);
      ctx.fillRect(cx + 6, cy - 26, 6, 6);
      ctx.fillStyle = '#EFE6D5';
      ctx.fillRect(cx - 11, cy - 25, 4, 4);
      ctx.fillRect(cx + 7, cy - 25, 4, 4);

      // Muscular chestnut torso & bull head
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 10, cy - 22, 20, 24);
      ctx.fillStyle = '#54321E';
      ctx.fillRect(cx - 9, cy - 15, 18, 16);
      ctx.fillStyle = '#7A4C32';
      ctx.fillRect(cx - 8, cy - 14, 16, 10);
      // Bull head & brass nose ring
      ctx.fillStyle = '#54321E';
      ctx.fillRect(cx - 6, cy - 21, 12, 8);
      ctx.fillStyle = '#7A4C32';
      ctx.fillRect(cx - 5, cy - 20, 10, 5);
      ctx.fillStyle = '#F7BA4F';
      ctx.fillRect(cx - 1, cy - 14, 3, 2); // brass ring
      ctx.fillStyle = '#D93848';
      ctx.fillRect(cx - 3, cy - 18, 2, 2);
      ctx.fillRect(cx + 2, cy - 18, 2, 2);

      // Legs
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 7, cy + 2 - step, 5, 5);
      ctx.fillRect(cx + 2, cy + 2 + step, 5, 5);

      // Double-bladed greataxe
      const axY = atk ? -22 : -15;
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx + 10, cy + axY, 3, 18);
      ctx.fillRect(cx + 7, cy + axY, 9, 7);
      ctx.fillStyle = '#C9C4BA';
      ctx.fillRect(cx + 8, cy + axY + 1, 7, 5);
      return;
    }

    if (id === 'stone_golem') {
      // Mossy granite boulder body
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 12, cy - 22, 24, 24);
      ctx.fillStyle = '#4F4B46';
      ctx.fillRect(cx - 11, cy - 21, 22, 22);
      ctx.fillStyle = '#7A7470';
      ctx.fillRect(cx - 9, cy - 20, 18, 14);
      // Moss patches
      ctx.fillStyle = '#4B943D';
      ctx.fillRect(cx - 9, cy - 20, 6, 4);
      ctx.fillRect(cx + 4, cy - 14, 5, 4);
      // Glowing turquoise runic core & eyes
      ctx.fillStyle = '#4FD1C5';
      ctx.fillRect(cx - 3, cy - 12, 6, 6);
      ctx.fillRect(cx - 5, cy - 18, 3, 2);
      ctx.fillRect(cx + 2, cy - 18, 3, 2);
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(cx - 1, cy - 10, 2, 2);

      // Heavy stone fists
      const fistY = atk ? -8 : -4;
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 15, cy + fistY, 5, 8);
      ctx.fillRect(cx + 10, cy + fistY, 5, 8);
      ctx.fillStyle = '#7A7470';
      ctx.fillRect(cx - 14, cy + fistY + 1, 3, 6);
      ctx.fillRect(cx + 11, cy + fistY + 1, 3, 6);
      return;
    }

    if (id === 'wyvern') {
      const wingUp = pose === 'step' || atk;
      // Emerald/crimson wings
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 15, wingUp ? cy - 24 : cy - 14, 10, 10);
      ctx.fillRect(cx + 5, wingUp ? cy - 24 : cy - 14, 10, 10);
      ctx.fillStyle = '#3A7D54';
      ctx.fillRect(cx - 14, wingUp ? cy - 23 : cy - 13, 8, 8);
      ctx.fillRect(cx + 6, wingUp ? cy - 23 : cy - 13, 8, 8);

      // Scaled draconic body & barbed tail
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 11, cy - 7, 7, 4);
      ctx.fillRect(cx - 6, cy - 15, 13, 14);
      ctx.fillStyle = '#2D6142';
      ctx.fillRect(cx - 5, cy - 14, 11, 12);
      ctx.fillStyle = '#52A370';
      ctx.fillRect(cx - 4, cy - 13, 9, 6);

      // Horned head & glowing eye
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx + 4, cy - 20, 8, 8);
      ctx.fillStyle = '#3A7D54';
      ctx.fillRect(cx + 5, cy - 19, 6, 6);
      ctx.fillStyle = '#D9C27E';
      ctx.fillRect(cx + 4, cy - 22, 2, 3);
      ctx.fillStyle = '#F7BA4F';
      ctx.fillRect(cx + 8, cy - 17, 2, 2);
      return;
    }

    if (id === 'lesser_demon') {
      // Swept obsidian horns
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 8, cy - 21, 4, 5);
      ctx.fillRect(cx + 4, cy - 21, 4, 5);
      // Bat wings
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 12, cy - 14, 6, 8);
      ctx.fillRect(cx + 6, cy - 14, 6, 8);
      ctx.fillStyle = '#5C1620';
      ctx.fillRect(cx - 11, cy - 13, 4, 6);
      ctx.fillRect(cx + 7, cy - 13, 4, 6);

      // Crimson-violet fiend body
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 6, cy - 17, 12, 18);
      ctx.fillStyle = '#7A1F2D';
      ctx.fillRect(cx - 5, cy - 16, 10, 16);
      ctx.fillStyle = '#A62C3B';
      ctx.fillRect(cx - 4, cy - 15, 8, 9);
      ctx.fillStyle = '#F7D046';
      ctx.fillRect(cx - 3, cy - 13, 2, 2);
      ctx.fillRect(cx + 1, cy - 13, 2, 2);

      // Flickering ember fists
      ctx.fillStyle = '#E66B27';
      ctx.fillRect(cx - 8, cy - 5, 3, 4);
      ctx.fillRect(cx + 5, cy - 5, 3, 4);
      return;
    }

    // BOSSES: archdemon_boss, crypt_warden, sanctum_overlord (44x44)
    const isCrypt = id === 'crypt_warden';
    const isSanctum = id === 'sanctum_overlord';
    const plateDark = isCrypt ? '#3A3E47' : isSanctum ? '#3D141C' : '#2E1118';
    const plateMid = isCrypt ? '#5D6473' : isSanctum ? '#6E1D2A' : '#5C1620';
    const runeCol = isCrypt ? '#4FD1C5' : isSanctum ? '#F7BA4F' : '#E66B27';

    // Large wings for demons
    if (!isCrypt) {
      const wY = pose === 'step' || atk ? cy - 30 : cy - 24;
      ctx.fillStyle = '#241C18';
      ctx.fillRect(cx - 20, wY, 12, 15);
      ctx.fillRect(cx + 8, wY, 12, 15);
      ctx.fillStyle = '#471019';
      ctx.fillRect(cx - 19, wY + 1, 10, 13);
      ctx.fillRect(cx + 9, wY + 1, 10, 13);
      ctx.fillStyle = '#8B2635';
      ctx.fillRect(cx - 17, wY + 3, 7, 6);
      ctx.fillRect(cx + 10, wY + 3, 7, 6);
    }

    // Ornate boss armor torso
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 12, cy - 24, 24, 26);
    ctx.fillStyle = plateDark;
    ctx.fillRect(cx - 11, cy - 23, 22, 24);
    ctx.fillStyle = plateMid;
    ctx.fillRect(cx - 9, cy - 22, 18, 15);

    //Glowing chest rune
    ctx.fillStyle = runeCol;
    ctx.fillRect(cx - 3, cy - 15, 6, 6);
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(cx - 1, cy - 13, 2, 2);

    // Boss Head / Crown / Horns
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx - 7, cy - 32, 14, 10);
    ctx.fillStyle = isCrypt ? '#EFE6D5' : plateMid;
    ctx.fillRect(cx - 6, cy - 31, 12, 8);
    // Crown or Horns
    ctx.fillStyle = isCrypt ? '#D49B4B' : '#241C18';
    ctx.fillRect(cx - 10, cy - 36, 4, 6);
    ctx.fillRect(cx + 6, cy - 36, 4, 6);
    if (isCrypt) {
      ctx.fillRect(cx - 4, cy - 35, 8, 4);
    }
    // Glowing eyes
    ctx.fillStyle = runeCol;
    ctx.fillRect(cx - 4, cy - 28, 3, 2);
    ctx.fillRect(cx + 1, cy - 28, 3, 2);

    // Boss Greatblade / Greataxe
    const wOff = atk ? -34 : -24;
    ctx.fillStyle = '#241C18';
    ctx.fillRect(cx + 12, cy + wOff, 5, 22);
    ctx.fillStyle = '#D9D1C7';
    ctx.fillRect(cx + 13, cy + wOff + 1, 3, 18);
    ctx.fillStyle = runeCol;
    ctx.fillRect(cx + 14, cy + wOff + 4, 1, 12);
  });

  spriteCache.set(key, canvas);
  return { canvas, anchorY };
}

export function drawMonsterSprite(
  ctx: CanvasRenderingContext2D,
  p: MonsterSpriteParams
) {
  const gx = Math.round(p.x);
  const gy = Math.round(p.y);
  const r = p.radius;

  // Telegraph windup ring
  if (p.windupProgress > 0) {
    ctx.save();
    if (p.attackKind === 'slam') {
      ctx.strokeStyle = 'rgba(139, 38, 53, 0.9)';
      ctx.fillStyle = `rgba(139, 38, 53, ${0.15 + p.windupProgress * 0.25})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, p.attackRange, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(247, 186, 79, 0.95)';
      ctx.beginPath();
      ctx.arc(gx, gy, p.attackRange * p.windupProgress, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(247, 186, 79, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Oval ground drop-shadow
  ctx.fillStyle = 'rgba(24, 18, 14, 0.38)';
  ctx.beginPath();
  ctx.ellipse(gx, gy + 7, r, Math.max(3.5, r * 0.42), 0, 0, Math.PI * 2);
  ctx.fill();

  const walkBob = p.isMoving ? Math.abs(Math.sin(p.timeMs / 95 + gx)) * 2 : 0;
  const breath = Math.sin(p.timeMs / 320 + gx) * 0.7;
  const windupLift =
    p.windupProgress > 0 ? Math.sin(p.windupProgress * Math.PI) * 3 : 0;
  const cy = Math.round(gy - walkBob - breath - windupLift);

  const pose: MonsterPose =
    p.windupProgress > 0.35
      ? 'attack'
      : p.isMoving && Math.floor(p.timeMs / 170) % 2 === 1
        ? 'step'
        : 'idle';

  const { canvas, anchorY } = getBakedMonster(p.archetypeId, pose);
  const drawImg = p.hitFlash
    ? getWhiteSilhouette(`${p.archetypeId}:${pose}`, canvas)
    : canvas;

  ctx.save();
  ctx.translate(gx, cy);
  if (!p.facingRight) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(drawImg, -Math.floor(canvas.width / 2), -anchorY + 6);
  ctx.restore();

  if (p.showOverlay !== false) {
    const barW = Math.max(26, r * 2.2);
    const barX = gx - barW / 2;
    const barY = cy - anchorY - 2;
    ctx.fillStyle = '#241C18';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
    ctx.fillStyle = '#A62C3B';
    ctx.fillRect(barX, barY, Math.round((p.hp / p.maxHp) * barW), 3);

    ctx.fillStyle = p.isBoss ? '#F7BA4F' : '#F4EFE6';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Lv.${p.level} ${p.name}`, gx, barY - 3);
  }
}
