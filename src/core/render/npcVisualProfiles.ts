import type { RaceId } from '../types/saveSlot';

export type NpcGender = 'male' | 'female' | 'nonbinary';
export type NpcHairStyle =
  | 'short_crop'
  | 'long_flowing'
  | 'braided'
  | 'ponytail'
  | 'bald_beard'
  | 'hooded'
  | 'wild_mane';

export type NpcOutfitStyle =
  | 'plate_knight'
  | 'leather_ranger'
  | 'scholar_robe'
  | 'blacksmith_apron'
  | 'tavern_keeper'
  | 'merchant_vest'
  | 'occult_cloak';

export type NpcAccessory =
  | 'eyepatch'
  | 'glasses'
  | 'circlet'
  | 'scarf'
  | 'horned_helm';

export type NpcHeldItem =
  | 'greatsword'
  | 'tower_shield'
  | 'longbow'
  | 'arcane_staff'
  | 'forging_hammer'
  | 'ledger_book';

export interface NpcVisualProfile {
  id: string;
  displayName: string;
  title: string;
  gender: NpcGender;
  race: RaceId;
  age?: 'young' | 'adult' | 'elder';
  skinTone: string;
  skinShade: string;
  hairColor: string;
  hairLight: string;
  eyeColor: string;
  hairStyle: NpcHairStyle;
  outfitStyle: NpcOutfitStyle;
  accessory?: NpcAccessory;
  heldItem?: NpcHeldItem;
}

export const NAMED_NPC_PROFILES: Record<string, NpcVisualProfile> = {
  // === HIREABLE TAVERN COMPANIONS ===
  bram_ironshield: {
    id: 'bram_ironshield',
    displayName: 'Bram Ironshield',
    title: 'Veteran Shieldbearer',
    gender: 'male',
    race: 'human',
    age: 'adult',
    skinTone: '#E8BC93',
    skinShade: '#C49268',
    hairColor: '#5C4B42',
    hairLight: '#857166',
    eyeColor: '#241C18',
    hairStyle: 'short_crop',
    outfitStyle: 'plate_knight',
    accessory: 'eyepatch',
    heldItem: 'tower_shield',
  },
  lyra_swiftwind: {
    id: 'lyra_swiftwind',
    displayName: 'Lyra Swiftwind',
    title: 'Elven Ranger',
    gender: 'female',
    race: 'elf',
    age: 'young',
    skinTone: '#F4DEC2',
    skinShade: '#D6B996',
    hairColor: '#E8D284',
    hairLight: '#FAF0B8',
    eyeColor: '#3A7D54',
    hairStyle: 'long_flowing',
    outfitStyle: 'leather_ranger',
    heldItem: 'longbow',
  },
  sera_embervein: {
    id: 'sera_embervein',
    displayName: 'Sera Embervein',
    title: 'Battlemage',
    gender: 'female',
    race: 'elf',
    age: 'young',
    skinTone: '#F0CCA8',
    skinShade: '#CF9F78',
    hairColor: '#A62C3B',
    hairLight: '#D95363',
    eyeColor: '#E66B27',
    hairStyle: 'ponytail',
    outfitStyle: 'scholar_robe',
    accessory: 'circlet',
    heldItem: 'arcane_staff',
  },
  thrain_stonebrow: {
    id: 'thrain_stonebrow',
    displayName: 'Thrain Stonebrow',
    title: 'Dwarven Berserker',
    gender: 'male',
    race: 'dwarf',
    age: 'adult',
    skinTone: '#E6B58E',
    skinShade: '#BD8860',
    hairColor: '#BA5B2B',
    hairLight: '#E07C48',
    eyeColor: '#241C18',
    hairStyle: 'braided',
    outfitStyle: 'plate_knight',
    accessory: 'horned_helm',
    heldItem: 'forging_hammer',
  },

  // === NAMED TRAINERS, SCHOLARS & WARDENS ===
  scholar_npc: {
    id: 'scholar_npc',
    displayName: 'Scholar Veren',
    title: 'Archivist & Bookkeeper',
    gender: 'female',
    race: 'human',
    age: 'elder',
    skinTone: '#ECC7A5',
    skinShade: '#C79B75',
    hairColor: '#D4CEC6',
    hairLight: '#FFFDF5',
    eyeColor: '#2C4D75',
    hairStyle: 'braided',
    outfitStyle: 'scholar_robe',
    accessory: 'glasses',
    heldItem: 'ledger_book',
  },
  captain_aldric: {
    id: 'captain_aldric',
    displayName: 'Captain Aldric',
    title: 'Ashford Guard Captain',
    gender: 'male',
    race: 'human',
    age: 'adult',
    skinTone: '#E8BC93',
    skinShade: '#C49268',
    hairColor: '#4A3B32',
    hairLight: '#736055',
    eyeColor: '#241C18',
    hairStyle: 'short_crop',
    outfitStyle: 'plate_knight',
    accessory: 'scarf',
    heldItem: 'greatsword',
  },
  blacksmith_torin: {
    id: 'blacksmith_torin',
    displayName: 'Master Torin',
    title: 'Master Blacksmith',
    gender: 'male',
    race: 'dwarf',
    age: 'adult',
    skinTone: '#DEAA82',
    skinShade: '#B57F56',
    hairColor: '#3B2B24',
    hairLight: '#634A3F',
    eyeColor: '#241C18',
    hairStyle: 'bald_beard',
    outfitStyle: 'blacksmith_apron',
    heldItem: 'forging_hammer',
  },
  gate_guard: {
    id: 'gate_guard',
    displayName: 'Watchman Bram',
    title: 'Town Gate Sentry',
    gender: 'male',
    race: 'human',
    age: 'adult',
    skinTone: '#E8BC93',
    skinShade: '#C49268',
    hairColor: '#6E492F',
    hairLight: '#8F6342',
    eyeColor: '#241C18',
    hairStyle: 'short_crop',
    outfitStyle: 'plate_knight',
    heldItem: 'tower_shield',
  },
  jail_warden: {
    id: 'jail_warden',
    displayName: 'Warden Vance',
    title: 'Jailor of Ashford',
    gender: 'male',
    race: 'human',
    age: 'adult',
    skinTone: '#DFB690',
    skinShade: '#B88D68',
    hairColor: '#2E2522',
    hairLight: '#52443F',
    eyeColor: '#241C18',
    hairStyle: 'short_crop',
    outfitStyle: 'plate_knight',
    accessory: 'eyepatch',
    heldItem: 'greatsword',
  },

  // === MERCHANTS, INNKEEPERS & OCCULTISTS ===
  ashford_market: {
    id: 'ashford_market',
    displayName: 'Merchant Mara',
    title: 'Ashford Provisioner',
    gender: 'female',
    race: 'human',
    age: 'adult',
    skinTone: '#F0C8A0',
    skinShade: '#CC9E74',
    hairColor: '#8C4B2B',
    hairLight: '#B56B45',
    eyeColor: '#3A5A40',
    hairStyle: 'ponytail',
    outfitStyle: 'merchant_vest',
    heldItem: 'ledger_book',
  },
  ironhold_market: {
    id: 'ironhold_market',
    displayName: 'Dain Ironmonger',
    title: 'Dwarven Armorer',
    gender: 'male',
    race: 'dwarf',
    age: 'elder',
    skinTone: '#E0AE87',
    skinShade: '#B5825B',
    hairColor: '#C9C4BA',
    hairLight: '#FFFDF5',
    eyeColor: '#241C18',
    hairStyle: 'braided',
    outfitStyle: 'merchant_vest',
    accessory: 'glasses',
    heldItem: 'forging_hammer',
  },
  sylvan_market: {
    id: 'sylvan_market',
    displayName: 'Aeliana Leafwhisper',
    title: 'Elven Herbalist',
    gender: 'female',
    race: 'elf',
    age: 'adult',
    skinTone: '#F2D8B8',
    skinShade: '#D1B08A',
    hairColor: '#98D487',
    hairLight: '#C5F0B6',
    eyeColor: '#3A7D54',
    hairStyle: 'long_flowing',
    outfitStyle: 'leather_ranger',
    accessory: 'circlet',
    heldItem: 'longbow',
  },
  shadow_market: {
    id: 'shadow_market',
    displayName: 'Vespera Noctis',
    title: 'Black Market Broker',
    gender: 'female',
    race: 'vampire',
    age: 'adult',
    skinTone: '#EFE6E1',
    skinShade: '#C9BCB6',
    hairColor: '#1E1818',
    hairLight: '#4A3C3C',
    eyeColor: '#D93848',
    hairStyle: 'hooded',
    outfitStyle: 'occult_cloak',
    heldItem: 'arcane_staff',
  },
  ashford_tavern: {
    id: 'ashford_tavern',
    displayName: 'Barkeep Greta',
    title: 'The Charcoal Hearth',
    gender: 'female',
    race: 'human',
    age: 'adult',
    skinTone: '#F0C8A0',
    skinShade: '#CC9E74',
    hairColor: '#754C2E',
    hairLight: '#9E6E49',
    eyeColor: '#241C18',
    hairStyle: 'braided',
    outfitStyle: 'tavern_keeper',
  },
  shadow_altar: {
    id: 'shadow_altar',
    displayName: 'Malakor the Alchemist',
    title: 'Bloodline Ritualist',
    gender: 'nonbinary',
    race: 'vampire',
    age: 'elder',
    skinTone: '#E8DFDA',
    skinShade: '#BFB2AC',
    hairColor: '#C9C4BA',
    hairLight: '#FFFDF5',
    eyeColor: '#D93848',
    hairStyle: 'hooded',
    outfitStyle: 'occult_cloak',
    accessory: 'circlet',
    heldItem: 'arcane_staff',
  },
};

export function resolveNpcProfile(keyOrName: string): NpcVisualProfile | null {
  if (NAMED_NPC_PROFILES[keyOrName]) {
    return NAMED_NPC_PROFILES[keyOrName];
  }
  const lower = keyOrName.toLowerCase();
  if (lower.includes('bram ironshield') || lower.includes('garrick')) {
    return NAMED_NPC_PROFILES.bram_ironshield;
  }
  if (lower.includes('lyra')) return NAMED_NPC_PROFILES.lyra_swiftwind;
  if (lower.includes('sera') || lower.includes('vael')) {
    return NAMED_NPC_PROFILES.sera_embervein;
  }
  if (lower.includes('thrain')) return NAMED_NPC_PROFILES.thrain_stonebrow;
  if (lower.includes('tavern')) return NAMED_NPC_PROFILES.ashford_tavern;
  if (lower.includes('altar')) return NAMED_NPC_PROFILES.shadow_altar;
  return null;
}
