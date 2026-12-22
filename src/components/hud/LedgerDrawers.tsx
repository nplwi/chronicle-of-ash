import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeftRight,
  Award,
  Backpack,
  Crown,
  Footprints,
  Gift,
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
import { LOCATIONS } from '../../core/data/locations';
import type { OnlinePlayerPresence, TradeMode } from '../../core/types/server';
import { sfxEngine } from '../../core/audio/sfxEngine';
import { ACHIEVEMENTS } from '../../core/data/achievements';
import { ITEM_TEMPLATES } from '../../core/data/items';
import { ANCIENT_OBELISKS } from '../../core/data/obelisks';
import { PET_CATALOG } from '../../core/data/pets';
import { RACIAL_QUEST_BY_ID } from '../../core/data/quests';
import { RACE_BY_ID } from '../../core/data/races';
import { SKILL_BY_ID } from '../../core/data/skills';
import { computeDerivedStats } from '../../core/engine/derivedStats';
import { getGuildRankInfo, setActivePet } from '../../core/engine/sandboxEngine';
import {
  formatGold,
  getInventoryWeight,
  resolveSkillAndItemHotbars,
  sortInventoryItems,
  xpToNextLevel,
  type InventorySortKey,
} from '../../core/engine/worldActions';
import {
  getTierBorderColor,
  getTierTextColor,
} from '../../core/render/itemIcons';
import type {
  EquipmentSlot,
  InventoryItem,
  SaveSlotData,
  StatKey,
} from '../../core/types/saveSlot';
import { useSlotManager } from '../../store/useSlotManager';
import { LineageTreeView } from './LineageBookModal';
import {
  ItemIconCanvas,
  PlayerPortraitCanvas,
} from './PixelPreviews';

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
  isOnlineMode?: boolean;
  onlinePlayers?: OnlinePlayerPresence[];
  currentUid?: string | null;
  pendingInviteCount?: number;
  onStartTrade?: (target: OnlinePlayerPresence, mode: TradeMode) => void;
}

export function LedgerDrawers({
  activeTab,
  slot,
  onClose,
  isOnlineMode = false,
  onlinePlayers = [],
  currentUid = null,
  pendingInviteCount = 0,
  onStartTrade,
}: LedgerDrawersProps) {
  const {
    slots,
    compendium,
    allocateStat,
    upgradeSkill,
    selectTitle,
    equipItem,
    unequipItemSlot,
    useItem,
    dropItem,
    updateSlot,
  } = useSlotManager();
  const [folioSubTab, setFolioSubTab] = useState<'stats' | 'nasab' | 'trade'>('stats');

  const [hoveredItem, setHoveredItem] = useState<InventoryItem | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [clampedPos, setClampedPos] = useState<{ left: number; top: number }>({
    left: 12,
    top: 12,
  });
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const [bioMode, setBioMode] = useState(false);
  const [packFilter, setPackFilter] = useState<
    'all' | 'weapon' | 'armor' | 'consumable' | 'material' | 'misc'
  >('all');
  const [packSort, setPackSort] = useState<InventorySortKey | 'none'>('none');
  const [packSearch, setPackSearch] = useState('');
  const [selectedQuickSlotIdx, setSelectedQuickSlotIdx] = useState<
    number | null
  >(null);
  const [dragPayload, setDragPayload] = useState<
    | { source: 'pack'; templateId: string }
    | { source: 'quick'; idx: number }
    | null
  >(null);

  useEffect(() => {
    if (activeTab !== 'inventory') {
      setHoveredItem(null);
      setSelectedQuickSlotIdx(null);
      setDragPayload(null);
    }
  }, [activeTab]);

  useLayoutEffect(() => {
    if (!hoveredItem) return;
    const el = tooltipRef.current;
    const w = el ? el.offsetWidth : 280;
    const h = el ? el.offsetHeight : 190;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left =
      tooltipPos.x + w + 16 > vw ? tooltipPos.x - w - 14 : tooltipPos.x + 14;
    let top =
      tooltipPos.y + h + 16 > vh ? tooltipPos.y - h - 14 : tooltipPos.y + 14;

    left = Math.max(12, Math.min(vw - w - 12, left));
    top = Math.max(12, Math.min(vh - h - 12, top));
    setClampedPos({ left, top });
  }, [hoveredItem, tooltipPos]);

  const isQuickSlotEligible = (item: InventoryItem) =>
    item.category === 'consumable' ||
    item.category === 'tool' ||
    item.category === 'book' ||
    Boolean(
      item.restoreHp ||
        item.restoreMp ||
        item.restoreStamina ||
        item.restoreHunger
    );

  const assignItemToQuickSlot = (templateId: string, targetIdx: number) => {
    void updateSlot((s) => {
      const resolved = resolveSkillAndItemHotbars(s.character);
      const entry = `item:${templateId}`;
      const nextBar = [...resolved.itemHotbar];
      const existingIdx = nextBar.indexOf(entry);
      if (existingIdx >= 0 && existingIdx !== targetIdx) {
        nextBar[existingIdx] = nextBar[targetIdx];
      }
      nextBar[targetIdx] = entry;
      return {
        ...s,
        character: {
          ...s.character,
          hotbar: nextBar,
          skillHotbar: resolved.skillHotbar,
        },
      };
    });
  };

  useEffect(() => {
    if (activeTab !== 'inventory') return;
    const items = slot?.inventory?.items ?? [];
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (!['1', '2', '3', '4'].includes(e.key)) return;
      if (!hoveredItem) return;
      const inPack = items.some((i) => i.id === hoveredItem.id);
      if (!inPack || !isQuickSlotEligible(hoveredItem)) return;
      e.preventDefault();
      e.stopPropagation();
      assignItemToQuickSlot(hoveredItem.templateId, Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  });

  if (!activeTab) return null;

  const { character, inventory, chronicles } = slot;
  const safeItems = Array.isArray(inventory?.items) ? inventory.items : [];
  const safeEquipped = inventory?.equipped ?? {};
  const raceName = RACE_BY_ID[character.race]?.name ?? character.race;
  const nextLevelXp = xpToNextLevel(character.level);
  const totalWeight = getInventoryWeight(safeItems);
  const derived = computeDerivedStats(slot);
  const itemById = new Map(safeItems.map((item) => [item.id, item]));
  const equippedItemIds = new Set(
    Object.values(safeEquipped).filter((id): id is string => Boolean(id))
  );

  const mainHandItem = safeEquipped.mainHand
    ? itemById.get(safeEquipped.mainHand)
    : undefined;
  const equippedTool = mainHandItem?.toolKind ?? null;

  const { itemHotbar, skillHotbar } = resolveSkillAndItemHotbars(character);

  const swapQuickSlots = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    void updateSlot((s) => {
      const resolved = resolveSkillAndItemHotbars(s.character);
      const nextBar = [...resolved.itemHotbar];
      const tmp = nextBar[fromIdx];
      nextBar[fromIdx] = nextBar[toIdx];
      nextBar[toIdx] = tmp;
      return {
        ...s,
        character: {
          ...s.character,
          hotbar: nextBar,
          skillHotbar: resolved.skillHotbar,
        },
      };
    });
  };

  const clearQuickSlot = (idx: number) => {
    void updateSlot((s) => {
      const resolved = resolveSkillAndItemHotbars(s.character);
      const nextBar = [...resolved.itemHotbar];
      nextBar[idx] = null;
      return {
        ...s,
        character: {
          ...s.character,
          hotbar: nextBar,
          skillHotbar: resolved.skillHotbar,
        },
      };
    });
  };

  const bindSkillToHotbar = (skillId: string, slotIdx: number) => {
    void updateSlot((s) => {
      const resolved = resolveSkillAndItemHotbars(s.character);
      const nextSkillBar = [...resolved.skillHotbar].map((sid) =>
        sid === skillId ? null : sid
      );
      nextSkillBar[slotIdx] = skillId;
      return {
        ...s,
        character: {
          ...s.character,
          hotbar: resolved.itemHotbar,
          skillHotbar: nextSkillBar,
        },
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
        onMouseEnter={(e) => {
          if (equippedItem) {
            setHoveredItem(equippedItem);
            setTooltipPos({ x: e.clientX, y: e.clientY });
          }
        }}
        onMouseMove={(e) => {
          if (equippedItem) setTooltipPos({ x: e.clientX, y: e.clientY });
        }}
        onMouseLeave={() => setHoveredItem(null)}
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

  // Floating Parchment Pop-Up Tooltip for Hovered Grid / Equipment Slots
  const renderFloatingTooltip = () => {
    if (!hoveredItem) return null;
    const item = hoveredItem;
    const statBadges = getItemStatBadges(item);
    const currentId = item.equipSlot
      ? inventory.equipped[item.equipSlot]
      : undefined;
    const currentItem = currentId ? itemById.get(currentId) : undefined;
    const showCompare =
      Boolean(item.equipSlot) && currentItem?.id !== item.id;

    const dDmg =
      (item.attackDamage ?? 0) - (currentItem?.attackDamage ?? 0);
    const dDef = (item.defense ?? 0) - (currentItem?.defense ?? 0);
    const dWt =
      Math.round((item.weight - (currentItem?.weight ?? 0)) * 10) / 10;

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

    const tagLabel = item.equipSlot
      ? SLOT_TAG_LABEL[item.equipSlot]
      : item.category === 'book'
        ? 'SKILL BOOK'
        : item.category.toUpperCase();

    return createPortal(
      <div
        ref={tooltipRef}
        style={{
          position: 'fixed',
          left: clampedPos.left,
          top: clampedPos.top,
          zIndex: 9999,
          pointerEvents: 'none',
        }}
        className="parchment-surface brass-bezel w-[280px] p-3 text-xs shadow-[0_14px_30px_rgba(0,0,0,0.65)]"
      >
        <div className="flex items-start justify-between gap-2 border-b border-[#B8AC92] pb-1.5">
          <div
            style={{ color: getTierTextColor(item) }}
            className="font-display text-sm font-bold leading-tight"
          >
            {item.name}
            {item.quantity > 1 && (
              <span className="ml-1 font-mono text-xs text-[#5C5346]">
                x{item.quantity}
              </span>
            )}
          </div>
          <span className="shrink-0 border border-[#A67C37] bg-[#EAE2D3] px-1 py-0.5 font-mono text-[9px] font-bold text-[#8B2635]">
            [{tagLabel}]
          </span>
        </div>

        {item.heirloomFrom && (
          <div className="mt-1.5 border border-[#A67C37] bg-[#1E1915] px-2 py-1 font-mono text-[10px] text-[#F7D046]">
            [Heirloom — Gen. {item.heirloomFrom.generation}] · From{' '}
            {item.heirloomFrom.ancestorName}
            {item.heirloomFrom.dynastyName
              ? ` (${item.heirloomFrom.dynastyName})`
              : ''}
          </div>
        )}

        {statBadges.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {statBadges.map((b) => (
              <span
                key={b}
                className="border border-[#B8AC92] bg-[#EAE2D3] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#3A5A40]"
              >
                {b}
              </span>
            ))}
          </div>
        )}

        {showCompare && (
          <div className="mt-1.5 border border-[#A67C37]/70 bg-[#EAE2D3]/80 px-2 py-1 font-mono text-[10px]">
            <span className="text-[#5C5346]">
              vs {currentItem ? currentItem.name : 'Empty'}:{' '}
            </span>
            <span className="inline-flex flex-wrap gap-2">
              {fmtDelta(dDmg, ' DMG') ?? <span>0 DMG</span>}
              {fmtDelta(dDef, ' DEF') ?? <span>0 DEF</span>}
              {fmtDelta(dWt, ' st') ?? <span>0 st</span>}
            </span>
          </div>
        )}

        <p className="mt-1.5 text-[11px] italic leading-snug text-[#5C5346]">
          {item.description}
        </p>

        <div className="mt-2 flex items-center justify-between border-t border-[#C8BFA8] pt-1.5 font-mono text-[10px] text-[#5C5346]">
          <span>{(item.weight * item.quantity).toFixed(1)} st</span>
          <span className="font-semibold text-[#A67C37]">
            Value: {item.sellPrice ?? 1}g
          </span>
        </div>

        <div className="mt-1 font-mono text-[9px] text-[#8B2635]">
          [Click / Double-Click]: Equip or Use &middot; [Right-Click]: Drop
        </div>
      </div>,
      document.body
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140F0C]/70 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="parchment-surface brass-bezel ink-fade-in flex max-h-[88dvh] w-full max-w-[95vw] flex-col overflow-hidden sm:max-w-4xl">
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
            {activeTab === 'character' && (
              <div className="ml-3 flex gap-1">
                <button
                  type="button"
                  onClick={() => setFolioSubTab('stats')}
                  className={`border px-2.5 py-0.5 font-display text-[10px] font-bold uppercase ${
                    folioSubTab === 'stats'
                      ? 'border-[#C99E4C] bg-[#8B2635] text-[#F4EFE6]'
                      : 'border-[#7A5C29] bg-[#2A1D15] text-[#C8BFA8]'
                  }`}
                >
                  Profile &amp; Skills
                </button>
                <button
                  type="button"
                  onClick={() => setFolioSubTab('nasab')}
                  className={`border px-2.5 py-0.5 font-display text-[10px] font-bold uppercase ${
                    folioSubTab === 'nasab'
                      ? 'border-[#C99E4C] bg-[#8B2635] text-[#F4EFE6]'
                      : 'border-[#7A5C29] bg-[#2A1D15] text-[#C8BFA8]'
                  }`}
                >
                  Lineage
                </button>
                {isOnlineMode && (
                  <button
                    type="button"
                    onClick={() => setFolioSubTab('trade')}
                    className={`relative inline-flex items-center gap-1 border px-2.5 py-0.5 font-display text-[10px] font-bold uppercase ${
                      folioSubTab === 'trade'
                        ? 'border-[#C99E4C] bg-[#8B2635] text-[#F4EFE6]'
                        : 'border-[#7A5C29] bg-[#2A1D15] text-[#C8BFA8]'
                    }`}
                  >
                    <ArrowLeftRight className="h-3 w-3 text-[#C99E4C]" />
                    <span>Online Trade</span>
                    {pendingInviteCount > 0 && (
                      <span className="ml-1 rounded-full bg-[#C99E4C] px-1 font-mono text-[9px] font-bold text-[#1E160F]">
                        {pendingInviteCount}
                      </span>
                    )}
                  </button>
                )}
              </div>
            )}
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
          {activeTab === 'character' && folioSubTab === 'trade' && isOnlineMode && (
            <div className="space-y-3">
              <div className="border-b border-[#B8AC92] pb-2">
                <h3 className="font-display text-base font-bold text-[#221912]">
                  Online Players in Realm
                </h3>
                <p className="font-fell text-xs italic text-[#5B4B36]">
                  Send a Trade request for two-way item/gold exchange, or Send
                  Gift for a one-way transfer.
                </p>
              </div>
              {(() => {
                const remotes = onlinePlayers.filter(
                  (rp) => rp.uid !== currentUid && rp.online
                );
                if (remotes.length === 0) {
                  return (
                    <div className="border border-dashed border-[#9E8B6B] bg-[#EFE5D1] p-6 text-center font-fell text-sm italic text-[#5B4B36]">
                      No other players are currently online in this server.
                    </div>
                  );
                }
                return (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {remotes.map((rp) => {
                      const zId = rp.zone || rp.zoneId || 'ashford_outskirts';
                      const zName = LOCATIONS[zId]?.name ?? zId;
                      const rName =
                        RACE_BY_ID[rp.race as keyof typeof RACE_BY_ID]?.name ??
                        rp.race;
                      return (
                        <div
                          key={rp.uid}
                          className="flex flex-wrap items-center justify-between gap-2 border border-[#9E8B6B] bg-[#EFE5D1] p-3"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-display text-sm font-bold text-[#221912]">
                              {rp.characterName || rp.name || 'Traveler'}
                            </div>
                            <div className="font-mono text-[11px] text-[#5B4B36]">
                              Lv.{rp.level ?? 1} {rName} &bull; {zName}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onStartTrade?.(rp, 'trade')}
                              className="brass-bezel inline-flex items-center gap-1 bg-[#2B1B12] px-2.5 py-1.5 font-display text-[10px] font-bold uppercase text-[#F4EFE6] hover:bg-[#3D271B]"
                            >
                              <ArrowLeftRight className="h-3 w-3 text-[#C99E4C]" />
                              <span>Trade</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onStartTrade?.(rp, 'gift')}
                              className="inline-flex items-center gap-1 border border-[#7A5C29] bg-[#C99E4C] px-2.5 py-1.5 font-display text-[10px] font-bold uppercase text-[#1E160F] hover:bg-[#D6AC5B]"
                            >
                              <Gift className="h-3 w-3" />
                              <span>Send Gift</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}
          {activeTab === 'character' && folioSubTab === 'nasab' && (
            <LineageTreeView
              slots={slots}
              compendium={compendium}
              focusCharacterId={character.characterId}
            />
          )}
          {activeTab === 'character' && folioSubTab === 'stats' && (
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
                    {(() => {
                      const merit = character.guildMerit ?? 0;
                      const { current: rankInfo, next: nextRank } =
                        getGuildRankInfo(merit);
                      return (
                        <div className="mt-1 inline-flex items-center gap-2 border border-[#A67C37] bg-[#EAE2D3] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1E1B18]">
                          <span className="text-[#8B2635]">
                            Guild Rank {rankInfo.rank}
                          </span>
                          <span>&middot;</span>
                          <span>{merit} Merit</span>
                          {nextRank && (
                            <span className="text-[#5C5346]">
                              (Next {nextRank.rank}: {nextRank.minMerit})
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                  <div className="wax-seal rounded-full border border-[#54121B] px-3 py-1 text-center font-mono text-xs text-[#F4EFE6]">
                    <div className="font-bold">LVL {character.level}</div>
                    <div className="text-[10px] opacity-85">
                      {character.xp}/{nextLevelXp} XP
                    </div>
                  </div>
                </div>

                {/* Hero Appearance Tint Customization */}
                <div className="flex flex-wrap items-center justify-between gap-2 border border-[#B8AC92] bg-[#EAE2D3]/65 px-2.5 py-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#5C5346]">
                      Hero Cape:
                    </span>
                    {['#8B2635', '#2C4D75', '#3A5A40', '#A67C37', '#4A2563', '#1E1B18'].map(
                      (col) => {
                        const active = (character.capeColor ?? '#8B2635') === col;
                        return (
                          <button
                            key={col}
                            type="button"
                            onClick={() =>
                              void updateSlot((s) => ({
                                ...s,
                                character: { ...s.character, capeColor: col },
                              }))
                            }
                            style={{ backgroundColor: col }}
                            className={`h-4 w-4 border ${
                              active
                                ? 'scale-110 border-[#F7D046] ring-1 ring-[#1E1B18]'
                                : 'border-[#241C18]'
                            }`}
                            title={`Set Hero Cape tint ${col}`}
                          />
                        );
                      }
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#5C5346]">
                      Hair:
                    </span>
                    {[undefined, '#2B2118', '#C99E4C', '#9E2B3B', '#E8DFCA', '#3E6E52'].map(
                      (col, idx) => {
                        const active = character.hairColor === col;
                        return (
                          <button
                            key={col ?? 'default'}
                            type="button"
                            onClick={() =>
                              void updateSlot((s) => ({
                                ...s,
                                character: { ...s.character, hairColor: col },
                              }))
                            }
                            style={{ backgroundColor: col ?? '#754C2E' }}
                            className={`h-4 w-4 border ${
                              active
                                ? 'scale-110 border-[#F7D046] ring-1 ring-[#1E1B18]'
                                : 'border-[#241C18]'
                            }`}
                            title={col ? `Set Hair tint ${col}` : 'Racial Default Hair'}
                          >
                            {idx === 0 && (
                              <span className="block text-center font-mono text-[8px] leading-none text-[#F4EFE6]">
                                •
                              </span>
                            )}
                          </button>
                        );
                      }
                    )}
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

                {/* Lineage & Soulmate Status */}
                <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                  <div className="border border-[#B8AC92] bg-[#EAE2D3]/70 px-2.5 py-1">
                    Gender:{' '}
                    <strong className="text-[#1E1B18]">
                      {(character.gender ?? 'male') === 'male' ? '♂ Male' : '♀ Female'}
                    </strong>
                  </div>
                  <div className="flex-1 border border-[#B8AC92] bg-[#EAE2D3]/70 px-2.5 py-1">
                    Spouse:{' '}
                    <strong className="text-[#8B2635]">
                      {character.spouseName ? `♥ ${character.spouseName}` : 'Unwed'}
                    </strong>
                  </div>
                  {(character.generation ?? 1) > 1 && (
                    <div className="border border-[#A67C37] bg-[#A67C37]/15 px-2.5 py-1">
                      Gen. {character.generation}
                      {character.ancestorName ? ` · Heir of ${character.ancestorName}` : ''}
                    </div>
                  )}
                </div>

                {/* Deeds / Achievements Summary */}
                <div className="border border-[#B8AC92] bg-[#EAE2D3]/65 px-3 py-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold uppercase tracking-wider text-[#5C5346]">
                      Completed Deeds
                    </span>
                    <span className="font-mono font-bold text-[#7A5C29]">
                      {(character.unlockedAchievements ?? []).length}/{ACHIEVEMENTS.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-[#5C5346]">
                    Unlocked deeds grant equipable Titles above. View all deeds in the Compendium.
                  </p>
                </div>

                {/* Battle Pets / Familiars */}
                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-widest text-[#5C5346]">
                    <Sparkles className="h-3.5 w-3.5 text-[#3A5A40]" />
                    <span>
                      Familiars ({(character.unlockedPets ?? []).length}/{PET_CATALOG.length})
                    </span>
                  </h4>
                  {(character.unlockedPets ?? []).length === 0 ? (
                    <p className="text-xs italic text-[#5C5346]">
                      No familiars bonded yet. Hatch Pet Eggs or use Taming Baits from merchants.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {PET_CATALOG.filter((p) =>
                        (character.unlockedPets ?? []).includes(p.id)
                      ).map((pet) => {
                        const isActive = character.activePetId === pet.id;
                        return (
                          <div
                            key={pet.id}
                            className={`flex items-center justify-between gap-2 border px-2.5 py-1.5 text-xs ${
                              isActive
                                ? 'border-[#3A5A40] bg-[#3A5A40]/10'
                                : 'border-[#B8AC92] bg-[#EAE2D3]/70'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-display font-bold text-[#1E1B18]">
                                {pet.name}
                              </div>
                              <div className="text-[10px] text-[#5C5346]">
                                {pet.bonusSummary}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void updateSlot((s) =>
                                  setActivePet(s, isActive ? null : pet.id)
                                )
                              }
                              className={`border px-2.5 py-1 font-display text-[10px] font-bold uppercase ${
                                isActive
                                  ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                                  : 'border-[#7A5C29] bg-[#1E1B18] text-[#F4EFE6] hover:bg-[#A67C37] hover:text-[#1E1B18]'
                              }`}
                            >
                              {isActive ? 'Dismiss' : 'Summon'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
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
                                    {(['Z', 'X', 'C'] as const).map(
                                      (keyLabel, sIdx) => {
                                        const isBound =
                                          skillHotbar[sIdx] === skill.id;
                                        return (
                                          <button
                                            key={keyLabel}
                                            type="button"
                                            onClick={() =>
                                              bindSkillToHotbar(skill.id, sIdx)
                                            }
                                            title={`Assign to Skill Slot [${keyLabel}]`}
                                            className={`border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                              isBound
                                                ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                                                : 'border-[#B8AC92] bg-[#F4EFE6] text-[#1E1B18] hover:border-[#A67C37]'
                                            }`}
                                          >
                                            [{keyLabel}]
                                          </button>
                                        );
                                      }
                                    )}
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
                <span
                  title={`${Math.round(inventory.gold).toLocaleString()}g`}
                  className="text-[#5C5346]"
                >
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

              {/* Compact 9-Column Square Slot Grid */}
              <div className="border-t border-[#B8AC92] pt-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-xs font-bold uppercase tracking-widest text-[#5C5346]">
                    Carried Pack ({inventory.items.length} slots)
                  </h4>
                  <span className="font-mono text-[10px] text-[#5C5346]">
                    Click: Equip/Use &middot; Right-Click: Drop
                  </span>
                </div>

                {/* Filter Chips, Auto-Sort & Search Toolbar */}
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border border-[#B8AC92] bg-[#EAE2D3]/70 p-2">
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['all', 'All'],
                        ['weapon', 'Weapon'],
                        ['armor', 'Armor'],
                        ['consumable', 'Consumable'],
                        ['material', 'Material'],
                        ['misc', 'Misc/Book'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPackFilter(key)}
                        className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase transition-colors ${
                          packFilter === key
                            ? 'border-[#A67C37] bg-[#1E1B18] text-[#F4EFE6]'
                            : 'border-[#C8BFA8] bg-[#F4EFE6] text-[#5C5346] hover:border-[#A67C37]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={packSearch}
                      onChange={(e) => setPackSearch(e.target.value)}
                      placeholder="Search pack..."
                      className="w-28 border border-[#B8AC92] bg-[#F4EFE6] px-2 py-0.5 font-mono text-[11px] text-[#1E1B18] placeholder:text-[#8C7F6A] focus:border-[#A67C37] focus:outline-none"
                    />
                    <select
                      value={packSort}
                      onChange={(e) => {
                        const val = e.target.value as InventorySortKey | 'none';
                        setPackSort(val);
                        if (val !== 'none') {
                          void updateSlot((s) => ({
                            ...s,
                            inventory: {
                              ...s.inventory,
                              items: sortInventoryItems(s.inventory.items, val),
                            },
                          }));
                        }
                      }}
                      aria-label="Auto-Sort Inventory"
                      className="border border-[#B8AC92] bg-[#F4EFE6] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#1E1B18] focus:border-[#A67C37] focus:outline-none"
                    >
                      <option value="none">Sort: Manual</option>
                      <option value="type">Sort: Type</option>
                      <option value="value_desc">Sort: Value (High-Low)</option>
                      <option value="rarity">Sort: Rarity</option>
                      <option value="name">Sort: Name (A-Z)</option>
                    </select>
                  </div>
                </div>

                {(() => {
                  const q = packSearch.trim().toLowerCase();
                  const filteredItems = safeItems.filter((item) => {
                    if (packFilter === 'weapon' && item.category !== 'weapon' && item.category !== 'tool') {
                      return false;
                    }
                    if (packFilter === 'armor' && item.category !== 'armor' && item.category !== 'clothing') {
                      return false;
                    }
                    if (packFilter === 'consumable' && item.category !== 'consumable') {
                      return false;
                    }
                    if (packFilter === 'material' && item.category !== 'material') {
                      return false;
                    }
                    if (packFilter === 'misc' && item.category !== 'book' && item.category !== 'misc') {
                      return false;
                    }
                    if (q && !item.name.toLowerCase().includes(q)) {
                      return false;
                    }
                    return true;
                  });
                  const displayedItems =
                    packSort !== 'none'
                      ? sortInventoryItems(filteredItems, packSort)
                      : filteredItems;
                  const totalGridSlots = Math.max(
                    27,
                    Math.ceil(displayedItems.length / 9) * 9
                  );
                  return (
                    <div
                      onDragOver={(e) => {
                        if (dragPayload?.source === 'quick') e.preventDefault();
                      }}
                      onDrop={() => {
                        if (dragPayload?.source === 'quick') {
                          clearQuickSlot(dragPayload.idx);
                          setDragPayload(null);
                        }
                      }}
                      className="parchment-scroll max-h-[210px] overflow-y-auto pr-1"
                    >
                      <div className="grid grid-cols-9 gap-1.5">
                        {Array.from({ length: totalGridSlots }).map((_, idx) => {
                          const item = displayedItems[idx];
                          if (!item) {
                            return (
                              <div
                                key={`empty-${idx}`}
                                className="recessed-socket aspect-square border border-[#4F3D2D]/60 bg-[#1B140E]/85"
                              />
                            );
                          }
                          const isEquipped = equippedItemIds.has(item.id);
                          const borderCol = getTierBorderColor(item);
                          const eligible = isQuickSlotEligible(item);
                          const durPct =
                            item.durability !== undefined && item.maxDurability
                              ? Math.max(
                                  0,
                                  Math.min(
                                    100,
                                    (item.durability / item.maxDurability) * 100
                                  )
                                )
                              : null;

                          const handlePrimary = () => {
                            if (selectedQuickSlotIdx !== null && eligible) {
                              assignItemToQuickSlot(
                                item.templateId,
                                selectedQuickSlotIdx
                              );
                              setSelectedQuickSlotIdx(null);
                              return;
                            }
                            if (item.equipSlot) {
                              if (isEquipped) {
                                void unequipItemSlot(item.equipSlot);
                              } else {
                                void equipItem(item.id);
                              }
                            } else if (item.category === 'consumable') {
                              void useItem(item.id);
                            } else if (item.category === 'book') {
                              sfxEngine.playPageTurn();
                              void useItem(item.id);
                            }
                          };

                          return (
                            <button
                              key={item.id}
                              type="button"
                              draggable={eligible}
                              onDragStart={(e) => {
                                if (!eligible) return;
                                e.dataTransfer.effectAllowed = 'move';
                                e.dataTransfer.setData(
                                  'text/plain',
                                  item.templateId
                                );
                                setDragPayload({
                                  source: 'pack',
                                  templateId: item.templateId,
                                });
                              }}
                              onDragEnd={() => setDragPayload(null)}
                              onClick={handlePrimary}
                              onDoubleClick={handlePrimary}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                if (item.heirloomFrom) {
                                  const ok = window.confirm(
                                    `Heirloom "${item.name}" [Heirloom — Gen. ${item.heirloomFrom.generation}] will be lost permanently if dropped. Are you sure?`
                                  );
                                  if (!ok) return;
                                }
                                void dropItem(item.id);
                              }}
                              onMouseEnter={(e) => {
                                setHoveredItem(item);
                                setTooltipPos({ x: e.clientX, y: e.clientY });
                              }}
                              onMouseMove={(e) =>
                                setTooltipPos({ x: e.clientX, y: e.clientY })
                              }
                              onMouseLeave={() => setHoveredItem(null)}
                              style={{ borderColor: borderCol }}
                              className="recessed-socket relative flex aspect-square items-center justify-center border-2 bg-[#211812] transition-transform hover:scale-105 active:translate-y-[1px]"
                            >
                              <ItemIconCanvas item={item} size={32} />
                              {isEquipped && (
                                <span className="absolute top-0.5 left-0.5 bg-[#3A5A40] px-1 font-mono text-[8px] font-bold leading-tight text-[#F4EFE6]">
                                  E
                                </span>
                              )}
                              {item.quantity > 1 && (
                                <span className="absolute right-0.5 bottom-0.5 bg-[#140F0C]/85 px-1 font-mono text-[9px] font-bold leading-none text-[#F4EFE6] tabular-nums">
                                  x{item.quantity}
                                </span>
                              )}
                              {durPct !== null && (
                                <div className="absolute right-0.5 bottom-0 left-0.5 h-1 bg-[#140F0C]">
                                  <div
                                    className="h-full"
                                    style={{
                                      width: `${durPct}%`,
                                      backgroundColor:
                                        durPct > 50
                                          ? '#4A7352'
                                          : durPct > 20
                                            ? '#D49B4B'
                                            : '#B53344',
                                    }}
                                  />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Quick-Access Square Icon Slots 1-4 */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#C8BFA8] pt-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C5346]">
                      Quick Slots:
                    </span>
                    <div className="flex gap-1.5">
                      {[0, 1, 2, 3].map((idx) => {
                        const entry = itemHotbar[idx] ?? null;
                        const isItem = Boolean(entry?.startsWith('item:'));
                        const rawId = isItem && entry ? entry.slice(5) : '';
                        const quickItem = isItem
                          ? inventory.items.find(
                              (i) => i.templateId === rawId
                            ) ??
                            (ITEM_TEMPLATES[rawId]
                              ? {
                                  ...ITEM_TEMPLATES[rawId],
                                  id: `qs-${rawId}`,
                                  quantity: 0,
                                }
                              : undefined)
                          : undefined;
                        const isSelected = selectedQuickSlotIdx === idx;

                        return (
                          <button
                            key={idx}
                            type="button"
                            draggable={Boolean(entry)}
                            onDragStart={(e) => {
                              if (!entry) return;
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', String(idx));
                              setDragPayload({ source: 'quick', idx });
                            }}
                            onDragEnd={() => setDragPayload(null)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.preventDefault();
                              if (dragPayload?.source === 'pack') {
                                assignItemToQuickSlot(
                                  dragPayload.templateId,
                                  idx
                                );
                              } else if (dragPayload?.source === 'quick') {
                                swapQuickSlots(dragPayload.idx, idx);
                              }
                              setDragPayload(null);
                            }}
                            onClick={() =>
                              setSelectedQuickSlotIdx((prev) =>
                                prev === idx ? null : idx
                              )
                            }
                            onContextMenu={(e) => {
                              e.preventDefault();
                              if (entry) clearQuickSlot(idx);
                              if (isSelected) setSelectedQuickSlotIdx(null);
                            }}
                            onMouseEnter={(e) => {
                              if (quickItem) {
                                setHoveredItem(quickItem);
                                setTooltipPos({ x: e.clientX, y: e.clientY });
                              }
                            }}
                            onMouseMove={(e) => {
                              if (quickItem)
                                setTooltipPos({ x: e.clientX, y: e.clientY });
                            }}
                            onMouseLeave={() => setHoveredItem(null)}
                            className={`recessed-socket relative flex h-11 w-11 items-center justify-center border-2 bg-[#211812] transition-transform hover:scale-105 ${
                              isSelected
                                ? 'border-[#E5C16C] ring-2 ring-[#C99E4C]'
                                : 'border-[#7A5C29]'
                            }`}
                          >
                            <span className="absolute top-0.5 left-0.5 font-mono text-[8px] font-bold leading-none text-[#C99E4C]">
                              {idx + 1}
                            </span>
                            {quickItem && (
                              <ItemIconCanvas item={quickItem} size={28} />
                            )}
                            {quickItem && quickItem.quantity > 0 && (
                              <span className="absolute right-0.5 bottom-0.5 bg-[#140F0C]/85 px-1 font-mono text-[8px] font-bold leading-none text-[#F4EFE6] tabular-nums">
                                {quickItem.quantity}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <span className="font-mono text-[9px] text-[#5C5346]">
                    Hover Pack Item + [1-4] or Drag to Quick Slot &middot;
                    Right-Click Quick Slot to Clear
                  </span>
                </div>
              </div>
              {renderFloatingTooltip()}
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

              {Object.values(character.racialQuests ?? {}).length > 0 && (
                <div className="space-y-1.5 border border-[#A67C37]/70 bg-[#EAE2D3]/70 p-2.5">
                  <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[#7A5C29]">
                    Bloodline &amp; Kingdom Quests
                  </div>
                  {Object.values(character.racialQuests ?? {}).map((prog) => {
                    const q = RACIAL_QUEST_BY_ID[prog.questId];
                    if (!q) return null;
                    const st = q.stages[prog.stage];
                    return (
                      <div
                        key={q.id}
                        className="flex items-center justify-between border border-[#C8BFA8] bg-[#F4EFE6] px-2.5 py-1.5 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[#1E1B18]">
                            {q.questName}{' '}
                            <span className="font-mono text-[10px] text-[#5C5346]">
                              ({q.npcName})
                            </span>
                          </div>
                          <div className="text-[11px] text-[#5C5346]">
                            {prog.completed
                              ? `Completed — Earned "${q.rewardTitle}"`
                              : `Stage ${prog.stage + 1}/2: ${st?.description ?? ''}`}
                          </div>
                        </div>
                        <span
                          className={`font-mono text-[10px] font-bold uppercase ${
                            prog.completed ? 'text-[#3A5A40]' : 'text-[#8B2635]'
                          }`}
                        >
                          {prog.completed ? 'Done' : 'Active'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Ancient Obelisks & World Lore Relics Progress */}
              <div className="space-y-1.5 border border-[#7A5C29]/70 bg-[#EAE2D3]/70 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#7A5C29]">
                    Ancient Obelisks &amp; World Lore Relics
                  </span>
                  <span className="font-mono text-[11px] font-bold text-[#1E1B18]">
                    {(character.awakenedObelisks ?? []).length} / {ANCIENT_OBELISKS.length} Obelisks Awakened
                  </span>
                </div>
                {(character.awakenedObelisks ?? []).length === 0 ? (
                  <p className="text-[11px] italic text-[#5C5346]">
                    Seek glowing runic monoliths across kingdoms and wilds to awaken permanent blessings and lore.
                  </p>
                ) : (
                  <div className="max-h-28 space-y-1 overflow-y-auto pr-1">
                    {ANCIENT_OBELISKS.filter((ob) =>
                      (character.awakenedObelisks ?? []).includes(ob.id)
                    ).map((ob) => (
                      <div
                        key={ob.id}
                        className="border border-[#C8BFA8] bg-[#F4EFE6] px-2.5 py-1 text-[11px]"
                      >
                        <div className="flex justify-between font-semibold text-[#1E1B18]">
                          <span>{ob.loreTitle}</span>
                          <span className="font-mono text-[10px] text-[#3A5A40]">
                            {ob.bonusLabel}
                          </span>
                        </div>
                        <div className="italic text-[#5C5346]">{ob.loreText}</div>
                      </div>
                    ))}
                  </div>
                )}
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

              {/* Ancient Obelisks & World Lore Relics Progress */}
              <div className="space-y-1.5 border border-[#7A5C29]/70 bg-[#EAE2D3]/70 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#7A5C29]">
                    Ancient Obelisks &amp; World Lore Relics
                  </span>
                  <span className="font-mono text-[11px] font-bold text-[#1E1B18]">
                    {(character.awakenedObelisks ?? []).length} / {ANCIENT_OBELISKS.length} Obelisks Awakened
                  </span>
                </div>
                {(character.awakenedObelisks ?? []).length === 0 ? (
                  <p className="text-[11px] italic text-[#5C5346]">
                    Seek glowing runic monoliths across kingdoms and wilds to awaken permanent blessings and lore.
                  </p>
                ) : (
                  <div className="max-h-28 space-y-1 overflow-y-auto pr-1">
                    {ANCIENT_OBELISKS.filter((ob) =>
                      (character.awakenedObelisks ?? []).includes(ob.id)
                    ).map((ob) => (
                      <div
                        key={ob.id}
                        className="border border-[#C8BFA8] bg-[#F4EFE6] px-2.5 py-1 text-[11px]"
                      >
                        <div className="flex justify-between font-semibold text-[#1E1B18]">
                          <span>{ob.loreTitle}</span>
                          <span className="font-mono text-[10px] text-[#3A5A40]">
                            {ob.bonusLabel}
                          </span>
                        </div>
                        <div className="italic text-[#5C5346]">{ob.loreText}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
