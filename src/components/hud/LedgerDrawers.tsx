import {
  Award,
  Backpack,
  Plus,
  ScrollText,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { RACE_BY_ID } from '../../core/data/races';
import {
  getInventoryWeight,
  xpToNextLevel,
} from '../../core/engine/worldActions';
import type {
  EquipmentSlot,
  SaveSlotData,
  StatKey,
} from '../../core/types/saveSlot';
import { useSlotManager } from '../../store/useSlotManager';

export type DrawerTab = 'character' | 'inventory' | 'chronicle' | null;

const STAT_LABELS: { key: StatKey; label: string; full: string }[] = [
  { key: 'str', label: 'STR', full: 'Strength' },
  { key: 'agi', label: 'AGI', full: 'Agility' },
  { key: 'vit', label: 'VIT', full: 'Vitality' },
  { key: 'int', label: 'INT', full: 'Intellect' },
  { key: 'dex', label: 'DEX', full: 'Dexterity' },
  { key: 'cha', label: 'CHA', full: 'Charisma' },
];

const EQUIP_SLOT_LABELS: { key: EquipmentSlot; label: string }[] = [
  { key: 'mainHand', label: 'Main Hand' },
  { key: 'offHand', label: 'Off Hand' },
  { key: 'head', label: 'Head' },
  { key: 'body', label: 'Body' },
  { key: 'hands', label: 'Hands' },
  { key: 'legs', label: 'Legs' },
  { key: 'feet', label: 'Feet' },
  { key: 'accessory', label: 'Accessory' },
];

interface LedgerDrawersProps {
  activeTab: DrawerTab;
  slot: SaveSlotData;
  onClose: () => void;
}

export function LedgerDrawers({ activeTab, slot, onClose }: LedgerDrawersProps) {
  const {
    allocateStat,
    selectTitle,
    equipItem,
    unequipItemSlot,
    useItem,
    dropItem,
  } = useSlotManager();

  if (!activeTab) return null;

  const { character, inventory, chronicles } = slot;
  const raceName = RACE_BY_ID[character.race]?.name ?? character.race;
  const nextLevelXp = xpToNextLevel(character.level);
  const totalWeight = getInventoryWeight(inventory.items);
  const itemById = new Map(inventory.items.map((item) => [item.id, item]));
  const equippedItemIds = new Set(
    Object.values(inventory.equipped).filter((id): id is string => Boolean(id))
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B18]/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[86vh] w-full max-w-xl flex-col border border-[#C8BFA8] bg-[#F4EFE6] shadow-[0_12px_36px_rgba(30,27,24,0.32)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#C8BFA8] bg-[#EAE2D3] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            {activeTab === 'character' && (
              <User className="h-4 w-4 text-[#8B2635]" />
            )}
            {activeTab === 'inventory' && (
              <Backpack className="h-4 w-4 text-[#A67C37]" />
            )}
            {activeTab === 'chronicle' && (
              <ScrollText className="h-4 w-4 text-[#8B2635]" />
            )}
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-[#1E1B18]">
              {activeTab === 'character'
                ? 'Character & Skills'
                : activeTab === 'inventory'
                  ? 'Pack & Gear'
                  : 'Chronicle Ledger'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#C8BFA8] bg-[#F4EFE6] p-1 text-[#1E1B18] hover:bg-[#E2D8C5]"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {activeTab === 'character' && (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#C8BFA8] pb-3">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#1E1B18]">
                    {character.name}
                  </h3>
                  <p className="text-sm text-[#5C5346]">
                    {raceName} &middot;{' '}
                    <span className="italic">
                      {character.activeTitle ?? 'Untitled'}
                    </span>
                  </p>
                </div>
                <div className="text-right font-mono text-xs">
                  <div className="font-bold text-[#8B2635]">
                    LVL {character.level}
                  </div>
                  <div className="text-[#5C5346]">
                    XP: {character.xp} / {nextLevelXp}
                  </div>
                </div>
              </div>

              {/* Attributes with + Allocation */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#5C5346]">
                    Attributes
                  </h4>
                  <span className="font-mono text-xs text-[#1E1B18]">
                    Available Stat Points:{' '}
                    <strong className="text-[#8B2635]">
                      {character.statPoints}
                    </strong>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {STAT_LABELS.map(({ key, label, full }) => (
                    <div
                      key={key}
                      title={full}
                      className="flex items-center justify-between border border-[#C8BFA8] bg-[#EAE2D3]/60 px-2.5 py-2"
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#5C5346]">
                          {label}
                        </div>
                        <div className="font-mono text-base font-bold text-[#1E1B18]">
                          {character.stats[key]}
                        </div>
                      </div>
                      {character.statPoints > 0 && (
                        <button
                          type="button"
                          onClick={() => allocateStat(key)}
                          className="border border-[#3A5A40] bg-[#3A5A40] p-1 text-[#F4EFE6] hover:bg-[#2F4A34]"
                          aria-label={`Increase ${full}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Reputation */}
              <div className="border-t border-[#C8BFA8] pt-3">
                <h4 className="mb-2 flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#5C5346]">
                  <Award className="h-3.5 w-3.5 text-[#A67C37]" />
                  <span>Reputation</span>
                </h4>
                <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                  <div className="border border-[#C8BFA8] bg-[#EAE2D3]/50 px-3 py-2">
                    Renown:{' '}
                    <strong className="text-[#3A5A40]">
                      {character.reputation.renown}
                    </strong>
                  </div>
                  <div className="border border-[#C8BFA8] bg-[#EAE2D3]/50 px-3 py-2">
                    Infamy:{' '}
                    <strong className="text-[#8B2635]">
                      {character.reputation.infamy}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Dynamic Titles */}
              <div className="border-t border-[#C8BFA8] pt-3">
                <h4 className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-[#5C5346]">
                  Earned Titles ({character.titles.length})
                </h4>
                {character.titles.length === 0 ? (
                  <p className="text-xs italic text-[#5C5346]">
                    No titles earned yet. Repeated labor unlocks titles such as
                    Street Sweeper, Pack Mule, Quarry Hand, and Forager.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {character.titles.map((title) => {
                      const isActive = character.activeTitle === title;
                      return (
                        <button
                          key={title}
                          type="button"
                          onClick={() => selectTitle(isActive ? null : title)}
                          className={`border px-2.5 py-1 text-xs transition-colors ${
                            isActive
                              ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                              : 'border-[#C8BFA8] bg-[#EAE2D3] text-[#1E1B18] hover:border-[#A67C37]'
                          }`}
                        >
                          {title} {isActive ? '(Active)' : ''}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Learned Skills */}
              <div className="border-t border-[#C8BFA8] pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#5C5346]">
                    <Sparkles className="h-3.5 w-3.5 text-[#A67C37]" />
                    <span>Learned Skills</span>
                  </h4>
                  <span className="font-mono text-xs text-[#5C5346]">
                    Skill Pts: {character.skillPoints}
                  </span>
                </div>
                {Object.keys(character.skills).length === 0 ? (
                  <p className="text-xs italic text-[#5C5346]">
                    No practiced skills yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {Object.values(character.skills).map((skill) => (
                      <div
                        key={skill.id}
                        className="flex items-center justify-between border border-[#C8BFA8] bg-[#EAE2D3]/50 px-3 py-1.5 text-xs"
                      >
                        <span className="font-medium">{skill.name}</span>
                        <span className="font-mono text-[#5C5346]">
                          Lv.{skill.level} ({skill.xp}/{skill.level * 25})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'inventory' && (
            <>
              <div className="flex items-center justify-between border-b border-[#C8BFA8] pb-2 text-xs">
                <span className="text-[#5C5346]">
                  Purse:{' '}
                  <strong className="font-mono text-[#1E1B18]">
                    {inventory.gold}g
                  </strong>
                </span>
                <span className="font-mono text-[#5C5346]">
                  Weight: {totalWeight.toFixed(1)} /{' '}
                  {inventory.maxWeight.toFixed(1)} st
                </span>
              </div>

              {/* Equipment Slots */}
              <div className="grid grid-cols-2 gap-2">
                {EQUIP_SLOT_LABELS.map(({ key, label }) => {
                  const itemId = inventory.equipped[key];
                  const equippedItem = itemId ? itemById.get(itemId) : undefined;
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 border border-[#C8BFA8] bg-[#EAE2D3]/55 px-2.5 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wider text-[#5C5346]">
                          {label}
                        </div>
                        <div
                          className={
                            equippedItem
                              ? 'truncate font-semibold text-[#1E1B18]'
                              : 'italic text-[#5C5346]/65'
                          }
                        >
                          {equippedItem ? equippedItem.name : 'Empty'}
                        </div>
                      </div>
                      {equippedItem && (
                        <button
                          type="button"
                          onClick={() => unequipItemSlot(key)}
                          className="shrink-0 border border-[#C8BFA8] bg-[#F4EFE6] px-1.5 py-0.5 text-[10px] hover:border-[#8B2635]"
                        >
                          Unequip
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Carried Items */}
              <div className="border-t border-[#C8BFA8] pt-3">
                <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                  Carried Items ({inventory.items.length})
                </h4>
                <div className="space-y-2">
                  {inventory.items.map((item) => {
                    const isEquipped = equippedItemIds.has(item.id);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 border border-[#C8BFA8] bg-[#EAE2D3]/45 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-[#1E1B18]">
                            {item.name}
                            {item.quantity > 1 && (
                              <span className="ml-1 font-mono text-[#5C5346]">
                                x{item.quantity}
                              </span>
                            )}
                            {isEquipped && (
                              <span className="ml-2 border border-[#3A5A40] px-1 py-0.5 font-mono text-[10px] text-[#3A5A40]">
                                EQUIPPED
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#5C5346]">
                            {item.description} &middot;{' '}
                            <span className="font-mono">
                              {(item.weight * item.quantity).toFixed(1)} st
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {item.equipSlot &&
                            (isEquipped ? (
                              <button
                                type="button"
                                onClick={() =>
                                  unequipItemSlot(item.equipSlot!)
                                }
                                className="border border-[#C8BFA8] bg-[#F4EFE6] px-2 py-1 text-[11px] hover:border-[#8B2635]"
                              >
                                Unequip
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => equipItem(item.id)}
                                className="border border-[#3A5A40] bg-[#3A5A40] px-2 py-1 text-[11px] text-[#F4EFE6] hover:bg-[#2F4A34]"
                              >
                                Equip
                              </button>
                            ))}

                          {item.category === 'consumable' && (
                            <button
                              type="button"
                              onClick={() => useItem(item.id)}
                              className="border border-[#A67C37] bg-[#F4EFE6] px-2 py-1 text-[11px] font-semibold text-[#1E1B18] hover:bg-[#EAE2D3]"
                            >
                              Use
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => dropItem(item.id)}
                            className="border border-[#C8BFA8] bg-[#F4EFE6] px-2 py-1 text-[11px] text-[#8B2635] hover:border-[#8B2635]"
                          >
                            Drop
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'chronicle' && (
            <div className="space-y-3">
              {chronicles.map((entry) => (
                <div
                  key={entry.id}
                  className="border-l-2 border-[#C8BFA8] py-0.5 pl-3"
                >
                  <div className="flex items-center gap-2 font-mono text-[11px] text-[#5C5346]">
                    <span>
                      Day {entry.day} &middot;{' '}
                      {String(entry.hour).padStart(2, '0')}:00
                    </span>
                    <span className="uppercase text-[#A67C37]">
                      [{entry.category}]
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm leading-snug text-[#1E1B18]">
                    {entry.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
