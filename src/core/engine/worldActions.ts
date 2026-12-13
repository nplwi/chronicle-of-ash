import type { LocationAction } from '../data/locations';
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

function mergeInventoryItem(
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

  let level = slot.character.level;
  let xp = slot.character.xp + (input.xpDelta ?? 0);
  let statPoints = slot.character.statPoints;
  let skillPoints = slot.character.skillPoints;
  let maxHp = slot.character.vitals.maxHp;
  let maxMp = slot.character.vitals.maxMp;
  let hp = clamp(
    slot.character.vitals.hp + (input.hpDelta ?? 0),
    0,
    maxHp
  );
  let mp = slot.character.vitals.mp;
  let stamina = clamp(
    slot.character.vitals.stamina + (input.staminaDelta ?? 0),
    0,
    slot.character.vitals.maxStamina
  );
  const hunger = isStarvationImmune(slot.character.race)
    ? 100
    : clamp(slot.character.vitals.hunger + (input.hungerDelta ?? 0), 0, 100);

  const extraChronicles: ChronicleEntry[] = [];

  // Starvation penalty when hunger hits 0 during time-passing actions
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

  // Weight check for added items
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

  // Train stats (small chance or deterministic every 2 labor actions via skill/stat)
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

  // Skill XP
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
    while (sXp >= sLvl * 25) {
      sXp -= sLvl * 25;
      sLvl += 1;
    }
    nextSkills[input.skillGrant.id] = {
      ...existing,
      level: sLvl,
      xp: sXp,
    };
  }

  // Labor counts & Dynamic Titles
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

  // Level up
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

  return {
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
      gold: Math.max(0, slot.inventory.gold + (input.goldDelta ?? 0)),
      items: nextItems,
    },
    chronicles: [...extraChronicles, mainEntry, ...slot.chronicles].slice(
      0,
      100
    ),
  };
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
  const bonusHp = statKey === 'vit' ? 5 : 0;
  const bonusMp = statKey === 'int' ? 3 : 0;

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
      },
    },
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

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      equipped: {
        ...slot.inventory.equipped,
        [item.equipSlot]: item.id,
      },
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
  if (!item || item.category !== 'consumable') return slot;

  const nextItems = slot.inventory.items
    .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  const hp = clamp(
    slot.character.vitals.hp + (item.restoreHp ?? 0),
    0,
    slot.character.vitals.maxHp
  );
  const hunger = isStarvationImmune(slot.character.race)
    ? 100
    : clamp(
        slot.character.vitals.hunger + (item.restoreHunger ?? 0),
        0,
        100
      );

  const entry: ChronicleEntry = {
    id: `chronicle-${slot.slotId}-use-${Date.now()}`,
    day: slot.worldState.day,
    hour: slot.worldState.hour,
    locationId: slot.worldState.currentLocationId,
    category: 'travel',
    text: `Used ${item.name}.`,
  };

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      vitals: {
        ...slot.character.vitals,
        hp,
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

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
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
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold + earned,
      items: nextItems,
      equipped: nextEquipped,
    },
    chronicles: [entry, ...slot.chronicles].slice(0, 100),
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
