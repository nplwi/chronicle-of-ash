import type { RaceId } from '../types/saveSlot';

export interface RaceDefinition {
  id: RaceId;
  name: string;
  epigraph: string;
  description: string;
  traits: string[];
  originHint: string;
}

export const RACE_CATALOG: RaceDefinition[] = [
  {
    id: 'human',
    name: 'Human',
    epigraph: 'Adaptable, unremarkable, persistent.',
    description:
      'Neither forged by ember nor rooted in mire, humans endure through grit, trade, and sheer stubbornness across the ash-blown marches.',
    traits: ['Balanced starting attributes', 'Welcomed at all lawful gates'],
    originHint: 'Default mortal lineage at the start of any chronicle.',
  },
  {
    id: 'vampire',
    name: 'Vampire',
    epigraph: 'Pale fangs beneath the moon, ash beneath the sun.',
    description:
      'Blood-sworn immortals who drink vitality from every strike. Deadly under night skies, yet seared by daylight.',
    traits: [
      '15% Melee Lifesteal & Night Surge (18:00–05:59)',
      'Daylight Burn (06:00–17:59) & Blood Thirst',
    ],
    originHint: 'Altar Metamorphosis: Lv. 20+, Blood Vial + AGI >= 15.',
  },
  {
    id: 'dwarf',
    name: 'Dwarf',
    epigraph: 'Hammer-calloused and steady as granite.',
    description:
      'Stout mountain-folk of Ironhold whose ancestors tempered bog-iron in volcanic vents.',
    traits: [
      '+1 Crafting Quality Tier & Poison/Fire Resistance',
      'Slightly slower walking pace',
    ],
    originHint: 'Altar Metamorphosis: Lv. 15+, STR >= 15 & VIT >= 15.',
  },
  {
    id: 'elf',
    name: 'Elf',
    epigraph: 'Keen eyes through the canopy mist.',
    description:
      'Slender, long-lived denizens of Sylvanreach attuned to bowstring and arcane resonance.',
    traits: [
      '+15% Magic/Ranged Accuracy & MP Surge',
      'Lower base Max HP (-15%)',
    ],
    originHint: 'Altar Metamorphosis: Lv. 15+, AGI >= 15 & INT >= 15.',
  },
  {
    id: 'ogre',
    name: 'Ogre',
    epigraph: 'Two-handed iron swung like kindling.',
    description:
      'Towering brutes of terrifying muscle. Their appetites are bottomless and human breastplates split across their shoulders.',
    traits: [
      '+50% Max HP & Wields 2H Weapons in 1H',
      'Cannot wear standard human armor; 2.5x Hunger drain',
    ],
    originHint: 'Altar Metamorphosis: Lv. 25+, Ogre Mutagen + STR >= 25.',
  },
  {
    id: 'goblin',
    name: 'Goblin',
    epigraph: 'Quick fingers in the alleyways.',
    description:
      'Wiry, sharp-eared scavengers who thrive on scraps, ambush crits, and unseen passages.',
    traits: [
      '+20% Stealth & +8% Crit Chance',
      'Lower lawful town reputation',
    ],
    originHint: 'Altar Metamorphosis: Lv. 10+, DEX >= 14 & AGI >= 14.',
  },
  {
    id: 'skeleton',
    name: 'Skeleton',
    epigraph: 'Dry bone needs neither bread nor sleep.',
    description:
      'An animated frame of sun-bleached bone held together by necromantic will. Barred from lawful human gates.',
    traits: [
      'Immune to Hunger, Poison, Bleeding & Sleep',
      'Barred from lawful human gates; weak to holy damage',
    ],
    originHint:
      'Altar Metamorphosis: Lv. 20+, Cursed Skull + Dark Necromancy skill.',
  },
  {
    id: 'minotaur',
    name: 'Minotaur',
    epigraph: 'Horns lowered, iron rattling.',
    description:
      'Horned juggernauts built for devastating charges and heavy plate, demanding constant rations.',
    traits: [
      'Devastating Melee Charge & +5 Heavy Armor Mastery',
      'High Hunger drain (1.8x)',
    ],
    originHint:
      'Altar Metamorphosis: Lv. 25+, Minotaur Horn + STR >= 22 & VIT >= 20.',
  },
  {
    id: 'golem',
    name: 'Golem',
    epigraph: 'Kiln-fired clay and bound slate.',
    description:
      'A towering construct of mortar, slag, and carved stone. Feels no hunger and mends itself with Mana Cores.',
    traits: [
      '+14 Physical Armor & Zero Hunger',
      'Restores HP using Monster/Mana Cores instead of food',
    ],
    originHint:
      'Altar Metamorphosis: Lv. 30+, Ancient Core + INT >= 20 & VIT >= 25.',
  },
  {
    id: 'archdemon',
    name: 'Archdemon',
    epigraph: 'Cinder-crowned sovereign of the abyssal rift.',
    description:
      'An apex abyssal fiend wreathed in obsidian horns, bat wings, and molten ember-blood. Feared by every lawful gate and merchant.',
    traits: [
      '+25% Melee DMG, +20% Spell Power, +8 Natural Armor & Fire Immunity',
      'Severe lawful reputation penalty (+Infamy) & 2.0x Hunger drain',
    ],
    originHint:
      'Altar Metamorphosis: Lv. 20+, Cursed Relic + Dark Necromancy + STR >= 20 & INT >= 20.',
  },
];

export const RACE_BY_ID: Record<RaceId, RaceDefinition> = Object.fromEntries(
  RACE_CATALOG.map((race) => [race.id, race])
) as Record<RaceId, RaceDefinition>;
