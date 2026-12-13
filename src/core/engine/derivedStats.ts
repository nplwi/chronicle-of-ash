import type { SaveSlotData } from '../types/saveSlot';

export interface DerivedStats {
  meleeDamage: number;
  magicDamage: number;
  critChancePct: number;
  defense: number;
  dodgeChancePct: number;
  shopDiscountPct: number;
  equippedWeight: number;
  strWeightThreshold: number;
  isOverburdened: boolean;
  moveSpeedMultiplier: number;
  swingSpeedMultiplier: number;
  aggroMultiplier: number;
}

export function computeDerivedStats(slot: SaveSlotData): DerivedStats {
  const { stats, skills } = slot.character;
  const { items, equipped } = slot.inventory;

  const itemById = new Map(items.map((item) => [item.id, item]));
  let weaponDamage = 0;
  let armorDefense = 0;
  let equippedWeight = 0;

  for (const itemId of Object.values(equipped)) {
    if (!itemId) continue;
    const item = itemById.get(itemId);
    if (!item) continue;
    equippedWeight += item.weight;
    weaponDamage += item.attackDamage ?? 0;
    armorDefense += item.defense ?? 0;
  }

  const swordLvl = skills.swordsmanship?.level ?? 0;
  const smithLvl = skills.blacksmithing?.level ?? 0;
  const evasionLvl = skills.evasion?.level ?? 0;
  const shieldLvl = skills.shield_mastery?.level ?? 0;
  const haggleLvl = skills.haggling?.level ?? 0;
  const stealthLvl = skills.stealth?.level ?? 0;

  const weaponEfficiency = 1 + Math.floor(smithLvl / 10) * 0.1;
  const meleeDamage = Math.round(
    3 + stats.str * 1.4 + weaponDamage * weaponEfficiency + swordLvl * 1.5
  );
  const magicDamage = Math.round(6 + stats.int * 2.0);
  const critChancePct = Math.min(
    65,
    Math.round((5 + stats.dex * 0.8 + stats.agi * 0.3 + swordLvl * 0.3) * 10) / 10
  );
  const defense = Math.round(stats.vit * 0.5 + armorDefense + shieldLvl * 0.5);
  const dodgeChancePct = Math.min(
    55,
    Math.round((stats.agi * 0.5 + evasionLvl * 0.4) * 10) / 10
  );
  const shopDiscountPct = Math.min(
    35,
    Math.round((stats.cha * 0.8 + haggleLvl * 0.5) * 10) / 10
  );

  // Equipment Weight Penalty: anyone can equip heavy gear, but exceeding STR threshold slows movement & swings
  const strWeightThreshold = Math.round((8 + stats.str * 2.5) * 10) / 10;
  const isOverburdened = equippedWeight > strWeightThreshold;

  const moveSpeedMultiplier = isOverburdened ? 0.62 : 1;
  const swingSpeedMultiplier = isOverburdened ? 0.65 : 1;
  const aggroMultiplier = Math.max(0.45, 1 - stealthLvl * 0.006);

  return {
    meleeDamage,
    magicDamage,
    critChancePct,
    defense,
    dodgeChancePct,
    shopDiscountPct,
    equippedWeight,
    strWeightThreshold,
    isOverburdened,
    moveSpeedMultiplier,
    swingSpeedMultiplier,
    aggroMultiplier,
  };
}
