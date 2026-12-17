import type { RaceId } from '../types/saveSlot';

export type DissolveStyle =
  | 'stardust'
  | 'toxic_smoke'
  | 'forge_sparks'
  | 'lunar_petals'
  | 'bat_flock'
  | 'bone_shards'
  | 'earth_shock'
  | 'canyon_dust'
  | 'granite_cracks'
  | 'hellfire_pillar';

export type ForgeStyle =
  | 'dawn_beam'
  | 'emerald_ears'
  | 'rune_hammer'
  | 'moonbeam_leaves'
  | 'blood_mantle'
  | 'soul_assembly'
  | 'seismic_tusks'
  | 'crimson_horns'
  | 'granite_slam'
  | 'infernal_wings';

export type RitualRingStyle =
  | 'elemental_circle'
  | 'blood_necromancy'
  | 'clashing_lightning';

export interface RaceRitualMeta {
  id: RaceId;
  label: string;
  elementLabel: string;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  dissolveStyle: DissolveStyle;
  forgeStyle: ForgeStyle;
  dissolvePhrase: string;
  forgePhrase: string;
  basePitchHz: number;
}

export const RACE_RITUAL_META: Record<RaceId, RaceRitualMeta> = {
  human: {
    id: 'human',
    label: 'Human',
    elementLabel: 'Mortal Dawn',
    primaryColor: '#F7D046',
    secondaryColor: '#FFFDF5',
    glowColor: '#FFB347',
    dissolveStyle: 'stardust',
    forgeStyle: 'dawn_beam',
    dissolvePhrase: 'mortal flesh scatters into golden stardust',
    forgePhrase: 'a dawn-lit crown weaves mortal breath anew',
    basePitchHz: 261.63,
  },
  goblin: {
    id: 'goblin',
    label: 'Goblin',
    elementLabel: 'Alchemical Venom',
    primaryColor: '#6EB844',
    secondaryColor: '#D49B4B',
    glowColor: '#96D463',
    dissolveStyle: 'toxic_smoke',
    forgeStyle: 'emerald_ears',
    dissolvePhrase: 'wiry form vanishes in emerald smoke and brass sparks',
    forgePhrase: 'sharp ears and keen amber eyes snap into focus',
    basePitchHz: 329.63,
  },
  dwarf: {
    id: 'dwarf',
    label: 'Dwarf',
    elementLabel: 'Volcanic Forge',
    primaryColor: '#D96B27',
    secondaryColor: '#CBD8E6',
    glowColor: '#F7BA4F',
    dissolveStyle: 'forge_sparks',
    forgeStyle: 'rune_hammer',
    dissolvePhrase: 'granite-bound limbs burst into anvil embers',
    forgePhrase: 'runic hammer-light tempers broad iron shoulders',
    basePitchHz: 196.0,
  },
  elf: {
    id: 'elf',
    label: 'Elf',
    elementLabel: 'Starlight Canopy',
    primaryColor: '#8CE0FF',
    secondaryColor: '#E2D4BC',
    glowColor: '#6EB5E5',
    dissolveStyle: 'lunar_petals',
    forgeStyle: 'moonbeam_leaves',
    dissolvePhrase: 'slender silhouette unwinds into silver-moon petals',
    forgePhrase: 'a silver moonbeam weaves starlit grace and pointed ears',
    basePitchHz: 392.0,
  },
  vampire: {
    id: 'vampire',
    label: 'Vampire',
    elementLabel: 'Crimson Bloodline',
    primaryColor: '#B53344',
    secondaryColor: '#1E1926',
    glowColor: '#E63946',
    dissolveStyle: 'bat_flock',
    forgeStyle: 'blood_mantle',
    dissolvePhrase: 'pale form shatters into a swirling flock of night bats',
    forgePhrase: 'crimson droplets weave a high-collared aristocratic mantle',
    basePitchHz: 220.0,
  },
  skeleton: {
    id: 'skeleton',
    label: 'Skeleton',
    elementLabel: 'Necromantic Soul-Fire',
    primaryColor: '#4FD1C5',
    secondaryColor: '#E8DFCA',
    glowColor: '#7CE8E0',
    dissolveStyle: 'bone_shards',
    forgeStyle: 'soul_assembly',
    dissolvePhrase: 'ivory bones drift apart in pale azure soul-fire',
    forgePhrase: 'necromantic flame locks ivory skull and ribcage into place',
    basePitchHz: 246.94,
  },
  ogre: {
    id: 'ogre',
    label: 'Ogre',
    elementLabel: 'Seismic Might',
    primaryColor: '#8C734B',
    secondaryColor: '#D49B4B',
    glowColor: '#B58B52',
    dissolveStyle: 'earth_shock',
    forgeStyle: 'seismic_tusks',
    dissolvePhrase: 'hulking bulk collapses in a heavy earthen shockwave',
    forgePhrase: 'tremors swell towering muscle and upward-jutting tusks',
    basePitchHz: 146.83,
  },
  minotaur: {
    id: 'minotaur',
    label: 'Minotaur',
    elementLabel: 'Canyon Tempest',
    primaryColor: '#9E472A',
    secondaryColor: '#E8DFCA',
    glowColor: '#D96B27',
    dissolveStyle: 'canyon_dust',
    forgeStyle: 'crimson_horns',
    dissolvePhrase: 'horned warrior dissolves in a roaring canyon dust vortex',
    forgePhrase: 'crimson storm-lightning crowns curved ivory horns',
    basePitchHz: 164.81,
  },
  golem: {
    id: 'golem',
    label: 'Golem',
    elementLabel: 'Runic Monolith',
    primaryColor: '#4FD1C5',
    secondaryColor: '#7B858F',
    glowColor: '#6EB5E5',
    dissolveStyle: 'granite_cracks',
    forgeStyle: 'granite_slam',
    dissolvePhrase: 'segmented boulders crack and scatter dimming rune shards',
    forgePhrase: 'granite plates slam together around a blazing cyan core',
    basePitchHz: 130.81,
  },
  archdemon: {
    id: 'archdemon',
    label: 'Archdemon',
    elementLabel: 'Abyssal Hellfire',
    primaryColor: '#FF4D38',
    secondaryColor: '#241418',
    glowColor: '#F7BA4F',
    dissolveStyle: 'hellfire_pillar',
    forgeStyle: 'infernal_wings',
    dissolvePhrase: 'abyssal vessel erupts in a black-crimson hellfire pillar',
    forgePhrase: 'magma fissures split the floor as obsidian horns and wings flare',
    basePitchHz: 110.0,
  },
};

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

export interface MetamorphosisTransitionDef {
  fromRace: RaceId;
  toRace: RaceId;
  affinity: 'harmonious' | 'dark_ritual' | 'clashing_opposite';
  ringStyle: RitualRingStyle;
  dissolveStyle: DissolveStyle;
  forgeStyle: ForgeStyle;
  fromColor: string;
  fromSecondary: string;
  toColor: string;
  toSecondary: string;
  shakeIntensity: number;
  loreSubtitle: string;
}

const BESPOKE_LORE: Record<string, string> = {
  'human->vampire':
    'Mortal pulse stills beneath the crimson moon as ancient fangs awaken.',
  'human->archdemon':
    'Mortal innocence shatters in abyssal fire—a Cinder Sovereign rises from the ashes.',
  'human->elf':
    'Short-lived clay yields to timeless starlight and canopy grace.',
  'human->dwarf':
    'Soft flesh is tempered on the bloodline anvil into unyielding mountain granite.',
  'human->skeleton':
    'Warmth drains into blue necromantic fire, leaving only immortal bone and will.',
  'human->goblin':
    'Tall stature shrinks into shadow-quick cunning and razor-sharp instincts.',
  'human->ogre':
    'Mortal sinew tears and swells into seismic, tusked titanhood.',
  'human->minotaur':
    'The canyon tempest answers your call—curved horns crown a warrior’s brow.',
  'human->golem':
    'Heartbeat turns to rune-hum as living mortar and slate bind your soul.',
  'archdemon->human':
    'Hellfire cools into dawn-light, stripping away wings and horns for mortal grace.',
  'vampire->skeleton':
    'Crimson flesh burns away, leaving only the undying ivory frame beneath.',
  'skeleton->vampire':
    'Dry bone drinks the sanguine chalice, weaving pale flesh and crimson sight.',
  'dwarf->golem':
    'Flesh of the Deep Anvil ascends into eternal runic stone.',
  'elf->vampire':
    'Moonlit grace twists into nocturnal hunger beneath a velvet crimson shroud.',
  'goblin->ogre':
    'A tiny raider drinks deep of brute mutagen—erupting into towering muscle.',
  'minotaur->archdemon':
    'Legion fury ignites with abyssal cinder, sprouting wings of obsidian flame.',
};

const DARK_RACES = new Set<RaceId>(['vampire', 'skeleton', 'archdemon']);
const OPPOSITE_PAIRS = new Set<string>([
  'human->archdemon',
  'archdemon->human',
  'elf->ogre',
  'ogre->elf',
  'human->skeleton',
  'skeleton->human',
  'elf->golem',
  'golem->elf',
  'dwarf->vampire',
  'vampire->dwarf',
]);

function buildTransition(
  fromRace: RaceId,
  toRace: RaceId
): MetamorphosisTransitionDef {
  const fromMeta = RACE_RITUAL_META[fromRace];
  const toMeta = RACE_RITUAL_META[toRace];
  const pairKey = `${fromRace}->${toRace}`;

  const isOpposite = OPPOSITE_PAIRS.has(pairKey);
  const isDark = DARK_RACES.has(fromRace) || DARK_RACES.has(toRace);

  const affinity: MetamorphosisTransitionDef['affinity'] = isOpposite
    ? 'clashing_opposite'
    : isDark
      ? 'dark_ritual'
      : 'harmonious';

  const ringStyle: RitualRingStyle =
    affinity === 'clashing_opposite'
      ? 'clashing_lightning'
      : affinity === 'dark_ritual'
        ? 'blood_necromancy'
        : 'elemental_circle';

  const loreSubtitle =
    BESPOKE_LORE[pairKey] ??
    `${fromMeta.label} ${fromMeta.dissolvePhrase}, and ${toMeta.forgePhrase}.`;

  const heavyTarget =
    toRace === 'ogre' ||
    toRace === 'minotaur' ||
    toRace === 'golem' ||
    toRace === 'archdemon';

  return {
    fromRace,
    toRace,
    affinity,
    ringStyle,
    dissolveStyle: fromMeta.dissolveStyle,
    forgeStyle: toMeta.forgeStyle,
    fromColor: fromMeta.primaryColor,
    fromSecondary: fromMeta.secondaryColor,
    toColor: toMeta.primaryColor,
    toSecondary: toMeta.secondaryColor,
    shakeIntensity: isOpposite ? 7 : heavyTarget ? 6 : 3.5,
    loreSubtitle,
  };
}

export const METAMORPHOSIS_MATRIX: Record<
  RaceId,
  Record<RaceId, MetamorphosisTransitionDef>
> = Object.fromEntries(
  ALL_PLAYABLE_RACES.map((fromRace) => [
    fromRace,
    Object.fromEntries(
      ALL_PLAYABLE_RACES.filter((toRace) => toRace !== fromRace).map(
        (toRace) => [toRace, buildTransition(fromRace, toRace)]
      )
    ),
  ])
) as Record<RaceId, Record<RaceId, MetamorphosisTransitionDef>>;

export function getMetamorphosisTransition(
  fromRace: RaceId,
  toRace: RaceId
): MetamorphosisTransitionDef {
  return (
    METAMORPHOSIS_MATRIX[fromRace]?.[toRace] ?? buildTransition(fromRace, toRace)
  );
}
