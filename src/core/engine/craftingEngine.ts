import { ITEM_TEMPLATES } from '../data/items';
import type {
  EnchantmentKind,
  InventoryItem,
  ItemQuality,
  SaveSlotData,
} from '../types/saveSlot';
import {
  applyWorldOutcome,
  consumeTemplateItems,
  getInventoryWeight,
  mergeInventoryItem,
} from './worldActions';

export type StationKind = 'anvil' | 'alchemy_table';

export interface CraftingRecipe {
  id: string;
  station: StationKind;
  outputTemplateId: string;
  requiredSkillId: 'blacksmithing' | 'alchemy';
  minSkillLevel: number;
  ingredients: { templateId: string; quantity: number }[];
  hoursCost: number;
  staminaCost: number;
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // Blacksmithing (Anvil)
  {
    id: 'craft_rusty_shortsword',
    station: 'anvil',
    outputTemplateId: 'rusty_shortsword',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 1,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 2 },
      { templateId: 'timber', quantity: 1 },
    ],
    hoursCost: 2,
    staminaCost: 14,
  },
  {
    id: 'craft_iron_longsword',
    station: 'anvil',
    outputTemplateId: 'iron_longsword',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 3,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 4 },
      { templateId: 'timber', quantity: 2 },
    ],
    hoursCost: 3,
    staminaCost: 20,
  },
  {
    id: 'craft_iron_buckler',
    station: 'anvil',
    outputTemplateId: 'iron_buckler',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 2,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 3 },
      { templateId: 'timber', quantity: 1 },
    ],
    hoursCost: 2,
    staminaCost: 16,
  },
  {
    id: 'craft_iron_cuirass',
    station: 'anvil',
    outputTemplateId: 'iron_cuirass',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 4,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 6 },
      { templateId: 'rat_pelt', quantity: 2 },
    ],
    hoursCost: 4,
    staminaCost: 26,
  },
  {
    id: 'craft_heavy_greataxe',
    station: 'anvil',
    outputTemplateId: 'heavy_greataxe',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 5,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 6 },
      { templateId: 'timber', quantity: 3 },
      { templateId: 'monster_core', quantity: 1 },
    ],
    hoursCost: 4,
    staminaCost: 28,
  },
  {
    id: 'craft_steel_greatsword',
    station: 'anvil',
    outputTemplateId: 'steel_greatsword',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 4,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 5 },
      { templateId: 'timber', quantity: 2 },
    ],
    hoursCost: 3,
    staminaCost: 22,
  },
  {
    id: 'craft_iron_nasal_helm',
    station: 'anvil',
    outputTemplateId: 'iron_nasal_helm',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 2,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 3 },
      { templateId: 'rat_pelt', quantity: 1 },
    ],
    hoursCost: 2,
    staminaCost: 14,
  },
  {
    id: 'craft_dwarven_full_helm',
    station: 'anvil',
    outputTemplateId: 'dwarven_full_helm',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 5,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 5 },
      { templateId: 'monster_core', quantity: 1 },
    ],
    hoursCost: 3,
    staminaCost: 20,
  },
  {
    id: 'craft_chainmail_hauberk',
    station: 'anvil',
    outputTemplateId: 'chainmail_hauberk',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 3,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 4 },
      { templateId: 'rat_pelt', quantity: 2 },
    ],
    hoursCost: 3,
    staminaCost: 18,
  },
  {
    id: 'craft_iron_gauntlets',
    station: 'anvil',
    outputTemplateId: 'iron_gauntlets',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 2,
    ingredients: [{ templateId: 'bog_iron_ore', quantity: 2 }],
    hoursCost: 2,
    staminaCost: 12,
  },
  {
    id: 'craft_steel_vambraces',
    station: 'anvil',
    outputTemplateId: 'steel_vambraces',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 4,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 4 },
      { templateId: 'wolf_fang', quantity: 2 },
    ],
    hoursCost: 3,
    staminaCost: 18,
  },
  {
    id: 'craft_chainmail_chausses',
    station: 'anvil',
    outputTemplateId: 'chainmail_chausses',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 3,
    ingredients: [{ templateId: 'bog_iron_ore', quantity: 3 }],
    hoursCost: 2,
    staminaCost: 15,
  },
  {
    id: 'craft_steel_plate_greaves',
    station: 'anvil',
    outputTemplateId: 'steel_plate_greaves',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 5,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 5 },
      { templateId: 'monster_core', quantity: 1 },
    ],
    hoursCost: 3,
    staminaCost: 20,
  },
  {
    id: 'craft_iron_sabaton',
    station: 'anvil',
    outputTemplateId: 'iron_sabaton',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 2,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 2 },
      { templateId: 'rat_pelt', quantity: 1 },
    ],
    hoursCost: 2,
    staminaCost: 12,
  },
  {
    id: 'craft_dwarven_heavy_boots',
    station: 'anvil',
    outputTemplateId: 'dwarven_heavy_boots',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 5,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 4 },
      { templateId: 'monster_core', quantity: 1 },
    ],
    hoursCost: 3,
    staminaCost: 18,
  },
  {
    id: 'craft_dwarven_tower_shield',
    station: 'anvil',
    outputTemplateId: 'dwarven_tower_shield',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 5,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 6 },
      { templateId: 'timber', quantity: 2 },
    ],
    hoursCost: 3,
    staminaCost: 22,
  },
  {
    id: 'craft_abyssal_armor',
    station: 'anvil',
    outputTemplateId: 'abyssal_armor',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 6,
    ingredients: [
      { templateId: 'wyvern_scale', quantity: 3 },
      { templateId: 'bog_iron_ore', quantity: 4 },
      { templateId: 'monster_core', quantity: 1 },
    ],
    hoursCost: 5,
    staminaCost: 30,
  },
  {
    id: 'craft_abyssal_demonblade',
    station: 'anvil',
    outputTemplateId: 'abyssal_demonblade',
    requiredSkillId: 'blacksmithing',
    minSkillLevel: 6,
    ingredients: [
      { templateId: 'bog_iron_ore', quantity: 5 },
      { templateId: 'monster_core', quantity: 2 },
    ],
    hoursCost: 5,
    staminaCost: 30,
  },

  // Alchemy & Arcane Crafting (Alchemy Table)
  {
    id: 'brew_healing_potion',
    station: 'alchemy_table',
    outputTemplateId: 'healing_potion',
    requiredSkillId: 'alchemy',
    minSkillLevel: 1,
    ingredients: [
      { templateId: 'wild_herbs', quantity: 2 },
      { templateId: 'ash_gel', quantity: 1 },
    ],
    hoursCost: 1,
    staminaCost: 8,
  },
  {
    id: 'brew_vitality_blood_amulet',
    station: 'alchemy_table',
    outputTemplateId: 'vitality_blood_amulet',
    requiredSkillId: 'alchemy',
    minSkillLevel: 3,
    ingredients: [
      { templateId: 'wolf_fang', quantity: 2 },
      { templateId: 'monster_core', quantity: 1 },
    ],
    hoursCost: 2,
    staminaCost: 12,
  },
  {
    id: 'brew_mana_crystal_pendant',
    station: 'alchemy_table',
    outputTemplateId: 'mana_crystal_pendant',
    requiredSkillId: 'alchemy',
    minSkillLevel: 3,
    ingredients: [
      { templateId: 'ash_gel', quantity: 2 },
      { templateId: 'monster_core', quantity: 1 },
    ],
    hoursCost: 2,
    staminaCost: 12,
  },
  {
    id: 'brew_archmage_circlet',
    station: 'alchemy_table',
    outputTemplateId: 'archmage_circlet',
    requiredSkillId: 'alchemy',
    minSkillLevel: 5,
    ingredients: [
      { templateId: 'wild_herbs', quantity: 3 },
      { templateId: 'monster_core', quantity: 2 },
    ],
    hoursCost: 3,
    staminaCost: 16,
  },
  {
    id: 'brew_runic_mage_gloves',
    station: 'alchemy_table',
    outputTemplateId: 'runic_mage_gloves',
    requiredSkillId: 'alchemy',
    minSkillLevel: 4,
    ingredients: [
      { templateId: 'ash_gel', quantity: 2 },
      { templateId: 'monster_core', quantity: 1 },
    ],
    hoursCost: 2,
    staminaCost: 14,
  },
  {
    id: 'brew_stamina_draught',
    station: 'alchemy_table',
    outputTemplateId: 'stamina_draught',
    requiredSkillId: 'alchemy',
    minSkillLevel: 1,
    ingredients: [{ templateId: 'wild_herbs', quantity: 2 }],
    hoursCost: 1,
    staminaCost: 6,
  },
  {
    id: 'brew_mana_elixir',
    station: 'alchemy_table',
    outputTemplateId: 'mana_elixir',
    requiredSkillId: 'alchemy',
    minSkillLevel: 2,
    ingredients: [
      { templateId: 'wild_herbs', quantity: 2 },
      { templateId: 'monster_core', quantity: 1 },
    ],
    hoursCost: 2,
    staminaCost: 10,
  },
  {
    id: 'brew_garden_healing_potion',
    station: 'alchemy_table',
    outputTemplateId: 'healing_potion',
    requiredSkillId: 'alchemy',
    minSkillLevel: 1,
    ingredients: [{ templateId: 'crimson_herb', quantity: 2 }],
    hoursCost: 1,
    staminaCost: 6,
  },
  {
    id: 'brew_garden_stamina_draught',
    station: 'alchemy_table',
    outputTemplateId: 'stamina_draught',
    requiredSkillId: 'alchemy',
    minSkillLevel: 1,
    ingredients: [
      { templateId: 'crimson_herb', quantity: 1 },
      { templateId: 'ember_root', quantity: 1 },
    ],
    hoursCost: 1,
    staminaCost: 6,
  },
  {
    id: 'brew_garden_moon_elixir',
    station: 'alchemy_table',
    outputTemplateId: 'mana_elixir',
    requiredSkillId: 'alchemy',
    minSkillLevel: 2,
    ingredients: [{ templateId: 'moonleaf', quantity: 2 }],
    hoursCost: 1,
    staminaCost: 8,
  },
  {
    id: 'brew_garden_ember_core',
    station: 'alchemy_table',
    outputTemplateId: 'monster_core',
    requiredSkillId: 'alchemy',
    minSkillLevel: 3,
    ingredients: [
      { templateId: 'ember_root', quantity: 2 },
      { templateId: 'nightshade_lotus', quantity: 1 },
    ],
    hoursCost: 2,
    staminaCost: 12,
  },
  {
    id: 'brew_garden_void_catalyst',
    station: 'alchemy_table',
    outputTemplateId: 'blood_vial',
    requiredSkillId: 'alchemy',
    minSkillLevel: 4,
    ingredients: [
      { templateId: 'void_blossom', quantity: 1 },
      { templateId: 'nightshade_lotus', quantity: 1 },
    ],
    hoursCost: 2,
    staminaCost: 14,
  },
  {
    id: 'brew_ogre_mutagen',
    station: 'alchemy_table',
    outputTemplateId: 'ogre_mutagen',
    requiredSkillId: 'alchemy',
    minSkillLevel: 4,
    ingredients: [
      { templateId: 'ash_gel', quantity: 3 },
      { templateId: 'monster_core', quantity: 1 },
      { templateId: 'wolf_fang', quantity: 2 },
    ],
    hoursCost: 3,
    staminaCost: 16,
  },
];

function rollQualityTier(
  dex: number,
  skillLvl: number,
  isDwarf: boolean
): ItemQuality {
  const score = dex * 2 + skillLvl * 4 + (isDwarf ? 18 : 0) + Math.random() * 25;
  if (score >= 78) return 'Masterwork';
  if (score >= 52) return 'Fine';
  if (score >= 28) return 'Standard';
  return 'Crude';
}

const QUALITY_MULT: Record<ItemQuality, number> = {
  Crude: 0.85,
  Standard: 1.0,
  Fine: 1.2,
  Masterwork: 1.45,
};

export function craftRecipe(
  slot: SaveSlotData,
  recipe: CraftingRecipe
): SaveSlotData {
  const skillLvl = slot.character.skills[recipe.requiredSkillId]?.level ?? 0;
  if (skillLvl < recipe.minSkillLevel) return slot;
  if (slot.character.vitals.stamina < recipe.staminaCost) return slot;

  const tpl = ITEM_TEMPLATES[recipe.outputTemplateId];
  if (!tpl) return slot;

  // Verify ingredients
  for (const ing of recipe.ingredients) {
    const owned = slot.inventory.items
      .filter((i) => i.templateId === ing.templateId)
      .reduce((s, i) => s + i.quantity, 0);
    if (owned < ing.quantity) return slot;
  }

  let current = slot;
  for (const ing of recipe.ingredients) {
    const next = consumeTemplateItems(current, ing.templateId, ing.quantity);
    if (!next) return slot;
    current = next;
  }

  // Check weight after consuming ingredients
  const currentWeight = getInventoryWeight(current.inventory.items);
  if (currentWeight + tpl.weight > current.inventory.maxWeight) {
    return slot;
  }

  // Private Artisan Workshop (+10% material-refund chance when crafting at home)
  if (
    slot.worldState.currentLocationId === 'player_estate' &&
    slot.property?.estateUpgrades?.artisan_workshop &&
    recipe.ingredients.length > 0 &&
    Math.random() < 0.1
  ) {
    const refundTpl = ITEM_TEMPLATES[recipe.ingredients[0].templateId];
    if (refundTpl) {
      current = {
        ...current,
        inventory: {
          ...current.inventory,
          items: mergeInventoryItem(
            current.inventory.items,
            { ...refundTpl, quantity: 1 },
            current.slotId
          ),
        },
      };
    }
  }

  const quality = rollQualityTier(
    current.character.stats.dex,
    skillLvl,
    current.character.race === 'dwarf'
  );
  const mult = QUALITY_MULT[quality];

  const craftedItem: Omit<InventoryItem, 'id'> = {
    ...tpl,
    quantity: 1,
    quality,
    name:
      tpl.equipSlot || tpl.category === 'consumable'
        ? `${quality} ${tpl.name}`
        : tpl.name,
    attackDamage: tpl.attackDamage
      ? Math.max(1, Math.round(tpl.attackDamage * mult))
      : undefined,
    defense: tpl.defense
      ? Math.max(1, Math.round(tpl.defense * mult))
      : undefined,
    restoreHp: tpl.restoreHp
      ? Math.round(tpl.restoreHp * mult)
      : undefined,
    restoreMp: tpl.restoreMp
      ? Math.round(tpl.restoreMp * mult)
      : undefined,
    restoreStamina: tpl.restoreStamina
      ? Math.round(tpl.restoreStamina * mult)
      : undefined,
    sellPrice: tpl.sellPrice
      ? Math.max(1, Math.round(tpl.sellPrice * mult))
      : undefined,
  };

  return applyWorldOutcome(current, {
    hoursCost: recipe.hoursCost,
    staminaDelta: -recipe.staminaCost,
    hungerDelta: -5,
    xpDelta: 18,
    skillGrant: {
      id: recipe.requiredSkillId,
      name:
        recipe.requiredSkillId === 'blacksmithing'
          ? 'Blacksmithing'
          : 'Alchemy',
      xp: 18,
    },
    category: 'labor',
    chronicleText: `Crafted ${craftedItem.name} (${quality}) at the ${recipe.station === 'anvil' ? 'Anvil' : 'Alchemy Table'}.`,
    addItem: craftedItem,
  });
}

export function repairGearItem(
  slot: SaveSlotData,
  itemId: string
): SaveSlotData {
  const item = slot.inventory.items.find((i) => i.id === itemId);
  if (!item || !item.maxDurability) return slot;

  const repairedItems = slot.inventory.items.map((i) =>
    i.id === itemId
      ? { ...i, durability: i.maxDurability }
      : i
  );

  return applyWorldOutcome(
    {
      ...slot,
      inventory: {
        ...slot.inventory,
        items: repairedItems,
      },
    },
    {
      hoursCost: 1,
      staminaDelta: -8,
      hungerDelta: -2,
      xpDelta: 6,
      category: 'labor',
      chronicleText: `Repaired ${item.name} to full durability at the Anvil.`,
    }
  );
}

export const ENCHANTMENT_INFO: {
  kind: EnchantmentKind;
  label: string;
  effect: string;
}[] = [
  { kind: 'fire', label: 'Fire', effect: '+6 DMG & Burn / +3 Ward DEF' },
  { kind: 'frost', label: 'Frost', effect: '+4 DMG & 45% Slow / +3 Ward DEF' },
  { kind: 'lifesteal', label: 'Lifesteal', effect: '+12% Lifesteal / +3 Ward DEF' },
  { kind: 'holy', label: 'Holy', effect: '+12 DMG (2x Undead/Demons) / +3 DEF' },
];

export function enchantItemWithCore(
  slot: SaveSlotData,
  itemId: string,
  enchantment: EnchantmentKind
): SaveSlotData {
  const item = slot.inventory.items.find((i) => i.id === itemId);
  if (!item || !item.equipSlot) return slot;

  const afterCore = consumeTemplateItems(slot, 'monster_core', 1);
  if (!afterCore) return slot;

  const tag = enchantment.charAt(0).toUpperCase() + enchantment.slice(1);
  const cleanName = item.name.replace(/^\[(Fire|Frost|Lifesteal|Holy)\]\s+/, '');
  const updatedItems = afterCore.inventory.items.map((i) =>
    i.id === itemId
      ? {
          ...i,
          enchantment,
          name: `[${tag}] ${cleanName}`,
        }
      : i
  );

  return applyWorldOutcome(
    {
      ...afterCore,
      inventory: {
        ...afterCore.inventory,
        items: updatedItems,
      },
    },
    {
      hoursCost: 1,
      staminaDelta: -10,
      hungerDelta: -3,
      xpDelta: 20,
      category: 'milestone',
      chronicleText: `Socketed a Monster Core into ${cleanName}, granting [${tag}] enchantment!`,
    }
  );
}
