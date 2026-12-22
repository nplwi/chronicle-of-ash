import { ITEM_TEMPLATES } from '../data/items';
import { getKingdomSovereignty, hasHomelandBlessing } from '../data/races';
import type {
  CityMarketState,
  MarketListing,
  NightAuctionState,
  SaveSlotData,
} from '../types/saveSlot';
import {
  applyWorldOutcome,
  getInventoryWeight,
  mergeInventoryItem,
} from './worldActions';

export interface SettlementMeta {
  id: string;
  name: string;
  subtitle: string;
  travelHours: number;
  staminaCost: number;
  hungerCost: number;
  lawful: boolean;
}

export const SETTLEMENTS: Record<string, SettlementMeta> = {
  ashford_outskirts: {
    id: 'ashford_outskirts',
    name: 'Ashford Outskirts',
    subtitle: 'Balanced human border town',
    travelHours: 4,
    staminaCost: 15,
    hungerCost: 10,
    lawful: true,
  },
  ironhold: {
    id: 'ironhold',
    name: 'Ironhold',
    subtitle: 'Dwarven fortress — cheap ore/weapons, costly wood/food',
    travelHours: 6,
    staminaCost: 24,
    hungerCost: 14,
    lawful: true,
  },
  sylvanreach: {
    id: 'sylvanreach',
    name: 'Sylvanreach',
    subtitle: 'Elven canopy — cheap timber/herbs/bows, costly metal',
    travelHours: 5,
    staminaCost: 20,
    hungerCost: 12,
    lawful: true,
  },
  shadowport: {
    id: 'shadowport',
    name: 'Shadowport',
    subtitle: 'Neutral Free Harbor — welcomes all races & Outlaws',
    travelHours: 6,
    staminaCost: 22,
    hungerCost: 14,
    lawful: false,
  },
  nocturnia: {
    id: 'nocturnia',
    name: 'Nocturnia',
    subtitle: 'Blood-Dominion — Vampire & Undead citadel (cheap blood/dark wares)',
    travelHours: 7,
    staminaCost: 24,
    hungerCost: 14,
    lawful: true,
  },
  grog_krag: {
    id: 'grog_krag',
    name: 'Grog-Krag',
    subtitle: 'War-Horde Fortress — Ogre & Goblin stronghold (cheap meats/heavy arms)',
    travelHours: 6,
    staminaCost: 25,
    hungerCost: 16,
    lawful: true,
  },
  ignis_abyss: {
    id: 'ignis_abyss',
    name: 'Ignis Citadel',
    subtitle: 'Abyssal Stronghold — Archdemon & Minotaur bastion (rare cores/relics)',
    travelHours: 8,
    staminaCost: 30,
    hungerCost: 18,
    lawful: true,
  },
};

function makeListing(
  itemId: string,
  basePrice: number,
  stock: number
): MarketListing {
  const tpl = ITEM_TEMPLATES[itemId];
  return {
    itemId,
    name: tpl?.name ?? itemId,
    basePrice,
    currentPrice: basePrice,
    stock,
  };
}

export function createDefaultCityMarket(
  locationId: string,
  day = 1
): CityMarketState {
  if (locationId === 'nocturnia') {
    return {
      locationId,
      lastUpdatedDay: day,
      listings: {
        blood_vial: makeListing('blood_vial', 55, 4),
        mana_potion: makeListing('mana_potion', 14, 8),
        cloth_hood: makeListing('cloth_hood', 14, 4),
        book_necromancy: makeListing('book_necromancy', 44, 2),
        cursed_skull: makeListing('cursed_skull', 68, 2),
        monster_core: makeListing('monster_core', 48, 3),
        abyssal_broth: makeListing('abyssal_broth', 42, 4),
      },
    };
  }
  if (locationId === 'grog_krag') {
    return {
      locationId,
      lastUpdatedDay: day,
      listings: {
        hearty_stew: makeListing('hearty_stew', 20, 8),
        tavern_stew: makeListing('tavern_stew', 10, 10),
        heavy_greataxe: makeListing('heavy_greataxe', 58, 3),
        boiled_leather_jerkin: makeListing('boiled_leather_jerkin', 24, 4),
        ogre_mutagen: makeListing('ogre_mutagen', 75, 2),
        minotaur_horn: makeListing('minotaur_horn', 70, 2),
        bog_iron_ore: makeListing('bog_iron_ore', 7, 10),
      },
    };
  }
  if (locationId === 'ignis_abyss') {
    return {
      locationId,
      lastUpdatedDay: day,
      listings: {
        monster_core: makeListing('monster_core', 45, 5),
        abyssal_core: makeListing('abyssal_core', 110, 2),
        demonbone_visage: makeListing('demonbone_visage', 105, 2),
        abyssal_armor: makeListing('abyssal_armor', 165, 1),
        health_potion: makeListing('health_potion', 18, 6),
        abyssal_broth: makeListing('abyssal_broth', 40, 5),
      },
    };
  }
  if (locationId === 'ironhold') {
    return {
      locationId,
      lastUpdatedDay: day,
      listings: {
        bog_iron_ore: makeListing('bog_iron_ore', 5, 18),
        timber: makeListing('timber', 9, 4),
        stale_bread: makeListing('stale_bread', 7, 5),
        rusty_shortsword: makeListing('rusty_shortsword', 20, 4),
        iron_longsword: makeListing('iron_longsword', 44, 3),
        heavy_greataxe: makeListing('heavy_greataxe', 65, 2),
        iron_cuirass: makeListing('iron_cuirass', 62, 2),
        iron_buckler: makeListing('iron_buckler', 26, 3),
        iron_nasal_helm: makeListing('iron_nasal_helm', 42, 2),
        iron_gauntlets: makeListing('iron_gauntlets', 38, 2),
        iron_sabaton: makeListing('iron_sabaton', 38, 2),
        ring_pack_mule: makeListing('ring_pack_mule', 48, 2),
      },
    };
  }
  if (locationId === 'sylvanreach') {
    return {
      locationId,
      lastUpdatedDay: day,
      listings: {
        timber: makeListing('timber', 3, 20),
        wild_herbs: makeListing('wild_herbs', 4, 16),
        bog_iron_ore: makeListing('bog_iron_ore', 14, 3),
        elven_bow: makeListing('elven_bow', 48, 3),
        apprentice_oak_staff: makeListing('apprentice_oak_staff', 42, 2),
        silk_scholar_robes: makeListing('silk_scholar_robes', 44, 2),
        leather_work_gloves: makeListing('leather_work_gloves', 24, 3),
        traveler_boots: makeListing('traveler_boots', 24, 3),
        healing_potion: makeListing('healing_potion', 18, 5),
        stale_bread: makeListing('stale_bread', 4, 10),
        seed_crimson_herb: makeListing('seed_crimson_herb', 10, 6),
        seed_moonleaf: makeListing('seed_moonleaf', 14, 6),
        root_turnip: makeListing('root_turnip', 3, 8),
        book_frost_nova: makeListing('book_frost_nova', 38, 2),
        book_sanctuary: makeListing('book_sanctuary', 34, 2),
      },
    };
  }
  if (locationId === 'shadowport') {
    return {
      locationId,
      lastUpdatedDay: day,
      listings: {
        monster_core: makeListing('monster_core', 65, 4),
        parrying_dagger: makeListing('parrying_dagger', 36, 3),
        arcane_grimoire: makeListing('arcane_grimoire', 70, 2),
        shadowstep_trousers: makeListing('shadowstep_trousers', 110, 1),
        blood_vial: makeListing('blood_vial', 55, 2),
        ogre_mutagen: makeListing('ogre_mutagen', 75, 2),
        cursed_skull: makeListing('cursed_skull', 68, 2),
        minotaur_horn: makeListing('minotaur_horn', 80, 2),
        ancient_core: makeListing('ancient_core', 140, 1),
        book_necromancy: makeListing('book_necromancy', 45, 2),
        book_flame: makeListing('book_flame', 34, 2),
        book_stealth: makeListing('book_stealth', 24, 2),
        book_shadow_dash: makeListing('book_shadow_dash', 34, 2),
        book_venom_strike: makeListing('book_venom_strike', 34, 2),
        fishing_rod: makeListing('fishing_rod', 24, 2),
        seed_nightshade: makeListing('seed_nightshade', 28, 4),
        seed_void_blossom: makeListing('seed_void_blossom', 48, 2),
      },
    };
  }

  // Ashford balanced market
  return {
    locationId: 'ashford_outskirts',
    lastUpdatedDay: day,
    listings: {
      stale_bread: makeListing('stale_bread', 4, 10),
      linen_bandage: makeListing('linen_bandage', 8, 6),
      bog_iron_ore: makeListing('bog_iron_ore', 9, 8),
      timber: makeListing('timber', 6, 10),
      wild_herbs: makeListing('wild_herbs', 7, 8),
      broom: makeListing('broom', 12, 4),
      fishing_rod: makeListing('fishing_rod', 22, 3),
      root_turnip: makeListing('root_turnip', 4, 10),
      rusty_hatchet: makeListing('rusty_hatchet', 18, 4),
      chipped_pickaxe: makeListing('chipped_pickaxe', 20, 4),
      rusty_shortsword: makeListing('rusty_shortsword', 28, 3),
      wooden_buckler: makeListing('wooden_buckler', 14, 3),
      cloth_hood: makeListing('cloth_hood', 10, 4),
      boiled_leather_cap: makeListing('boiled_leather_cap', 24, 2),
      leather_jerkin: makeListing('leather_jerkin', 36, 2),
      cloth_wraps: makeListing('cloth_wraps', 9, 4),
      patched_breeches: makeListing('patched_breeches', 9, 4),
      leather_leggings: makeListing('leather_leggings', 26, 2),
      worn_sandals: makeListing('worn_sandals', 8, 4),
      traveler_boots: makeListing('traveler_boots', 24, 2),
      copper_luck_ring: makeListing('copper_luck_ring', 22, 2),
      merchant_signet: makeListing('merchant_signet', 45, 2),
      vow_ring: makeListing('vow_ring', 85, 2),
      egg_emerald_slime: makeListing('egg_emerald_slime', 110, 1),
      bait_shadow_cat: makeListing('bait_shadow_cat', 125, 1),
      seed_crimson_herb: makeListing('seed_crimson_herb', 12, 5),
      seed_ember_root: makeListing('seed_ember_root', 22, 3),
    },
  };
}

export function ensureCityMarket(
  cityMarkets: Record<string, CityMarketState>,
  locationId: string,
  day: number
): CityMarketState {
  const existing = cityMarkets[locationId];
  const base = createDefaultCityMarket(locationId, day);
  if (!existing) return base;

  // Merge any missing listings (for older saves)
  const mergedListings: Record<string, MarketListing> = {
    ...base.listings,
    ...existing.listings,
  };
  return normalizeSingleMarket(
    { ...existing, listings: mergedListings },
    day
  );
}

function normalizeSingleMarket(
  market: CityMarketState,
  currentDay: number
): CityMarketState {
  if (currentDay <= market.lastUpdatedDay) return market;
  const daysElapsed = Math.min(10, currentDay - market.lastUpdatedDay);
  const nextListings: Record<string, MarketListing> = {};

  for (const [id, listing] of Object.entries(market.listings)) {
    let price = listing.currentPrice;
    for (let d = 0; d < daysElapsed; d++) {
      price = price + (listing.basePrice - price) * 0.25;
    }
    nextListings[id] = {
      ...listing,
      currentPrice: Math.max(1, Math.round(price)),
      stock: Math.max(2, listing.stock + (listing.stock < 5 ? daysElapsed : 0)),
    };
  }

  return {
    ...market,
    lastUpdatedDay: currentDay,
    listings: nextListings,
  };
}

export function buyFromCityMarket(
  slot: SaveSlotData,
  locationId: string,
  itemId: string,
  discountPct: number
): SaveSlotData {
  const market = ensureCityMarket(
    slot.worldState.cityMarkets,
    locationId,
    slot.worldState.day
  );
  const listing = market.listings[itemId];
  const tpl = ITEM_TEMPLATES[itemId];
  if (!listing || !tpl || listing.stock <= 0) return slot;

  const homelandMult = hasHomelandBlessing(slot.character.race, locationId)
    ? 0.75
    : 1;
  const price = Math.max(
    1,
    Math.round(listing.currentPrice * (1 - discountPct / 100) * homelandMult)
  );
  const currentWeight = getInventoryWeight(slot.inventory.items);
  if (
    slot.inventory.gold < price ||
    currentWeight + tpl.weight > slot.inventory.maxWeight
  ) {
    return slot;
  }

  const nextPrice = Math.min(
    Math.round(listing.basePrice * 2.5),
    Math.max(listing.currentPrice + 1, Math.round(listing.currentPrice * 1.08))
  );

  const nextMarket: CityMarketState = {
    ...market,
    listings: {
      ...market.listings,
      [itemId]: {
        ...listing,
        stock: listing.stock - 1,
        currentPrice: nextPrice,
      },
    },
  };

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    worldState: {
      ...slot.worldState,
      cityMarkets: {
        ...slot.worldState.cityMarkets,
        [locationId]: nextMarket,
      },
    },
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold - price,
      items: mergeInventoryItem(
        slot.inventory.items,
        { ...tpl, quantity: 1 },
        slot.slotId
      ),
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-buy-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId,
        category: 'market' as const,
        text: `Bought ${tpl.name} for ${price}g (local demand pushed price to ${nextPrice}g).`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export function sellToCityMarket(
  slot: SaveSlotData,
  locationId: string,
  inventoryItemId: string
): SaveSlotData {
  const item = slot.inventory.items.find((i) => i.id === inventoryItemId);
  if (!item) return slot;

  const market = ensureCityMarket(
    slot.worldState.cityMarkets,
    locationId,
    slot.worldState.day
  );
  const existingListing = market.listings[item.templateId];
  const baseSell = item.sellPrice ?? 2;
  const homelandSellMult = hasHomelandBlessing(slot.character.race, locationId)
    ? 1.2
    : 1;
  const sellPrice = Math.max(
    1,
    Math.round(
      (existingListing
        ? Math.max(1, Math.round(existingListing.currentPrice * 0.72))
        : baseSell) * homelandSellMult
    )
  );

  const nextItems = slot.inventory.items
    .map((i) =>
      i.id === inventoryItemId ? { ...i, quantity: i.quantity - 1 } : i
    )
    .filter((i) => i.quantity > 0);

  const nextEquipped = { ...slot.inventory.equipped };
  if (
    item.equipSlot &&
    nextEquipped[item.equipSlot] === item.id &&
    item.quantity - 1 <= 0
  ) {
    nextEquipped[item.equipSlot] = null;
  }

  let nextMarket = market;
  if (existingListing) {
    const droppedPrice = Math.max(
      Math.max(1, Math.round(existingListing.basePrice * 0.45)),
      Math.round(existingListing.currentPrice * 0.94)
    );
    nextMarket = {
      ...market,
      listings: {
        ...market.listings,
        [item.templateId]: {
          ...existingListing,
          stock: existingListing.stock + 1,
          currentPrice: droppedPrice,
        },
      },
    };
  }

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    worldState: {
      ...slot.worldState,
      cityMarkets: {
        ...slot.worldState.cityMarkets,
        [locationId]: nextMarket,
      },
    },
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold + sellPrice,
      items: nextItems,
      equipped: nextEquipped,
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-msell-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId,
        category: 'market' as const,
        text: `Sold ${item.name} in ${SETTLEMENTS[locationId]?.name ?? locationId} for ${sellPrice}g.`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export const DISGUISE_HEADGEAR_IDS = new Set([
  'cloth_hood',
  'boiled_leather_cap',
  'iron_nasal_helm',
  'dwarven_full_helm',
  'demonbone_visage',
]);

export function isPlayerDisguised(slot: SaveSlotData): boolean {
  const headId = slot.inventory.equipped.head;
  if (!headId) return false;
  const item = slot.inventory.items.find((i) => i.id === headId);
  return Boolean(item && DISGUISE_HEADGEAR_IDS.has(item.templateId));
}

export function getEffectiveKingdomReputation(
  slot: SaveSlotData,
  cityId: string
): number {
  const raw = slot.character.reputation.factions[cityId] ?? 0;
  return hasHomelandBlessing(slot.character.race, cityId)
    ? Math.max(35, raw)
    : raw;
}

export function getLawfulRaceMarkupPct(
  slot: SaveSlotData,
  cityId: string
): number {
  const settlement = SETTLEMENTS[cityId];
  const kingdom = getKingdomSovereignty(cityId);
  if (!settlement?.lawful || kingdom?.isNeutralFreeHarbor || isPlayerDisguised(slot)) {
    return 0;
  }
  if (hasHomelandBlessing(slot.character.race, cityId)) return 0;
  if (getEffectiveKingdomReputation(slot, cityId) >= 35) return 0;

  const { race } = slot.character;
  const hour = slot.worldState.hour;
  if (kingdom?.rivalRaces.includes(race)) return 35;
  if (race === 'archdemon') return 45;
  if (race === 'skeleton') return 35;
  if (race === 'vampire' && hour >= 6 && hour < 18) return 25;
  if (race === 'goblin') return 20;
  return 0;
}

export function buyFromRoyalQuartermaster(
  slot: SaveSlotData,
  cityId: string,
  itemId: string
): SaveSlotData {
  const kingdom = getKingdomSovereignty(cityId);
  const tpl = ITEM_TEMPLATES[itemId];
  if (!kingdom || !tpl || !kingdom.royalStock.includes(itemId)) return slot;

  const isNative = hasHomelandBlessing(slot.character.race, cityId);
  const isHonored = getEffectiveKingdomReputation(slot, cityId) >= 35;
  if (!isNative && !isHonored) return slot;

  const baseCost = Math.max(25, (tpl.sellPrice ?? 20) * 2);
  const price = isNative ? Math.round(baseCost * 0.75) : baseCost;
  const currentWeight = getInventoryWeight(slot.inventory.items);
  if (
    slot.inventory.gold < price ||
    currentWeight + tpl.weight > slot.inventory.maxWeight
  ) {
    return slot;
  }

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold - price,
      items: mergeInventoryItem(
        slot.inventory.items,
        { ...tpl, quantity: 1 },
        slot.slotId
      ),
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-royal-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: cityId,
        category: 'market' as const,
        text: `Requisitioned ${tpl.name} from ${kingdom.quartermasterName} for ${price}g.`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export function stealFromMerchant(
  slot: SaveSlotData,
  cityId: string,
  itemId: string
): { slot: SaveSlotData; success: boolean; message: string } {
  const tpl = ITEM_TEMPLATES[itemId];
  if (!tpl) return { slot, success: false, message: 'Item not found.' };

  const dex = slot.character.stats.dex;
  const stealthLvl = slot.character.skills.stealth?.level ?? 0;
  const disguised = isPlayerDisguised(slot);
  const chance = Math.min(
    88,
    22 + dex * 2.2 + stealthLvl * 4.5 + (disguised ? 10 : 0)
  );
  const success = Math.random() * 100 < chance;

  if (success) {
    const next = applyWorldOutcome(slot, {
      hoursCost: 1,
      xpDelta: 18,
      skillGrant: { id: 'stealth', name: 'Stealth', xp: 15 },
      category: 'labor',
      chronicleText: `Quietly pilfered 1x ${tpl.name} from the ${SETTLEMENTS[cityId]?.name ?? cityId} stall.`,
      addItem: { ...tpl, quantity: 1, stolen: true },
    });
    return {
      slot: next,
      success: true,
      message: `Stole 1x ${tpl.name} unseen! (${Math.round(chance)}% odds)`,
    };
  }

  const prevHeat = slot.character.reputation.wantedHeat ?? 0;
  const prevCityRep = slot.character.reputation.factions[cityId] ?? 0;
  const failed = applyWorldOutcome(slot, {
    hoursCost: 1,
    category: 'combat',
    chronicleText: `Caught stealing ${tpl.name} in ${SETTLEMENTS[cityId]?.name ?? cityId}! Town Guards alerted!`,
  });
  return {
    slot: {
      ...failed,
      character: {
        ...failed.character,
        reputation: {
          ...failed.character.reputation,
          infamy: failed.character.reputation.infamy + 10,
          wantedHeat: prevHeat + 25,
          factions: {
            ...failed.character.reputation.factions,
            [cityId]: prevCityRep - 15,
          },
        },
      },
    },
    success: false,
    message: `Caught red-handed! Guards are pursuing you (+25 Wanted Heat)!`,
  };
}

export function arrestPlayerToJail(slot: SaveSlotData): SaveSlotData {
  const heat = slot.character.reputation.wantedHeat ?? slot.character.reputation.infamy ?? 20;
  const rawFine = 15 + Math.floor(heat * 0.5);
  const diplomaticDiscount = hasHomelandBlessing(
    slot.character.race,
    slot.worldState.currentLocationId
  )
    ? 0.5
    : 1;
  const fine = Math.min(slot.inventory.gold, Math.round(rawFine * diplomaticDiscount));
  const confiscatedCount = slot.inventory.items
    .filter((i) => i.stolen)
    .reduce((acc, i) => acc + i.quantity, 0);
  const cleanItems = slot.inventory.items.filter((i) => !i.stolen);
  const sentenceHours = Math.max(12, Math.min(48, 12 + Math.round(heat * 0.6)));
  const bailGold = Math.max(25, 35 + Math.round(heat * 1.5));

  const nextEquipped = { ...slot.inventory.equipped };
  for (const [eqSlot, itemId] of Object.entries(nextEquipped)) {
    if (itemId && !cleanItems.some((i) => i.id === itemId)) {
      nextEquipped[eqSlot as keyof typeof nextEquipped] = null;
    }
  }

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    worldState: {
      ...slot.worldState,
      currentLocationId: 'town_jail',
      dungeonState: null,
      jailState: {
        cellLocked: true,
        sentenceHours,
        bailGold,
      },
    },
    character: {
      ...slot.character,
      vitals: {
        ...slot.character.vitals,
        hp: Math.max(10, Math.round(slot.character.vitals.maxHp * 0.35)),
      },
    },
    inventory: {
      ...slot.inventory,
      gold: Math.max(0, slot.inventory.gold - fine),
      items: cleanItems,
      equipped: nextEquipped,
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-arrest-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: 'town_jail',
        category: 'milestone' as const,
        text: `Arrested by Town Guards! Fined ${fine}g${confiscatedCount > 0 ? ` and ${confiscatedCount} stolen item(s) confiscated` : ''}. Companions wait outside the prison gates.`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export function clearOutlawBounty(
  slot: SaveSlotData,
  costGold: number
): SaveSlotData {
  if (slot.inventory.gold < costGold) return slot;
  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      reputation: {
        ...slot.character.reputation,
        infamy: 0,
        wantedHeat: 0,
        outlawStatus: false,
      },
    },
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold - costGold,
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-clear-bounty-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'market' as const,
        text: `Paid ${costGold}g to expunge your Outlaw bounty and Wanted records.`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export function travelToSettlement(
  slot: SaveSlotData,
  targetId: string
): { slot: SaveSlotData; blockedReason?: string; ambushNote?: string } {
  const dest = SETTLEMENTS[targetId];
  if (!dest) return { slot };

  // Outsider Gate Checks: Rival/monstrous races barred unless disguised, Stealth >= 2, or Honored
  const stealthLvl = slot.character.skills.stealth?.level ?? 0;
  const disguised = isPlayerDisguised(slot);
  const kingdom = getKingdomSovereignty(targetId);
  const isNative = hasHomelandBlessing(slot.character.race, targetId);
  const isRival = Boolean(
    kingdom && !kingdom.isNeutralFreeHarbor && kingdom.rivalRaces.includes(slot.character.race)
  );
  const isHonored = getEffectiveKingdomReputation(slot, targetId) >= 35;

  if (isRival && !isNative && !disguised && stealthLvl < 2 && !isHonored) {
    return {
      slot,
      blockedReason: `Gate sentries at ${dest.name} challenge ${slot.character.race} outsiders! Wear a hood/helm disguise, learn [Stealth] Lv. 2, earn Honored reputation, or visit Shadowport.`,
    };
  }

  const ambushChance =
    slot.worldState.activeEvent?.kind === 'bandit_raid' ? 0.58 : 0.28;
  const ambush = Math.random() < ambushChance;
  const ambushHpLoss = ambush ? Math.min(slot.character.vitals.hp - 1, 12) : 0;
  const ambushGoldLoss = ambush
    ? Math.min(slot.inventory.gold, Math.ceil(slot.inventory.gold * 0.1))
    : 0;
  const ambushNote = ambush
    ? `Road Ambush! Fended off highwaymen along the pass (-${ambushHpLoss} HP, -${ambushGoldLoss}g).`
    : undefined;

  let next = applyWorldOutcome(slot, {
    hoursCost: dest.travelHours,
    staminaDelta: -dest.staminaCost,
    hungerDelta: -dest.hungerCost,
    hpDelta: -ambushHpLoss,
    goldDelta: -ambushGoldLoss,
    xpDelta: ambush ? 25 : 8,
    category: ambush ? 'combat' : 'travel',
    chronicleText:
      ambushNote ??
      `Traveled overland to ${dest.name} (${dest.travelHours}h journey).`,
  });

  const normalizedMarket = ensureCityMarket(
    next.worldState.cityMarkets,
    targetId,
    next.worldState.day
  );

  next = {
    ...next,
    worldState: {
      ...next.worldState,
      currentLocationId: targetId,
      cityMarkets: {
        ...next.worldState.cityMarkets,
        [targetId]: normalizedMarket,
      },
    },
  };

  return { slot: next, ambushNote };
}

// ==========================================
// SHADOWPORT NIGHT BROKER & BLIND AUCTION (21:00 - 04:00)
// ==========================================
export const NIGHT_BROKER_POOL: { itemId: string; price: number }[] = [
  { itemId: 'royal_pardon_scroll', price: 140 },
  { itemId: 'blood_vial', price: 85 },
  { itemId: 'cursed_skull', price: 95 },
  { itemId: 'ogre_mutagen', price: 110 },
  { itemId: 'minotaur_horn', price: 105 },
  { itemId: 'ancient_core', price: 135 },
  { itemId: 'cursed_relic', price: 160 },
  { itemId: 'monster_core', price: 65 },
  { itemId: 'book_necromancy', price: 70 },
  { itemId: 'book_whirlwind', price: 60 },
  { itemId: 'egg_emerald_slime', price: 110 },
  { itemId: 'egg_baby_drake', price: 150 },
  { itemId: 'bait_shadow_cat', price: 125 },
  { itemId: 'egg_moon_owl', price: 135 },
];

export function getNightBrokerStock(
  day: number
): { itemId: string; price: number }[] {
  const rot = day % NIGHT_BROKER_POOL.length;
  const rotated = [
    ...NIGHT_BROKER_POOL.slice(rot),
    ...NIGHT_BROKER_POOL.slice(0, rot),
  ];
  // Always keep Royal Pardon Scroll available + 5 rotating rare wares
  const pardon = NIGHT_BROKER_POOL[0];
  const picks = rotated.filter((x) => x.itemId !== 'royal_pardon_scroll').slice(0, 5);
  return [pardon, ...picks];
}

export function buyFromNightBroker(
  slot: SaveSlotData,
  itemId: string,
  price: number
): SaveSlotData {
  const tpl = ITEM_TEMPLATES[itemId];
  if (!tpl || slot.inventory.gold < price) return slot;
  const curW = getInventoryWeight(slot.inventory.items);
  if (curW + tpl.weight > slot.inventory.maxWeight) return slot;
  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold - price,
      items: mergeInventoryItem(
        slot.inventory.items,
        { ...tpl, quantity: 1 },
        slot.slotId
      ),
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-nb-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'market' as const,
        text: `Bought ${tpl.name} from Shadowport’s Night Broker for ${price}g.`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

const AUCTION_LOT_POOL = [
  { itemId: 'abyssal_core', startBid: 110 },
  { itemId: 'arena_champion_axe', startBid: 160 },
  { itemId: 'royal_pardon_scroll', startBid: 95 },
  { itemId: 'cursed_relic', startBid: 130 },
  { itemId: 'ancient_core', startBid: 120 },
  { itemId: 'blood_vial', startBid: 75 },
];

const NPC_BIDDERS = ['Lord Vesper', 'Broker Vane', 'Warchief Gorgutz', 'Lady Carmilla'];

export function ensureNightAuction(slot: SaveSlotData): NightAuctionState {
  const cur = slot.worldState.nightAuction;
  if (cur && cur.day === slot.worldState.day) return cur;
  const pick = AUCTION_LOT_POOL[slot.worldState.day % AUCTION_LOT_POOL.length];
  return {
    day: slot.worldState.day,
    itemId: pick.itemId,
    currentBid: pick.startBid,
    highBidder: NPC_BIDDERS[slot.worldState.day % NPC_BIDDERS.length],
    playerBid: false,
    settled: false,
  };
}

export function placeNightAuctionBid(
  slot: SaveSlotData,
  increment = 25
): { slot: SaveSlotData; message: string } {
  const auction = ensureNightAuction(slot);
  if (auction.settled) {
    return { slot, message: 'Tonight’s Dark Auction has already concluded.' };
  }
  const myBid = auction.currentBid + increment;
  if (slot.inventory.gold < myBid) {
    return { slot, message: `Need ${myBid}g to outbid ${auction.highBidder}.` };
  }

  // 45% chance an NPC counter-bids once; otherwise player holds the winning bid!
  const npcCounter = Math.random() < 0.45 && myBid < 420;
  if (npcCounter) {
    const rival = NPC_BIDDERS[(slot.worldState.day + myBid) % NPC_BIDDERS.length];
    const rivalBid = myBid + 20;
    const nextAuction: NightAuctionState = {
      ...auction,
      currentBid: rivalBid,
      highBidder: rival,
      playerBid: false,
    };
    return {
      slot: {
        ...slot,
        worldState: { ...slot.worldState, nightAuction: nextAuction },
      },
      message: `${rival} immediately raised the bid to ${rivalBid}g!`,
    };
  }

  const nextAuction: NightAuctionState = {
    ...auction,
    currentBid: myBid,
    highBidder: slot.character.name,
    playerBid: true,
  };
  return {
    slot: {
      ...slot,
      worldState: { ...slot.worldState, nightAuction: nextAuction },
    },
    message: `You hold the high bid at ${myBid}g! Settle before dawn (04:00) to claim.`,
  };
}

export function claimNightAuction(slot: SaveSlotData): SaveSlotData {
  const auction = ensureNightAuction(slot);
  if (auction.settled || !auction.playerBid) return slot;
  if (slot.inventory.gold < auction.currentBid) return slot;
  const tpl = ITEM_TEMPLATES[auction.itemId];
  if (!tpl) return slot;

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    worldState: {
      ...slot.worldState,
      nightAuction: { ...auction, settled: true },
    },
    inventory: {
      ...slot.inventory,
      gold: slot.inventory.gold - auction.currentBid,
      items: mergeInventoryItem(
        slot.inventory.items,
        { ...tpl, quantity: 1 },
        slot.slotId
      ),
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-auc-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'market' as const,
        text: `Won ${tpl.name} at Shadowport’s Blind Dark Auction for ${auction.currentBid}g!`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}
