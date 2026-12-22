import type {
  ArenaTier,
  BountyContract,
  CharacterGender,
  ChronicleEntry,
  CompanionRole,
  CompanionStance,
  CompanionState,
  EquipmentSlot,
  EstateUpgradeId,
  GardenPlot,
  GuildRank,
  InventoryItem,
  PetId,
  PropertyState,
  SaveSlotData,
  WorldEventKind,
  WorldEventState,
} from '../types/saveSlot';
import { ITEM_TEMPLATES } from '../data/items';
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
  {
    id: 'alchemy_garden',
    name: 'Alchemy Herb Garden',
    price: 400,
    description:
      'Unlocks 6 fertile herb plots in your estate courtyard (25% off for Elves or Sylvanreach estates).',
  },
];

export function getEstateUpgradePrice(
  slot: SaveSlotData,
  upgradeId: EstateUpgradeId
): number {
  const def = ESTATE_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return 0;
  if (
    upgradeId === 'alchemy_garden' &&
    (slot.character.race === 'elf' ||
      (slot.property?.ownedEstateZones ?? []).includes('sylvanreach'))
  ) {
    return Math.round(def.price * 0.75);
  }
  return def.price;
}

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

  return advanceGardenDay({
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
  }, daysPassed);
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
  const zoneId = slot.worldState.currentLocationId;
  const ownedZones = prop.ownedEstateZones ?? (prop.estateOwned ? ['ashford_outskirts'] : []);
  const price = getPropertyDeedPrice(slot, ESTATE_DEED_PRICE);
  if (ownedZones.includes(zoneId) || slot.inventory.gold < price) return slot;
  const nextOwnedZones = [...ownedZones, zoneId];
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
      ownedEstateZones: nextOwnedZones,
      chestUnlocked: true,
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-estate-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: zoneId,
        category: 'milestone' as const,
        text: `Purchased a Personal Estate Deed in ${zoneId} for ${price}g!`,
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
  const price = getEstateUpgradePrice(slot, upgradeId);
  if (!def || prop.estateUpgrades?.[upgradeId] || slot.inventory.gold < price) {
    return slot;
  }
  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold - price,
    },
    property: {
      ...prop,
      vaultCapacity: upgradeId === 'family_vault' ? 120 : (prop.vaultCapacity ?? 40),
      gardenPlots:
        upgradeId === 'alchemy_garden'
          ? ensureGardenPlots(prop)
          : prop.gardenPlots,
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
        text: `Installed ${def.name} in your Personal Estate (${price}g).`,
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
  return advanceGardenDay(next, 1);
}

// ==========================================
// ADVENTURER'S GUILD RANK SYSTEM (F -> S)
// ==========================================
export interface GuildRankMeta {
  rank: GuildRank;
  minMerit: number;
  discountPct: number;
  title: string;
  rewardCloakId?: string;
}

export const GUILD_RANKS: GuildRankMeta[] = [
  { rank: 'F', minMerit: 0, discountPct: 0, title: 'Fledgling Wanderer' },
  { rank: 'E', minMerit: 40, discountPct: 4, title: 'Iron-Tier Initiate' },
  { rank: 'D', minMerit: 100, discountPct: 8, title: 'Bronze Vanguard', rewardCloakId: 'guild_cloak_d' },
  { rank: 'C', minMerit: 200, discountPct: 12, title: 'Steel Pathfinder' },
  { rank: 'B', minMerit: 350, discountPct: 16, title: 'Silver Veteran', rewardCloakId: 'guild_cloak_b' },
  { rank: 'A', minMerit: 550, discountPct: 20, title: 'Crimson Warden' },
  { rank: 'S', minMerit: 850, discountPct: 25, title: 'Sovereign Guild Legend', rewardCloakId: 'guild_cloak_s' },
];

export function getGuildRankInfo(merit: number): {
  current: GuildRankMeta;
  next: GuildRankMeta | null;
} {
  let current = GUILD_RANKS[0];
  let next: GuildRankMeta | null = GUILD_RANKS[1] ?? null;
  for (let i = 0; i < GUILD_RANKS.length; i++) {
    if (merit >= GUILD_RANKS[i].minMerit) {
      current = GUILD_RANKS[i];
      next = GUILD_RANKS[i + 1] ?? null;
    }
  }
  return { current, next };
}

export function getGuildDiscountPct(slot: SaveSlotData): number {
  const merit = slot.character.guildMerit ?? 0;
  return getGuildRankInfo(merit).current.discountPct;
}

export function awardGuildMerit(
  slot: SaveSlotData,
  amount: number,
  reason: string
): SaveSlotData {
  const prevMerit = slot.character.guildMerit ?? 0;
  const prevRank = getGuildRankInfo(prevMerit).current.rank;
  const nextMerit = prevMerit + amount;
  const nextInfo = getGuildRankInfo(nextMerit).current;

  let nextItems = [...slot.inventory.items];
  const extraChronicles: ChronicleEntry[] = [];

  if (nextInfo.rank !== prevRank) {
    extraChronicles.push({
      id: `chronicle-${slot.slotId}-grank-${Date.now()}`,
      day: slot.worldState.day,
      hour: slot.worldState.hour,
      locationId: slot.worldState.currentLocationId,
      category: 'milestone',
      text: `Promoted to Adventurer's Guild Rank ${nextInfo.rank} (${nextInfo.title}, -${nextInfo.discountPct}% service discount)!`,
    });
    if (nextInfo.rewardCloakId) {
      const cloakTpl = ITEM_TEMPLATES[nextInfo.rewardCloakId];
      if (
        cloakTpl &&
        !nextItems.some((i) => i.templateId === cloakTpl.templateId)
      ) {
        nextItems = mergeInventoryItem(
          nextItems,
          { ...cloakTpl, quantity: 1 },
          slot.slotId
        );
      }
    }
  }

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      guildMerit: nextMerit,
      guildRank: nextInfo.rank,
    },
    inventory: {
      ...slot.inventory,
      items: nextItems,
    },
    chronicles: [
      ...extraChronicles,
      {
        id: `chronicle-${slot.slotId}-merit-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'milestone' as const,
        text: `Earned +${amount} Guild Merit (${reason}).`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export function completeGuildErrand(
  slot: SaveSlotData,
  kind: 'parcel' | 'sweep'
): SaveSlotData {
  const gold = kind === 'parcel' ? 18 : 22;
  const merit = kind === 'parcel' ? 15 : 20;
  const updated = applyWorldOutcome(slot, {
    hoursCost: 2,
    staminaDelta: -15,
    hungerDelta: -8,
    goldDelta: gold,
    xpDelta: 25,
    category: 'labor',
    chronicleText:
      kind === 'parcel'
        ? `Completed Guild Parcel Dispatch (+${gold}g, +${merit} Merit).`
        : `Completed Sewer Pest Sweep for the Guild (+${gold}g, +${merit} Merit).`,
  });
  return awardGuildMerit(updated, merit, kind === 'parcel' ? 'Parcel Dispatch' : 'Pest Sweep');
}

// ==========================================
// GROG-KRAG ARENA TOURNAMENT
// ==========================================
export interface ArenaTierDef {
  tier: ArenaTier;
  name: string;
  waves: number;
  entryFee: number;
  rewardGold: number;
  rewardRep: number;
  rewardMerit: number;
  rewardTitle: string;
  rewardItemId?: string;
  description: string;
}

export const ARENA_TIERS: ArenaTierDef[] = [
  {
    tier: 'bronze',
    name: 'Bronze Pit',
    waves: 3,
    entryFee: 50,
    rewardGold: 140,
    rewardRep: 15,
    rewardMerit: 20,
    rewardTitle: 'Pit Brawler',
    description: '3 Waves: Goblin Raiders, Dire Wolves & Forest Bandits.',
  },
  {
    tier: 'iron',
    name: 'Iron Pit',
    waves: 5,
    entryFee: 100,
    rewardGold: 320,
    rewardRep: 25,
    rewardMerit: 35,
    rewardTitle: 'Iron Breaker',
    rewardItemId: 'arena_iron_helm',
    description: '5 Waves: Crag Ogres, Scorched Wolves & Minotaur Chargers.',
  },
  {
    tier: 'champion',
    name: 'Blood Champion',
    waves: 7,
    entryFee: 150,
    rewardGold: 620,
    rewardRep: 40,
    rewardMerit: 60,
    rewardTitle: 'Blood Champion',
    rewardItemId: 'arena_champion_axe',
    description: '7 Waves + Mini-Boss: Culminates in the War-Pit Juggernaut.',
  },
];

export function getArenaEntryFee(slot: SaveSlotData, tier: ArenaTier): number {
  if (slot.character.race === 'ogre' || slot.character.race === 'goblin') {
    return 0;
  }
  return ARENA_TIERS.find((t) => t.tier === tier)?.entryFee ?? 50;
}

export function completeArenaTournament(
  slot: SaveSlotData,
  tier: ArenaTier
): SaveSlotData {
  const def = ARENA_TIERS.find((t) => t.tier === tier);
  if (!def) return slot;

  let nextItems = [...slot.inventory.items];
  if (def.rewardItemId) {
    const tpl = ITEM_TEMPLATES[def.rewardItemId];
    if (tpl) {
      nextItems = mergeInventoryItem(
        nextItems,
        { ...tpl, quantity: 1 },
        slot.slotId
      );
    }
  }

  const nextTitles = slot.character.titles.includes(def.rewardTitle)
    ? slot.character.titles
    : [...slot.character.titles, def.rewardTitle];

  const prevRep = slot.character.reputation.factions.grog_krag ?? 0;

  let updated: SaveSlotData = {
    ...slot,
    inventory: { ...slot.inventory, items: nextItems },
    character: {
      ...slot.character,
      titles: nextTitles,
      activeTitle: slot.character.activeTitle ?? def.rewardTitle,
      pitChampionCleared:
        tier === 'champion' ? true : slot.character.pitChampionCleared,
      reputation: {
        ...slot.character.reputation,
        factions: {
          ...slot.character.reputation.factions,
          grog_krag: prevRep + def.rewardRep,
        },
      },
    },
  };

  updated = applyWorldOutcome(updated, {
    goldDelta: def.rewardGold,
    xpDelta: def.waves * 40,
    renownDelta: 12,
    category: 'combat',
    chronicleText: `Conquered the Grog-Krag ${def.name} (${def.waves} waves)! Earned ${def.rewardGold}g and title "${def.rewardTitle}".`,
  });

  return awardGuildMerit(updated, def.rewardMerit, `${def.name} Victory`);
}

// ==========================================
// PETS & OPPOSITE-GENDER SOULMATE MARRIAGE
// ==========================================
export const COMPANION_GENDER_MAP: Record<CompanionRole, CharacterGender> = {
  shieldbearer: 'male',
  berserker: 'male',
  archer: 'female',
  mage: 'female',
};

export function setActivePet(
  slot: SaveSlotData,
  petId: PetId | null
): SaveSlotData {
  if (petId && !(slot.character.unlockedPets ?? []).includes(petId)) {
    return slot;
  }
  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      activePetId: petId,
    },
  };
}

export function canMarryCompanion(
  slot: SaveSlotData,
  comp: CompanionState
): { ok: boolean; reason?: string } {
  if (slot.character.spouseCompanionId) {
    return {
      ok: false,
      reason: `Already married to ${slot.character.spouseName ?? 'your spouse'}.`,
    };
  }
  const playerGender: CharacterGender = slot.character.gender ?? 'male';
  const compGender = COMPANION_GENDER_MAP[comp.role];
  if (playerGender === compGender) {
    return {
      ok: false,
      reason: `Soulmate Vows require an opposite-gender partner (${comp.name} is ${compGender}).`,
    };
  }
  if ((comp.bond ?? 10) < 100) {
    return {
      ok: false,
      reason: `Requires Bond 100/100 (Currently ${comp.bond ?? 10}/100).`,
    };
  }
  const hasRing = slot.inventory.items.some(
    (i) => i.templateId === 'vow_ring' && i.quantity > 0
  );
  if (!hasRing) {
    return {
      ok: false,
      reason: 'Requires a Ring of Eternal Vows (sold at Town Markets).',
    };
  }
  return { ok: true };
}

export function marryCompanion(
  slot: SaveSlotData,
  compId: string
): SaveSlotData {
  const comp = (slot.companions ?? []).find((c) => c.id === compId);
  if (!comp) return slot;
  const check = canMarryCompanion(slot, comp);
  if (!check.ok) return slot;

  let consumed = false;
  const nextItems = slot.inventory.items
    .map((i) => {
      if (!consumed && i.templateId === 'vow_ring') {
        consumed = true;
        return { ...i, quantity: i.quantity - 1 };
      }
      return i;
    })
    .filter((i) => i.quantity > 0);

  const nextTitles = slot.character.titles.includes('Soulbound Spouse')
    ? slot.character.titles
    : [...slot.character.titles, 'Soulbound Spouse'];

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: { ...slot.inventory, items: nextItems },
    character: {
      ...slot.character,
      spouseCompanionId: comp.id,
      spouseName: comp.name,
      spouseRole: comp.role,
      titles: nextTitles,
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-marry-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'milestone' as const,
        text: `Exchanged the Soulmate Vow with ${comp.name}! Soulbound Aura & Estate Presence unlocked.`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

// ==========================================
// ENDLESS SPIRE / ABYSSAL TOWER
// ==========================================
export interface SpireBiomeTheme {
  id: string;
  name: string;
  ambientTint: string;
  floorTint: string;
  enemyPool: string[];
  bossArchetypeId: string;
  bossName: string;
}

export const SPIRE_BIOMES: SpireBiomeTheme[] = [
  {
    id: 'ash_stone',
    name: 'Ash Stone',
    ambientTint: 'rgba(18, 15, 16, 0.36)',
    floorTint: 'rgba(120, 110, 102, 0.14)',
    enemyPool: ['ash_slime', 'goblin_scout', 'forest_bandit', 'dire_wolf'],
    bossArchetypeId: 'crag_ogre',
    bossName: 'Spire Warden: Ash Colossus',
  },
  {
    id: 'crystal_cavern',
    name: 'Subterranean Crystal',
    ambientTint: 'rgba(16, 28, 52, 0.40)',
    floorTint: 'rgba(72, 136, 210, 0.16)',
    enemyPool: ['stone_golem', 'dire_wolf', 'goblin_scout'],
    bossArchetypeId: 'stone_golem',
    bossName: 'Spire Warden: Prism Sentinel',
  },
  {
    id: 'bone_ruins',
    name: 'Bone Ruins',
    ambientTint: 'rgba(28, 22, 34, 0.44)',
    floorTint: 'rgba(188, 176, 154, 0.14)',
    enemyPool: ['giant_rat', 'forest_bandit', 'crag_ogre'],
    bossArchetypeId: 'minotaur',
    bossName: 'Spire Warden: Ossuary Ravager',
  },
  {
    id: 'demon_magma',
    name: 'Demon Magma',
    ambientTint: 'rgba(64, 18, 14, 0.40)',
    floorTint: 'rgba(218, 86, 36, 0.16)',
    enemyPool: ['crag_ogre', 'wyvern', 'lesser_demon'],
    bossArchetypeId: 'lesser_demon',
    bossName: 'Spire Warden: Cinder Baron',
  },
  {
    id: 'abyssal_void',
    name: 'Abyssal Void',
    ambientTint: 'rgba(14, 8, 28, 0.50)',
    floorTint: 'rgba(130, 58, 175, 0.16)',
    enemyPool: ['lesser_demon', 'minotaur', 'wyvern'],
    bossArchetypeId: 'archdemon_boss',
    bossName: 'Spire Warden: Void Sovereign',
  },
];

export interface SpireAffix {
  id: 'scorched_air' | 'blood_frenzy' | 'gloom';
  name: string;
  description: string;
}

export const SPIRE_AFFIXES: SpireAffix[] = [
  {
    id: 'scorched_air',
    name: 'Scorched Air',
    description: '+15% Attack Damage for enemies and hero.',
  },
  {
    id: 'blood_frenzy',
    name: 'Blood Frenzy',
    description: '+20% Crit Chance for all strikes.',
  },
  {
    id: 'gloom',
    name: 'Abyssal Gloom',
    description: 'Narrower torchlight visibility inside the Spire.',
  },
];

export interface SpireFloorConfig {
  floor: number;
  isBossFloor: boolean;
  biome: SpireBiomeTheme;
  affix: SpireAffix | null;
  enemyCount: number;
  hpScale: number;
  atkScale: number;
  enemyIds: string[];
}

export function getSpireFloorConfig(floor: number): SpireFloorConfig {
  const safeFloor = Math.max(1, floor);
  const blockIdx = Math.floor((safeFloor - 1) / 5);
  const biome = SPIRE_BIOMES[blockIdx % SPIRE_BIOMES.length];
  const isBossFloor = safeFloor % 5 === 0;
  const affix =
    safeFloor >= 6
      ? SPIRE_AFFIXES[(blockIdx - 1) % SPIRE_AFFIXES.length]
      : null;

  const hpScale = 1 + 0.08 * safeFloor;
  const atkScale = 1 + 0.05 * safeFloor;

  if (isBossFloor) {
    return {
      floor: safeFloor,
      isBossFloor: true,
      biome,
      affix,
      enemyCount: 3,
      hpScale,
      atkScale,
      enemyIds: [
        biome.bossArchetypeId,
        biome.enemyPool[0] ?? 'goblin_scout',
        biome.enemyPool[1] ?? 'dire_wolf',
      ],
    };
  }

  const enemyCount = Math.min(8, 4 + Math.floor((safeFloor % 5) + safeFloor / 12));
  const enemyIds: string[] = [];
  for (let i = 0; i < enemyCount; i++) {
    enemyIds.push(biome.enemyPool[(i + safeFloor) % biome.enemyPool.length]);
  }

  return {
    floor: safeFloor,
    isBossFloor: false,
    biome,
    affix,
    enemyCount,
    hpScale,
    atkScale,
    enemyIds,
  };
}

export function claimSpireBossChest(
  slot: SaveSlotData,
  floor: number
): { slot: SaveSlotData; rewardSummary: string } {
  const gold = 80 + floor * 25;
  const merit = 15 + Math.floor(floor / 5) * 8;
  const xp = 100 + floor * 15;

  const catalystPool = [
    'monster_core',
    'blood_vial',
    'cursed_skull',
    'ancient_core',
    'cursed_relic',
    'ogre_mutagen',
    'minotaur_horn',
  ];
  const gearPool = [
    'steel_greatsword',
    'steel_vambraces',
    'steel_plate_greaves',
    'elven_swiftboots',
    'dwarven_full_helm',
    'archmage_circlet',
  ];
  const dropId =
    Math.random() < 0.65
      ? catalystPool[Math.floor(Math.random() * catalystPool.length)]
      : gearPool[Math.floor(Math.random() * gearPool.length)];
  const tpl = ITEM_TEMPLATES[dropId];

  let nextItems = [...slot.inventory.items];
  if (tpl) {
    nextItems = mergeInventoryItem(nextItems, { ...tpl, quantity: 1 }, slot.slotId);
  }

  let updated: SaveSlotData = {
    ...slot,
    inventory: {
      ...slot.inventory,
      items: nextItems,
    },
  };

  updated = applyWorldOutcome(updated, {
    goldDelta: gold,
    xpDelta: xp,
    renownDelta: 10,
    category: 'combat',
    chronicleText: `Opened Spire Floor ${floor} Boss Chest: +${gold}g, +${merit} Merit${tpl ? `, and ${tpl.name}` : ''}.`,
  });
  updated = awardGuildMerit(updated, merit, `Spire Floor ${floor} Warden`);

  return {
    slot: updated,
    rewardSummary: `+${gold}g · +${merit} Guild Merit${tpl ? ` · ${tpl.name}` : ''}`,
  };
}

// ==========================================
// ALCHEMY GARDEN (PERSONAL ESTATE)
// ==========================================
export interface GardenSeedSpec {
  seedId: string;
  herbId: string;
  daysRequired: number;
  label: string;
}

export const GARDEN_SEED_SPECS: Record<string, GardenSeedSpec> = {
  seed_crimson_herb: {
    seedId: 'seed_crimson_herb',
    herbId: 'crimson_herb',
    daysRequired: 2,
    label: 'Crimson Herb',
  },
  seed_moonleaf: {
    seedId: 'seed_moonleaf',
    herbId: 'moonleaf',
    daysRequired: 2,
    label: 'Moonleaf',
  },
  seed_ember_root: {
    seedId: 'seed_ember_root',
    herbId: 'ember_root',
    daysRequired: 3,
    label: 'Ember Root',
  },
  seed_nightshade: {
    seedId: 'seed_nightshade',
    herbId: 'nightshade_lotus',
    daysRequired: 4,
    label: 'Nightshade Lotus',
  },
  seed_void_blossom: {
    seedId: 'seed_void_blossom',
    herbId: 'void_blossom',
    daysRequired: 5,
    label: 'Void Blossom',
  },
};

export function ensureGardenPlots(prop: PropertyState): GardenPlot[] {
  const existing = prop.gardenPlots ?? [];
  return Array.from({ length: 6 }, (_, idx) => {
    const found = existing.find((p) => p.plotIndex === idx);
    return (
      found ?? {
        plotIndex: idx,
        seedId: null,
        growthProgress: 0,
        daysRequired: 0,
        wateredToday: false,
        readyToHarvest: false,
      }
    );
  });
}

export function plantSeedInGarden(
  slot: SaveSlotData,
  plotIndex: number,
  seedId: string
): SaveSlotData {
  const spec = GARDEN_SEED_SPECS[seedId];
  const prop = getPropertyState(slot);
  if (!spec || !prop.estateUpgrades?.alchemy_garden) return slot;
  const seedItem = slot.inventory.items.find((i) => i.templateId === seedId);
  if (!seedItem || seedItem.quantity < 1) return slot;

  const plots = ensureGardenPlots(prop);
  const target = plots[plotIndex];
  if (!target || target.seedId) return slot;

  const nextItems = slot.inventory.items
    .map((i) => (i.id === seedItem.id ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  const nextPlots = plots.map((p) =>
    p.plotIndex === plotIndex
      ? {
          plotIndex,
          seedId,
          growthProgress: 0,
          daysRequired: spec.daysRequired,
          wateredToday: false,
          readyToHarvest: false,
        }
      : p
  );

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: { ...slot.inventory, items: nextItems },
    property: { ...prop, gardenPlots: nextPlots },
  };
}

export function waterGardenPlot(
  slot: SaveSlotData,
  plotIndex: number
): SaveSlotData {
  const prop = getPropertyState(slot);
  if (!prop.estateUpgrades?.alchemy_garden) return slot;
  const plots = ensureGardenPlots(prop);
  const target = plots[plotIndex];
  if (!target || !target.seedId || target.readyToHarvest || target.wateredToday) {
    return slot;
  }
  const nextPlots = plots.map((p) =>
    p.plotIndex === plotIndex ? { ...p, wateredToday: true } : p
  );
  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    property: { ...prop, gardenPlots: nextPlots },
  };
}

export function harvestGardenPlot(
  slot: SaveSlotData,
  plotIndex: number
): { slot: SaveSlotData; summary: string } {
  const prop = getPropertyState(slot);
  const plots = ensureGardenPlots(prop);
  const target = plots[plotIndex];
  if (!target || !target.seedId || !target.readyToHarvest) {
    return { slot, summary: '' };
  }
  const spec = GARDEN_SEED_SPECS[target.seedId];
  const herbTpl = spec ? ITEM_TEMPLATES[spec.herbId] : undefined;
  if (!spec || !herbTpl) return { slot, summary: '' };

  const hasSylvanPerk =
    slot.character.race === 'elf' ||
    (prop.ownedEstateZones ?? []).includes('sylvanreach');
  const yieldQty = hasSylvanPerk && Math.random() < 0.35 ? 2 : 1;

  let nextItems = mergeInventoryItem(
    slot.inventory.items,
    { ...herbTpl, quantity: yieldQty },
    slot.slotId
  );

  const notes: string[] = [`+${yieldQty} ${herbTpl.name}`];
  if (Math.random() < 0.25) {
    const seedTpl = ITEM_TEMPLATES[spec.seedId];
    if (seedTpl) {
      nextItems = mergeInventoryItem(
        nextItems,
        { ...seedTpl, quantity: 1 },
        slot.slotId
      );
      notes.push(`+1 ${seedTpl.name} (Seed Refund)`);
    }
  }
  if (spec.seedId === 'seed_void_blossom' && Math.random() < 0.22) {
    const catTpl = ITEM_TEMPLATES.monster_core ?? ITEM_TEMPLATES.blood_vial;
    if (catTpl) {
      nextItems = mergeInventoryItem(
        nextItems,
        { ...catTpl, quantity: 1 },
        slot.slotId
      );
      notes.push(`+1 ${catTpl.name}`);
    }
  }

  const nextPlots = plots.map((p) =>
    p.plotIndex === plotIndex
      ? {
          plotIndex,
          seedId: null,
          growthProgress: 0,
          daysRequired: 0,
          wateredToday: false,
          readyToHarvest: false,
        }
      : p
  );

  return {
    summary: `Harvested ${notes.join(', ')}!`,
    slot: {
      ...slot,
      updatedAt: new Date().toISOString(),
      inventory: { ...slot.inventory, items: nextItems },
      property: { ...prop, gardenPlots: nextPlots },
    },
  };
}

export function advanceGardenDay(
  slot: SaveSlotData,
  daysPassed = 1
): SaveSlotData {
  const prop = getPropertyState(slot);
  if (!prop.estateUpgrades?.alchemy_garden) return slot;
  const plots = ensureGardenPlots(prop);
  const hasSpouse = Boolean(slot.character.spouseCompanionId && slot.character.spouseName);
  let spouseTended = false;

  const nextPlots = plots.map((p) => {
    if (!p.seedId || p.readyToHarvest) return p;
    const step = p.wateredToday ? 2 : 1;
    const nextProgress = Math.min(
      p.daysRequired,
      p.growthProgress + step + Math.max(0, daysPassed - 1)
    );
    const ready = nextProgress >= p.daysRequired;
    if (!ready && hasSpouse) spouseTended = true;
    return {
      ...p,
      growthProgress: nextProgress,
      readyToHarvest: ready,
      wateredToday: !ready && hasSpouse,
    };
  });

  return {
    ...slot,
    property: {
      ...prop,
      gardenPlots: nextPlots,
      lastSpouseGardenNote: spouseTended
        ? `${slot.character.spouseName} tended the Alchemy Garden today.`
        : prop.lastSpouseGardenNote ?? null,
    },
  };
}
