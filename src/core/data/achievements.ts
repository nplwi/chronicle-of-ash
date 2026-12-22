import type {
  AchievementId,
  CompendiumData,
  RaceId,
  SaveSlotData,
} from '../types/saveSlot';

export interface AchievementDef {
  id: AchievementId;
  name: string;
  titleReward: string;
  description: string;
}

export const RULING_KINGDOM_ZONES = [
  'ashford_outskirts',
  'ironhold',
  'sylvanreach',
  'nocturnia',
  'grog_krag',
  'ignis_abyss',
] as const;

export const ALL_PLAYABLE_RACES: RaceId[] = [
  'human',
  'goblin',
  'dwarf',
  'elf',
  'vampire',
  'skeleton',
  'ogre',
  'minotaur',
  'golem',
  'archdemon',
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'master_of_all_blood',
    name: 'Master of All Blood',
    titleReward: 'Chameleon of Ash',
    description: 'Transform into all 10 playable races.',
  },
  {
    id: 'shadow_outlaw',
    name: 'Shadow Outlaw',
    titleReward: 'Shadow Outlaw',
    description: 'Escape from Town Jail 3 times.',
  },
  {
    id: 'royal_architect',
    name: 'Royal Architect',
    titleReward: 'Royal Architect',
    description: 'Own personal estates in all 6 ruling kingdoms.',
  },
  {
    id: 'merchant_prince',
    name: 'Merchant Prince',
    titleReward: 'Merchant Prince',
    description: 'Amass 10,000g or more in your coin purse.',
  },
  {
    id: 'pit_legend',
    name: 'Pit Legend',
    titleReward: 'Pit Legend',
    description: 'Clear the Blood Champion tier in the Grog-Krag Arena.',
  },
  {
    id: 'abyss_conqueror',
    name: 'Abyss Conqueror',
    titleReward: 'Abyss Conqueror',
    description: 'Defeat the Sanctum Overlord in the Abyssal Sanctum.',
  },
  {
    id: 'lore_seeker',
    name: 'Lore Seeker',
    titleReward: 'Lore Seeker',
    description: 'Awaken all 10 Ancient Obelisks across the world.',
  },
  {
    id: 'soulbound',
    name: 'Soulbound',
    titleReward: 'Soulbound Heart',
    description: 'Complete a Soulmate marriage ceremony.',
  },
  {
    id: 'spire_ascendant',
    name: 'Spire Ascendant',
    titleReward: 'Spire Ascendant',
    description: 'Reach Floor 10 in the Endless Spire.',
  },
  {
    id: 'abyssal_climber',
    name: 'Abyssal Climber',
    titleReward: 'Abyssal Climber',
    description: 'Reach Floor 25 in the Endless Spire.',
  },
  {
    id: 'eternal_sovereign',
    name: 'Eternal Sovereign',
    titleReward: 'Eternal Sovereign',
    description: 'Reach Floor 50 in the Endless Spire.',
  },
];

export const ACHIEVEMENT_BY_ID: Record<AchievementId, AchievementDef> =
  Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a])) as Record<
    AchievementId,
    AchievementDef
  >;

export function evaluateAchievementProgress(
  slot: SaveSlotData,
  compendium?: CompendiumData
): Record<AchievementId, boolean> {
  const char = slot.character;
  const raceSet = new Set<RaceId>([
    'human',
    char.race,
    ...(char.discoveredRaces ?? []),
    ...(Object.keys(compendium?.discoveredRaces ?? {}) as RaceId[]),
  ]);
  const ownedEstates = new Set(slot.property?.ownedEstateZones ?? []);
  const obelisks = new Set(char.awakenedObelisks ?? []);

  return {
    master_of_all_blood: ALL_PLAYABLE_RACES.every((r) => raceSet.has(r)),
    shadow_outlaw: (char.jailEscapeCount ?? 0) >= 3,
    royal_architect: RULING_KINGDOM_ZONES.every((z) => ownedEstates.has(z)),
    merchant_prince: slot.inventory.gold >= 10000,
    pit_legend:
      Boolean(char.pitChampionCleared) ||
      char.titles.includes('Blood Champion'),
    abyss_conqueror: Boolean(char.abyssConquered),
    lore_seeker: obelisks.size >= 10,
    soulbound: Boolean(char.spouseCompanionId),
    spire_ascendant: (slot.spireHighestFloor ?? 0) >= 10,
    abyssal_climber: (slot.spireHighestFloor ?? 0) >= 25,
    eternal_sovereign: (slot.spireHighestFloor ?? 0) >= 50,
  };
}

export function applyAchievementUnlocks(
  slot: SaveSlotData,
  compendium?: CompendiumData
): { slot: SaveSlotData; newlyUnlocked: AchievementDef[] } {
  const progress = evaluateAchievementProgress(slot, compendium);
  const existing = new Set<AchievementId>(
    slot.character.unlockedAchievements ?? []
  );
  const newlyUnlocked: AchievementDef[] = [];

  for (const def of ACHIEVEMENTS) {
    if (progress[def.id] && !existing.has(def.id)) {
      existing.add(def.id);
      newlyUnlocked.push(def);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { slot, newlyUnlocked };
  }

  const nextTitles = [...slot.character.titles];
  const newChronicles = [...slot.chronicles];

  for (const def of newlyUnlocked) {
    if (!nextTitles.includes(def.titleReward)) {
      nextTitles.push(def.titleReward);
    }
    newChronicles.unshift({
      id: `chronicle-${slot.slotId}-deed-${def.id}-${Date.now()}`,
      day: slot.worldState.day,
      hour: slot.worldState.hour,
      locationId: slot.worldState.currentLocationId,
      category: 'milestone',
      text: `Deed Unlocked: "${def.name}" — Earned title "${def.titleReward}"!`,
    });
  }

  return {
    newlyUnlocked,
    slot: {
      ...slot,
      character: {
        ...slot.character,
        unlockedAchievements: Array.from(existing),
        titles: nextTitles,
      },
      chronicles: newChronicles.slice(0, 100),
    },
  };
}
