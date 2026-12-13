import { X } from 'lucide-react';
import { ITEM_TEMPLATES } from '../../core/data/items';
import {
  consumeTemplateItems,
  getInventoryWeight,
  grantSkill,
  mergeInventoryItem,
  type WorldOutcomeInput,
} from '../../core/engine/worldActions';
import type { SaveSlotData, ToolKind } from '../../core/types/saveSlot';
import type { WorldEntity } from '../../core/world/ashfordMap';

interface InteractionModalProps {
  entity: WorldEntity | null;
  slot: SaveSlotData;
  equippedTool: ToolKind | null;
  shopDiscountPct: number;
  onClose: () => void;
  onApplyOutcome: (input: WorldOutcomeInput) => Promise<void>;
  onSellItem: (itemId: string, quantity?: number) => Promise<void>;
  onUpdateSlot: (updater: (slot: SaveSlotData) => SaveSlotData) => Promise<void>;
}

const BOOK_STOCK: { key: keyof typeof ITEM_TEMPLATES; basePrice: number }[] = [
  { key: 'book_blades', basePrice: 24 },
  { key: 'book_bargain', basePrice: 20 },
  { key: 'book_flame', basePrice: 36 },
  { key: 'book_smithing', basePrice: 28 },
  { key: 'book_heavy_smash', basePrice: 32 },
  { key: 'book_alchemy', basePrice: 28 },
  { key: 'book_evasion', basePrice: 26 },
  { key: 'book_stealth', basePrice: 26 },
  { key: 'book_iron_stomach', basePrice: 20 },
  { key: 'book_necromancy', basePrice: 48 },
];

export function InteractionModal({
  entity,
  slot,
  equippedTool,
  shopDiscountPct,
  onClose,
  onApplyOutcome,
  onSellItem,
  onUpdateSlot,
}: InteractionModalProps) {
  if (!entity) return null;

  const { character, inventory } = slot;
  const stamina = character.vitals.stamina;
  const currentWeight = getInventoryWeight(inventory.items);

  const discounted = (base: number) =>
    Math.max(1, Math.round(base * (1 - shopDiscountPct / 100)));

  const runAndClose = async (input: WorldOutcomeInput) => {
    await onApplyOutcome(input);
    onClose();
  };

  const sellableItems = inventory.items.filter(
    (item) => (item.sellPrice ?? 0) > 0 && !item.equipSlot
  );

  const merchantStock: { key: keyof typeof ITEM_TEMPLATES; basePrice: number }[] =
    [
      { key: 'broom', basePrice: 12 },
      { key: 'rusty_hatchet', basePrice: 18 },
      { key: 'chipped_pickaxe', basePrice: 20 },
      { key: 'rusty_shortsword', basePrice: 28 },
      { key: 'leather_jerkin', basePrice: 36 },
    ];

  const countTemplate = (tplId: string) =>
    inventory.items
      .filter((i) => i.templateId === tplId)
      .reduce((s, i) => s + i.quantity, 0);

  const captainQuest = character.trainingQuests?.captain_combat ?? {
    stage: 0,
    completed: false,
  };
  const smithQuest = character.trainingQuests?.torin_smith ?? {
    stage: 0,
    completed: false,
  };

  const handleAlleyRest = () => {
    const stolenGold =
      inventory.gold > 0 && Math.random() < 0.45
        ? Math.min(inventory.gold, Math.max(1, Math.floor(inventory.gold * 0.25)))
        : 0;

    void runAndClose({
      hoursCost: 4,
      staminaDelta: 40,
      hpDelta: 10,
      hungerDelta: -8,
      goldDelta: -stolenGold,
      category: 'travel',
      chronicleText:
        stolenGold > 0
          ? `Dozed in the tavern alleyway for 4 hours, but a cutpurse lifted ${stolenGold}g from your belt.`
          : 'Rested behind The Cindered Tankard for 4 hours without incident.',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B18]/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto border border-[#C8BFA8] bg-[#F4EFE6] shadow-[0_10px_32px_rgba(30,27,24,0.3)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#C8BFA8] bg-[#EAE2D3] px-5 py-3.5">
          <div>
            <h3 className="font-display text-base font-bold text-[#1E1B18]">
              {entity.name}
            </h3>
            <p className="text-xs text-[#5C5346]">{entity.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#C8BFA8] bg-[#F4EFE6] p-1 text-[#1E1B18] hover:bg-[#E2D8C5]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-3 p-5 text-sm">
          {entity.kind === 'npc' && (
            <>
              <p className="border-l-2 border-[#A67C37] bg-[#EAE2D3]/55 py-2 pr-3 pl-3 italic text-[#1E1B18]">
                &ldquo;The southern culvert leads to the Sewers (Lv. 1–5), and
                the eastern road enters the Whispering Woods (Lv. 5–15). Watch
                for red ground-slams—jump with [SPACE] to clear them.&rdquo;
              </p>
              <button
                type="button"
                onClick={() =>
                  runAndClose({
                    xpDelta: 2,
                    category: 'travel',
                    chronicleText:
                      'Spoke with Watchman Bram at the Ashford gatehouse.',
                  })
                }
                className="w-full border border-[#1E1B18] bg-[#1E1B18] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:border-[#8B2635] hover:bg-[#8B2635]"
              >
                Thank the Watchman
              </button>
            </>
          )}

          {entity.kind === 'scholar' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#C8BFA8] pb-2 text-xs">
                <span className="text-[#5C5346]">
                  Haggling Discount:{' '}
                  <strong className="font-mono text-[#3A5A40]">
                    {shopDiscountPct}%
                  </strong>
                </span>
                <span className="font-mono font-bold text-[#1E1B18]">
                  Purse: {inventory.gold}g
                </span>
              </div>
              <p className="text-xs text-[#5C5346]">
                Buy Skill Books and read them from your Pack ([I]) to learn
                new abilities. Higher INT reduces study time.
              </p>
              <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                {BOOK_STOCK.map(({ key, basePrice }) => {
                  const tpl = ITEM_TEMPLATES[key];
                  const price = discounted(basePrice);
                  const known = Boolean(
                    tpl.teachesSkillId && character.skills[tpl.teachesSkillId]
                  );
                  const tooHeavy =
                    currentWeight + tpl.weight > inventory.maxWeight;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={inventory.gold < price || tooHeavy}
                      onClick={() =>
                        onApplyOutcome({
                          goldDelta: -price,
                          category: 'market',
                          chronicleText: `Bought "${tpl.name}" from Scholar Veren for ${price}g.`,
                          addItem: { ...tpl, quantity: 1 },
                        })
                      }
                      className="w-full border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-2 text-left text-xs hover:border-[#A67C37] disabled:opacity-45"
                    >
                      <div className="flex justify-between font-semibold">
                        <span>
                          {tpl.name}{' '}
                          {known && (
                            <span className="ml-1 font-mono text-[10px] text-[#3A5A40]">
                              (Known)
                            </span>
                          )}
                        </span>
                        <span className="font-mono">{price}g</span>
                      </div>
                      <div className="text-[11px] text-[#5C5346]">
                        {tpl.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {entity.kind === 'trainer_captain' && (
            <div className="space-y-3">
              {captainQuest.completed ? (
                <p className="border-l-2 border-[#3A5A40] bg-[#EAE2D3]/60 p-3 text-xs text-[#1E1B18]">
                  &ldquo;You&apos;ve proven your mettle, soldier. Keep your
                  blade sharp out in the marches.&rdquo; (Training Complete)
                </p>
              ) : captainQuest.stage === 0 ? (
                <>
                  <p className="text-xs text-[#5C5346]">
                    &ldquo;Want real combat training without paying a scholar?
                    Head south to the Ashford Sewers &amp; Brush, slay 3
                    monsters (or bring me 2 Matted Rat Pelts), and I&apos;ll
                    teach you [Swordsmanship] or [Heavy Smash].&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpdateSlot((s) => ({
                        ...s,
                        character: {
                          ...s.character,
                          trainingQuests: {
                            ...(s.character.trainingQuests ?? {}),
                            captain_combat: { stage: 1, completed: false },
                          },
                        },
                      }));
                      onClose();
                    }}
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34]"
                  >
                    Accept Training Quest
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs text-[#5C5346]">
                    Progress: Monsters Slain ({character.monsterKills ?? 0}/3)
                    or Rat Pelts ({countTemplate('rat_pelt')}/2)
                  </p>
                  <button
                    type="button"
                    disabled={
                      (character.monsterKills ?? 0) < 3 &&
                      countTemplate('rat_pelt') < 2
                    }
                    onClick={async () => {
                      await onUpdateSlot((s) => {
                        let next =
                          countTemplate('rat_pelt') >= 2
                            ? (consumeTemplateItems(s, 'rat_pelt', 2) ?? s)
                            : s;
                        const skillToLearn = next.character.skills.swordsmanship
                          ? 'heavy_smash'
                          : 'swordsmanship';
                        next = grantSkill(
                          next,
                          skillToLearn,
                          `Completed Captain Aldric's training and learned [${skillToLearn === 'swordsmanship' ? 'Swordsmanship' : 'Heavy Smash'}].`
                        );
                        return {
                          ...next,
                          character: {
                            ...next.character,
                            xp: next.character.xp + 40,
                            trainingQuests: {
                              ...(next.character.trainingQuests ?? {}),
                              captain_combat: { stage: 2, completed: true },
                            },
                          },
                        };
                      });
                      onClose();
                    }}
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
                  >
                    Complete Training (Learn Combat Skill + 40 XP)
                  </button>
                </>
              )}
            </div>
          )}

          {entity.kind === 'trainer_smith' && (
            <div className="space-y-3">
              {smithQuest.completed ? (
                <p className="border-l-2 border-[#3A5A40] bg-[#EAE2D3]/60 p-3 text-xs text-[#1E1B18]">
                  &ldquo;That iron sang true on the anvil. Put that shortsword
                  and smithing lore to good use.&rdquo; (Training Complete)
                </p>
              ) : smithQuest.stage === 0 ? (
                <>
                  <p className="text-xs text-[#5C5346]">
                    &ldquo;The forge is cold, traveler. Bring me 3 Bog-Iron Ore
                    and 2 Timber from the outskirts, and I&apos;ll teach you
                    [Blacksmithing] and gift you a Rusty Shortsword.&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpdateSlot((s) => ({
                        ...s,
                        character: {
                          ...s.character,
                          trainingQuests: {
                            ...(s.character.trainingQuests ?? {}),
                            torin_smith: { stage: 1, completed: false },
                          },
                        },
                      }));
                      onClose();
                    }}
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34]"
                  >
                    Accept Forge Quest
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs text-[#5C5346]">
                    Materials: Bog-Iron Ore ({countTemplate('bog_iron_ore')}/3)
                    &middot; Timber ({countTemplate('timber')}/2)
                  </p>
                  <button
                    type="button"
                    disabled={
                      countTemplate('bog_iron_ore') < 3 ||
                      countTemplate('timber') < 2
                    }
                    onClick={async () => {
                      await onUpdateSlot((s) => {
                        let next = consumeTemplateItems(s, 'bog_iron_ore', 3);
                        if (!next) return s;
                        next = consumeTemplateItems(next, 'timber', 2);
                        if (!next) return s;
                        next = grantSkill(
                          next,
                          'blacksmithing',
                          'Forged an ingot with Master Torin, learning [Blacksmithing] and receiving a Rusty Shortsword.'
                        );
                        return {
                          ...next,
                          character: {
                            ...next.character,
                            xp: next.character.xp + 35,
                            trainingQuests: {
                              ...(next.character.trainingQuests ?? {}),
                              torin_smith: { stage: 2, completed: true },
                            },
                          },
                          inventory: {
                            ...next.inventory,
                            items: mergeInventoryItem(
                              next.inventory.items,
                              {
                                ...ITEM_TEMPLATES.rusty_shortsword,
                                quantity: 1,
                              },
                              next.slotId
                            ),
                          },
                        };
                      });
                      onClose();
                    }}
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
                  >
                    Deliver Materials (Learn Blacksmithing + Shortsword)
                  </button>
                </>
              )}
            </div>
          )}

          {entity.kind === 'job_sweep' && (
            <>
              <p className="text-[#5C5346]">
                Clear the drifted ash and grit from the gatehouse cobbles.{' '}
                {equippedTool === 'broom'
                  ? 'Your Stiff Ash-Broom boosts pay by +4g!'
                  : 'Equipping a Broom from the merchant boosts pay.'}
              </p>
              <button
                type="button"
                disabled={stamina < 15}
                onClick={() => {
                  const basePay = 8 + Math.floor(Math.random() * 7);
                  const pay = basePay + (equippedTool === 'broom' ? 4 : 0);
                  void runAndClose({
                    hoursCost: 2,
                    staminaDelta: -15,
                    hungerDelta: -8,
                    goldDelta: pay,
                    xpDelta: 14,
                    renownDelta: 1,
                    laborKind: 'sweep',
                    trainStats: ['agi', 'dex'],
                    skillGrant: {
                      id: 'street_sweeping',
                      name: 'Street Sweeping',
                      xp: 12,
                    },
                    category: 'labor',
                    chronicleText: `Swept the Ashford streets for 2 hours, earning ${pay}g.`,
                  });
                }}
                className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2.5 text-left text-xs text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
              >
                <div className="font-display font-semibold uppercase tracking-wider">
                  Sweep Streets ({equippedTool === 'broom' ? '12-18g' : '8-14g'},
                  +14 XP)
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                  2h &middot; -15 STA &middot; -8% Satiety &middot; Trains AGI/DEX
                </div>
              </button>
            </>
          )}

          {entity.kind === 'job_haul' && (
            <>
              <p className="text-[#5C5346]">
                Heavy ironbound crates need stacking inside the east warehouse.
              </p>
              <button
                type="button"
                disabled={stamina < 25}
                onClick={() => {
                  const pay = 15 + Math.floor(Math.random() * 8);
                  void runAndClose({
                    hoursCost: 3,
                    staminaDelta: -25,
                    hungerDelta: -12,
                    goldDelta: pay,
                    xpDelta: 22,
                    laborKind: 'haul',
                    trainStats: ['str', 'vit'],
                    skillGrant: {
                      id: 'heavy_hauling',
                      name: 'Heavy Hauling',
                      xp: 15,
                    },
                    category: 'labor',
                    chronicleText: `Hauled warehouse crates for 3 hours, earning ${pay}g.`,
                  });
                }}
                className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2.5 text-left text-xs text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
              >
                <div className="font-display font-semibold uppercase tracking-wider">
                  Haul Crates (15-22g, +22 XP)
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                  3h &middot; -25 STA &middot; -12% Satiety &middot; Trains STR/VIT
                </div>
              </button>
            </>
          )}

          {entity.kind === 'job_charcoal' && (
            <>
              <p className="text-[#5C5346]">
                Stack bagged charcoal beside the smoking kilns for the tenders.
              </p>
              <button
                type="button"
                disabled={stamina < 18}
                onClick={() => {
                  const pay = 10 + Math.floor(Math.random() * 6);
                  void runAndClose({
                    hoursCost: 2,
                    staminaDelta: -18,
                    hungerDelta: -10,
                    goldDelta: pay,
                    xpDelta: 16,
                    laborKind: 'haul',
                    trainStats: ['str', 'vit'],
                    category: 'labor',
                    chronicleText: `Stacked kiln charcoal sacks for 2 hours, earning ${pay}g.`,
                  });
                }}
                className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2.5 text-left text-xs text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
              >
                <div className="font-display font-semibold uppercase tracking-wider">
                  Stack Charcoal Sacks (10-15g, +16 XP)
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                  2h &middot; -18 STA &middot; -10% Satiety
                </div>
              </button>
            </>
          )}

          {entity.kind === 'tavern' && (
            <div className="space-y-2.5">
              <p className="text-[#5C5346]">
                The Cindered Tankard smells of woodsmoke and boiled turnips.
                Purse:{' '}
                <strong className="font-mono text-[#1E1B18]">
                  {inventory.gold}g
                </strong>
              </p>
              <button
                type="button"
                onClick={handleAlleyRest}
                className="w-full border border-[#C8BFA8] bg-[#EAE2D3] px-4 py-2 text-left text-xs text-[#1E1B18] hover:border-[#8B2635]"
              >
                <div className="flex justify-between font-semibold">
                  <span>Rest by Alleyway (Pickpocket Risk)</span>
                  <span className="font-mono text-[#3A5A40]">Free</span>
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#5C5346]">
                  4h &middot; +40 STA &middot; +10 HP &middot; -8% Satiety
                </div>
              </button>
              <button
                type="button"
                disabled={inventory.gold < 10}
                onClick={() =>
                  runAndClose({
                    hoursCost: 8,
                    staminaDelta: character.vitals.maxStamina,
                    hpDelta: character.vitals.maxHp,
                    hungerDelta: -15,
                    goldDelta: -10,
                    category: 'travel',
                    chronicleText:
                      'Rented a warm tavern bed for 10g and slept for 8 hours.',
                  })
                }
                className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-left text-xs text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
              >
                <div className="flex justify-between font-semibold">
                  <span>Rent Tavern Bed</span>
                  <span className="font-mono">10g</span>
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                  8h &middot; Full HP &amp; Stamina &middot; -15% Satiety
                </div>
              </button>

              <div className="border-t border-[#C8BFA8] pt-2">
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                  Tavern Kitchen (Pack: {currentWeight.toFixed(1)}/
                  {inventory.maxWeight.toFixed(1)} st)
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={
                      inventory.gold < discounted(4) ||
                      currentWeight + ITEM_TEMPLATES.stale_bread.weight >
                        inventory.maxWeight
                    }
                    onClick={() =>
                      onApplyOutcome({
                        goldDelta: -discounted(4),
                        category: 'market',
                        chronicleText: `Bought Stale Bread for ${discounted(4)}g.`,
                        addItem: {
                          ...ITEM_TEMPLATES.stale_bread,
                          quantity: 1,
                        },
                      })
                    }
                    className="border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-2 text-left text-xs hover:border-[#A67C37] disabled:opacity-45"
                  >
                    <div className="flex justify-between font-semibold">
                      <span>Stale Bread</span>
                      <span className="font-mono">{discounted(4)}g</span>
                    </div>
                    <div className="font-mono text-[10px] text-[#5C5346]">
                      +35% Satiety
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={
                      inventory.gold < discounted(12) ||
                      currentWeight + ITEM_TEMPLATES.tavern_stew.weight >
                        inventory.maxWeight
                    }
                    onClick={() =>
                      onApplyOutcome({
                        goldDelta: -discounted(12),
                        category: 'market',
                        chronicleText: `Bought Tavern Stew for ${discounted(12)}g.`,
                        addItem: {
                          ...ITEM_TEMPLATES.tavern_stew,
                          quantity: 1,
                        },
                      })
                    }
                    className="border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-2 text-left text-xs hover:border-[#A67C37] disabled:opacity-45"
                  >
                    <div className="flex justify-between font-semibold">
                      <span>Tavern Stew</span>
                      <span className="font-mono">{discounted(12)}g</span>
                    </div>
                    <div className="font-mono text-[10px] text-[#5C5346]">
                      +75% Satiety, +15 HP
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {entity.kind === 'market' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#C8BFA8] pb-2 text-xs">
                <span className="text-[#5C5346]">
                  Discount:{' '}
                  <strong className="font-mono text-[#3A5A40]">
                    {shopDiscountPct}%
                  </strong>
                </span>
                <span className="font-mono font-bold text-[#1E1B18]">
                  Purse: {inventory.gold}g
                </span>
              </div>

              <div>
                <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                  Buy Tools &amp; Gear
                </h4>
                <div className="space-y-1.5">
                  {merchantStock.map(({ key, basePrice }) => {
                    const tpl = ITEM_TEMPLATES[key];
                    const price = discounted(basePrice);
                    const tooHeavy =
                      currentWeight + tpl.weight > inventory.maxWeight;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={inventory.gold < price || tooHeavy}
                        onClick={() =>
                          onApplyOutcome({
                            goldDelta: -price,
                            category: 'market',
                            chronicleText: `Bought ${tpl.name} from the General Merchant for ${price}g.`,
                            addItem: { ...tpl, quantity: 1 },
                          })
                        }
                        className="w-full border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-2 text-left text-xs hover:border-[#A67C37] disabled:opacity-45"
                      >
                        <div className="flex justify-between font-semibold">
                          <span>{tpl.name}</span>
                          <span className="font-mono">{price}g</span>
                        </div>
                        <div className="text-[11px] text-[#5C5346]">
                          {tpl.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#C8BFA8] pt-3">
                <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                  Sell Gathered Goods &amp; Monster Loot
                </h4>
                {sellableItems.length === 0 ? (
                  <p className="text-xs italic text-[#5C5346]">
                    No ore, timber, herbs, or monster drops to sell.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {sellableItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between border border-[#C8BFA8] bg-[#EAE2D3]/60 px-3 py-1.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold">{item.name}</span>{' '}
                          <span className="font-mono text-[#5C5346]">
                            x{item.quantity}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSellItem(item.id, 1)}
                            className="border border-[#3A5A40] bg-[#3A5A40] px-2 py-1 font-mono text-[11px] text-[#F4EFE6] hover:bg-[#2F4A34]"
                          >
                            Sell 1 (+{item.sellPrice}g)
                          </button>
                          {item.quantity > 1 && (
                            <button
                              type="button"
                              onClick={() => onSellItem(item.id, item.quantity)}
                              className="border border-[#A67C37] bg-[#F4EFE6] px-2 py-1 font-mono text-[11px] text-[#1E1B18] hover:bg-[#EAE2D3]"
                            >
                              All
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {(entity.kind === 'tree' ||
            entity.kind === 'ore' ||
            entity.kind === 'herb') && (
            <>
              <p className="text-[#5C5346]">
                {entity.kind === 'tree'
                  ? 'Dry, ash-seasoned timber.'
                  : entity.kind === 'ore'
                    ? 'Dark bog-iron nodules in fractured shale.'
                    : 'Bitter marsh-mint and yarrow growing along the ditches.'}
              </p>
              <button
                type="button"
                disabled={stamina < 8}
                onClick={() => {
                  const tpl =
                    entity.kind === 'tree'
                      ? ITEM_TEMPLATES.timber
                      : entity.kind === 'ore'
                        ? ITEM_TEMPLATES.bog_iron_ore
                        : ITEM_TEMPLATES.wild_herbs;
                  const bonus =
                    (entity.kind === 'tree' && equippedTool === 'hatchet') ||
                    (entity.kind === 'ore' && equippedTool === 'pickaxe')
                      ? 2
                      : 1;
                  void runAndClose({
                    hoursCost: 1,
                    staminaDelta: -8,
                    hungerDelta: -4,
                    xpDelta: entity.kind === 'ore' ? 10 : 7,
                    laborKind: entity.kind === 'ore' ? 'mine' : 'forage',
                    category: 'labor',
                    chronicleText: `Gathered ${bonus}x ${tpl.name} from ${entity.name}.`,
                    addItem: { ...tpl, quantity: bonus },
                  });
                }}
                className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2.5 text-left text-xs text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
              >
                <div className="font-display font-semibold uppercase tracking-wider">
                  Gather{' '}
                  {entity.kind === 'tree'
                    ? 'Timber'
                    : entity.kind === 'ore'
                      ? 'Bog-Iron Ore'
                      : 'Wild Herbs'}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                  1h &middot; -8 STA &middot; -4% Satiety (or strike with Click/J)
                </div>
              </button>
            </>
          )}

          {entity.kind === 'wilds' && (
            <>
              <p className="text-[#5C5346]">
                South leads into the Ashford Sewers &amp; Brush (Lv. 1–5). East
                leads into the Whispering Woods (Lv. 5–15).
              </p>
              <button
                type="button"
                disabled={stamina < 10}
                onClick={() =>
                  runAndClose({
                    hoursCost: 1,
                    staminaDelta: -10,
                    hungerDelta: -5,
                    xpDelta: 10,
                    laborKind: 'forage',
                    category: 'travel',
                    chronicleText:
                      'Scouted the path leading into the Grey Marches wilds.',
                  })
                }
                className="w-full border border-[#1E1B18] bg-[#1E1B18] px-4 py-2.5 text-left text-xs text-[#F4EFE6] hover:border-[#8B2635] hover:bg-[#8B2635] disabled:opacity-45"
              >
                <div className="font-display font-semibold uppercase tracking-wider">
                  Scout the Wilds Edge (+10 XP)
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                  1h &middot; -10 STA &middot; -5% Satiety
                </div>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
