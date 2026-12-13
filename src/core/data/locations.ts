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
};

export const DEFAULT_LOCATION_ID = 'ashford_outskirts';
