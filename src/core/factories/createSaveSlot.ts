import { DEFAULT_LOCATION_ID } from '../data/locations';
import type {
  CharacterGender,
  InventoryItem,
  SaveSlotData,
  SlotId,
} from '../types/saveSlot';

export function createInitialSaveSlot(
  slotId: SlotId,
  rawName: string,
  ironman = false,
  gender: CharacterGender = 'male'
): SaveSlotData {
  const name = rawName.trim() || 'Wanderer';
  const now = new Date().toISOString();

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
      name,
      gender,
      race: 'human',
      level: 1,
      xp: 0,
      statPoints: 0,
      skillPoints: 0,
      stats: {
        str: 5,
        agi: 5,
        vit: 5,
        int: 5,
        dex: 5,
        cha: 5,
      },
      vitals: {
        hp: 50,
        maxHp: 50,
        mp: 25,
        maxMp: 25,
        stamina: 100,
        maxStamina: 100,
        hunger: 100,
      },
      skills: {},
      titles: [],
      activeTitle: null,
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
      gold: 0,
      maxWeight: 30,
      items: [tatteredOutfit],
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
        text: `${name} arrived at the Ashford Outskirts with empty pockets, wearing only a tattered cloth outfit.`,
      },
    ],
  };
}
