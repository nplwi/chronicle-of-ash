import type {
  BountyContract,
  ChronicleEntry,
  CompanionRole,
  CompanionStance,
  CompanionState,
  EquipmentSlot,
  EstateUpgradeId,
  InventoryItem,
  PropertyState,
  SaveSlotData,
  WorldEventKind,
  WorldEventState,
} from '../types/saveSlot';
import { hasHomelandBlessing } from '../data/races';
import { applyWorldOutcome, getInventoryWeight, mergeInventoryItem } from './worldActions';

export const CHEST_DEED_PRICE = 150;
export const STALL_DEED_PRICE = 200;
export const ESTATE_DEED_PRICE = 250;

export interface EstateUpgradeDef {
  id: EstateUpgradeId;
  name: string;
  price: number;
  description: string;
}

export const ESTATE_UPGRADES: EstateUpgradeDef[] = [
  {
    id: 'canopy_bed',
    name: 'Royal Canopy Bed',
    price: 350,
    description:
      'Restore 100% HP/MP/Stamina free, rest to Morning (07:00) or Night (20:00), and gain Well-Rested (+10% XP & +10% Max Stamina for 12h).',
  },
  {
    id: 'armory_mannequin',
    name: 'Armory Mannequin & Rack',
    price: 500,
    description:
      'Save and one-click swap between 2 full 8-slot Equipment Loadout Presets (Loadout A & Loadout B).',
  },
  {
    id: 'artisan_workshop',
    name: 'Private Artisan Workshop',
    price: 650,
    description:
      'Installs a private Anvil, Alchemy Table & Cooking Hearth with a +10% material-refund chance when crafting at home.',
  },
  {
    id: 'family_vault',
    name: 'Expanded Family Vault',
    price: 400,
    description:
      'Expands shared vault capacity (120 slots) linked across all properties you own in any kingdom.',
  },
];

export function getPropertyState(slot: SaveSlotData): PropertyState {
  return (
    slot.property ?? {
      chestUnlocked: false,
      chestItems: [],
      stallOwned: false,
      stallListings: [],
    }
  );
}

export function getPropertyDeedPrice(
  slot: SaveSlotData,
  basePrice: number
): number {
  return hasHomelandBlessing(
    slot.character.race,
    slot.worldState.currentLocationId
  )
    ? Math.round(basePrice * 0.5)
    : basePrice;
}

export function buyStorageChestDeed(slot: SaveSlotData): SaveSlotData {
  const prop = getPropertyState(slot);
  const price = getPropertyDeedPrice(slot, CHEST_DEED_PRICE);
  if (prop.chestUnlocked || slot.inventory.gold < price) return slot;

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold - price,
    },
    property: {
      ...prop,
      chestUnlocked: true,
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-chest-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'milestone' as const,
        text: `Purchased a Storage Chest Deed for ${price}g.`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export function buyPlayerStallDeed(slot: SaveSlotData): SaveSlotData {
  const prop = getPropertyState(slot);
  const price = getPropertyDeedPrice(slot, STALL_DEED_PRICE);
  if (prop.stallOwned || slot.inventory.gold < price) return slot;

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold - price,
    },
    property: {
      ...prop,
      stallOwned: true,
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-stall-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'milestone' as const,
        text: `Purchased a Merchant Stall Deed for ${price}g. Stocked goods will sell to townsfolk daily.`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export function depositToChest(
  slot: SaveSlotData,
  itemId: string
): SaveSlotData {
  const prop = getPropertyState(slot);
  if (!prop.chestUnlocked) return slot;
  const item = slot.inventory.items.find((i) => i.id === itemId);
  if (!item) return slot;

  const nextEquipped = { ...slot.inventory.equipped };
  if (item.equipSlot && nextEquipped[item.equipSlot] === item.id && item.quantity <= 1) {
    nextEquipped[item.equipSlot] = null;
  }

  const nextInvItems = slot.inventory.items
    .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  const stillHasTemplate = nextInvItems.some(
    (i) => i.templateId === item.templateId
  );
  const nextHotbar = stillHasTemplate
    ? slot.character.hotbar
    : (slot.character.hotbar ?? []).map((entry) =>
        entry === `item:${item.templateId}` ? null : entry
      );

  const nextChestItems = mergeInventoryItem(
    prop.chestItems,
    { ...item, quantity: 1 },
    slot.slotId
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
      items: nextInvItems,
      equipped: nextEquipped,
    },
    property: {
      ...prop,
      chestItems: nextChestItems,
    },
  };
}

export function withdrawFromChest(
  slot: SaveSlotData,
  chestItemId: string
): SaveSlotData {
  const prop = getPropertyState(slot);
  const item = prop.chestItems.find((i) => i.id === chestItemId);
  if (!item) return slot;

  const currentWeight = getInventoryWeight(slot.inventory.items);
  if (currentWeight + item.weight > slot.inventory.maxWeight) {
    return slot;
  }

  const nextChestItems = prop.chestItems
    .map((i) => (i.id === chestItemId ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  const nextInvItems = mergeInventoryItem(
    slot.inventory.items,
    { ...item, quantity: 1 },
    slot.slotId
  );

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      items: nextInvItems,
    },
    property: {
      ...prop,
      chestItems: nextChestItems,
    },
  };
}

export function listOnPlayerStall(
  slot: SaveSlotData,
  itemId: string,
  askingPrice: number
): SaveSlotData {
  const prop = getPropertyState(slot);
  if (!prop.stallOwned || askingPrice <= 0) return slot;
  const item = slot.inventory.items.find((i) => i.id === itemId);
  if (!item) return slot;

  const nextEquipped = { ...slot.inventory.equipped };
  if (item.equipSlot && nextEquipped[item.equipSlot] === item.id && item.quantity <= 1) {
    nextEquipped[item.equipSlot] = null;
  }

  const nextInvItems = slot.inventory.items
    .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  const singleItem: InventoryItem = { ...item, quantity: 1 };

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      items: nextInvItems,
      equipped: nextEquipped,
    },
    property: {
      ...prop,
      stallListings: [
        ...prop.stallListings,
        {
          id: `stall-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          item: singleItem,
          askingPrice,
          listedDay: slot.worldState.day,
        },
      ],
    },
  };
}

export function cancelStallListing(
  slot: SaveSlotData,
  listingId: string
): SaveSlotData {
  const prop = getPropertyState(slot);
  const listing = prop.stallListings.find((l) => l.id === listingId);
  if (!listing) return slot;

  const currentWeight = getInventoryWeight(slot.inventory.items);
  if (currentWeight + listing.item.weight > slot.inventory.maxWeight) {
    return slot;
  }

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      items: mergeInventoryItem(
        slot.inventory.items,
        listing.item,
        slot.slotId
      ),
    },
    property: {
      ...prop,
      stallListings: prop.stallListings.filter((l) => l.id !== listingId),
    },
  };
}

// Hireable Tavern Companions
export interface CompanionTemplate {
  role: CompanionRole;
  name: string;
  hireFee: number;
  dailyWage: number;
  damage: number;
  maxHp: number;
  description: string;
}

export const HIREABLE_COMPANIONS: CompanionTemplate[] = [
  {
    role: 'shieldbearer',
    name: 'Bram Ironshield',
    hireFee: 45,
    dailyWage: 4,
    damage: 11,
    maxHp: 105,
    description: 'Scarred human veteran in heavy plate with an iron tower shield.',
  },
  {
    role: 'archer',
    name: 'Lyra Swiftwind',
    hireFee: 55,
    dailyWage: 5,
    damage: 16,
    maxHp: 72,
    description: 'Elven ranger in a green hooded cloak wielding a silverwood longbow.',
  },
  {
    role: 'mage',
    name: 'Sera Embervein',
    hireFee: 70,
    dailyWage: 6,
    damage: 21,
    maxHp: 64,
    description: 'Half-elf battlemage channeling ember-bolts through a glowing staff.',
  },
  {
    role: 'berserker',
    name: 'Thrain Stonebrow',
    hireFee: 65,
    dailyWage: 6,
    damage: 19,
    maxHp: 96,
    description: 'Dwarven berserker with a braided ginger beard and heavy warhammer.',
  },
];

export function hireCompanion(
  slot: SaveSlotData,
  tpl: CompanionTemplate,
  discountPct: number
): SaveSlotData {
  const current = slot.companions ?? [];
  if (current.length >= 2) return slot;
  if (current.some((c) => c.role === tpl.role)) return slot;

  const fee = Math.max(10, Math.round(tpl.hireFee * (1 - discountPct / 100)));
  if (slot.inventory.gold < fee) return slot;

  const hired: CompanionState = {
    id: `comp-${tpl.role}-${Date.now()}`,
    name: tpl.name,
    role: tpl.role,
    dailyWage: tpl.dailyWage,
    damage: tpl.damage,
    maxHp: tpl.maxHp,
    hp: tpl.maxHp,
    bond: 10,
    stance: 'follow',
  };

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold - fee,
    },
    companions: [...current, hired],
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-hire-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'milestone' as const,
        text: `Hired ${tpl.name} for ${fee}g (${tpl.dailyWage}g/day wage).`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export function dismissCompanion(
  slot: SaveSlotData,
  companionId: string
): SaveSlotData {
  const current = slot.companions ?? [];
  const target = current.find((c) => c.id === companionId);
  if (!target) return slot;

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    companions: current.filter((c) => c.id !== companionId),
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-dismiss-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'travel' as const,
        text: `Parted ways with ${target.name}.`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

// Bounty Board
export function generateDailyBounties(day: number): BountyContract[] {
  const pool: Omit<BountyContract, 'id' | 'status'>[] = [
    {
      targetName: 'Blightfang, Plague Rat Alpha',
      archetypeId: 'giant_rat',
      zoneId: 'ashford_sewers',
      zoneName: 'Ashford Sewers & Brush',
      rewardGold: 35,
      rewardRenown: 3,
    },
    {
      targetName: 'Cinder-Maw Slime',
      archetypeId: 'ash_slime',
      zoneId: 'ashford_sewers',
      zoneName: 'Ashford Sewers & Brush',
      rewardGold: 45,
      rewardRenown: 4,
    },
    {
      targetName: 'Shadowpelt, Dire Packleader',
      archetypeId: 'dire_wolf',
      zoneId: 'whispering_woods',
      zoneName: 'Whispering Woods',
      rewardGold: 75,
      rewardRenown: 6,
    },
    {
      targetName: 'Red-Knife Bandit Captain',
      archetypeId: 'forest_bandit',
      zoneId: 'whispering_woods',
      zoneName: 'Whispering Woods',
      rewardGold: 110,
      rewardRenown: 8,
    },
    {
      targetName: 'Skullcrusher Ogre',
      archetypeId: 'crag_ogre',
      zoneId: 'scorched_crags',
      zoneName: 'Scorched Crags',
      rewardGold: 185,
      rewardRenown: 12,
    },
  ];

  const offset = day % pool.length;
  return [0, 1, 2].map((i) => {
    const entry = pool[(offset + i) % pool.length];
    return {
      ...entry,
      id: `bounty-d${day}-${i}`,
      status: 'available',
    };
  });
}

export function ensureBounties(slot: SaveSlotData): BountyContract[] {
  if (slot.bounties && slot.bounties.length > 0) return slot.bounties;
  return generateDailyBounties(slot.worldState.day);
}

export function acceptBounty(
  slot: SaveSlotData,
  bountyId: string
): SaveSlotData {
  const bounties = ensureBounties(slot).map((b) =>
    b.id === bountyId && b.status === 'available'
      ? { ...b, status: 'active' as const }
      : b
  );
  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    bounties,
  };
}

// World Events
const WORLD_EVENT_POOL: {
  kind: WorldEventKind;
  title: string;
  description: string;
  durationDays: number;
}[] = [
  {
    kind: 'famine_ironhold',
    title: 'Famine in Ironhold',
    description: 'Mountain pass snowed in—food prices surge across Ironhold.',
    durationDays: 3,
  },
  {
    kind: 'bandit_raid',
    title: 'Bandit Raids on Trade Routes',
    description: 'Highwaymen prowl overland roads with heightened ambush risk.',
    durationDays: 2,
  },
  {
    kind: 'blood_moon',
    title: 'Blood Moon Rising',
    description:
      'Crimson light empowers Vampires at night and stirs demons in the wilds.',
    durationDays: 2,
  },
];

export function processDailySandboxTick(slot: SaveSlotData): SaveSlotData {
  const currentDay = slot.worldState.day;
  const lastDay = slot.worldState.lastProcessedDay ?? 1;
  if (currentDay <= lastDay) return slot;

  const daysPassed = currentDay - lastDay;
  let gold = slot.inventory.gold;
  const prop = getPropertyState(slot);
  let remainingListings = [...prop.stallListings];
  const extraChronicles: ChronicleEntry[] = [];

  // 1. Player Market Stall NPC auto-purchases
  if (prop.stallOwned && remainingListings.length > 0) {
    const chaBonus = slot.character.stats.cha * 0.02;
    const kept: typeof remainingListings = [];
    for (const listing of remainingListings) {
      const fairValue = Math.max(2, (listing.item.sellPrice ?? 5) * 1.4);
      const priceRatio = fairValue / Math.max(1, listing.askingPrice);
      const buyChance = Math.min(
        0.9,
        Math.max(0.15, 0.35 * priceRatio + chaBonus) * daysPassed
      );
      if (Math.random() < buyChance) {
        gold += listing.askingPrice;
        extraChronicles.push({
          id: `chronicle-${slot.slotId}-stallsale-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          day: currentDay,
          hour: slot.worldState.hour,
          locationId: slot.worldState.currentLocationId,
          category: 'market',
          text: `Townsfolk bought ${listing.item.name} from your Market Stall for ${listing.askingPrice}g.`,
        });
      } else {
        kept.push(listing);
      }
    }
    remainingListings = kept;
  }

  // 2. Companion Daily Wages
  let companions = [...(slot.companions ?? [])];
  if (companions.length > 0) {
    const totalWage =
      companions.reduce((s, c) => {
        const bond = c.bond ?? 10;
        if (bond >= 80) return s; // Soulbound Legend: 0g upkeep
        if (bond >= 50) return s + Math.round(c.dailyWage * 0.7); // Sworn Comrade: -30% upkeep
        return s + c.dailyWage;
      }, 0) * daysPassed;
    if (gold >= totalWage) {
      gold -= totalWage;
    } else {
      const departed = companions.pop();
      if (departed) {
        extraChronicles.push({
          id: `chronicle-${slot.slotId}-wage-${Date.now()}`,
          day: currentDay,
          hour: slot.worldState.hour,
          locationId: slot.worldState.currentLocationId,
          category: 'milestone',
          text: `Could not pay ${departed.name}'s daily wage; they departed.`,
        });
      }
    }
  }

  // 3. World Events
  let activeEvent: WorldEventState | null = slot.worldState.activeEvent ?? null;
  if (activeEvent && currentDay > activeEvent.endDay) {
    activeEvent = null;
  }
  if (!activeEvent && currentDay % 3 === 0) {
    const chosen =
      WORLD_EVENT_POOL[Math.floor(Math.random() * WORLD_EVENT_POOL.length)];
    activeEvent = {
      id: `evt-${currentDay}`,
      kind: chosen.kind,
      title: chosen.title,
      description: chosen.description,
      startDay: currentDay,
      endDay: currentDay + chosen.durationDays,
    };
    extraChronicles.push({
      id: `chronicle-${slot.slotId}-evt-${currentDay}`,
      day: currentDay,
      hour: slot.worldState.hour,
      locationId: slot.worldState.currentLocationId,
      category: 'milestone',
      text: `World Event: ${chosen.title} — ${chosen.description}`,
    });
  }

  return {
    ...slot,
    worldState: {
      ...slot.worldState,
      activeEvent,
      lastProcessedDay: currentDay,
    },
    inventory: {
      ...slot.inventory,
      gold,
    },
    property: {
      ...prop,
      stallListings: remainingListings,
    },
    companions,
    bounties: generateDailyBounties(currentDay).map((fresh, idx) => {
      const existingActive = (slot.bounties ?? []).find(
        (b) => b.status === 'active'
      );
      return idx === 0 && existingActive ? existingActive : fresh;
    }),
    chronicles: [...extraChronicles, ...slot.chronicles].slice(0, 100),
  };
}

export function setCompanionStance(
  slot: SaveSlotData,
  companionId: string,
  stance: CompanionStance
): SaveSlotData {
  const companions = (slot.companions ?? []).map((c) =>
    c.id === companionId ? { ...c, stance } : c
  );
  return { ...slot, companions };
}

const COMPANION_FAVORITE_GIFTS: Record<string, string[]> = {
  shieldbearer: ['tavern_stew', 'spiced_steak', 'bog_iron_ore', 'iron_longsword', 'iron_kite_shield'],
  archer: ['wild_herbs', 'spiced_fish', 'elven_swiftboots', 'cloth_hood', 'elven_longbow'],
  mage: ['mana_potion', 'monster_core', 'abyssal_core', 'primer_of_flame', 'arcane_grimoire'],
  berserker: ['abyssal_broth', 'bog_iron_ore', 'mithril_ore', 'steel_greatsword', 'dwarven_full_helm'],
};

export function giftToCompanion(
  slot: SaveSlotData,
  companionId: string,
  itemId: string
): { slot: SaveSlotData; message: string; bondDelta: number } {
  const comp = (slot.companions ?? []).find((c) => c.id === companionId);
  const invItem = slot.inventory.items.find((i) => i.id === itemId && i.quantity > 0);
  if (!comp || !invItem) {
    return { slot, message: 'Item unavailable.', bondDelta: 0 };
  }

  const favList = COMPANION_FAVORITE_GIFTS[comp.role] ?? [];
  const isFav =
    favList.includes(invItem.id) ||
    (comp.role === 'shieldbearer' && invItem.category === 'consumable') ||
    (comp.role === 'mage' && invItem.category === 'book');
  const bondDelta = isFav ? 12 : 4;
  const oldBond = comp.bond ?? 10;
  const newBond = Math.min(100, oldBond + bondDelta);

  const items = slot.inventory.items
    .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  const remainingIds = new Set(items.map((i) => i.id));
  const hotbar = (slot.character.hotbar ?? [null, null, null, null]).map(
    (id) => (id && !remainingIds.has(id) ? null : id)
  );

  const companions = (slot.companions ?? []).map((c) =>
    c.id === companionId ? { ...c, bond: newBond } : c
  );

  const message = isFav
    ? `${comp.name}'s eyes light up receiving ${invItem.name}! (+${newBond - oldBond} Bond)`
    : `${comp.name} appreciates the ${invItem.name}. (+${newBond - oldBond} Bond)`;

  return {
    slot: {
      ...slot,
      character: {
        ...slot.character,
        hotbar,
      },
      inventory: { ...slot.inventory, items },
      companions,
      chronicles: [
        {
          id: `chronicle-${slot.slotId}-gift-${Date.now()}`,
          day: slot.worldState.day,
          hour: slot.worldState.hour,
          locationId: slot.worldState.currentLocationId,
          category: 'milestone' as const,
          text: `Gifted ${invItem.name} to ${comp.name} (Bond ${newBond}/100).`,
        },
        ...slot.chronicles,
      ].slice(0, 100),
    },
    message,
    bondDelta: newBond - oldBond,
  };
}

export function buyEstateDeed(slot: SaveSlotData): SaveSlotData {
  const prop = getPropertyState(slot);
  const price = getPropertyDeedPrice(slot, ESTATE_DEED_PRICE);
  if (prop.estateOwned || slot.inventory.gold < price) return slot;
  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold - price,
    },
    property: {
      ...prop,
      estateOwned: true,
      chestUnlocked: true,
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-estate-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'milestone' as const,
        text: `Purchased a Personal Estate Deed for ${price}g!`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export function buyEstateUpgrade(
  slot: SaveSlotData,
  upgradeId: EstateUpgradeId
): SaveSlotData {
  const prop = getPropertyState(slot);
  const def = ESTATE_UPGRADES.find((u) => u.id === upgradeId);
  if (!def || prop.estateUpgrades?.[upgradeId] || slot.inventory.gold < def.price) {
    return slot;
  }
  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold - def.price,
    },
    property: {
      ...prop,
      vaultCapacity: upgradeId === 'family_vault' ? 120 : (prop.vaultCapacity ?? 40),
      estateUpgrades: {
        ...(prop.estateUpgrades ?? {}),
        [upgradeId]: true,
      },
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-upg-${upgradeId}-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: 'player_estate',
        category: 'milestone' as const,
        text: `Installed ${def.name} in your Personal Estate (${def.price}g).`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export function saveLoadoutPreset(
  slot: SaveSlotData,
  key: 'A' | 'B'
): SaveSlotData {
  const prop = getPropertyState(slot);
  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    property: {
      ...prop,
      loadouts: {
        ...(prop.loadouts ?? {}),
        [key]: { ...slot.inventory.equipped },
      },
    },
  };
}

export function equipLoadoutPreset(
  slot: SaveSlotData,
  key: 'A' | 'B'
): SaveSlotData {
  const prop = getPropertyState(slot);
  const preset = prop.loadouts?.[key];
  if (!preset) return slot;
  const itemIds = new Set(slot.inventory.items.map((i) => i.id));
  const nextEquipped = { ...slot.inventory.equipped };
  for (const eqSlot of Object.keys(nextEquipped) as EquipmentSlot[]) {
    const id = preset[eqSlot] ?? null;
    nextEquipped[eqSlot] = id && itemIds.has(id) ? id : null;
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

export function restInCanopyBed(
  slot: SaveSlotData,
  target: 'morning' | 'night'
): SaveSlotData {
  const targetHour = target === 'morning' ? 7 : 20;
  const curHour = slot.worldState.hour;
  const hoursCost =
    targetHour > curHour ? targetHour - curHour : 24 - curHour + targetHour;

  let next = applyWorldOutcome(slot, {
    hoursCost,
    hpDelta: slot.character.vitals.maxHp,
    mpDelta: slot.character.vitals.maxMp,
    staminaDelta: slot.character.vitals.maxStamina,
    hungerDelta: -8,
    category: 'travel',
    chronicleText: `Slept in the Royal Canopy Bed until ${target === 'morning' ? '07:00 Morning' : '20:00 Night'} (Well-Rested +10% XP & Stamina).`,
  });

  const existingBuffs = (next.character.activeBuffs ?? []).filter(
    (b) => b.id !== 'well_rested'
  );
  next = {
    ...next,
    character: {
      ...next.character,
      activeBuffs: [
        ...existingBuffs,
        {
          id: 'well_rested',
          name: 'Well-Rested',
          remainingHours: 12,
          xpMult: 1.1,
          maxStaminaPct: 10,
          description: '+10% XP Gain & +10% Max Stamina for 12h',
        },
      ],
    },
  };
  return next;
}
