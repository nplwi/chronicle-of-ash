import { consumeTemplateItems } from '../engine/worldActions';
import type { RaceId, SaveSlotData, StatKey } from '../types/saveSlot';

export interface RaceEvolutionRule {
  raceId: RaceId;
  name: string;
  minLevel: number;
  requiredStats: Partial<Record<StatKey, number>>;
  requiredSkillId?: string;
  catalystTemplateId?: string;
  catalystName?: string;
  summary: string;
}

export const RACE_EVOLUTIONS: RaceEvolutionRule[] = [
  {
    raceId: 'goblin',
    name: 'Goblin',
    minLevel: 10,
    requiredStats: { dex: 14, agi: 14 },
    summary: 'High stealth/crit & cheap upkeep, lower lawful reputation.',
  },
  {
    raceId: 'dwarf',
    name: 'Dwarf',
    minLevel: 15,
    requiredStats: { str: 15, vit: 15 },
    summary: 'Superior crafting quality & resistance, slower walk speed.',
  },
  {
    raceId: 'elf',
    name: 'Elf',
    minLevel: 15,
    requiredStats: { agi: 15, int: 15 },
    summary: 'High magic/ranged accuracy & MP surge, lower base HP.',
  },
  {
    raceId: 'vampire',
    name: 'Vampire',
    minLevel: 20,
    requiredStats: { agi: 15 },
    catalystTemplateId: 'blood_vial',
    catalystName: 'Blood Vial',
    summary: '15% lifesteal & night surge; burns in daylight (06:00–17:59).',
  },
  {
    raceId: 'skeleton',
    name: 'Skeleton',
    minLevel: 20,
    requiredStats: {},
    requiredSkillId: 'dark_necromancy',
    catalystTemplateId: 'cursed_skull',
    catalystName: 'Cursed Skull',
    summary: 'Immune to hunger/poison/sleep; barred from lawful human gates.',
  },
  {
    raceId: 'ogre',
    name: 'Ogre',
    minLevel: 25,
    requiredStats: { str: 25 },
    catalystTemplateId: 'ogre_mutagen',
    catalystName: 'Ogre Mutagen',
    summary: '+50% Max HP, 2H weapons in 1H, no human armor, 2.5x hunger.',
  },
  {
    raceId: 'minotaur',
    name: 'Minotaur',
    minLevel: 25,
    requiredStats: { str: 22, vit: 20 },
    catalystTemplateId: 'minotaur_horn',
    catalystName: 'Minotaur Horn',
    summary: 'Devastating melee power & heavy armor mastery, 1.8x hunger.',
  },
  {
    raceId: 'golem',
    name: 'Golem',
    minLevel: 30,
    requiredStats: { int: 20, vit: 25 },
    catalystTemplateId: 'ancient_core',
    catalystName: 'Ancient Core',
    summary: '+14 Armor & zero hunger; repairs HP with Monster Cores.',
  },
  {
    raceId: 'archdemon',
    name: 'Archdemon',
    minLevel: 20,
    requiredStats: { str: 20, int: 20 },
    requiredSkillId: 'dark_necromancy',
    catalystTemplateId: 'cursed_relic',
    catalystName: 'Cursed Relic',
    summary:
      '+25% DMG, +20% Spell Power, +8 Armor, Fire Immunity; lawful distrust & 2x hunger.',
  },
];

export function checkEvolutionRequirements(
  slot: SaveSlotData,
  rule: RaceEvolutionRule
): { eligible: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const { character, inventory } = slot;

  if (character.race === rule.raceId) {
    reasons.push('Already this race');
  }
  if (character.level < rule.minLevel) {
    reasons.push(`Requires Lv. ${rule.minLevel}`);
  }
  for (const [stat, minVal] of Object.entries(rule.requiredStats)) {
    const val = character.stats[stat as StatKey];
    if (minVal && val < minVal) {
      reasons.push(`Requires ${stat.toUpperCase()} >= ${minVal}`);
    }
  }
  if (rule.requiredSkillId && !character.skills[rule.requiredSkillId]) {
    reasons.push(`Requires [${rule.requiredSkillId.replace('_', ' ')}] skill`);
  }
  if (rule.catalystTemplateId) {
    const hasCatalyst = inventory.items.some(
      (i) => i.templateId === rule.catalystTemplateId && i.quantity >= 1
    );
    if (!hasCatalyst) {
      reasons.push(`Requires ${rule.catalystName}`);
    }
  }

  return { eligible: reasons.length === 0, reasons };
}

export function performMetamorphosis(
  slot: SaveSlotData,
  rule: RaceEvolutionRule
): SaveSlotData {
  const check = checkEvolutionRequirements(slot, rule);
  if (!check.eligible) return slot;

  let current = slot;
  if (rule.catalystTemplateId) {
    const consumed = consumeTemplateItems(
      current,
      rule.catalystTemplateId,
      1
    );
    if (!consumed) return slot;
    current = consumed;
  }

  let nextMaxHp = current.character.vitals.maxHp;
  if (rule.raceId === 'ogre') nextMaxHp = Math.round(nextMaxHp * 1.5);
  if (rule.raceId === 'elf') nextMaxHp = Math.max(25, Math.round(nextMaxHp * 0.85));

  const nextHunger =
    rule.raceId === 'skeleton' || rule.raceId === 'golem'
      ? 100
      : current.character.vitals.hunger;

  // Ogre cannot wear standard human body armor
  const nextEquipped = { ...current.inventory.equipped };
  if (rule.raceId === 'ogre' && nextEquipped.body) {
    const bodyItem = current.inventory.items.find(
      (i) => i.id === nextEquipped.body
    );
    if (bodyItem && bodyItem.category === 'armor') {
      nextEquipped.body = null;
    }
  }

  const nextRenown =
    rule.raceId === 'goblin'
      ? current.character.reputation.renown - 10
      : rule.raceId === 'archdemon'
        ? current.character.reputation.renown - 25
        : current.character.reputation.renown;

  const nextInfamy =
    rule.raceId === 'archdemon'
      ? current.character.reputation.infamy + 15
      : current.character.reputation.infamy;

  return {
    ...current,
    updatedAt: new Date().toISOString(),
    character: {
      ...current.character,
      race: rule.raceId,
      discoveredRaces: Array.from(
        new Set([
          'human',
          current.character.race,
          ...(current.character.discoveredRaces ?? []),
          rule.raceId,
        ])
      ),
      vitals: {
        ...current.character.vitals,
        maxHp: nextMaxHp,
        hp: Math.min(nextMaxHp, current.character.vitals.hp),
        hunger: nextHunger,
      },
      reputation: {
        ...current.character.reputation,
        renown: nextRenown,
        infamy: nextInfamy,
      },
    },
    inventory: {
      ...current.inventory,
      equipped: nextEquipped,
    },
    chronicles: [
      {
        id: `chronicle-${current.slotId}-evo-${rule.raceId}-${Date.now()}`,
        day: current.worldState.day,
        hour: current.worldState.hour,
        locationId: current.worldState.currentLocationId,
        category: 'milestone' as const,
        text: `${current.character.name} underwent Bloodline Metamorphosis at the Ancient Altar and emerged as a ${rule.name}!`,
      },
      ...current.chronicles,
    ].slice(0, 100),
  };
}
