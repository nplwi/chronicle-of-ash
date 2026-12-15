export type SkillCategory = 'combat' | 'craft' | 'survival';
export type SkillKind = 'passive' | 'active';

export interface SkillDefinition {
  id: string;
  name: string;
  category: SkillCategory;
  kind: SkillKind;
  maxLevel: number;
  mpCost: number;
  staminaCost: number;
  cooldownSec: number;
  description: string;
  scalingText: string;
}

export const SKILL_CATALOG: SkillDefinition[] = [
  // Combat (6)
  {
    id: 'swordsmanship',
    name: 'Swordsmanship',
    category: 'combat',
    kind: 'passive',
    maxLevel: 100,
    mpCost: 0,
    staminaCost: 0,
    cooldownSec: 0,
    description: 'Disciplined bladework and edge alignment in close quarters.',
    scalingText: '+1.5 Melee Damage & +0.3% Crit per level',
  },
  {
    id: 'heavy_smash',
    name: 'Heavy Smash',
    category: 'combat',
    kind: 'active',
    maxLevel: 100,
    mpCost: 0,
    staminaCost: 18,
    cooldownSec: 3.5,
    description: 'Slam the ground in front of you, dealing heavy AoE damage and knockback.',
    scalingText: '160% + 4% per level Melee AoE Damage',
  },
  {
    id: 'evasion',
    name: 'Evasion',
    category: 'combat',
    kind: 'passive',
    maxLevel: 100,
    mpCost: 0,
    staminaCost: 0,
    cooldownSec: 0,
    description: 'Footwork and peripheral awareness to slip past incoming blows.',
    scalingText: '+0.4% Dodge Chance per level',
  },
  {
    id: 'fireball',
    name: 'Fireball',
    category: 'combat',
    kind: 'active',
    maxLevel: 100,
    mpCost: 12,
    staminaCost: 0,
    cooldownSec: 2.5,
    description: 'Hurl a condensed sphere of kiln-fire that explodes on impact.',
    scalingText: '14 + INT×2.2 + 2 per level Magic Damage',
  },
  {
    id: 'dark_necromancy',
    name: 'Dark Necromancy',
    category: 'combat',
    kind: 'active',
    maxLevel: 100,
    mpCost: 16,
    staminaCost: 0,
    cooldownSec: 4.5,
    description: 'Cast an ashen siphon bolt that damages foes and drains HP.',
    scalingText: '12 + INT×1.8 + 1.5/lvl Damage, heals 35% dealt',
  },
  {
    id: 'shield_mastery',
    name: 'Shield Mastery',
    category: 'combat',
    kind: 'passive',
    maxLevel: 100,
    mpCost: 0,
    staminaCost: 0,
    cooldownSec: 0,
    description: 'Angle armor and off-hand guards to blunt heavy strikes.',
    scalingText: '+0.5 Defense per level',
  },
  // Trade / Craft (3)
  {
    id: 'haggling',
    name: 'Haggling',
    category: 'craft',
    kind: 'passive',
    maxLevel: 100,
    mpCost: 0,
    staminaCost: 0,
    cooldownSec: 0,
    description: 'Read merchant ledgers and press for fairer coin at stalls.',
    scalingText: '+0.5% Shop Discount per level',
  },
  {
    id: 'blacksmithing',
    name: 'Blacksmithing',
    category: 'craft',
    kind: 'passive',
    maxLevel: 100,
    mpCost: 0,
    staminaCost: 0,
    cooldownSec: 0,
    description: 'Temper bog-iron and maintain sharp edges under hammer and tongs.',
    scalingText: '+10% Weapon Durability/Damage efficiency per 10 levels',
  },
  {
    id: 'alchemy',
    name: 'Alchemy',
    category: 'craft',
    kind: 'passive',
    maxLevel: 100,
    mpCost: 0,
    staminaCost: 0,
    cooldownSec: 0,
    description: 'Extract potent poultices from marsh-mint and monster glands.',
    scalingText: '+2% Healing from Bandages & Potions per level',
  },
  // Survival (3)
  {
    id: 'stealth',
    name: 'Stealth',
    category: 'survival',
    kind: 'passive',
    maxLevel: 100,
    mpCost: 0,
    staminaCost: 0,
    cooldownSec: 0,
    description: 'Keep low among ash-drifts to shrink monster aggro range.',
    scalingText: '-0.6% Monster Aggro Radius per level',
  },
  {
    id: 'iron_stomach',
    name: 'Iron Stomach',
    category: 'survival',
    kind: 'passive',
    maxLevel: 100,
    mpCost: 0,
    staminaCost: 0,
    cooldownSec: 0,
    description: 'Stretch rations further and endure stale crusts without ill effect.',
    scalingText: '+0.5% Satiety restored from food per level',
  },
  {
    id: 'endurance',
    name: 'Endurance',
    category: 'survival',
    kind: 'passive',
    maxLevel: 100,
    mpCost: 0,
    staminaCost: 0,
    cooldownSec: 0,
    description: 'Steady breathing during long marches and heavy swings.',
    scalingText: '+2 Max Stamina per level',
  },
  {
    id: 'whirlwind_cleave',
    name: 'Whirlwind Cleave',
    category: 'combat',
    kind: 'active',
    maxLevel: 100,
    mpCost: 0,
    staminaCost: 18,
    cooldownSec: 4.5,
    description:
      'Spin 360 degrees with your weapon, cleaving every nearby enemy in a wide ring.',
    scalingText: '135% + 3% Melee DMG/lvl in 64px radius',
  },
  {
    id: 'shadow_dash',
    name: 'Shadow Step',
    category: 'survival',
    kind: 'active',
    maxLevel: 100,
    mpCost: 6,
    staminaCost: 14,
    cooldownSec: 5,
    description:
      'Burst-dash forward through danger, granting brief evasion and a guaranteed next-hit crit.',
    scalingText: '+Dash distance & guaranteed Crit on next strike',
  },
  {
    id: 'frost_nova',
    name: 'Frost Nova',
    category: 'combat',
    kind: 'active',
    maxLevel: 100,
    mpCost: 16,
    staminaCost: 0,
    cooldownSec: 5.5,
    description:
      'Unleash a freezing radial burst that damages nearby foes and slows them.',
    scalingText: '14 + 1.8*INT Frost DMG & 3.5s Slow',
  },
  {
    id: 'sanctuary_mend',
    name: 'Sanctuary Mend',
    category: 'combat',
    kind: 'active',
    maxLevel: 100,
    mpCost: 14,
    staminaCost: 0,
    cooldownSec: 6.5,
    description:
      'Channel restorative light to mend wounds scaled by INT and VIT.',
    scalingText: 'Restores 20 + 1.2*INT + 0.8*VIT + 2*lvl HP',
  },
  {
    id: 'venom_volley',
    name: 'Venom Strike',
    category: 'combat',
    kind: 'active',
    maxLevel: 100,
    mpCost: 4,
    staminaCost: 12,
    cooldownSec: 4,
    description:
      'Fire a high-velocity piercing bolt laced with toxin that deals DEX-scaled damage.',
    scalingText: '12 + 2.0*DEX + 1.5*lvl DMG + Poison DoT',
  },
];

export const SKILL_BY_ID: Record<string, SkillDefinition> = Object.fromEntries(
  SKILL_CATALOG.map((s) => [s.id, s])
);
