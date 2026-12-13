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
    traits: ['Balanced starting attributes', 'No inherent elemental affinity'],
    originHint: 'Default mortal lineage at the start of any chronicle.',
  },
  {
    id: 'ashborn',
    name: 'Ashborn',
    epigraph: 'Cinder in the marrow, smoke in the breath.',
    description:
      'Mortals whose bloodlines—or survival through kiln-storms—have fused with living cinders. Their skin carries faint charcoal veining.',
    traits: ['Heat & ashfall resilience', 'Heightened vitality under hardship'],
    originHint: 'Discovered through prolonged exposure to the Cinder Wastes.',
  },
  {
    id: 'ironkin',
    name: 'Ironkin',
    epigraph: 'Riveted sinew and cold slag.',
    description:
      'Descendants of ancient forge-bound guilds whose bones calcified with bog-iron. Slow to bleed, slower to trust.',
    traits: ['Dense natural poise', 'Reduced stamina drain during labor'],
    originHint: 'Discovered in the deep quarry settlements.',
  },
  {
    id: 'mirefolk',
    name: 'Mirefolk',
    epigraph: 'Silent steps over drowned reeds.',
    description:
      'Pale, keen-eyed wanderers of the salt marshes who read weather in the taste of the wind and seldom waste a spoken word.',
    traits: ['Sure-footed in fog and rain', 'Acute foraging instinct'],
    originHint: 'Discovered along the Fenwater crossings.',
  },
  {
    id: 'thornbound',
    name: 'Thornbound',
    epigraph: 'Bark-scarred and patient as winter.',
    description:
      'Those marked by the old briar-shrines; small brambles knit into their calluses, granting quiet endurance at the cost of warmth.',
    traits: ['Natural wound clotting', 'Slower hunger accumulation'],
    originHint: 'Discovered within the overgrown borderlands.',
  },
  {
    id: 'hollowed',
    name: 'Hollowed',
    epigraph: 'An empty ledger waiting for ink.',
    description:
      'Rare souls who returned from the brink with their pulse halved and their memories thinned to parchment.',
    traits: ['Unnerving composure', 'Unusual affinity for forgotten relics'],
    originHint: 'Discovered only by surviving mortal peril.',
  },
  {
    id: 'skeleton',
    name: 'Skeleton',
    epigraph: 'Dry bone needs neither bread nor sleep.',
    description:
      'An animated frame of sun-bleached bone held together by stubborn will. Immune to starvation, though brittle against heavy blows.',
    traits: ['Immune to starvation', 'No natural warmth'],
    originHint: 'Discovered in ancient ossuaries and ash-crypts.',
  },
  {
    id: 'golem',
    name: 'Golem',
    epigraph: 'Kiln-fired clay and bound slate.',
    description:
      'A heavy construct of mortar, slag, and carved stone. Feels no hunger, enduring endless labor at the cost of agility.',
    traits: ['Immune to starvation', 'High natural poise'],
    originHint: 'Discovered in forgotten foundry vaults.',
  },
];

export const RACE_BY_ID: Record<RaceId, RaceDefinition> = Object.fromEntries(
  RACE_CATALOG.map((race) => [race.id, race])
) as Record<RaceId, RaceDefinition>;
