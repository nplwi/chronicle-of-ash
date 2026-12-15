import { ITEM_TEMPLATES } from '../data/items';
import type { ActiveBuff, SaveSlotData } from '../types/saveSlot';
import {
  applyWorldOutcome,
  consumeTemplateItems,
  getInventoryWeight,
} from './worldActions';

export interface CookingRecipe {
  id: string;
  name: string;
  outputTemplateId: string;
  ingredients: { templateId: string; count: number }[];
  hoursCost: number;
  description: string;
}

export const COOKING_RECIPES: CookingRecipe[] = [
  {
    id: 'cook_grilled_trout',
    name: 'Herb-Grilled Trout',
    outputTemplateId: 'grilled_trout',
    ingredients: [
      { templateId: 'ash_trout', count: 1 },
      { templateId: 'wild_herbs', count: 1 },
    ],
    hoursCost: 1,
    description: '+42 Satiety, +18 HP, +25 STA | Buff: +3 Stamina Regen (8h)',
  },
  {
    id: 'cook_hearty_stew',
    name: 'Hearthfire Hunter Stew',
    outputTemplateId: 'hearty_stew',
    ingredients: [
      { templateId: 'wild_game_meat', count: 1 },
      { templateId: 'root_turnip', count: 1 },
    ],
    hoursCost: 1,
    description: '+65 Satiety, +35 HP | Buff: +6 DEF & Element Ward (10h)',
  },
  {
    id: 'cook_spiced_salmon',
    name: 'Spiced Silver Salmon',
    outputTemplateId: 'spiced_salmon',
    ingredients: [
      { templateId: 'silver_salmon', count: 1 },
      { templateId: 'wild_herbs', count: 1 },
    ],
    hoursCost: 1,
    description: '+55 Satiety, +28 HP, +15 MP | Buff: +10% Crit Chance (8h)',
  },
  {
    id: 'cook_abyssal_broth',
    name: 'Abyssal Eel Broth',
    outputTemplateId: 'abyssal_broth',
    ingredients: [
      { templateId: 'abyssal_eel', count: 1 },
      { templateId: 'root_turnip', count: 1 },
      { templateId: 'wild_herbs', count: 1 },
    ],
    hoursCost: 1,
    description: '+50 Satiety, +30 HP, +35 MP | Buff: +10 Attack DMG (8h)',
  },
];

export const MEAL_BUFF_MAP: Record<string, Omit<ActiveBuff, 'id'>> = {
  grilled_trout: {
    name: 'Trout Vigour',
    remainingHours: 8,
    staminaRegenBonus: 3,
    description: '+3 Stamina Regen/s',
  },
  hearty_stew: {
    name: 'Hearthfire Ward',
    remainingHours: 10,
    defenseBonus: 6,
    description: '+6 DEF & Frost/Fire Ward',
  },
  spiced_salmon: {
    name: 'Sharp Senses',
    remainingHours: 8,
    critPctBonus: 10,
    description: '+10% Crit Chance',
  },
  abyssal_broth: {
    name: 'Abyssal Fury',
    remainingHours: 8,
    damageBonus: 10,
    description: '+10 Attack DMG',
  },
};

export function cookMeal(
  slot: SaveSlotData,
  recipe: CookingRecipe
): SaveSlotData {
  for (const ing of recipe.ingredients) {
    const owned = slot.inventory.items
      .filter((i) => i.templateId === ing.templateId)
      .reduce((acc, i) => acc + i.quantity, 0);
    if (owned < ing.count) return slot;
  }

  const outTpl = ITEM_TEMPLATES[recipe.outputTemplateId];
  if (!outTpl) return slot;

  let working = slot;
  for (const ing of recipe.ingredients) {
    const nextWorking = consumeTemplateItems(working, ing.templateId, ing.count);
    if (!nextWorking) return slot;
    working = nextWorking;
  }

  const nextWeight = getInventoryWeight(working.inventory.items) + outTpl.weight;
  if (nextWeight > working.inventory.maxWeight + 5) {
    return slot;
  }

  return applyWorldOutcome(working, {
    hoursCost: recipe.hoursCost,
    xpDelta: 12,
    category: 'labor',
    chronicleText: `Cooked ${outTpl.name} over the hearth.`,
    addItem: {
      ...outTpl,
      quantity: 1,
    },
  });
}
