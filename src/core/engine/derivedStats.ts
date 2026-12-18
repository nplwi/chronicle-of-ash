import { OBELISK_BY_ID } from '../data/obelisks';
import { getKingdomSovereignty, hasHomelandBlessing } from '../data/races';
import type { EnchantmentKind, SaveSlotData, StatKey } from '../types/saveSlot';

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
  effectiveMaxWeight: number;
  bonusHp: number;
  bonusMp: number;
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
  staminaRegenBonus: number;
  bonusMaxStamina: number;
  companionMpRegenMult: number;
  hasHomelandBlessing: boolean;
  homelandTitle: string | null;
  homelandDescription: string | null;
  fireLavaImmune: boolean;
  darkPowerMultiplier: number;
  petLightBonus: number;
  petAutoLoot: boolean;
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

  let gearMagicDmg = 0;
  let gearCritPct = 0;
  let gearSpeedPct = 0;
  let bonusHp = 0;
  let bonusMp = 0;
  let bonusMaxWeight = 0;
  const bonusStats: Record<StatKey, number> = {
    str: 0,
    agi: 0,
    vit: 0,
    int: 0,
    dex: 0,
    cha: 0,
  };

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
    gearMagicDmg += item.bonusMagicDmg ?? 0;
    gearCritPct += item.bonusCritPct ?? 0;
    gearSpeedPct += item.bonusSpeedPct ?? 0;
    bonusHp += item.bonusHp ?? 0;
    bonusMp += item.bonusMp ?? 0;
    bonusMaxWeight += item.bonusMaxWeight ?? 0;

    if (item.bonusStats) {
      for (const [k, v] of Object.entries(item.bonusStats)) {
        if (v) bonusStats[k as StatKey] += v;
      }
    }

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

  const effStr = stats.str + bonusStats.str;
  const effAgi = stats.agi + bonusStats.agi;
  const effVit = stats.vit + bonusStats.vit;
  const effInt = stats.int + bonusStats.int;
  const effDex = stats.dex + bonusStats.dex;
  const effCha = stats.cha + bonusStats.cha;

  const bodyItem = equipped.body ? itemById.get(equipped.body) : undefined;
  const bodyArmorTier: BodyArmorTier = !bodyItem
    ? 'none'
    : bodyItem.templateId.includes('iron') ||
        bodyItem.templateId.includes('chainmail') ||
        bodyItem.templateId.includes('abyssal')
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

  const locId = slot.worldState.currentLocationId;
  const homelandKingdom = getKingdomSovereignty(locId);
  const homelandBlessing = hasHomelandBlessing(race, locId);

  const isVampireDaylight =
    race === 'vampire' && hour >= 6 && hour < 18 && !homelandBlessing;
  const isVampireNight =
    race === 'vampire' && (hour >= 18 || hour < 6 || homelandBlessing);

  const buffs = slot.character.activeBuffs ?? [];
  const buffDmg = buffs.reduce((acc, b) => acc + (b.damageBonus ?? 0), 0);
  const buffDef = buffs.reduce((acc, b) => acc + (b.defenseBonus ?? 0), 0);
  const buffCrit = buffs.reduce((acc, b) => acc + (b.critPctBonus ?? 0), 0);
  const staminaRegenBonus =
    buffs.reduce((acc, b) => acc + (b.staminaRegenBonus ?? 0), 0) +
    (homelandBlessing && race === 'human' ? 3 : 0);
  const maxStaminaPct = buffs.reduce(
    (acc, b) => acc + (b.maxStaminaPct ?? 0),
    0
  );
  const bonusMaxStamina = Math.round(
    (slot.character.vitals.maxStamina * maxStaminaPct) / 100
  );

  const companions = slot.companions ?? [];
  const spouseRole = slot.character.spouseRole ?? null;
  const hasBramAura =
    spouseRole === 'shieldbearer' ||
    companions.some((c) => c.role === 'shieldbearer' && (c.bond ?? 10) >= 50);
  const hasLyraAura =
    spouseRole === 'archer' ||
    companions.some((c) => c.role === 'archer' && (c.bond ?? 10) >= 50);
  const hasSeraAura =
    spouseRole === 'mage' ||
    companions.some((c) => c.role === 'mage' && (c.bond ?? 10) >= 50);
  const hasThrainAura =
    spouseRole === 'berserker' ||
    companions.some((c) => c.role === 'berserker' && (c.bond ?? 10) >= 50);
  const activePetId = slot.character.activePetId ?? null;

  const weaponEfficiency = 1 + Math.floor(smithLvl / 10) * 0.1;
  let meleeDamage =
    3 +
    effStr * 1.4 +
    weaponDamage * weaponEfficiency +
    swordLvl * 1.5 +
    enchantDmgBonus +
    buffDmg;
  if (hasThrainAura) meleeDamage *= spouseRole === 'berserker' ? 1.3 : 1.15;
  let magicDamage = 6 + effInt * 2.0 + gearMagicDmg;
  if (activePetId === 'baby_drake') {
    meleeDamage *= 1.05;
    magicDamage *= 1.05;
  }

  if (race === 'elf') magicDamage *= 1.15;
  if (race === 'minotaur') meleeDamage *= 1.15;
  if (race === 'archdemon') {
    meleeDamage *= 1.25;
    magicDamage *= 1.2;
  }
  if (homelandBlessing) {
    if (race === 'elf') magicDamage *= 1.15;
    if (race === 'vampire' || race === 'skeleton') magicDamage *= 1.2;
    if (race === 'ogre' || race === 'goblin') meleeDamage *= 1.2;
    if (race === 'archdemon' || race === 'minotaur') {
      meleeDamage *= 1.25;
      magicDamage *= 1.25;
    }
  }
  if (isVampireNight) {
    meleeDamage *= 1.2;
    magicDamage *= 1.2;
  } else if (isVampireDaylight) {
    meleeDamage *= 0.85;
    magicDamage *= 0.85;
  }

  const obeliskCritBonus = (slot.character.awakenedObelisks ?? []).reduce(
    (sum, id) => {
      const ob = OBELISK_BY_ID[id];
      return ob && ob.bonusType === 'critPct' ? sum + ob.bonusValue : sum;
    },
    0
  );

  const critChancePct = Math.min(
    75,
    Math.round(
      (5 +
        effDex * 0.8 +
        effAgi * 0.3 +
        swordLvl * 0.3 +
        gearCritPct +
        buffCrit +
        obeliskCritBonus +
        (hasLyraAura ? (spouseRole === 'archer' ? 20 : 10) : 0) +
        (activePetId === 'shadow_cat' ? 5 : 0) +
        (race === 'goblin' ? 8 : 0)) *
        10
    ) / 10
  );

  const racialArmor =
    race === 'golem'
      ? 14
      : race === 'archdemon'
        ? 8
        : race === 'minotaur'
          ? 5
          : 0;
  let defense = Math.round(
    effVit * 0.5 + armorDefense + shieldLvl * 0.5 + racialArmor + buffDef
  );
  if (hasBramAura) {
    defense = Math.round(defense * (spouseRole === 'shieldbearer' ? 1.2 : 1.1));
  }
  if (homelandBlessing && (race === 'dwarf' || race === 'golem')) {
    defense = Math.round(defense * 1.15);
  }

  const dodgeChancePct = Math.min(
    60,
    Math.round((effAgi * 0.5 + evasionLvl * 0.4) * 10) / 10
  );
  const shopDiscountPct = Math.max(
    -20,
    Math.min(
      40,
      Math.round(
        (effCha * 0.8 + haggleLvl * 0.5 - (race === 'archdemon' && effCha < 20 ? 15 : 0)) *
          10
      ) / 10
    )
  );

  const strWeightThreshold = Math.round((8 + effStr * 2.5) * 10) / 10;
  const isOverburdened = equippedWeight > strWeightThreshold;

  let moveSpeedMultiplier =
    (isOverburdened ? 0.62 : 1) *
    (1 + gearSpeedPct / 100) *
    (hasLyraAura ? (spouseRole === 'archer' ? 1.2 : 1.1) : 1) *
    (activePetId === 'shadow_cat' ? 1.08 : 1);
  if (race === 'dwarf') moveSpeedMultiplier *= 0.88;
  if (isVampireNight) moveSpeedMultiplier *= 1.15;

  const swingSpeedMultiplier = isOverburdened ? 0.65 : 1;
  const aggroMultiplier = Math.max(
    0.35,
    (1 - stealthLvl * 0.006) * (race === 'goblin' ? 0.8 : 1)
  );

  const lifestealPct =
    (race === 'vampire' ? 15 : 0) +
    enchantLifesteal +
    (homelandBlessing && (race === 'vampire' || race === 'skeleton') ? 20 : 0);
  const fireLavaImmune =
    race === 'archdemon' || (homelandBlessing && race === 'minotaur');
  const darkPowerMultiplier =
    homelandBlessing && (race === 'vampire' || race === 'skeleton') ? 1.2 : 1;
  const companionMpRegenMult =
    (hasSeraAura ? (spouseRole === 'mage' ? 1.3 : 1.15) : 1) *
    (homelandBlessing && race === 'elf' ? 1.25 : 1) *
    (activePetId === 'moon_owl' ? 1.08 : 1);
  const hungerDrainMultiplier =
    race === 'ogre'
      ? 2.5
      : race === 'archdemon'
        ? 2.0
        : race === 'minotaur'
          ? 1.8
          : 1;

  return {
    meleeDamage: Math.round(meleeDamage),
    magicDamage: Math.round(magicDamage),
    critChancePct,
    defense,
    dodgeChancePct,
    shopDiscountPct,
    equippedWeight,
    strWeightThreshold,
    effectiveMaxWeight: slot.inventory.maxWeight + bonusMaxWeight,
    bonusHp,
    bonusMp,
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
    staminaRegenBonus,
    bonusMaxStamina,
    companionMpRegenMult,
    hasHomelandBlessing: homelandBlessing,
    homelandTitle: homelandBlessing ? (homelandKingdom?.boonTitle ?? null) : null,
    homelandDescription: homelandBlessing
      ? (homelandKingdom?.boonDescription ?? null)
      : null,
    fireLavaImmune,
    darkPowerMultiplier,
    petLightBonus: activePetId === 'moon_owl' ? 36 : 0,
    petAutoLoot: activePetId === 'emerald_slime',
  };
}
