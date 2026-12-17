import type { SaveSlotData } from '../types/saveSlot';

export type ObeliskBonusType = 'maxHp' | 'maxMp' | 'statPoint' | 'critPct';

export interface AncientObeliskDef {
  id: string;
  zoneId: string;
  name: string;
  loreTitle: string;
  loreText: string;
  bonusType: ObeliskBonusType;
  bonusValue: number;
  bonusLabel: string;
}

export const ANCIENT_OBELISKS: AncientObeliskDef[] = [
  {
    id: 'obelisk_ashford',
    zoneId: 'ashford_outskirts',
    name: 'Obelisk of the First Hearth',
    loreTitle: 'Age of Embers — I: The Grey Marches',
    loreText:
      'Before Ashford raised its stone gates, wanderers gathered around an undying kiln-stone to outlast the first Ashfall.',
    bonusType: 'maxHp',
    bonusValue: 5,
    bonusLabel: '+5 Max HP',
  },
  {
    id: 'obelisk_woods',
    zoneId: 'whispering_woods',
    name: 'Obelisk of Whispering Roots',
    loreTitle: 'Age of Embers — II: The Canopy Pact',
    loreText:
      'Elven wardens bound rogue spirits beneath these pines with silver runes that still hum at midnight.',
    bonusType: 'critPct',
    bonusValue: 2,
    bonusLabel: '+2% Crit Chance',
  },
  {
    id: 'obelisk_crags',
    zoneId: 'scorched_crags',
    name: 'Obelisk of Shattered Basalt',
    loreTitle: 'Age of Embers — III: The Cinder Rift',
    loreText:
      'When the northern mountain split, molten slag rained for forty nights, birthing the Crag Ogres and Stone Golems.',
    bonusType: 'maxHp',
    bonusValue: 5,
    bonusLabel: '+5 Max HP',
  },
  {
    id: 'obelisk_rift',
    zoneId: 'abyssal_rift',
    name: 'Obelisk of the Sundered Seal',
    loreTitle: 'Age of Embers — IV: The Abyssal Crown',
    loreText:
      'Malakor’s first incursion tore the sky crimson; only a few bloodline altars survived the sealing.',
    bonusType: 'statPoint',
    bonusValue: 1,
    bonusLabel: '+1 Stat Point',
  },
  {
    id: 'obelisk_ironhold',
    zoneId: 'ironhold',
    name: 'Obelisk of the Runic Anvil',
    loreTitle: 'Chronicles of Stone — I: Ironhold’s Founding',
    loreText:
      'Dwarven runesmiths poured their own memories into living granite, awakening the first Golem sentinels.',
    bonusType: 'statPoint',
    bonusValue: 1,
    bonusLabel: '+1 Stat Point',
  },
  {
    id: 'obelisk_sylvan',
    zoneId: 'sylvanreach',
    name: 'Obelisk of Starlight Dew',
    loreTitle: 'Chronicles of Leaf — II: The Moon-Weavers',
    loreText:
      'Sylvanreach’s high canopies drink starlight directly, sustaining elven mages through centuries of ash.',
    bonusType: 'maxMp',
    bonusValue: 5,
    bonusLabel: '+5 Max MP',
  },
  {
    id: 'obelisk_nocturnia',
    zoneId: 'nocturnia',
    name: 'Obelisk of Eternal Twilight',
    loreTitle: 'Sanguine Codex — I: The Veiled Spire',
    loreText:
      'Vampire lords wove a perpetual twilight shroud above Nocturnia so neither fang nor bone would burn at noon.',
    bonusType: 'maxMp',
    bonusValue: 5,
    bonusLabel: '+5 Max MP',
  },
  {
    id: 'obelisk_grog',
    zoneId: 'grog_krag',
    name: 'Obelisk of the Blood-Tusk',
    loreTitle: 'Horde Saga — I: The Iron Pit',
    loreText:
      'Ogre warlords and goblin raiders forged an unlikely truce upon this monolith, swearing strength above gold.',
    bonusType: 'critPct',
    bonusValue: 2,
    bonusLabel: '+2% Crit Chance',
  },
  {
    id: 'obelisk_ignis',
    zoneId: 'ignis_abyss',
    name: 'Obelisk of Molten Sovereignty',
    loreTitle: 'Abyssal Codex — II: The Obsidian Throne',
    loreText:
      'Carved from cooled magma, this spire marks the pact between Archdemon sorcerers and Minotaur legions.',
    bonusType: 'statPoint',
    bonusValue: 1,
    bonusLabel: '+1 Stat Point',
  },
  {
    id: 'obelisk_shadowport',
    zoneId: 'shadowport',
    name: 'Obelisk of the Free Tide',
    loreTitle: 'Harbor Ledger — I: The Unbound Charter',
    loreText:
      'Exiles of every bloodline raised this sea-worn stone to declare Shadowport a haven beyond king or crown.',
    bonusType: 'maxHp',
    bonusValue: 5,
    bonusLabel: '+5 Max HP',
  },
];

export const OBELISK_BY_ID: Record<string, AncientObeliskDef> =
  Object.fromEntries(ANCIENT_OBELISKS.map((o) => [o.id, o]));

export function awakenAncientObelisk(
  slot: SaveSlotData,
  obeliskId: string
): SaveSlotData {
  const def = OBELISK_BY_ID[obeliskId];
  const awakened = slot.character.awakenedObelisks ?? [];
  if (!def || awakened.includes(obeliskId)) return slot;

  let maxHp = slot.character.vitals.maxHp;
  let hp = slot.character.vitals.hp;
  let maxMp = slot.character.vitals.maxMp;
  let mp = slot.character.vitals.mp;
  let statPoints = slot.character.statPoints;

  if (def.bonusType === 'maxHp') {
    maxHp += def.bonusValue;
    hp += def.bonusValue;
  } else if (def.bonusType === 'maxMp') {
    maxMp += def.bonusValue;
    mp += def.bonusValue;
  } else if (def.bonusType === 'statPoint') {
    statPoints += def.bonusValue;
  }

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      statPoints,
      awakenedObelisks: [...awakened, obeliskId],
      vitals: {
        ...slot.character.vitals,
        maxHp,
        hp,
        maxMp,
        mp,
      },
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-obelisk-${obeliskId}-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'milestone' as const,
        text: `Awakened ${def.name} (${def.loreTitle}) — Gained ${def.bonusLabel}!`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}
