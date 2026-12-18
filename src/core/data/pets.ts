import type { PetId } from '../types/saveSlot';

export interface PetDef {
  id: PetId;
  name: string;
  eggItemId: string;
  bonusSummary: string;
  description: string;
}

export const PET_CATALOG: PetDef[] = [
  {
    id: 'emerald_slime',
    name: 'Emerald Slime',
    eggItemId: 'egg_emerald_slime',
    bonusSummary: 'Auto-Loot Drops & Gold + Slight HP Regen',
    description:
      'A bouncy alchemical slime that vacuums nearby gold & drops and mends minor wounds.',
  },
  {
    id: 'baby_drake',
    name: 'Baby Drake',
    eggItemId: 'egg_baby_drake',
    bonusSummary: 'Fire Spark Attacks + +5% All Damage',
    description:
      'A fierce miniature ember-drake that spits fire sparks at foes and empowers all strikes.',
  },
  {
    id: 'shadow_cat',
    name: 'Shadow Cat',
    eggItemId: 'bait_shadow_cat',
    bonusSummary: '+8% Move Speed & +5% Crit Chance',
    description:
      'A sleek obsidian familiar that hastens your stride and sharpens ambush criticals.',
  },
  {
    id: 'moon_owl',
    name: 'Moon Owl',
    eggItemId: 'egg_moon_owl',
    bonusSummary: 'Wider Night/Dungeon Light Aura + +8% MP Regen',
    description:
      'A luminous silver-feathered owl that pierces dungeon gloom and restores arcane reserves.',
  },
];

export const PET_BY_ID: Record<PetId, PetDef> = Object.fromEntries(
  PET_CATALOG.map((p) => [p.id, p])
) as Record<PetId, PetDef>;
