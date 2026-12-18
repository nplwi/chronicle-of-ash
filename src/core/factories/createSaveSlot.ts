import { ITEM_TEMPLATES } from '../data/items';
import { DEFAULT_LOCATION_ID } from '../data/locations';
import type {
  CharacterGender,
  HallOfFameEntry,
  InventoryItem,
  RaceId,
  SaveSlotData,
  SlotId,
} from '../types/saveSlot';

export interface LegacyLineageInput {
  ancestor: HallOfFameEntry;
  heirloomTemplateId?: string | null;
  heirloomItemKey?: string | null;
  dynastyName?: string | null;
}

export function createInitialSaveSlot(
  slotId: SlotId,
  rawName: string,
  ironman = false,
  gender: CharacterGender = 'male',
  legacy?: LegacyLineageInput | null
): SaveSlotData {
  const name = rawName.trim() || 'Wanderer';
  const now = new Date().toISOString();
  const characterId = `char-${slotId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const baseStat = legacy ? 7 : 5;
  const startingGold = legacy ? 150 : 0;
  const generation = legacy ? (legacy.ancestor.generation ?? 1) + 1 : 1;
  const inheritedRace: RaceId = legacy
    ? (legacy.ancestor.lastRace ?? legacy.ancestor.race)
    : 'human';
  const dynastyName = legacy
    ? legacy.dynastyName?.trim() || legacy.ancestor.dynastyName || null
    : null;

  const tatteredOutfit: InventoryItem = {
    id: `item-tattered-cloth-${slotId}`,
    templateId: 'tattered_cloth_outfit',
    name: 'Tattered Cloth Outfit',
    category: 'clothing',
    quantity: 1,
    weight: 1.5,
    equipSlot: 'body',
    description:
      'Threadbare linen tunic and patched breeches, stained with road dust and old ash. Offers no real protection.',
  };

  const startingItems: InventoryItem[] = [tatteredOutfit];
  let heirloomName: string | null = null;
  if (legacy?.heirloomTemplateId) {
    const tpl = ITEM_TEMPLATES[legacy.heirloomTemplateId];
    if (tpl) {
      const archivedEntry = legacy.ancestor.archivedItems?.find(
        (h) =>
          (legacy.heirloomItemKey && h.itemKey === legacy.heirloomItemKey) ||
          h.templateId === tpl.templateId
      );
      const ancestralEntry = legacy.ancestor.heirloomLoadout?.find(
        (h) => h.templateId === tpl.templateId
      );
      heirloomName = tpl.name;
      startingItems.push({
        ...tpl,
        id: `item-heirloom-${slotId}-${Date.now()}`,
        quantity: 1,
        enchantment:
          archivedEntry?.enchantment ?? ancestralEntry?.enchantment ?? undefined,
        heirloomFrom: {
          ancestorId: legacy.ancestor.id,
          ancestorName: legacy.ancestor.name,
          generation: legacy.ancestor.generation ?? 1,
          dynastyName,
          itemKey:
            legacy.heirloomItemKey ??
            archivedEntry?.itemKey ??
            tpl.templateId,
        },
      });
    }
  }

  return {
    slotId,
    createdAt: now,
    updatedAt: now,
    ironman,
    worldState: {
      day: 1,
      hour: 8,
      weather: 'overcast',
      currentLocationId: DEFAULT_LOCATION_ID,
      cityMarkets: {
        ashford_outskirts: {
          locationId: 'ashford_outskirts',
          lastUpdatedDay: 1,
          listings: {
            stale_bread: {
              itemId: 'stale_bread',
              name: 'Stale Bread',
              basePrice: 4,
              currentPrice: 4,
              stock: 10,
            },
            linen_bandage: {
              itemId: 'linen_bandage',
              name: 'Linen Bandage',
              basePrice: 8,
              currentPrice: 8,
              stock: 3,
            },
          },
        },
      },
    },
    character: {
      characterId,
      parentId: legacy ? (legacy.ancestor.characterId ?? legacy.ancestor.id) : null,
      dynastyName,
      name,
      gender,
      race: inheritedRace,
      originRace: inheritedRace,
      level: 1,
      xp: 0,
      statPoints: 0,
      skillPoints: 0,
      stats: {
        str: baseStat,
        agi: baseStat,
        vit: baseStat,
        int: baseStat,
        dex: baseStat,
        cha: baseStat,
      },
      vitals: {
        hp: legacy ? 70 : 50,
        maxHp: legacy ? 70 : 50,
        mp: legacy ? 35 : 25,
        maxMp: legacy ? 35 : 25,
        stamina: 100,
        maxStamina: 100,
        hunger: 100,
      },
      skills: {},
      titles: [],
      activeTitle: null,
      generation,
      ancestorName: legacy ? legacy.ancestor.name : null,
      discoveredRaces: [inheritedRace],
      reputation: {
        renown: 0,
        infamy: 0,
        factions: {},
      },
      trainingQuests: {},
      monsterKills: 0,
      hotbar: [null, null, 'item:stale_bread', 'item:linen_bandage'],
      skillHotbar: [null, null, null],
      activeBuffs: [],
    },
    inventory: {
      gold: startingGold,
      maxWeight: legacy ? 34 : 30,
      items: startingItems,
      equipped: {
        head: null,
        body: tatteredOutfit.id,
        hands: null,
        legs: null,
        feet: null,
        mainHand: null,
        offHand: null,
        accessory: null,
      },
    },
    chronicles: [
      {
        id: `chronicle-${slotId}-1`,
        day: 1,
        hour: 8,
        locationId: DEFAULT_LOCATION_ID,
        category: 'arrival',
        text: legacy
          ? `${name} (Gen. ${generation}, heir of ${legacy.ancestor.name}) arrived at Ashford Outskirts with 150g, Legacy Blessing (+2 All Stats)${heirloomName ? `, and the heirloom ${heirloomName}` : ''}.`
          : `${name} arrived at the Ashford Outskirts with empty pockets, wearing only a tattered cloth outfit.`,
      },
    ],
  };
}
