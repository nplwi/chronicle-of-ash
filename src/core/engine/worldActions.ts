import { sfxEngine } from '../audio/sfxEngine';
import type { ItemTemplate } from '../data/items';
import type { LocationAction } from '../data/locations';
import { PET_CATALOG } from '../data/pets';
import { hasHomelandBlessing } from '../data/races';
import { SKILL_BY_ID } from '../data/skills';
import { MEAL_BUFF_MAP } from './cookingEngine';
import { processDailySandboxTick } from './sandboxEngine';
import type {
  ChronicleCategory,
  ChronicleEntry,
  EquipmentSlot,
  InventoryItem,
  LaborKind,
  RaceId,
  SaveSlotData,
  StatKey,
  WeatherType,
} from '../types/saveSlot';

const WEATHER_CYCLE: WeatherType[] = [
  'clear',
  'overcast',
  'fog',
  'rain',
  'ashfall',
];

function nextWeather(day: number, current: WeatherType): WeatherType {
  const index = (day + WEATHER_CYCLE.indexOf(current)) % WEATHER_CYCLE.length;
  return WEATHER_CYCLE[index] ?? 'overcast';
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

const COMPACT_SUFFIXES: [number, string][] = [
  [1e33, 'Dc'],
  [1e30, 'No'],
  [1e27, 'Oc'],
  [1e24, 'Sp'],
  [1e21, 'Sx'],
  [1e18, 'Qn'],
  [1e15, 'Qd'],
  [1e12, 'T'],
  [1e9, 'B'],
  [1e6, 'M'],
  [1e3, 'K'],
];

export function formatCompactNumber(
  amount: number,
  compactThreshold = 10_000
): string {
  if (!Number.isFinite(amount)) return '0';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs < compactThreshold) {
    return `${sign}${Math.round(abs).toLocaleString()}`;
  }
  for (const [div, suffix] of COMPACT_SUFFIXES) {
    if (abs >= div) {
      const scaled = (abs / div).toFixed(2).replace(/\.?0+$/, '');
      return `${sign}${scaled}${suffix}`;
    }
  }
  return `${sign}${Math.round(abs).toLocaleString()}`;
}

export function formatGold(amount: number): string {
  if (!Number.isFinite(amount)) return '0g';
  const abs = Math.abs(amount);
  if (abs >= 1e3) {
    return `${formatCompactNumber(amount, 10_000)}${abs >= 10_000 ? ' g' : 'g'}`;
  }
  return `${Math.round(amount).toLocaleString()}g`;
}

export function xpToNextLevel(level: number): number {
  return level * 100;
}

export function isStarvationImmune(race: RaceId): boolean {
  return race === 'skeleton' || race === 'golem';
}

export function getInventoryWeight(items: InventoryItem[]): number {
  return items.reduce((sum, item) => sum + item.weight * item.quantity, 0);
}

const LABOR_TITLES: Record<LaborKind, { threshold: number; title: string }> = {
  sweep: { threshold: 3, title: 'Street Sweeper' },
  haul: { threshold: 3, title: 'Pack Mule' },
  mine: { threshold: 3, title: 'Quarry Hand' },
  forage: { threshold: 3, title: 'Forager' },
};

export interface WorldOutcomeInput {
  hoursCost?: number;
  staminaDelta?: number;
  mpDelta?: number;
  hungerDelta?: number;
  hpDelta?: number;
  goldDelta?: number;
  xpDelta?: number;
  renownDelta?: number;
  laborKind?: LaborKind;
  trainStats?: StatKey[];
  skillGrant?: { id: string; name: string; xp: number };
  category: ChronicleCategory;
  chronicleText: string;
  addItem?: Omit<InventoryItem, 'id'>;
}

function advanceClock(
  day: number,
  hour: number,
  weather: WeatherType,
  hoursCost: number
): { day: number; hour: number; weather: WeatherType } {
  const totalHours = hour + hoursCost;
  const daysPassed = Math.floor(totalHours / 24);
  const nextDay = day + daysPassed;
  const nextHour = totalHours % 24;
  const nextW = daysPassed > 0 ? nextWeather(nextDay, weather) : weather;
  return { day: nextDay, hour: nextHour, weather: nextW };
}

export function mergeInventoryItem(
  items: InventoryItem[],
  addition: Omit<InventoryItem, 'id'>,
  slotId: number
): InventoryItem[] {
  const existingIndex = items.findIndex(
    (item) => item.templateId === addition.templateId && !item.equipSlot
  );
  if (existingIndex >= 0) {
    return items.map((item, idx) =>
      idx === existingIndex
        ? { ...item, quantity: item.quantity + addition.quantity }
        : item
    );
  }
  const newItem: InventoryItem = {
    ...addition,
    id: `item-${addition.templateId}-${slotId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
  };
  return [...items, newItem];
}

export function applyWorldOutcome(
  slot: SaveSlotData,
  input: WorldOutcomeInput
): SaveSlotData {
  const hoursCost = input.hoursCost ?? 0;
  const clock = advanceClock(
    slot.worldState.day,
    slot.worldState.hour,
    slot.worldState.weather,
    hoursCost
  );

  const homelandActive = hasHomelandBlessing(
    slot.character.race,
    slot.worldState.currentLocationId
  );
  const rawXpDelta = input.xpDelta ?? 0;
  const buffXpMult = (slot.character.activeBuffs ?? []).reduce(
    (m, b) => m * (b.xpMult ?? 1),
    1
  );
  const baseXp =
    rawXpDelta > 0 && homelandActive && slot.character.race === 'human'
      ? Math.ceil(rawXpDelta * 1.15)
      : rawXpDelta;
  const effectiveXpDelta =
    baseXp > 0 ? Math.ceil(baseXp * buffXpMult) : baseXp;
  const rawGoldDelta = input.goldDelta ?? 0;
  const effectiveGoldDelta =
    rawGoldDelta > 0 &&
    homelandActive &&
    (slot.character.race === 'ogre' || slot.character.race === 'goblin')
      ? Math.ceil(rawGoldDelta * 1.15)
      : rawGoldDelta;

  let level = slot.character.level;
  let xp = slot.character.xp + effectiveXpDelta;
  let statPoints = slot.character.statPoints;
  let skillPoints = slot.character.skillPoints;
  let maxHp = slot.character.vitals.maxHp;
  let maxMp = slot.character.vitals.maxMp;
  let hp = clamp(slot.character.vitals.hp + (input.hpDelta ?? 0), 0, maxHp);
  let mp = clamp(slot.character.vitals.mp + (input.mpDelta ?? 0), 0, maxMp);
  let stamina = clamp(
    slot.character.vitals.stamina + (input.staminaDelta ?? 0),
    0,
    slot.character.vitals.maxStamina
  );
  const rawHungerDelta = input.hungerDelta ?? 0;
  const hungerMultiplier =
    rawHungerDelta < 0
      ? slot.character.race === 'ogre'
        ? 2.5
        : slot.character.race === 'minotaur'
          ? 1.8
          : 1
      : 1;
  const hunger = isStarvationImmune(slot.character.race)
    ? 100
    : clamp(
        slot.character.vitals.hunger + Math.round(rawHungerDelta * hungerMultiplier),
        0,
        100
      );

  const extraChronicles: ChronicleEntry[] = [];

  if (
    slot.character.race === 'vampire' &&
    hoursCost > 0 &&
    clock.hour >= 6 &&
    clock.hour < 18
  ) {
    hp = Math.max(1, hp - 3 * hoursCost);
    extraChronicles.push({
      id: `chronicle-${slot.slotId}-vamp-sun-${Date.now()}`,
      day: clock.day,
      hour: clock.hour,
      locationId: slot.worldState.currentLocationId,
      category: 'milestone',
      text: `Daylight seared ${slot.character.name}'s vampiric flesh (-${3 * hoursCost} HP).`,
    });
  }

  if (
    hunger === 0 &&
    hoursCost > 0 &&
    !isStarvationImmune(slot.character.race)
  ) {
    hp = Math.max(1, hp - 5);
    extraChronicles.push({
      id: `chronicle-${slot.slotId}-starve-${Date.now()}`,
      day: clock.day,
      hour: clock.hour,
      locationId: slot.worldState.currentLocationId,
      category: 'milestone',
      text: `${slot.character.name} is starving (0% Satiety) and lost 5 HP from exhaustion.`,
    });
  }

  let nextItems = slot.inventory.items;
  let finalChronicleText = input.chronicleText;
  if (input.addItem) {
    const currentWeight = getInventoryWeight(slot.inventory.items);
    const addedWeight = input.addItem.weight * input.addItem.quantity;
    if (currentWeight + addedWeight > slot.inventory.maxWeight) {
      finalChronicleText = `Pack is too heavy (${currentWeight.toFixed(1)}/${slot.inventory.maxWeight.toFixed(1)} st) to carry ${input.addItem.name}.`;
    } else {
      nextItems = mergeInventoryItem(
        slot.inventory.items,
        input.addItem,
        slot.slotId
      );
    }
  }

  const nextStats = { ...slot.character.stats };
  if (input.trainStats && input.trainStats.length > 0) {
    const statToTrain =
      input.trainStats[
        (clock.hour + slot.chronicles.length) % input.trainStats.length
      ];
    if (statToTrain && (slot.chronicles.length + 1) % 3 === 0) {
      nextStats[statToTrain] += 1;
      extraChronicles.push({
        id: `chronicle-${slot.slotId}-stat-${Date.now()}`,
        day: clock.day,
        hour: clock.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'milestone',
        text: `Hard labor honed ${statToTrain.toUpperCase()} to ${nextStats[statToTrain]}.`,
      });
    }
  }

  const nextSkills = { ...slot.character.skills };
  if (input.skillGrant) {
    const existing = nextSkills[input.skillGrant.id] ?? {
      id: input.skillGrant.id,
      name: input.skillGrant.name,
      level: 1,
      xp: 0,
    };
    let sXp = existing.xp + input.skillGrant.xp;
    let sLvl = existing.level;
    while (sXp >= sLvl * 25 && sLvl < 100) {
      sXp -= sLvl * 25;
      sLvl += 1;
    }
    nextSkills[input.skillGrant.id] = {
      ...existing,
      level: sLvl,
      xp: sXp,
    };
  }

  const nextLaborCounts = { ...(slot.character.laborCounts ?? {}) };
  let nextTitles = [...slot.character.titles];
  let nextActiveTitle = slot.character.activeTitle;

  if (input.laborKind) {
    const updatedCount = (nextLaborCounts[input.laborKind] ?? 0) + 1;
    nextLaborCounts[input.laborKind] = updatedCount;
    const rule = LABOR_TITLES[input.laborKind];
    if (updatedCount >= rule.threshold && !nextTitles.includes(rule.title)) {
      nextTitles = [...nextTitles, rule.title];
      if (!nextActiveTitle) {
        nextActiveTitle = rule.title;
      }
      extraChronicles.push({
        id: `chronicle-${slot.slotId}-title-${rule.title}-${Date.now()}`,
        day: clock.day,
        hour: clock.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'milestone',
        text: `Earned the title "${rule.title}" through persistent toil.`,
      });
    }
  }

  while (xp >= xpToNextLevel(level)) {
    xp -= xpToNextLevel(level);
    level += 1;
    statPoints += 2;
    skillPoints += 1;
    maxHp += 10;
    maxMp += 5;
    hp = maxHp;
    mp = maxMp;
    stamina = slot.character.vitals.maxStamina;
    extraChronicles.push({
      id: `chronicle-${slot.slotId}-lvl-${level}-${Date.now()}`,
      day: clock.day,
      hour: clock.hour,
      locationId: slot.worldState.currentLocationId,
      category: 'milestone',
      text: `${slot.character.name} reached Level ${level}, gaining 2 Stat Points and 1 Skill Point.`,
    });
  }

  const mainEntry: ChronicleEntry = {
    id: `chronicle-${slot.slotId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    day: clock.day,
    hour: clock.hour,
    locationId: slot.worldState.currentLocationId,
    category: input.category,
    text: finalChronicleText,
  };

  if (level > slot.character.level) {
    sfxEngine.playLevelUp();
  }

  const nextSlot: SaveSlotData = {
    ...slot,
    updatedAt: new Date().toISOString(),
    worldState: {
      ...slot.worldState,
      day: clock.day,
      hour: clock.hour,
      weather: clock.weather,
    },
    character: {
      ...slot.character,
      level,
      xp,
      statPoints,
      skillPoints,
      stats: nextStats,
      skills: nextSkills,
      titles: nextTitles,
      activeTitle: nextActiveTitle,
      laborCounts: nextLaborCounts,
      activeBuffs:
        hoursCost > 0
          ? (slot.character.activeBuffs ?? [])
              .map((b) => ({
                ...b,
                remainingHours: b.remainingHours - hoursCost,
              }))
              .filter((b) => b.remainingHours > 0)
          : slot.character.activeBuffs,
      vitals: {
        ...slot.character.vitals,
        hp,
        maxHp,
        mp,
        maxMp,
        stamina,
        hunger,
      },
      reputation: {
        ...slot.character.reputation,
        renown: slot.character.reputation.renown + (input.renownDelta ?? 0),
      },
    },
    inventory: {
      ...slot.inventory,
      gold: Math.max(0, slot.inventory.gold + effectiveGoldDelta),
      items: nextItems,
    },
    chronicles: [...extraChronicles, mainEntry, ...slot.chronicles].slice(
      0,
      100
    ),
  };

  return processDailySandboxTick(nextSlot);
}

export function allocateStatPoint(
  slot: SaveSlotData,
  statKey: StatKey
): SaveSlotData {
  if (slot.character.statPoints <= 0) return slot;

  const nextStats = {
    ...slot.character.stats,
    [statKey]: slot.character.stats[statKey] + 1,
  };
  const bonusHp = statKey === 'vit' ? 8 : 0;
  const bonusMp = statKey === 'int' ? 6 : 0;
  const bonusSta = statKey === 'agi' || statKey === 'dex' ? 4 : 0;
  const bonusWeight = statKey === 'str' ? 2 : 0;

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      statPoints: slot.character.statPoints - 1,
      stats: nextStats,
      vitals: {
        ...slot.character.vitals,
        maxHp: slot.character.vitals.maxHp + bonusHp,
        hp: slot.character.vitals.hp + bonusHp,
        maxMp: slot.character.vitals.maxMp + bonusMp,
        mp: slot.character.vitals.mp + bonusMp,
        maxStamina: slot.character.vitals.maxStamina + bonusSta,
        stamina: slot.character.vitals.stamina + bonusSta,
      },
    },
    inventory: {
      ...slot.inventory,
      maxWeight: slot.inventory.maxWeight + bonusWeight,
    },
  };
}

export function upgradeSkillPoint(
  slot: SaveSlotData,
  skillId: string
): SaveSlotData {
  const existing = slot.character.skills[skillId];
  const def = SKILL_BY_ID[skillId];
  if (!existing || !def || slot.character.skillPoints <= 0) return slot;
  if (existing.level >= def.maxLevel) return slot;

  const nextLevel = existing.level + 1;
  const bonusSta = skillId === 'endurance' ? 2 : 0;

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      skillPoints: slot.character.skillPoints - 1,
      skills: {
        ...slot.character.skills,
        [skillId]: {
          ...existing,
          level: nextLevel,
        },
      },
      vitals: {
        ...slot.character.vitals,
        maxStamina: slot.character.vitals.maxStamina + bonusSta,
        stamina: slot.character.vitals.stamina + bonusSta,
      },
    },
  };
}

export function resolveSkillAndItemHotbars(character: {
  hotbar?: (string | null)[];
  skillHotbar?: (string | null)[];
}): { itemHotbar: (string | null)[]; skillHotbar: (string | null)[] } {
  const rawItem = Array.isArray(character?.hotbar)
    ? character.hotbar
    : [null, null, 'item:stale_bread', 'item:linen_bandage'];
  const rawSkill = Array.isArray(character?.skillHotbar)
    ? character.skillHotbar
    : [null, null, null];

  const skillHotbar: (string | null)[] = [0, 1, 2].map((i) => {
    const val = rawSkill[i];
    if (typeof val !== 'string' || !val.trim()) return null;
    return val.startsWith('skill:') ? val.slice(6) : val;
  });

  const itemHotbar: (string | null)[] = [0, 1, 2, 3].map((idx) => {
    const val = rawItem[idx];
    if (typeof val !== 'string' || !val.trim()) return null;
    if (val.startsWith('skill:')) {
      const sid = val.slice(6);
      if (sid && !skillHotbar.includes(sid)) {
        const emptyIdx = skillHotbar.findIndex((s) => s === null);
        if (emptyIdx >= 0) skillHotbar[emptyIdx] = sid;
      }
      return null;
    }
    return val.startsWith('item:') ? val : null;
  });
  return { itemHotbar, skillHotbar };
}

export function grantSkill(
  slot: SaveSlotData,
  skillId: string,
  sourceText?: string
): SaveSlotData {
  const def = SKILL_BY_ID[skillId];
  if (!def) return slot;

  const alreadyKnown = Boolean(slot.character.skills[skillId]);
  if (alreadyKnown) return slot;

  const { itemHotbar, skillHotbar } = resolveSkillAndItemHotbars(
    slot.character
  );
  if (def.kind === 'active' && !skillHotbar.includes(def.id)) {
    const emptyIdx = skillHotbar.findIndex((s) => s === null);
    if (emptyIdx >= 0) skillHotbar[emptyIdx] = def.id;
  }

  const entry: ChronicleEntry = {
    id: `chronicle-${slot.slotId}-learn-${skillId}-${Date.now()}`,
    day: slot.worldState.day,
    hour: slot.worldState.hour,
    locationId: slot.worldState.currentLocationId,
    category: 'milestone',
    text: sourceText ?? `Learned the skill [${def.name}].`,
  };

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      hotbar: itemHotbar,
      skillHotbar,
      skills: {
        ...slot.character.skills,
        [skillId]: {
          id: def.id,
          name: def.name,
          level: 1,
          xp: 0,
        },
      },
    },
    chronicles: [entry, ...slot.chronicles].slice(0, 100),
  };
}

export function setActiveTitle(
  slot: SaveSlotData,
  title: string | null
): SaveSlotData {
  if (title !== null && !slot.character.titles.includes(title)) return slot;
  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      activeTitle: title,
    },
  };
}

export function equipInventoryItem(
  slot: SaveSlotData,
  itemId: string
): SaveSlotData {
  const item = slot.inventory.items.find((i) => i.id === itemId);
  if (!item || !item.equipSlot) return slot;

  // Ogres cannot wear standard human armor
  if (
    slot.character.race === 'ogre' &&
    item.equipSlot === 'body' &&
    item.category === 'armor'
  ) {
    return {
      ...slot,
      chronicles: [
        {
          id: `chronicle-${slot.slotId}-ogre-armor-${Date.now()}`,
          day: slot.worldState.day,
          hour: slot.worldState.hour,
          locationId: slot.worldState.currentLocationId,
          category: 'milestone' as const,
          text: `${item.name} is too small for an Ogre's frame!`,
        },
        ...slot.chronicles,
      ].slice(0, 100),
    };
  }

  const nextEquipped = {
    ...slot.inventory.equipped,
    [item.equipSlot]: item.id,
  };

  // Non-Ogres unequip offHand when equipping a 2H weapon
  if (
    item.equipSlot === 'mainHand' &&
    item.isTwoHanded &&
    slot.character.race !== 'ogre'
  ) {
    nextEquipped.offHand = null;
  }

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      equipped: nextEquipped,
    },
  };
}

export function unequipSlot(
  slot: SaveSlotData,
  equipSlot: EquipmentSlot
): SaveSlotData {
  if (!slot.inventory.equipped[equipSlot]) return slot;
  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      equipped: {
        ...slot.inventory.equipped,
        [equipSlot]: null,
      },
    },
  };
}

export function useInventoryItem(
  slot: SaveSlotData,
  itemId: string
): SaveSlotData {
  const item = slot.inventory.items.find((i) => i.id === itemId);
  if (!item) return slot;

  // Royal Pardon Scroll: clears all Wanted / Outlaw status across all kingdoms
  if (item.templateId === 'royal_pardon_scroll') {
    const nextItems = slot.inventory.items
      .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
      .filter((i) => i.quantity > 0);
    const remainingIds = new Set(nextItems.map((i) => i.id));
    const hotbar = (slot.character.hotbar ?? [null, null, null, null]).map((id) =>
      id && !remainingIds.has(id) ? null : id
    );
    return {
      ...slot,
      updatedAt: new Date().toISOString(),
      character: {
        ...slot.character,
        hotbar,
        reputation: {
          ...slot.character.reputation,
          infamy: 0,
          wantedHeat: 0,
          outlawStatus: false,
        },
      },
      inventory: {
        ...slot.inventory,
        items: nextItems,
      },
      chronicles: [
        {
          id: `chronicle-${slot.slotId}-pardon-${Date.now()}`,
          day: slot.worldState.day,
          hour: slot.worldState.hour,
          locationId: slot.worldState.currentLocationId,
          category: 'milestone' as const,
          text: 'Unsealed a Royal Pardon Scroll — all Wanted Heat, Infamy, and Outlaw bounties across every kingdom were expunged!',
        },
        ...slot.chronicles,
      ].slice(0, 100),
    };
  }

  // Pet Egg / Bait Hatching
  const petDef = PET_CATALOG.find((p) => p.eggItemId === item.templateId);
  if (petDef) {
    const nextItems = slot.inventory.items
      .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
      .filter((i) => i.quantity > 0);
    const remainingIds = new Set(nextItems.map((i) => i.id));
    const hotbar = (slot.character.hotbar ?? [null, null, null, null]).map((id) =>
      id && !remainingIds.has(id) ? null : id
    );
    const prevUnlocked = slot.character.unlockedPets ?? [];
    const unlockedPets = prevUnlocked.includes(petDef.id)
      ? prevUnlocked
      : [...prevUnlocked, petDef.id];
    sfxEngine.playLevelUp();
    return {
      ...slot,
      updatedAt: new Date().toISOString(),
      character: {
        ...slot.character,
        hotbar,
        unlockedPets,
        activePetId: petDef.id,
      },
      inventory: { ...slot.inventory, items: nextItems },
      chronicles: [
        {
          id: `chronicle-${slot.slotId}-pet-${petDef.id}-${Date.now()}`,
          day: slot.worldState.day,
          hour: slot.worldState.hour,
          locationId: slot.worldState.currentLocationId,
          category: 'milestone' as const,
          text: `Bonded with familiar [${petDef.name}]! (${petDef.bonusSummary})`,
        },
        ...slot.chronicles,
      ].slice(0, 100),
    };
  }

  // Skill Book reading
  if (item.category === 'book' && item.teachesSkillId) {
    const def = SKILL_BY_ID[item.teachesSkillId];
    if (!def) return slot;
    if (slot.character.skills[item.teachesSkillId]) {
      const entry: ChronicleEntry = {
        id: `chronicle-${slot.slotId}-book-known-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'milestone',
        text: `Already mastered the basics of [${def.name}].`,
      };
      return {
        ...slot,
        chronicles: [entry, ...slot.chronicles].slice(0, 100),
      };
    }

    const baseHours = item.studyHours ?? 4;
    const studyHours = Math.max(
      1,
      baseHours - Math.floor(slot.character.stats.int / 5)
    );
    const clock = advanceClock(
      slot.worldState.day,
      slot.worldState.hour,
      slot.worldState.weather,
      studyHours
    );

    const nextItems = slot.inventory.items
      .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
      .filter((i) => i.quantity > 0);

    const learned = grantSkill(
      {
        ...slot,
        worldState: {
          ...slot.worldState,
          day: clock.day,
          hour: clock.hour,
          weather: clock.weather,
        },
        inventory: {
          ...slot.inventory,
          items: nextItems,
        },
      },
      item.teachesSkillId,
      `Studied "${item.name}" for ${studyHours}h and learned [${def.name}].`
    );
    return learned;
  }

  if (item.category !== 'consumable') return slot;

  // Golems restore HP using Monster Cores / Mana Elixirs instead of mortal food
  if (
    slot.character.race === 'golem' &&
    item.restoreHunger &&
    !item.restoreHp &&
    item.templateId !== 'monster_core'
  ) {
    return {
      ...slot,
      chronicles: [
        {
          id: `chronicle-${slot.slotId}-golem-food-${Date.now()}`,
          day: slot.worldState.day,
          hour: slot.worldState.hour,
          locationId: slot.worldState.currentLocationId,
          category: 'milestone' as const,
          text: `Golems cannot digest mortal food—use Monster Cores to mend your stone frame.`,
        },
        ...slot.chronicles,
      ].slice(0, 100),
    };
  }

  const alchemyLvl = slot.character.skills.alchemy?.level ?? 0;
  const stomachLvl = slot.character.skills.iron_stomach?.level ?? 0;
  const hpBonus = Math.round((item.restoreHp ?? 0) * (1 + alchemyLvl * 0.02));
  const mpBonus = item.restoreMp ?? 0;
  const staBonus = item.restoreStamina ?? 0;
  const hungerBonus = Math.round(
    (item.restoreHunger ?? 0) * (1 + stomachLvl * 0.005)
  );

  const nextItems = slot.inventory.items
    .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  const hp = clamp(
    slot.character.vitals.hp + hpBonus,
    0,
    slot.character.vitals.maxHp
  );
  const mp = clamp(
    slot.character.vitals.mp + mpBonus,
    0,
    slot.character.vitals.maxMp
  );
  const stamina = clamp(
    slot.character.vitals.stamina + staBonus,
    0,
    slot.character.vitals.maxStamina
  );
  const hunger = isStarvationImmune(slot.character.race)
    ? 100
    : clamp(slot.character.vitals.hunger + hungerBonus, 0, 100);

  const mealBuffDef = MEAL_BUFF_MAP[item.templateId];
  let nextBuffs = [...(slot.character.activeBuffs ?? [])];
  if (mealBuffDef) {
    nextBuffs = nextBuffs.filter((b) => b.name !== mealBuffDef.name);
    nextBuffs.push({
      ...mealBuffDef,
      id: `buff-${item.templateId}-${Date.now()}`,
    });
  }

  const entry: ChronicleEntry = {
    id: `chronicle-${slot.slotId}-use-${Date.now()}`,
    day: slot.worldState.day,
    hour: slot.worldState.hour,
    locationId: slot.worldState.currentLocationId,
    category: 'travel',
    text: mealBuffDef
      ? `Ate ${item.name} (${mealBuffDef.description} for ${mealBuffDef.remainingHours}h).`
      : `Used ${item.name}.`,
  };

  const stillHasTemplate = nextItems.some(
    (i) => i.templateId === item.templateId
  );
  const nextHotbar = stillHasTemplate
    ? slot.character.hotbar
    : (slot.character.hotbar ?? []).map((entry) =>
        entry === `item:${item.templateId}` ? null : entry
      );

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      hotbar: nextHotbar,
      activeBuffs: nextBuffs,
      vitals: {
        ...slot.character.vitals,
        hp,
        mp,
        stamina,
        hunger,
      },
    },
    inventory: {
      ...slot.inventory,
      items: nextItems,
    },
    chronicles: [entry, ...slot.chronicles].slice(0, 100),
  };
}

export function dropInventoryItem(
  slot: SaveSlotData,
  itemId: string
): SaveSlotData {
  const item = slot.inventory.items.find((i) => i.id === itemId);
  if (!item) return slot;

  const nextEquipped = { ...slot.inventory.equipped };
  if (item.equipSlot && nextEquipped[item.equipSlot] === item.id) {
    nextEquipped[item.equipSlot] = null;
  }

  const nextItems = slot.inventory.items
    .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  const stillHasTemplate = nextItems.some(
    (i) => i.templateId === item.templateId
  );
  const nextHotbar = stillHasTemplate
    ? slot.character.hotbar
    : (slot.character.hotbar ?? []).map((entry) =>
        entry === `item:${item.templateId}` ? null : entry
      );

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      hotbar: nextHotbar,
    },
    inventory: {
      ...slot.inventory,
      items: nextItems,
      equipped: nextEquipped,
    },
  };
}

export function sellInventoryItem(
  slot: SaveSlotData,
  itemId: string,
  quantity = 1
): SaveSlotData {
  const item = slot.inventory.items.find((i) => i.id === itemId);
  if (!item || !item.sellPrice) return slot;

  const qtyToSell = Math.min(quantity, item.quantity);
  const earned = item.sellPrice * qtyToSell;

  const nextEquipped = { ...slot.inventory.equipped };
  if (
    item.equipSlot &&
    nextEquipped[item.equipSlot] === item.id &&
    item.quantity - qtyToSell <= 0
  ) {
    nextEquipped[item.equipSlot] = null;
  }

  const nextItems = slot.inventory.items
    .map((i) =>
      i.id === itemId ? { ...i, quantity: i.quantity - qtyToSell } : i
    )
    .filter((i) => i.quantity > 0);

  const stillHasTemplate = nextItems.some(
    (i) => i.templateId === item.templateId
  );
  const nextHotbar = stillHasTemplate
    ? slot.character.hotbar
    : (slot.character.hotbar ?? []).map((entry) =>
        entry === `item:${item.templateId}` ? null : entry
      );

  const entry: ChronicleEntry = {
    id: `chronicle-${slot.slotId}-sell-${Date.now()}`,
    day: slot.worldState.day,
    hour: slot.worldState.hour,
    locationId: slot.worldState.currentLocationId,
    category: 'market',
    text: `Sold ${qtyToSell}x ${item.name} at the peddler stall for ${earned}g.`,
  };

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      hotbar: nextHotbar,
    },
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold + earned,
      items: nextItems,
      equipped: nextEquipped,
    },
    chronicles: [entry, ...slot.chronicles].slice(0, 100),
  };
}

export function applyCombatVictory(
  slot: SaveSlotData,
  payload: {
    monsterName: string;
    xp: number;
    gold: number;
    drops: ItemTemplate[];
    isBoss?: boolean;
  }
): SaveSlotData {
  let current = slot;
  const dropNames: string[] = [];
  for (const tpl of payload.drops) {
    const w = getInventoryWeight(current.inventory.items);
    if (w + tpl.weight <= current.inventory.maxWeight) {
      current = {
        ...current,
        inventory: {
          ...current.inventory,
          items: mergeInventoryItem(
            current.inventory.items,
            { ...tpl, quantity: 1 },
            current.slotId
          ),
        },
      };
      dropNames.push(tpl.name);
    }
  }

  const dropsText =
    dropNames.length > 0 ? ` Looted: ${dropNames.join(', ')}.` : '';
  const bondGain = payload.isBoss ? 6 : 2;
  const updated = applyWorldOutcome(
    {
      ...current,
      companions: (current.companions ?? []).map((c) => ({
        ...c,
        bond: Math.min(100, (c.bond ?? 10) + bondGain),
      })),
      character: {
        ...current.character,
        monsterKills: (current.character.monsterKills ?? 0) + 1,
        racialQuests: Object.fromEntries(
          Object.entries(current.character.racialQuests ?? {}).map(
            ([qid, prog]) => [
              qid,
              prog.completed ? prog : { ...prog, kills: prog.kills + 1 },
            ]
          )
        ),
      },
    },
    {
      xpDelta: payload.xp,
      goldDelta: payload.gold,
      renownDelta: payload.isBoss ? 10 : 1,
      category: 'combat',
      chronicleText: `Slain ${payload.monsterName} (+${payload.xp} XP, +${payload.gold}g).${dropsText}`,
    }
  );
  return updated;
}

export function incrementRacialQuestCrafts(slot: SaveSlotData): SaveSlotData {
  const existing = slot.character.racialQuests;
  if (!existing || Object.keys(existing).length === 0) return slot;
  return {
    ...slot,
    character: {
      ...slot.character,
      racialQuests: Object.fromEntries(
        Object.entries(existing).map(([qid, prog]) => [
          qid,
          prog.completed ? prog : { ...prog, crafts: prog.crafts + 1 },
        ])
      ),
    },
  };
}

export function applyPlayerDefeat(slot: SaveSlotData): SaveSlotData {
  const lostGold = Math.min(slot.inventory.gold, Math.ceil(slot.inventory.gold * 0.2));
  const recoveredHp = Math.max(10, Math.round(slot.character.vitals.maxHp * 0.25));
  const entry: ChronicleEntry = {
    id: `chronicle-${slot.slotId}-ko-${Date.now()}`,
    day: slot.worldState.day,
    hour: slot.worldState.hour,
    locationId: 'ashford_outskirts',
    category: 'combat',
    text: `${slot.character.name} fell in battle and was dragged back to Ashford Outskirts (${lostGold}g lost).`,
  };

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    worldState: {
      ...slot.worldState,
      currentLocationId: 'ashford_outskirts',
    },
    character: {
      ...slot.character,
      vitals: {
        ...slot.character.vitals,
        hp: recoveredHp,
        stamina: slot.character.vitals.maxStamina,
      },
    },
    inventory: {
      ...slot.inventory,
      gold: Math.max(0, slot.inventory.gold - lostGold),
    },
    chronicles: [entry, ...slot.chronicles].slice(0, 100),
  };
}

export function consumeTemplateItems(
  slot: SaveSlotData,
  templateId: string,
  count: number
): SaveSlotData | null {
  const total = slot.inventory.items
    .filter((i) => i.templateId === templateId)
    .reduce((s, i) => s + i.quantity, 0);
  if (total < count) return null;

  let remaining = count;
  const nextItems = slot.inventory.items
    .map((item) => {
      if (item.templateId !== templateId || remaining <= 0) return item;
      const take = Math.min(item.quantity, remaining);
      remaining -= take;
      return { ...item, quantity: item.quantity - take };
    })
    .filter((item) => item.quantity > 0);

  return {
    ...slot,
    inventory: {
      ...slot.inventory,
      items: nextItems,
    },
  };
}

export function applyLocationAction(
  slot: SaveSlotData,
  action: LocationAction
): SaveSlotData {
  return applyWorldOutcome(slot, {
    hoursCost: action.hoursCost,
    staminaDelta: -action.staminaCost,
    hungerDelta: -action.hungerCost,
    xpDelta: 2,
    category: 'travel',
    chronicleText: `${slot.character.name} spent ${action.hoursCost}h on ${action.label.toLowerCase()}.`,
  });
}

export type InventorySortKey = 'type' | 'value_desc' | 'rarity' | 'name';

const QUALITY_RANK: Record<string, number> = {
  Masterwork: 4,
  Fine: 3,
  Standard: 2,
  Crude: 1,
};

const CATEGORY_ORDER: Record<string, number> = {
  weapon: 1,
  tool: 2,
  armor: 3,
  clothing: 4,
  consumable: 5,
  material: 6,
  book: 7,
  misc: 8,
};

export function sortInventoryItems<
  T extends {
    name: string;
    category: string;
    sellPrice?: number;
    tier?: number;
    quality?: string;
  },
>(items: T[], sortBy: InventorySortKey): T[] {
  const copy = [...items];
  copy.sort((a, b) => {
    if (sortBy === 'value_desc') {
      return (b.sellPrice ?? 0) - (a.sellPrice ?? 0) || a.name.localeCompare(b.name);
    }
    if (sortBy === 'rarity') {
      const ra = (a.tier ?? 1) * 10 + (a.quality ? (QUALITY_RANK[a.quality] ?? 0) : 0);
      const rb = (b.tier ?? 1) * 10 + (b.quality ? (QUALITY_RANK[b.quality] ?? 0) : 0);
      return rb - ra || a.name.localeCompare(b.name);
    }
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    return (
      (CATEGORY_ORDER[a.category] ?? 9) - (CATEGORY_ORDER[b.category] ?? 9) ||
      a.name.localeCompare(b.name)
    );
  });
  return copy;
}
