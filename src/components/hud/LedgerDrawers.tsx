import { useState } from 'react';
import {
  Award,
  Backpack,
  BookOpen,
  Crown,
  Footprints,
  Hand,
  Plus,
  ScrollText,
  Shield,
  Shirt,
  Sparkles,
  Sword,
  User,
  X,
} from 'lucide-react';
import { sfxEngine } from '../../core/audio/sfxEngine';
import { RACE_BY_ID } from '../../core/data/races';
import { SKILL_BY_ID } from '../../core/data/skills';
import { computeDerivedStats } from '../../core/engine/derivedStats';
import {
  formatGold,
  getInventoryWeight,
  xpToNextLevel,
} from '../../core/engine/worldActions';
import { getTierBorderColor } from '../../core/render/itemIcons';
import type {
  EquipmentSlot,
  InventoryItem,
  SaveSlotData,
  StatKey,
} from '../../core/types/saveSlot';
import { useSlotManager } from '../../store/useSlotManager';
import { ItemIconCanvas, PlayerPortraitCanvas } from './PixelPreviews';

export type DrawerTab = 'character' | 'inventory' | 'chronicle' | null;

const STAT_LABELS: { key: StatKey; label: string; full: string }[] = [
  { key: 'str', label: 'STR', full: 'Strength (+Melee DMG, +2 Carry)' },
  { key: 'agi', label: 'AGI', full: 'Agility (+Dodge, +4 Stamina)' },
  { key: 'vit', label: 'VIT', full: 'Vitality (+DEF, +8 HP)' },
  { key: 'int', label: 'INT', full: 'Intellect (+Magic DMG, +6 MP, -Study Time)' },
  { key: 'dex', label: 'DEX', full: 'Dexterity (+Crit %, +4 Stamina)' },
  { key: 'cha', label: 'CHA', full: 'Charisma (+Shop Discount)' },
];

const SLOT_TAG_LABEL: Record<EquipmentSlot, string> = {
  mainHand: 'MAIN HAND',
  offHand: 'OFF HAND',
  head: 'HEAD',
  body: 'BODY',
  hands: 'HANDS',
  legs: 'LEGS',
  feet: 'FEET',
  accessory: 'ACCESSORY',
};

const LEFT_PAPER_DOLL_SLOTS: {
  key: EquipmentSlot;
  label: string;
  silhouette: React.ReactNode;
}[] = [
  { key: 'head', label: 'Head', silhouette: <Crown className="h-4 w-4 opacity-30" /> },
  { key: 'body', label: 'Body', silhouette: <Shirt className="h-4 w-4 opacity-30" /> },
  { key: 'hands', label: 'Hands', silhouette: <Hand className="h-4 w-4 opacity-30" /> },
  { key: 'mainHand', label: 'Main Hand', silhouette: <Sword className="h-4 w-4 opacity-30" /> },
];

const RIGHT_PAPER_DOLL_SLOTS: {
  key: EquipmentSlot;
  label: string;
  silhouette: React.ReactNode;
}[] = [
  { key: 'accessory', label: 'Accessory', silhouette: <Sparkles className="h-4 w-4 opacity-30" /> },
  { key: 'legs', label: 'Legs', silhouette: <Shield className="h-4 w-4 opacity-30" /> },
  { key: 'feet', label: 'Feet', silhouette: <Footprints className="h-4 w-4 opacity-30" /> },
  { key: 'offHand', label: 'Off Hand', silhouette: <Shield className="h-4 w-4 opacity-30" /> },
];

function getItemStatBadges(item: InventoryItem): string[] {
  const badges: string[] = [];
  if (item.attackDamage) badges.push(`+${item.attackDamage} DMG`);
  if (item.bonusMagicDmg) badges.push(`+${item.bonusMagicDmg} MAG`);
  if (item.defense) badges.push(`+${item.defense} DEF`);
  if (item.bonusHp) badges.push(`+${item.bonusHp} HP`);
  if (item.bonusMp) badges.push(`+${item.bonusMp} MP`);
  if (item.bonusMaxWeight) badges.push(`+${item.bonusMaxWeight} Carry`);
  if (item.bonusCritPct) badges.push(`+${item.bonusCritPct}% Crit`);
  if (item.bonusSpeedPct) badges.push(`+${item.bonusSpeedPct}% Spd`);
  if (item.bonusStats) {
    for (const [k, v] of Object.entries(item.bonusStats)) {
      if (v) badges.push(`+${v} ${k.toUpperCase()}`);
    }
  }
  return badges;
}

interface LedgerDrawersProps {
  activeTab: DrawerTab;
  slot: SaveSlotData;
  onClose: () => void;
}

export function LedgerDrawers({ activeTab, slot, onClose }: LedgerDrawersProps) {
  const {
    allocateStat,
    upgradeSkill,
    selectTitle,
    equipItem,
    unequipItemSlot,
    useItem,
    dropItem,
    updateSlot,
  } = useSlotManager();

  const [hoveredEquipItem, setHoveredEquipItem] =
    useState<InventoryItem | null>(null);
  const [bioMode, setBioMode] = useState(false);

  if (!activeTab) return null;

  const { character, inventory, chronicles } = slot;
  const raceName = RACE_BY_ID[character.race]?.name ?? character.race;
  const nextLevelXp = xpToNextLevel(character.level);
  const totalWeight = getInventoryWeight(inventory.items);
  const derived = computeDerivedStats(slot);
  const itemById = new Map(inventory.items.map((item) => [item.id, item]));
  const equippedItemIds = new Set(
    Object.values(inventory.equipped).filter((id): id is string => Boolean(id))
  );

  const mainHandItem = inventory.equipped.mainHand
    ? itemById.get(inventory.equipped.mainHand)
    : undefined;
  const equippedTool = mainHandItem?.toolKind ?? null;

  const bindSkillToHotbar = (skillId: string, slotIdx: number) => {
    void updateSlot((s) => {
      const nextHotbar = [...(s.character.hotbar ?? [null, null, null, null])];
      nextHotbar[slotIdx] = `skill:${skillId}`;
      return {
        ...s,
        character: { ...s.character, hotbar: nextHotbar },
      };
    });
  };

  const renderSocket = (
    key: EquipmentSlot,
    label: string,
    silhouette: React.ReactNode
  ) => {
    const itemId = inventory.equipped[key];
    const equippedItem = itemId ? itemById.get(itemId) : undefined;
    const borderCol = equippedItem
      ? getTierBorderColor(equippedItem)
      : '#4F3D2D';

    return (
      <div
        key={key}
        style={{ borderColor: borderCol }}
        className="recessed-socket flex items-center gap-2 border-2 p-2 text-xs text-[#F4EFE6]"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#4F3D2D] bg-[#18120D]">
          {equippedItem ? (
            <ItemIconCanvas item={equippedItem} size={26} />
          ) : (
            <span className="text-[#9E8F74]">{silhouette}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[9px] uppercase tracking-widest text-[#C99E4C]">
            {label}
          </div>
          <div
            className={
              equippedItem
                ? 'truncate font-semibold text-[#F4EFE6]'
                : 'italic text-[#9E8F74]/65'
            }
          >
            {equippedItem ? equippedItem.name : 'Empty'}
          </div>
        </div>
        {equippedItem && (
          <button
            type="button"
            onClick={() => unequipItemSlot(key)}
            className="keycap-iron shrink-0 px-1.5 py-0.5 font-mono text-[9px] text-[#EAE2D3]"
          >
            Off
          </button>
        )}
      </div>
    );
  };

  // Comparison Delta Calculation for Hovered Carried Equipment
  const renderComparisonTooltip = () => {
    if (!hoveredEquipItem || !hoveredEquipItem.equipSlot) return null;
    const currentId = inventory.equipped[hoveredEquipItem.equipSlot];
    const currentItem = currentId ? itemById.get(currentId) : undefined;
    if (currentItem?.id === hoveredEquipItem.id) return null;

    const dDmg =
      (hoveredEquipItem.attackDamage ?? 0) - (currentItem?.attackDamage ?? 0);
    const dDef = (hoveredEquipItem.defense ?? 0) - (currentItem?.defense ?? 0);
    const dWt =
      Math.round((hoveredEquipItem.weight - (currentItem?.weight ?? 0)) * 10) /
      10;
    const dSpd =
      (hoveredEquipItem.bonusSpeedPct ?? 0) -
      (currentItem?.bonusSpeedPct ?? 0);

    const fmtDelta = (val: number, suffix: string) => {
      if (val === 0) return null;
      const positive = suffix === ' st' ? val < 0 : val > 0;
      return (
        <span
          className={
            positive ? 'font-bold text-[#3A5A40]' : 'font-bold text-[#8B2635]'
          }
        >
          {val > 0 ? `+${val}` : val}
          {suffix}
        </span>
      );
    };

    return (
      <div className="border border-[#A67C37] bg-[#EAE2D3] px-3 py-1.5 font-mono text-[11px] text-[#1E1B18]">
        <span className="font-display font-bold text-[#8B2635]">
          Compare vs {currentItem ? currentItem.name : 'Empty'}:
        </span>{' '}
        <span className="inline-flex flex-wrap gap-2.5">
          {fmtDelta(dDmg, ' DMG') ?? <span>0 DMG</span>}
          {fmtDelta(dDef, ' DEF') ?? <span>0 DEF</span>}
          {fmtDelta(dWt, ' st') ?? <span>0 st</span>}
          {dSpd !== 0 && fmtDelta(dSpd, '% Spd')}
        </span>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140F0C]/70 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="parchment-surface brass-bezel ink-fade-in flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden">
        {/* Leather & Brass Header */}
        <div className="leather-binding flex items-center justify-between border-b border-[#7A5C29] px-5 py-3.5 text-[#F4EFE6]">
          <div className="flex items-center gap-2.5">
            {activeTab === 'character' && (
              <User className="h-4 w-4 text-[#C99E4C]" />
            )}
            {activeTab === 'inventory' && (
              <Backpack className="h-4 w-4 text-[#C99E4C]" />
            )}
            {activeTab === 'chronicle' && (
              <ScrollText className="h-4 w-4 text-[#C99E4C]" />
            )}
            <h2 className="font-display text-base font-bold uppercase tracking-widest text-[#F4EFE6]">
              {activeTab === 'character'
                ? 'Character Folio'
                : activeTab === 'inventory'
                  ? 'Pack & Anatomical Gear'
                  : 'Chronicle Journal'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="keycap-iron p-1 text-[#F4EFE6]"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="parchment-scroll flex-1 overflow-y-auto p-5">
          {/* ========================================================== */}
          {/* [C] TWO-PAGE PARCHMENT FOLIO                               */}
          {/* ========================================================== */}
          {activeTab === 'character' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* LEFT FOLIO PAGE: Lineage, Titles & Hexagonal/Engraved Attributes */}
              <div className="space-y-4 border-b border-[#B8AC92] pb-4 md:border-r md:border-b-0 md:pr-6 md:pb-0">
                <div className="flex items-start justify-between gap-2 border-b border-[#B8AC92] pb-3">
                  <div>
                    <h3 className="font-fell text-2xl font-bold text-[#1E1B18]">
                      {character.name}
                    </h3>
                    <p className="text-sm italic text-[#5C5346]">
                      {raceName} Lineage
                    </p>
                  </div>
                  <div className="wax-seal rounded-full border border-[#54121B] px-3 py-1 text-center font-mono text-xs text-[#F4EFE6]">
                    <div className="font-bold">LVL {character.level}</div>
                    <div className="text-[10px] opacity-85">
                      {character.xp}/{nextLevelXp} XP
                    </div>
                  </div>
                </div>

                {/* Engraved Attribute Plaques */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="font-display text-xs font-bold uppercase tracking-widest text-[#5C5346]">
                      Attributes
                    </h4>
                    <span className="font-mono text-xs text-[#1E1B18]">
                      Pts:{' '}
                      <strong className="text-[#8B2635]">
                        {character.statPoints}
                      </strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {STAT_LABELS.map(({ key, label, full }) => (
                      <div
                        key={key}
                        title={full}
                        className="brass-bezel flex items-center justify-between bg-[#EAE2D3]/85 px-2.5 py-2"
                      >
                        <div>
                          <div className="font-display text-[10px] font-bold tracking-wider text-[#5C5346]">
                            {label}
                          </div>
                          <div className="font-mono text-lg font-bold text-[#1E1B18]">
                            {character.stats[key]}
                          </div>
                        </div>
                        {character.statPoints > 0 && (
                          <button
                            type="button"
                            onClick={() => allocateStat(key)}
                            className="brass-bezel bg-[#A67C37] p-1 text-[#F4EFE6] transition-transform hover:bg-[#8B2635] active:translate-y-[1px]"
                            aria-label={`Increase ${full}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="ink-divider" />

                {/* Dynamic Titles as Ribbon Banners */}
                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-widest text-[#5C5346]">
                    <Award className="h-3.5 w-3.5 text-[#A67C37]" />
                    <span>Earned Titles ({character.titles.length})</span>
                  </h4>
                  {character.titles.length === 0 ? (
                    <p className="text-xs italic text-[#5C5346]">
                      No titles earned yet. Labor, hunting, and survival forge
                      renown.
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
                            className={`border px-3 py-1 font-display text-xs transition-all active:translate-y-[1px] ${
                              isActive
                                ? 'wax-seal border-[#54121B] font-bold text-[#F4EFE6]'
                                : 'border-[#A67C37] bg-[#EAE2D3] text-[#1E1B18] hover:bg-[#DFD4BE]'
                            }`}
                          >
                            {title}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Reputation */}
                <div className="flex gap-2 font-mono text-xs">
                  <div className="flex-1 border border-[#B8AC92] bg-[#EAE2D3]/70 px-3 py-1.5">
                    Renown:{' '}
                    <strong className="text-[#3A5A40]">
                      {character.reputation.renown}
                    </strong>
                  </div>
                  <div className="flex-1 border border-[#B8AC92] bg-[#EAE2D3]/70 px-3 py-1.5">
                    Infamy:{' '}
                    <strong className="text-[#8B2635]">
                      {character.reputation.infamy}
                    </strong>
                  </div>
                </div>
              </div>

              {/* RIGHT FOLIO PAGE: Combat Profile & Learned Skills with Ink Mastery Bars */}
              <div className="space-y-4">
                <div>
                  <h4 className="mb-2 font-display text-xs font-bold uppercase tracking-widest text-[#5C5346]">
                    Combat &amp; Trade Profile
                  </h4>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <div className="border border-[#B8AC92] bg-[#EAE2D3]/65 px-2.5 py-1.5">
                      Melee DMG: <strong>{derived.meleeDamage}</strong>
                    </div>
                    <div className="border border-[#B8AC92] bg-[#EAE2D3]/65 px-2.5 py-1.5">
                      Magic DMG: <strong>{derived.magicDamage}</strong>
                    </div>
                    <div className="border border-[#B8AC92] bg-[#EAE2D3]/65 px-2.5 py-1.5">
                      Crit: <strong>{derived.critChancePct}%</strong>
                    </div>
                    <div className="border border-[#B8AC92] bg-[#EAE2D3]/65 px-2.5 py-1.5">
                      Defense: <strong>{derived.defense}</strong>
                    </div>
                    <div className="border border-[#B8AC92] bg-[#EAE2D3]/65 px-2.5 py-1.5">
                      Dodge: <strong>{derived.dodgeChancePct}%</strong>
                    </div>
                    <div className="border border-[#B8AC92] bg-[#EAE2D3]/65 px-2.5 py-1.5">
                      Discount: <strong>{derived.shopDiscountPct}%</strong>
                    </div>
                  </div>
                  <div
                    className={`mt-2 border px-2.5 py-1.5 font-mono text-[11px] ${
                      derived.isOverburdened
                        ? 'border-[#8B2635] bg-[#8B2635]/10 text-[#8B2635]'
                        : 'border-[#B8AC92] bg-[#EAE2D3]/60 text-[#5C5346]'
                    }`}
                  >
                    Gear Weight: {derived.equippedWeight.toFixed(1)} /{' '}
                    {derived.strWeightThreshold.toFixed(1)} st
                    {derived.isOverburdened && ' (OVERBURDENED)'}
                  </div>
                </div>

                <div className="ink-divider" />

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-widest text-[#5C5346]">
                      <Sparkles className="h-3.5 w-3.5 text-[#A67C37]" />
                      <span>Learned Skills</span>
                    </h4>
                    <span className="font-mono text-xs text-[#1E1B18]">
                      Skill Pts:{' '}
                      <strong className="text-[#8B2635]">
                        {character.skillPoints}
                      </strong>
                    </span>
                  </div>

                  {Object.keys(character.skills).length === 0 ? (
                    <p className="text-xs italic text-[#5C5346]">
                      No learned skills yet. Study Skill Books or train with
                      town masters.
                    </p>
                  ) : (
                    <div className="parchment-scroll max-h-[280px] space-y-2 overflow-y-auto pr-1">
                      {Object.values(character.skills).map((skill) => {
                        const def = SKILL_BY_ID[skill.id];
                        const isActive = def?.kind === 'active';
                        const masteryPct = Math.min(
                          100,
                          (skill.level / (def?.maxLevel ?? 100)) * 100
                        );
                        return (
                          <div
                            key={skill.id}
                            className="border border-[#B8AC92] bg-[#EAE2D3]/65 p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-display font-bold text-[#1E1B18]">
                                {skill.name}{' '}
                                <span className="font-mono text-[#8B2635]">
                                  Lv.{skill.level}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                {isActive && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        bindSkillToHotbar(skill.id, 0)
                                      }
                                      className="border border-[#B8AC92] bg-[#F4EFE6] px-1.5 py-0.5 font-mono text-[10px] hover:border-[#A67C37]"
                                    >
                                      [1]
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        bindSkillToHotbar(skill.id, 1)
                                      }
                                      className="border border-[#B8AC92] bg-[#F4EFE6] px-1.5 py-0.5 font-mono text-[10px] hover:border-[#A67C37]"
                                    >
                                      [2]
                                    </button>
                                  </>
                                )}
                                {character.skillPoints > 0 &&
                                  skill.level < (def?.maxLevel ?? 100) && (
                                    <button
                                      type="button"
                                      onClick={() => upgradeSkill(skill.id)}
                                      className="brass-bezel bg-[#3A5A40] px-2 py-0.5 font-mono text-[10px] text-[#F4EFE6] hover:bg-[#2F4A34]"
                                    >
                                      +1
                                    </button>
                                  )}
                              </div>
                            </div>
                            {/* Ink-drawn Mastery Progress Bar */}
                            <div className="mt-1.5 h-1.5 w-full border border-[#9E8F74] bg-[#DFD4BE]">
                              <div
                                className="h-full bg-[#1E1B18]"
                                style={{ width: `${masteryPct}%` }}
                              />
                            </div>
                            {def && (
                              <div className="mt-1 text-[10px] italic text-[#5C5346]">
                                {def.scalingText}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* [I] ANATOMICAL PAPER-DOLL & RECESSED SOCKETS               */}
          {/* ========================================================== */}
          {activeTab === 'inventory' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B8AC92] pb-2 text-xs">
                <span className="text-[#5C5346]">
                  Purse:{' '}
                  <strong className="font-mono text-[#1E1B18]">
                    {formatGold(inventory.gold)}
                  </strong>
                </span>
                <span className="font-mono text-[#5C5346]">
                  Pack: {totalWeight.toFixed(1)} /{' '}
                  {derived.effectiveMaxWeight.toFixed(1)} st &middot; Gear:{' '}
                  <span
                    className={
                      derived.isOverburdened
                        ? 'font-bold text-[#8B2635]'
                        : 'text-[#1E1B18]'
                    }
                  >
                    {derived.equippedWeight.toFixed(1)}/
                    {derived.strWeightThreshold.toFixed(1)} st
                  </span>
                </span>
              </div>

              {/* Anatomical Paper-Doll Layout */}
              <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12">
                <div className="space-y-2 md:col-span-4">
                  {LEFT_PAPER_DOLL_SLOTS.map((s) =>
                    renderSocket(s.key, s.label, s.silhouette)
                  )}
                </div>

                {/* Central Live Pixel-Art Character Preview */}
                <div className="brass-bezel recessed-socket flex flex-col items-center justify-center py-4 md:col-span-4">
                  <PlayerPortraitCanvas
                    race={character.race}
                    equippedTool={equippedTool}
                    bodyArmorTier={derived.bodyArmorTier}
                    hasShield={derived.hasShield}
                    weaponEnchantment={derived.weaponEnchantment}
                    size={96}
                    scale={2.7}
                  />
                  <div className="mt-2 font-display text-xs font-bold tracking-wider text-[#C99E4C]">
                    {raceName}
                  </div>
                  <div className="font-mono text-[10px] text-[#C8BFA8]">
                    DMG {derived.meleeDamage} &middot; DEF {derived.defense}
                  </div>
                </div>

                <div className="space-y-2 md:col-span-4">
                  {RIGHT_PAPER_DOLL_SLOTS.map((s) =>
                    renderSocket(s.key, s.label, s.silhouette)
                  )}
                </div>
              </div>

              {renderComparisonTooltip()}

              {/* Carried Items Pack */}
              <div className="border-t border-[#B8AC92] pt-3">
                <h4 className="mb-2 font-display text-xs font-bold uppercase tracking-widest text-[#5C5346]">
                  Carried Pack ({inventory.items.length} entries)
                </h4>
                <div className="parchment-scroll max-h-[250px] space-y-2 overflow-y-auto pr-1">
                  {inventory.items.map((item) => {
                    const isEquipped = equippedItemIds.has(item.id);
                    const statBadges = getItemStatBadges(item);
                    const rarityBorder = item.equipSlot
                      ? getTierBorderColor(item)
                      : '#B8AC92';

                    return (
                      <div
                        key={item.id}
                        onMouseEnter={() =>
                          item.equipSlot ? setHoveredEquipItem(item) : undefined
                        }
                        onMouseLeave={() => setHoveredEquipItem(null)}
                        style={{ borderLeftColor: rarityBorder }}
                        className="flex flex-wrap items-center justify-between gap-2.5 border border-l-4 border-[#B8AC92] bg-[#EAE2D3]/55 px-3 py-2 text-xs transition-colors hover:bg-[#EAE2D3]"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#7A5C29] bg-[#211812]">
                          <ItemIconCanvas item={item} size={24} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#1E1B18]">
                            {item.equipSlot && (
                              <span className="border border-[#A67C37] bg-[#F4EFE6] px-1 py-0.5 font-mono text-[9px] font-bold text-[#8B2635]">
                                [{SLOT_TAG_LABEL[item.equipSlot]}]
                              </span>
                            )}
                            <span>{item.name}</span>
                            {item.quantity > 1 && (
                              <span className="font-mono text-[#5C5346]">
                                x{item.quantity}
                              </span>
                            )}
                            {isEquipped && (
                              <span className="border border-[#3A5A40] bg-[#3A5A40]/10 px-1 py-0.5 font-mono text-[9px] font-bold text-[#3A5A40]">
                                EQUIPPED
                              </span>
                            )}
                          </div>
                          {statBadges.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {statBadges.map((b) => (
                                <span
                                  key={b}
                                  className="border border-[#B8AC92] bg-[#F4EFE6] px-1.5 py-0.5 font-mono text-[10px] text-[#3A5A40]"
                                >
                                  {b}
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="mt-0.5 text-[11px] italic text-[#5C5346]">
                            {item.description} &middot;{' '}
                            <span className="font-mono not-italic">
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
                                className="border border-[#B8AC92] bg-[#F4EFE6] px-2 py-1 text-[11px] hover:border-[#8B2635] active:translate-y-[1px]"
                              >
                                Unequip
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => equipItem(item.id)}
                                className="brass-bezel bg-[#3A5A40] px-2.5 py-1 text-[11px] font-semibold text-[#F4EFE6] hover:bg-[#2F4A34] active:translate-y-[1px]"
                              >
                                Equip
                              </button>
                            ))}

                          {item.category === 'consumable' && (
                            <button
                              type="button"
                              onClick={() => useItem(item.id)}
                              className="border border-[#A67C37] bg-[#F4EFE6] px-2 py-1 text-[11px] font-semibold text-[#1E1B18] hover:bg-[#DFD4BE] active:translate-y-[1px]"
                            >
                              Use
                            </button>
                          )}

                          {item.category === 'book' && (
                            <button
                              type="button"
                              onClick={() => {
                                sfxEngine.playPageTurn();
                                void useItem(item.id);
                              }}
                              className="wax-seal inline-flex items-center gap-1 border border-[#54121B] px-2 py-1 text-[11px] font-semibold text-[#F4EFE6] active:translate-y-[1px]"
                            >
                              <BookOpen className="h-3 w-3" />
                              <span>Study</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => dropItem(item.id)}
                            className="border border-[#B8AC92] bg-[#F4EFE6] px-2 py-1 text-[11px] text-[#8B2635] hover:border-[#8B2635] active:translate-y-[1px]"
                          >
                            Drop
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* [L] CHRONICLE JOURNAL WITH MARGIN STAMPS & DROP CAPS       */}
          {/* ========================================================== */}
          {activeTab === 'chronicle' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#B8AC92] pb-2">
                <p className="font-fell text-sm italic text-[#5C5346]">
                  An unbroken record of deeds, wanderings, and bloodlines.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    sfxEngine.playPageTurn();
                    setBioMode((prev) => !prev);
                  }}
                  className="brass-bezel bg-[#EAE2D3] px-3 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-[#1E1B18] hover:bg-[#DFD4BE] active:translate-y-[1px]"
                >
                  {bioMode ? 'Chronicle Log' : 'Read Full Biography'}
                </button>
              </div>

              {bioMode ? (
                <div className="parchment-scroll max-h-[55vh] space-y-4 overflow-y-auto border border-[#B8AC92] bg-[#EAE2D3]/45 p-5">
                  <h3 className="text-center font-fell text-2xl text-[#1E1B18]">
                    The Life of {character.name}
                  </h3>
                  <div className="ink-divider" />
                  <div className="space-y-3 font-serif text-base leading-relaxed text-[#1E1B18]">
                    {[...chronicles].reverse().map((entry, idx) => (
                      <p
                        key={entry.id}
                        className={
                          idx === 0 || entry.category === 'milestone'
                            ? 'drop-cap'
                            : ''
                        }
                      >
                        <span className="mr-2 font-mono text-xs text-[#8B2635]">
                          [D{entry.day}]
                        </span>
                        {entry.text}
                      </p>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="parchment-scroll max-h-[55vh] space-y-3 overflow-y-auto pr-2">
                  {chronicles.map((entry) => {
                    const isMilestone =
                      entry.category === 'milestone' ||
                      entry.category === 'arrival';
                    return (
                      <div
                        key={entry.id}
                        className="flex gap-3 border-b border-[#B8AC92]/50 pb-2.5"
                      >
                        {/* Dated Margin Ink Stamp */}
                        <div className="w-20 shrink-0 border-r border-[#B8AC92] pr-2 text-right font-mono text-[10px] text-[#5C5346]">
                          <div className="font-bold text-[#8B2635]">
                            Day {entry.day}
                          </div>
                          <div>{String(entry.hour).padStart(2, '0')}:00</div>
                          <div className="mt-0.5 uppercase text-[#A67C37]">
                            {entry.category}
                          </div>
                        </div>

                        <p
                          className={`flex-1 text-sm leading-snug text-[#1E1B18] ${
                            isMilestone ? 'drop-cap font-medium' : ''
                          }`}
                        >
                          {entry.text}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
