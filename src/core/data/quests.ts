import { ITEM_TEMPLATES } from './items';
import type { RaceId, RacialQuestProgress, SaveSlotData } from '../types/saveSlot';
import { awardGuildMerit } from '../engine/sandboxEngine';
import { applyWorldOutcome, mergeInventoryItem } from '../engine/worldActions';

export interface RacialQuestStageDef {
  title: string;
  description: string;
  requiredKills?: number;
  requiredItemId?: string;
  requiredItemQty?: number;
  requiredCrafts?: number;
  requiredDungeonClears?: number;
}

export interface RacialQuestDef {
  id: string;
  race: RaceId;
  kingdomId: string;
  npcId: string;
  npcName: string;
  npcTitle: string;
  questName: string;
  loreIntro: string;
  nonKinHint: string;
  stages: [RacialQuestStageDef, RacialQuestStageDef];
  rewardGold: number;
  rewardXp: number;
  rewardRep: number;
  rewardTitle: string;
  rewardItemId: string;
}

export const RACIAL_QUESTS: RacialQuestDef[] = [
  {
    id: 'quest_human_ashford',
    race: 'human',
    kingdomId: 'ashford_outskirts',
    npcId: 'quest_cedric',
    npcName: 'Sir Cedric',
    npcTitle: 'Royal Marshal of Ashford',
    questName: 'Charter of the First Crown',
    loreIntro:
      'Ashford’s border roads are plagued by sewer vermin and forest bandits. Prove your grit under the Crown banner!',
    nonKinHint:
      'Sir Cedric salutes stiffly: "This Royal Charter is reserved for Human citizens of Ashford. Return in mortal human form if you wish to take the oath."',
    stages: [
      {
        title: 'Clear the Border Roads',
        description: 'Slay 4 monsters in Ashford Sewers or Whispering Woods.',
        requiredKills: 4,
      },
      {
        title: 'Supply the Watch',
        description: 'Deliver 3x Bog-Iron Ore to Sir Cedric.',
        requiredItemId: 'bog_iron_ore',
        requiredItemQty: 3,
      },
    ],
    rewardGold: 120,
    rewardXp: 180,
    rewardRep: 35,
    rewardTitle: 'Ashford Knight-Errant',
    rewardItemId: 'ring_first_crown',
  },
  {
    id: 'quest_dwarf_ironhold',
    race: 'dwarf',
    kingdomId: 'ironhold',
    npcId: 'quest_thorgar',
    npcName: 'Master Thorgar',
    npcTitle: 'High Guildmaster of Ironhold',
    questName: 'Oath of the Deep Anvil',
    loreIntro:
      'True sons and daughters of Ironhold prove their worth with pickaxe and hammer. Bring mithril and steel to the Great Anvil!',
    nonKinHint:
      'Master Thorgar strokes his beard: "Only Dwarf-kin may swear the Deep Anvil oath. Seek transformation at a Bloodline Altar if you wish to join our guild."',
    stages: [
      {
        title: 'Quarry & Forge',
        description: 'Craft or repair 1 item at an Anvil and hold 3x Bog-Iron Ore.',
        requiredCrafts: 1,
        requiredItemId: 'bog_iron_ore',
        requiredItemQty: 3,
      },
      {
        title: 'Crag Ore Tribute',
        description: 'Deliver 1x Mithril Ore (or 5x Bog-Iron Ore) & slay 3 foes.',
        requiredKills: 3,
        requiredItemId: 'bog_iron_ore',
        requiredItemQty: 5,
      },
    ],
    rewardGold: 160,
    rewardXp: 240,
    rewardRep: 35,
    rewardTitle: 'Ironhold Runeforger',
    rewardItemId: 'dwarven_master_hammer',
  },
  {
    id: 'quest_golem_ironhold',
    race: 'golem',
    kingdomId: 'ironhold',
    npcId: 'quest_vael',
    npcName: 'Runesmith Vael',
    npcTitle: 'Sentinel Architect',
    questName: 'Awakening the Primordial Core',
    loreIntro:
      'Construct of living stone, rogue golems in Scorched Crags have gone berserk. Purge them and bring Monster Cores to attune your chassis.',
    nonKinHint:
      'Runesmith Vael taps a rune-slate: "My resonance trials are calibrated strictly for Golem constructs."',
    stages: [
      {
        title: 'Purge Corrupted Constructs',
        description: 'Defeat 5 monsters in Scorched Crags or dungeons.',
        requiredKills: 5,
      },
      {
        title: 'Core Calibration',
        description: 'Deliver 2x Monster Core to Runesmith Vael.',
        requiredItemId: 'monster_core',
        requiredItemQty: 2,
      },
    ],
    rewardGold: 180,
    rewardXp: 280,
    rewardRep: 35,
    rewardTitle: 'Primordial Sentinel',
    rewardItemId: 'golem_rune_core_amulet',
  },
  {
    id: 'quest_elf_sylvanreach',
    race: 'elf',
    kingdomId: 'sylvanreach',
    npcId: 'quest_sylvara',
    npcName: 'Lady Sylvara',
    npcTitle: 'Moon-Weaver of Sylvanreach',
    questName: 'Song of the Starlight Bough',
    loreIntro:
      'Blight creeps through Whispering Woods. Gather pure Wild Herbs and drive back the corruption to earn the Starlight Circlet.',
    nonKinHint:
      'Lady Sylvara inclines her head: "The Moon-Weaver’s rite answers only to Elven blood."',
    stages: [
      {
        title: 'Gather Canopy Herbs',
        description: 'Deliver 4x Wild Herbs to Lady Sylvara.',
        requiredItemId: 'wild_herbs',
        requiredItemQty: 4,
      },
      {
        title: 'Cleanse the Woods',
        description: 'Defeat 5 monsters in Whispering Woods or Forgotten Crypt.',
        requiredKills: 5,
      },
    ],
    rewardGold: 150,
    rewardXp: 230,
    rewardRep: 35,
    rewardTitle: 'Starlight Moon-Weaver',
    rewardItemId: 'elven_starlight_circlet',
  },
  {
    id: 'quest_vampire_nocturnia',
    race: 'vampire',
    kingdomId: 'nocturnia',
    npcId: 'quest_vespera',
    npcName: 'Lady Vespera',
    npcTitle: 'Countess of the Crimson Spire',
    questName: 'Covenant of Eternal Twilight',
    loreIntro:
      'Prove your mastery of the night hunt, fledgling. Spill the blood of wild beasts and bring a Blood Vial to the Crimson Spire.',
    nonKinHint:
      'Lady Vespera smiles coldly: "Only true Vampires may drink from the Crimson Covenant."',
    stages: [
      {
        title: 'Night Hunt',
        description: 'Defeat 5 monsters across the wilds.',
        requiredKills: 5,
      },
      {
        title: 'Sanguine Offering',
        description: 'Deliver 1x Blood Vial (or 2x Monster Core) to Lady Vespera.',
        requiredItemId: 'monster_core',
        requiredItemQty: 2,
      },
    ],
    rewardGold: 175,
    rewardXp: 260,
    rewardRep: 35,
    rewardTitle: 'Nocturnia Blood-Lord',
    rewardItemId: 'vampiric_fang_amulet',
  },
  {
    id: 'quest_skeleton_nocturnia',
    race: 'skeleton',
    kingdomId: 'nocturnia',
    npcId: 'quest_moros',
    npcName: 'Arch-Lich Moros',
    npcTitle: 'Crypt-Keeper of Nocturnia',
    questName: 'Dominion of Dry Bone',
    loreIntro:
      'Rogue necromancers stir inside the Forgotten Crypt. Descend into the crypt, shatter their thralls, and claim my bone grimoire.',
    nonKinHint:
      'Arch-Lich Moros’s jaw clicks: "Flesh-bound mortals cannot bear the Crypt-Keeper’s trial. Return as an undead Skeleton."',
    stages: [
      {
        title: 'Purge the Crypt',
        description: 'Clear 1 dungeon floor (or slay 6 monsters).',
        requiredKills: 6,
      },
      {
        title: 'Crypt Relic Tribute',
        description: 'Deliver 2x Monster Core to Arch-Lich Moros.',
        requiredItemId: 'monster_core',
        requiredItemQty: 2,
      },
    ],
    rewardGold: 175,
    rewardXp: 260,
    rewardRep: 35,
    rewardTitle: 'Crypt Sovereign',
    rewardItemId: 'lich_bone_grimoire',
  },
  {
    id: 'quest_goblin_grog_krag',
    race: 'goblin',
    kingdomId: 'grog_krag',
    npcId: 'quest_snag',
    npcName: 'Snag the Clever',
    npcTitle: 'Grog-Krag Master Raider',
    questName: 'The Shiny Heist',
    loreIntro:
      'Hehehe! Big brutes swing clubs, we Goblins take the best shinies! Bring me monster fangs/cores and ambush 4 marks!',
    nonKinHint:
      'Snag squints suspiciously: "Not green enough! Come back when you’re a sneaky Goblin!"',
    stages: [
      {
        title: 'Ambush & Pillage',
        description: 'Defeat 4 monsters in the wilds.',
        requiredKills: 4,
      },
      {
        title: 'Raider’s Cut',
        description: 'Deliver 4x Wolf Fang (or Rat Pelt / Bog-Iron Ore) to Snag.',
        requiredItemId: 'bog_iron_ore',
        requiredItemQty: 4,
      },
    ],
    rewardGold: 150,
    rewardXp: 210,
    rewardRep: 35,
    rewardTitle: 'Shadow-Raider of Grog-Krag',
    rewardItemId: 'goblin_shadow_ring',
  },
  {
    id: 'quest_ogre_grog_krag',
    race: 'ogre',
    kingdomId: 'grog_krag',
    npcId: 'quest_korg',
    npcName: 'Warlord Korg',
    npcTitle: 'Pit-Champion of Grog-Krag',
    questName: 'Trial of the Iron Pit',
    loreIntro:
      'TALK IS SMALL! CRUSH BIG BEASTS IN SCORCHED CRAGS AND BRING ME MEAT TO PROVE YOU ARE STRONGEST OGRE!',
    nonKinHint:
      'Warlord Korg grunts: "PUNY NON-OGRE! ONLY OGRE KIN FIGHT FOR PIT-CHAMPION GUARD!"',
    stages: [
      {
        title: 'Smash the Crags',
        description: 'Defeat 6 monsters in the wilds.',
        requiredKills: 6,
      },
      {
        title: 'Warlord’s Feast',
        description: 'Deliver 3x Tavern Stew or Hearty Stew (or 2x Monster Core).',
        requiredItemId: 'monster_core',
        requiredItemQty: 2,
      },
    ],
    rewardGold: 185,
    rewardXp: 270,
    rewardRep: 35,
    rewardTitle: 'Pit-Breaker Warlord',
    rewardItemId: 'ogre_warlord_guard',
  },
  {
    id: 'quest_minotaur_ignis',
    race: 'minotaur',
    kingdomId: 'ignis_abyss',
    npcId: 'quest_tauron',
    npcName: 'Horn-General Tauron',
    npcTitle: 'Vanguard Commander of Ignis',
    questName: 'Charge of the Obsidian Legion',
    loreIntro:
      'Horned brother! Forge steel in hellfire and crush 6 enemies of the Citadel to claim the Horn of the Minotaur King.',
    nonKinHint:
      'Horn-General Tauron snorts embers: "The Obsidian Legion marches only with Minotaur kin."',
    stages: [
      {
        title: 'Forge & Vanguard',
        description: 'Craft/enchant 1 item and defeat 6 monsters.',
        requiredCrafts: 1,
        requiredKills: 6,
      },
      {
        title: 'Legion Tribute',
        description: 'Deliver 3x Monster Core to Horn-General Tauron.',
        requiredItemId: 'monster_core',
        requiredItemQty: 3,
      },
    ],
    rewardGold: 220,
    rewardXp: 320,
    rewardRep: 35,
    rewardTitle: 'Ignis Horn-General',
    rewardItemId: 'horn_minotaur_king',
  },
  {
    id: 'quest_archdemon_ignis',
    race: 'archdemon',
    kingdomId: 'ignis_abyss',
    npcId: 'quest_zarathos',
    npcName: 'High Overlord Zarathos',
    npcTitle: 'Sovereign of the Abyssal Citadel',
    questName: 'Ascension of the Cinder Crown',
    loreIntro:
      'Assert your demonic dominion over the Abyssal Rift and Sanctum. Bring me Monster Cores and claim the Crown of Ignis!',
    nonKinHint:
      'High Overlord Zarathos’s eyes flare: "Only an ascended Archdemon may claim the Crown of Ignis."',
    stages: [
      {
        title: 'Abyssal Dominion',
        description: 'Defeat 8 monsters (or clear a dungeon floor).',
        requiredKills: 8,
      },
      {
        title: 'Core of Sovereignty',
        description: 'Deliver 3x Monster Core to High Overlord Zarathos.',
        requiredItemId: 'monster_core',
        requiredItemQty: 3,
      },
    ],
    rewardGold: 300,
    rewardXp: 420,
    rewardRep: 35,
    rewardTitle: 'Sovereign of Ignis',
    rewardItemId: 'crown_of_ignis',
  },
];

export const RACIAL_QUEST_BY_ID: Record<string, RacialQuestDef> =
  Object.fromEntries(RACIAL_QUESTS.map((q) => [q.id, q]));

export const RACIAL_QUEST_BY_NPC_ID: Record<string, RacialQuestDef> =
  Object.fromEntries(RACIAL_QUESTS.map((q) => [q.npcId, q]));

export function getRacialQuestProgress(
  slot: SaveSlotData,
  questId: string
): RacialQuestProgress | null {
  return slot.character.racialQuests?.[questId] ?? null;
}

export function isQuestStageReady(
  slot: SaveSlotData,
  quest: RacialQuestDef,
  progress: RacialQuestProgress
): boolean {
  if (progress.completed) return false;
  const stageDef = quest.stages[progress.stage];
  if (!stageDef) return false;

  if (stageDef.requiredKills && progress.kills < stageDef.requiredKills) {
    return false;
  }
  if (stageDef.requiredCrafts && progress.crafts < stageDef.requiredCrafts) {
    return false;
  }
  if (
    stageDef.requiredDungeonClears &&
    progress.dungeonClears < stageDef.requiredDungeonClears
  ) {
    return false;
  }
  if (stageDef.requiredItemId && stageDef.requiredItemQty) {
    const owned = slot.inventory.items
      .filter((i) => i.templateId === stageDef.requiredItemId)
      .reduce((s, i) => s + i.quantity, 0);
    if (owned < stageDef.requiredItemQty) return false;
  }
  return true;
}

export function acceptRacialQuest(
  slot: SaveSlotData,
  questId: string
): SaveSlotData {
  const quest = RACIAL_QUEST_BY_ID[questId];
  if (!quest || slot.character.race !== quest.race) return slot;
  if (slot.character.racialQuests?.[questId]) return slot;

  return {
    ...slot,
    updatedAt: new Date().toISOString(),
    character: {
      ...slot.character,
      racialQuests: {
        ...(slot.character.racialQuests ?? {}),
        [questId]: {
          questId,
          stage: 0,
          kills: 0,
          crafts: 0,
          dungeonClears: 0,
          completed: false,
        },
      },
    },
    chronicles: [
      {
        id: `chronicle-${slot.slotId}-rq-acc-${Date.now()}`,
        day: slot.worldState.day,
        hour: slot.worldState.hour,
        locationId: slot.worldState.currentLocationId,
        category: 'milestone' as const,
        text: `Accepted Bloodline Quest: "${quest.questName}" from ${quest.npcName}.`,
      },
      ...slot.chronicles,
    ].slice(0, 100),
  };
}

export function advanceOrCompleteRacialQuest(
  slot: SaveSlotData,
  questId: string
): SaveSlotData {
  const quest = RACIAL_QUEST_BY_ID[questId];
  const progress = getRacialQuestProgress(slot, questId);
  if (!quest || !progress || progress.completed) return slot;
  if (slot.character.race !== quest.race) return slot;
  if (!isQuestStageReady(slot, quest, progress)) return slot;

  const stageDef = quest.stages[progress.stage];
  let nextItems = [...slot.inventory.items];

  // Consume required turn-in items if any
  if (stageDef.requiredItemId && stageDef.requiredItemQty) {
    let remaining = stageDef.requiredItemQty;
    nextItems = nextItems
      .map((item) => {
        if (item.templateId !== stageDef.requiredItemId || remaining <= 0) {
          return item;
        }
        const take = Math.min(item.quantity, remaining);
        remaining -= take;
        return { ...item, quantity: item.quantity - take };
      })
      .filter((i) => i.quantity > 0);
  }

  const isFinalStage = progress.stage >= quest.stages.length - 1;
  if (!isFinalStage) {
    return {
      ...slot,
      updatedAt: new Date().toISOString(),
      inventory: { ...slot.inventory, items: nextItems },
      character: {
        ...slot.character,
        racialQuests: {
          ...(slot.character.racialQuests ?? {}),
          [questId]: {
            ...progress,
            stage: progress.stage + 1,
            kills: 0,
            crafts: 0,
            dungeonClears: 0,
          },
        },
      },
      chronicles: [
        {
          id: `chronicle-${slot.slotId}-rq-stg-${Date.now()}`,
          day: slot.worldState.day,
          hour: slot.worldState.hour,
          locationId: slot.worldState.currentLocationId,
          category: 'milestone' as const,
          text: `Advanced "${quest.questName}" to Stage 2 for ${quest.npcName}.`,
        },
        ...slot.chronicles,
      ].slice(0, 100),
    };
  }

  // Complete quest & grant heirloom, title, XP, Gold, Kingdom Rep
  const heirloomTpl = ITEM_TEMPLATES[quest.rewardItemId];
  if (heirloomTpl) {
    nextItems = mergeInventoryItem(
      nextItems,
      { ...heirloomTpl, quantity: 1 },
      slot.slotId
    );
  }

  const nextTitles = slot.character.titles.includes(quest.rewardTitle)
    ? slot.character.titles
    : [...slot.character.titles, quest.rewardTitle];

  const prevCityRep = slot.character.reputation.factions[quest.kingdomId] ?? 0;

  let updated: SaveSlotData = {
    ...slot,
    inventory: { ...slot.inventory, items: nextItems },
    character: {
      ...slot.character,
      titles: nextTitles,
      activeTitle: slot.character.activeTitle ?? quest.rewardTitle,
      reputation: {
        ...slot.character.reputation,
        factions: {
          ...slot.character.reputation.factions,
          [quest.kingdomId]: Math.max(35, prevCityRep + quest.rewardRep),
        },
      },
      racialQuests: {
        ...(slot.character.racialQuests ?? {}),
        [questId]: { ...progress, completed: true },
      },
    },
  };

  updated = applyWorldOutcome(updated, {
    goldDelta: quest.rewardGold,
    xpDelta: quest.rewardXp,
    renownDelta: 15,
    category: 'milestone',
    chronicleText: `Completed "${quest.questName}" for ${quest.npcName}! Earned ${quest.rewardGold}g, title "${quest.rewardTitle}", and ${heirloomTpl?.name ?? 'Heirloom'}.`,
  });

  return awardGuildMerit(updated, 40, `Bloodline Quest: ${quest.questName}`);
}
