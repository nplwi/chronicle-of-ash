import type { EnchantmentKind, SaveSlotData } from '../types/saveSlot';

export type BodyArmorTier = 'none' | 'cloth' | 'leather' | 'iron';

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
  lifestealPct: number;
  hungerDrainMultiplier: number;
  isVampireDaylight: boolean;
  isVampireNight: boolean;
  weaponEnchantment: EnchantmentKind | null;
  hasShield: boolean;
  bodyArmorTier: BodyArmorTier;
}

export function computeDerivedStats(slot: SaveSlotData): DerivedStats {
  const { stats, skills, race } = slot.character;
  const { items, equipped } = slot.inventory;
  const hour = slot.worldState.hour;

  const itemById = new Map(items.map((item) => [item.id, item]));
  let weaponDamage = 0;
  let armorDefense = 0;
  let equippedWeight = 0;
  let weaponEnchantment: EnchantmentKind | null = null;
  let enchantLifesteal = 0;
  let enchantDmgBonus = 0;

  for (const [eqSlot, itemId] of Object.entries(equipped)) {
    if (!itemId) continue;
    const item = itemById.get(itemId);
    if (!item) continue;
    equippedWeight += item.weight;
    const durRatio =
      item.durability !== undefined && item.maxDurability
        ? Math.max(0.5, item.durability / item.maxDurability)
        : 1;
    weaponDamage += (item.attackDamage ?? 0) * durRatio;
    armorDefense += (item.defense ?? 0) * durRatio;

    if (eqSlot === 'mainHand' && item.enchantment) {
      weaponEnchantment = item.enchantment;
      if (item.enchantment === 'fire') enchantDmgBonus += 6;
      if (item.enchantment === 'frost') enchantDmgBonus += 4;
      if (item.enchantment === 'holy') enchantDmgBonus += 12;
      if (item.enchantment === 'lifesteal') enchantLifesteal += 12;
    } else if (item.enchantment) {
      armorDefense += 3;
    }
  }

  const bodyItem = equipped.body ? itemById.get(equipped.body) : undefined;
  const bodyArmorTier: BodyArmorTier = !bodyItem
    ? 'none'
    : bodyItem.templateId.includes('iron')
      ? 'iron'
      : bodyItem.templateId.includes('leather')
        ? 'leather'
        : 'cloth';
  const hasShield = Boolean(equipped.offHand && itemById.get(equipped.offHand));

  const swordLvl = skills.swordsmanship?.level ?? 0;
  const smithLvl = skills.blacksmithing?.level ?? 0;
  const evasionLvl = skills.evasion?.level ?? 0;
  const shieldLvl = skills.shield_mastery?.level ?? 0;
  const haggleLvl = skills.haggling?.level ?? 0;
  const stealthLvl = skills.stealth?.level ?? 0;

  const isVampireDaylight = race === 'vampire' && hour >= 6 && hour < 18;
  const isVampireNight = race === 'vampire' && (hour >= 18 || hour < 6);

  const weaponEfficiency = 1 + Math.floor(smithLvl / 10) * 0.1;
  let meleeDamage =
    3 +
    stats.str * 1.4 +
    weaponDamage * weaponEfficiency +
    swordLvl * 1.5 +
    enchantDmgBonus;
  let magicDamage = 6 + stats.int * 2.0;

  if (race === 'elf') magicDamage *= 1.15;
  if (race === 'minotaur') meleeDamage *= 1.15;
  if (isVampireNight) {
    meleeDamage *= 1.2;
    magicDamage *= 1.2;
  } else if (isVampireDaylight) {
    meleeDamage *= 0.85;
    magicDamage *= 0.85;
  }

  const critChancePct = Math.min(
    65,
    Math.round(
      (5 +
        stats.dex * 0.8 +
        stats.agi * 0.3 +
        swordLvl * 0.3 +
        (race === 'goblin' ? 8 : 0)) *
        10
    ) / 10
  );

  const racialArmor =
    race === 'golem' ? 14 : race === 'minotaur' ? 5 : 0;
  const defense = Math.round(
    stats.vit * 0.5 + armorDefense + shieldLvl * 0.5 + racialArmor
  );

  const dodgeChancePct = Math.min(
    55,
    Math.round((stats.agi * 0.5 + evasionLvl * 0.4) * 10) / 10
  );
  const shopDiscountPct = Math.min(
    35,
    Math.round((stats.cha * 0.8 + haggleLvl * 0.5) * 10) / 10
  );

  const strWeightThreshold = Math.round((8 + stats.str * 2.5) * 10) / 10;
  const isOverburdened = equippedWeight > strWeightThreshold;

  let moveSpeedMultiplier = isOverburdened ? 0.62 : 1;
  if (race === 'dwarf') moveSpeedMultiplier *= 0.88;
  if (isVampireNight) moveSpeedMultiplier *= 1.15;

  const swingSpeedMultiplier = isOverburdened ? 0.65 : 1;
  const aggroMultiplier = Math.max(
    0.35,
    (1 - stealthLvl * 0.006) * (race === 'goblin' ? 0.8 : 1)
  );

  const lifestealPct = (race === 'vampire' ? 15 : 0) + enchantLifesteal;
  const hungerDrainMultiplier =
    race === 'ogre' ? 2.5 : race === 'minotaur' ? 1.8 : 1;

  return {
    meleeDamage: Math.round(meleeDamage),
    magicDamage: Math.round(magicDamage),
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
    lifestealPct,
    hungerDrainMultiplier,
    isVampireDaylight,
    isVampireNight,
    weaponEnchantment,
    hasShield,
    bodyArmorTier,
  };
}
