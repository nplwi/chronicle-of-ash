export interface LocationAction {
  id: string;
  label: string;
  description: string;
  hoursCost: number;
  staminaCost: number;
  hungerCost: number;
  kind: 'rest' | 'forage' | 'labor' | 'explore';
}

export interface LocationDefinition {
  id: string;
  name: string;
  region: string;
  description: string;
  actions: LocationAction[];
}

export const LOCATIONS: Record<string, LocationDefinition> = {
  ashford_outskirts: {
    id: 'ashford_outskirts',
    name: 'Ashford Outskirts',
    region: 'The Grey Marches',
    description:
      'A wind-scoured crossroads of rutted wagon tracks, charcoal kilns, and stone mile-markers half-buried in grey silt. Smoke rises faintly from the settlement gate to the east.',
    actions: [
      {
        id: 'forage_brush',
        label: 'Scavenge Roadside Brush',
        description: 'Search the dry ditches and fallen timber for usable scraps or wild roots.',
        hoursCost: 2,
        staminaCost: 15,
        hungerCost: 8,
        kind: 'forage',
      },
      {
        id: 'odd_labor',
        label: 'Haul Charcoal Sacks',
        description: 'Earn a few copper coins by helping the kiln-tenders stack ash-wood.',
        hoursCost: 3,
        staminaCost: 25,
        hungerCost: 12,
        kind: 'labor',
      },
      {
        id: 'rest_milestone',
        label: 'Rest by the Mile-Marker',
        description: 'Catch your breath in the lee of the weathered stone and mend your footing.',
        hoursCost: 2,
        staminaCost: -30,
        hungerCost: 5,
        kind: 'rest',
      },
      {
        id: 'survey_horizon',
        label: 'Survey the Surrounding Tracks',
        description: 'Study the wagon ruts and distant smoke to orient yourself in the marches.',
        hoursCost: 1,
        staminaCost: 5,
        hungerCost: 3,
        kind: 'explore',
      },
    ],
  },
  ashford_sewers: {
    id: 'ashford_sewers',
    name: 'Ashford Sewers & Brush',
    region: 'Sub-Gate Culverts',
    description: 'Damp stone culverts and overgrown ditches teeming with giant rats and ash slimes.',
    actions: [],
  },
  whispering_woods: {
    id: 'whispering_woods',
    name: 'Whispering Woods',
    region: 'Eastern Borderlands',
    description: 'Ash-dusted pines haunted by dire wolves, goblin scouts, and forest bandits.',
    actions: [],
  },
  scorched_crags: {
    id: 'scorched_crags',
    name: 'Scorched Crags',
    region: 'Cinder Wastes',
    description: 'Jagged basalt ridges patrolled by crag ogres, stone golems, and scorched wyverns.',
    actions: [],
  },
  abyssal_rift: {
    id: 'abyssal_rift',
    name: 'Abyssal Rift',
    region: 'The Sundered Kiln',
    description: 'A smoldering tear in the earth where lesser demons guard Malakor, Archdemon of Ash.',
    actions: [],
  },
  ironhold: {
    id: 'ironhold',
    name: 'Ironhold',
    region: 'Dwarven Mountain Fortress',
    description: 'Granite bastions and roaring blast-forges carved into the northern peaks.',
    actions: [],
  },
  sylvanreach: {
    id: 'sylvanreach',
    name: 'Sylvanreach',
    region: 'Elven Canopy Village',
    description: 'Elevated timber walkways woven among ancient ash-boughs and herb gardens.',
    actions: [],
  },
  shadowport: {
    id: 'shadowport',
    name: 'Shadowport',
    region: 'Neutral Free Harbor & Black Market',
    description: 'A fog-shrouded smuggling port welcoming exiles, undead, and all races without hostility.',
    actions: [],
  },
  nocturnia: {
    id: 'nocturnia',
    name: 'Nocturnia',
    region: 'Blood-Dominion Citadel',
    description: 'A gothic spire-city veiled in eternal twilight mist, ruled by Vampire Lords and Undead.',
    actions: [],
  },
  grog_krag: {
    id: 'grog_krag',
    name: 'Grog-Krag',
    region: 'War-Horde Fortress',
    description: 'Iron-spiked palisades and roaring bone-pits carved into the crags by Ogre and Goblin clans.',
    actions: [],
  },
  ignis_abyss: {
    id: 'ignis_abyss',
    name: 'Ignis Citadel',
    region: 'Abyssal Volcanic Stronghold',
    description: 'Obsidian battlements suspended above magma rivers, ruled by Archdemons and Minotaur legions.',
    actions: [],
  },
  town_jail: {
    id: 'town_jail',
    name: 'Ashford Town Jail',
    region: 'Gatehouse Dungeon',
    description: 'Damp stone cells beneath the watchtower. Break rocks, bribe the warden, or pry the sewer grate.',
    actions: [],
  },
  player_estate: {
    id: 'player_estate',
    name: 'Personal Estate',
    region: 'Private Sanctuary',
    description: 'Your personal hearth and fortified estate interior. Install upgrades at the Blueprint Table.',
    actions: [],
  },
};

export const DEFAULT_LOCATION_ID = 'ashford_outskirts';
