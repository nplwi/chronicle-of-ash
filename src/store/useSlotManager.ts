import { del, get, set } from 'idb-keyval';
import { create } from 'zustand';
import {
  applyAchievementUnlocks,
  type AchievementDef,
} from '../core/data/achievements';
import { ITEM_TEMPLATES, type ItemTemplate } from '../core/data/items';
import type { LocationAction } from '../core/data/locations';
import {
  harvestGardenPlot,
  plantSeedInGarden,
  waterGardenPlot,
} from '../core/engine/sandboxEngine';
import {
  allocateStatPoint,
  applyCombatVictory,
  applyLocationAction,
  applyPlayerDefeat,
  applyWorldOutcome,
  dropInventoryItem,
  equipInventoryItem,
  resolveSkillAndItemHotbars,
  sellInventoryItem,
  setActiveTitle,
  unequipSlot,
  upgradeSkillPoint,
  useInventoryItem,
  type WorldOutcomeInput,
} from '../core/engine/worldActions';
import {
  createOnlineAutoSaver,
  hydrateOnlineSave,
  type OnlineSaveStatus,
} from '../core/firebase/onlineSave';
import {
  createInitialSaveSlot,
  type LegacyLineageInput,
} from '../core/factories/createSaveSlot';
import type { TradeItemEntry } from '../core/types/server';
import type {
  AchievementId,
  ArchivedAncestorItem,
  CharacterGender,
  CompendiumData,
  EnchantmentKind,
  EquipmentSlot,
  HallOfFameEntry,
  HeirloomClaim,
  RaceId,
  SaveSlotData,
  SlotId,
  SpireRecord,
  StatKey,
} from '../core/types/saveSlot';

const SLOT_IDS: SlotId[] = [1, 2, 3];
const COMPENDIUM_KEY = 'chronicle-of-ash:compendium';
const TAB_ID = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const SAVE_CHANNEL_NAME = 'chronicle-of-ash-save';
const STORAGE_SYNC_KEY = 'chronicle-of-ash:tab-sync';

let dbWriteQueue: Promise<void> = Promise.resolve();
function enqueueDbWrite(task: () => Promise<void>): Promise<void> {
  const next = dbWriteQueue.then(task, task);
  dbWriteQueue = next.catch(() => undefined);
  return next;
}

function broadcastSaveEvent(slotId?: SlotId) {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SAVE_CHANNEL_NAME);
      ch.postMessage({ type: 'slot_saved', tabId: TAB_ID, slotId, ts: Date.now() });
      ch.close();
    } else if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        STORAGE_SYNC_KEY,
        JSON.stringify({ type: 'slot_saved', tabId: TAB_ID, slotId, ts: Date.now() })
      );
    }
  } catch {
    // Ignore storage/channel restrictions
  }
}

let syncListenerBound = false;

function slotStorageKey(slotId: SlotId): string {
  return `chronicle-of-ash:slot:${slotId}`;
}

const DEFAULT_COMPENDIUM: CompendiumData = {
  discoveredRaces: {
    human: {
      raceId: 'human',
      discoveredAt: new Date().toISOString(),
      firstSlotId: null,
    },
  },
};

export interface SlotManagerState {
  initialized: boolean;
  isLoading: boolean;
  error: string | null;
  slots: Record<SlotId, SaveSlotData | null>;
  activeSlotId: SlotId | null;
  activeSlot: SaveSlotData | null;
  onlineContext: { serverId: string; uid: string } | null;
  isOnlineSession: boolean;
  onlineSaveStatus: OnlineSaveStatus;
  compendium: CompendiumData;
  achievementToasts: AchievementDef[];
  multiTabWarning: boolean;

  initialize: () => Promise<void>;
  loadOnlineSlot: (slot: SaveSlotData, serverId: string, uid: string) => void;
  dismissAchievementToast: (id: AchievementId) => void;
  dismissMultiTabWarning: () => void;
  createSlot: (
    slotId: SlotId,
    characterName: string,
    ironman?: boolean,
    gender?: CharacterGender,
    legacy?: LegacyLineageInput | null
  ) => Promise<void>;
  loadSlot: (slotId: SlotId) => Promise<void>;
  saveActiveSlot: () => Promise<void>;
  saveAndReturnToSlots: () => Promise<void>;
  deleteSlot: (slotId: SlotId) => Promise<void>;
  deleteLineageMember: (payload: {
    nodeId: string;
    hofId?: string;
    slotId?: SlotId;
    status: 'active' | 'retired' | 'fallen';
  }) => Promise<void>;
  importSlot: (slotId: SlotId, rawJson: string) => Promise<void>;
  discoverRace: (raceId: RaceId, slotId: SlotId) => Promise<void>;
  performAction: (action: LocationAction) => Promise<void>;
  applyOutcome: (input: WorldOutcomeInput) => Promise<void>;
  allocateStat: (statKey: StatKey) => Promise<void>;
  selectTitle: (title: string | null) => Promise<void>;
  equipItem: (itemId: string) => Promise<void>;
  unequipItemSlot: (equipSlot: EquipmentSlot) => Promise<void>;
  useItem: (itemId: string) => Promise<void>;
  dropItem: (itemId: string) => Promise<void>;
  sellItem: (itemId: string, quantity?: number) => Promise<void>;
  upgradeSkill: (skillId: string) => Promise<void>;
  changeZone: (locationId: string, zoneName: string) => Promise<void>;
  recordCombatVictory: (payload: {
    archetypeId?: string;
    monsterName: string;
    xp: number;
    gold: number;
    drops: ItemTemplate[];
    isBoss?: boolean;
  }) => Promise<void>;
  recordPlayerDefeat: () => Promise<void>;
  retireActiveCharacter: (dynastyName?: string) => Promise<void>;
  recordSpireFloor: (floor: number) => Promise<void>;
  plantSeed: (plotIndex: number, seedId: string) => Promise<void>;
  waterPlot: (plotIndex: number) => Promise<void>;
  harvestPlot: (plotIndex: number) => Promise<string>;
  applyTradeTransfer: (
    outgoing: { items: TradeItemEntry[]; gold: number },
    incoming: { items: TradeItemEntry[]; gold: number }
  ) => Promise<boolean>;
  updateSlot: (updater: (slot: SaveSlotData) => SaveSlotData) => Promise<void>;
}

function reconcileHeirloomClaims(
  slots: Record<SlotId, SaveSlotData | null>,
  compendium: CompendiumData
): Record<string, HeirloomClaim> {
  const nextClaims: Record<string, HeirloomClaim> = {};
  for (const sid of SLOT_IDS) {
    const s = slots[sid];
    if (!s || s.isFallen || s.isRetired) continue;
    const charId = s.character.characterId ?? `legacy-slot-${sid}`;
    for (const item of s.inventory.items) {
      if (!item.heirloomFrom) continue;
      const claimKey = `${item.heirloomFrom.ancestorId}::${item.heirloomFrom.itemKey}`;
      if (!nextClaims[claimKey]) {
        nextClaims[claimKey] = {
          claimedByCharacterId: charId,
          claimedByName: s.character.name,
          slotId: sid,
        };
      }
    }
  }
  // Preserve any valid claim whose slot still exists and matches characterId
  for (const [key, claim] of Object.entries(compendium.heirloomClaims ?? {})) {
    if (nextClaims[key]) continue;
    const s = slots[claim.slotId];
    if (
      s &&
      !s.isFallen &&
      !s.isRetired &&
      (s.character.characterId === claim.claimedByCharacterId ||
        s.character.name === claim.claimedByName)
    ) {
      nextClaims[key] = claim;
    }
  }
  return nextClaims;
}

function buildHallOfFameEntry(
  slot: SaveSlotData,
  status: 'retired' | 'fallen',
  dynastyNameOverride?: string
): HallOfFameEntry {
  const itemById = new Map(slot.inventory.items.map((i) => [i.id, i]));
  const equippedSummary: Partial<Record<EquipmentSlot, string | null>> = {};
  const heirloomLoadout: {
    slot: EquipmentSlot;
    templateId: string;
    name: string;
    enchantment?: EnchantmentKind | null;
  }[] = [];

  for (const [k, itemId] of Object.entries(slot.inventory.equipped)) {
    const item = itemId ? itemById.get(itemId) : undefined;
    equippedSummary[k as EquipmentSlot] = item?.name ?? null;
    if (
      item &&
      item.templateId !== 'tattered_cloth_outfit' &&
      (item.category === 'weapon' ||
        item.category === 'armor' ||
        item.equipSlot === 'accessory' ||
        item.equipSlot === 'offHand')
    ) {
      heirloomLoadout.push({
        slot: k as EquipmentSlot,
        templateId: item.templateId,
        name: item.name,
        enchantment: item.enchantment ?? null,
      });
    }
  }

  const archivedItems: ArchivedAncestorItem[] = [];
  slot.inventory.items.forEach((item, idx) => {
    if (item.templateId === 'tattered_cloth_outfit') return;
    if (
      item.category === 'weapon' ||
      item.category === 'armor' ||
      item.category === 'tool' ||
      item.equipSlot
    ) {
      archivedItems.push({
        itemKey: `${idx}-${item.templateId}`,
        templateId: item.templateId,
        name: item.name,
        category: item.category,
        equipSlot: item.equipSlot,
        enchantment: item.enchantment ?? null,
      });
    }
  });

  const resolvedDynasty =
    dynastyNameOverride?.trim() || slot.character.dynastyName || null;

  return {
    id: `hof-${slot.slotId}-${Date.now()}`,
    characterId:
      slot.character.characterId ?? `hof-char-${slot.slotId}-${Date.now()}`,
    parentId: slot.character.parentId ?? null,
    dynastyName: resolvedDynasty,
    name: slot.character.name,
    race: slot.character.race,
    originRace: slot.character.originRace ?? 'human',
    lastRace: slot.character.race,
    gender: slot.character.gender ?? 'male',
    spouseName: slot.character.spouseName ?? null,
    appearanceTint: {
      capeColor: slot.character.capeColor,
      hairColor: slot.character.hairColor,
    },
    level: slot.character.level,
    gold: slot.inventory.gold,
    dayReached: slot.worldState.day,
    stats: { ...slot.character.stats },
    activeTitle: slot.character.activeTitle,
    status,
    ironman: Boolean(slot.ironman),
    archivedAt: new Date().toISOString(),
    chronicles: [...slot.chronicles],
    equippedSummary,
    generation: slot.character.generation ?? 1,
    abyssConquered: Boolean(slot.character.abyssConquered),
    heirloomLoadout,
    archivedItems,
  };
}

export const useSlotManager = create<SlotManagerState>((setState, getState) => {
  let onlineAutoSaver: ReturnType<typeof createOnlineAutoSaver> | null = null;

  const persistSlot = (slotId: SlotId) => {
    const ctx = getState().onlineContext;
    if (ctx) {
      const latestOnline = getState().activeSlot;
      if (latestOnline) {
        try {
          localStorage.setItem(
            `coa_online_char_${ctx.serverId}_${ctx.uid}`,
            JSON.stringify(latestOnline)
          );
        } catch {
          // ignore quota errors
        }
        onlineAutoSaver?.scheduleSave(latestOnline);
      }
      return Promise.resolve();
    }
    return enqueueDbWrite(async () => {
      const latest = getState().slots[slotId];
      if (latest) {
        await set(slotStorageKey(slotId), latest);
      } else {
        await del(slotStorageKey(slotId));
      }
      broadcastSaveEvent(slotId);
    });
  };

  const withUpdatedSlot = (
    state: SlotManagerState,
    updated: SaveSlotData
  ): Record<SlotId, SaveSlotData | null> =>
    state.onlineContext
      ? state.slots
      : { ...state.slots, [updated.slotId]: updated };

  const persistCompendium = () =>
    enqueueDbWrite(async () => {
      await set(COMPENDIUM_KEY, getState().compendium);
      broadcastSaveEvent();
    });

  return {
  initialized: false,
  isLoading: false,
  error: null,
  slots: {
    1: null,
    2: null,
    3: null,
  },
  activeSlotId: null,
  activeSlot: null,
  onlineContext: null,
  isOnlineSession: false,
  onlineSaveStatus: 'idle',
  compendium: DEFAULT_COMPENDIUM,
  achievementToasts: [],
  multiTabWarning: false,

  dismissAchievementToast: (id) => {
    setState((state) => ({
      achievementToasts: state.achievementToasts.filter((t) => t.id !== id),
    }));
  },

  dismissMultiTabWarning: () => {
    setState({ multiTabWarning: false });
  },

  initialize: async () => {
    if (!syncListenerBound && typeof window !== 'undefined') {
      syncListenerBound = true;
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(SAVE_CHANNEL_NAME);
        ch.addEventListener('message', (ev) => {
          const data = ev.data as { tabId?: string } | null;
          if (data?.tabId && data.tabId !== TAB_ID) {
            setState({ multiTabWarning: true });
          }
        });
      }
      window.addEventListener('storage', (ev) => {
        if (ev.key !== STORAGE_SYNC_KEY || !ev.newValue) return;
        try {
          const data = JSON.parse(ev.newValue) as { tabId?: string };
          if (data?.tabId && data.tabId !== TAB_ID) {
            setState({ multiTabWarning: true });
          }
        } catch {
          // ignore malformed event
        }
      });
    }
    if (getState().initialized || getState().isLoading) return;
    setState({ isLoading: true, error: null });

    try {
      const [slot1, slot2, slot3, storedCompendium] = await Promise.all([
        get<SaveSlotData>(slotStorageKey(1)),
        get<SaveSlotData>(slotStorageKey(2)),
        get<SaveSlotData>(slotStorageKey(3)),
        get<CompendiumData>(COMPENDIUM_KEY),
      ]);

      const compendium = storedCompendium ?? DEFAULT_COMPENDIUM;
      if (!storedCompendium) {
        await enqueueDbWrite(() => set(COMPENDIUM_KEY, compendium));
      }

      setState({
        initialized: true,
        isLoading: false,
        slots: {
          1: slot1 ?? null,
          2: slot2 ?? null,
          3: slot3 ?? null,
        },
        compendium,
      });
    } catch (err) {
      setState({
        initialized: true,
        isLoading: false,
        error:
          err instanceof Error
            ? err.message
            : 'Failed to read ledger archives from IndexedDB.',
      });
    }
  },

  createSlot: async (slotId, characterName, ironman = false, gender = 'male', legacy = null) => {
    setState({ isLoading: true, error: null });
    try {
      const newSlot = createInitialSaveSlot(
        slotId,
        characterName,
        ironman,
        gender,
        legacy
      );
      const currentCompendium = getState().compendium;
      const raceKey = newSlot.character.race;
      const existingRace = currentCompendium.discoveredRaces[raceKey];
      const nextClaims = { ...(currentCompendium.heirloomClaims ?? {}) };
      if (legacy?.heirloomTemplateId && newSlot.character.characterId) {
        const key = `${legacy.ancestor.id}::${
          legacy.heirloomItemKey ?? legacy.heirloomTemplateId
        }`;
        if (!nextClaims[key]) {
          nextClaims[key] = {
            claimedByCharacterId: newSlot.character.characterId,
            claimedByName: newSlot.character.name,
            slotId,
          };
        }
      }
      const nextCompendium: CompendiumData = {
        ...currentCompendium,
        heirloomClaims: nextClaims,
        discoveredRaces:
          existingRace && existingRace.firstSlotId !== null
            ? currentCompendium.discoveredRaces
            : {
                ...currentCompendium.discoveredRaces,
                [raceKey]: {
                  raceId: raceKey,
                  discoveredAt:
                    existingRace?.discoveredAt ?? new Date().toISOString(),
                  firstSlotId: existingRace?.firstSlotId ?? slotId,
                },
              },
      };
      setState((state) => ({
        isLoading: false,
        slots: {
          ...state.slots,
          [slotId]: newSlot,
        },
        activeSlotId: slotId,
        activeSlot: newSlot,
        onlineContext: null,
        isOnlineSession: false,
        compendium: nextCompendium,
      }));
      await persistSlot(slotId);
      await persistCompendium();
    } catch (err) {
      setState({
        isLoading: false,
        error:
          err instanceof Error ? err.message : 'Failed to create new world.',
      });
    }
  },

  loadSlot: async (slotId) => {
    setState({ isLoading: true, error: null });
    try {
      const stored =
        (await get<SaveSlotData>(slotStorageKey(slotId))) ??
        getState().slots[slotId];

      if (!stored) {
        setState({
          isLoading: false,
          error: `Ledger Slot ${slotId} is empty.`,
        });
        return;
      }

      await getState().discoverRace(stored.character.race, slotId);

      const { itemHotbar, skillHotbar } = resolveSkillAndItemHotbars(
        stored.character
      );
      const normalized: SaveSlotData = {
        ...stored,
        character: {
          ...stored.character,
          hotbar: itemHotbar,
          skillHotbar,
        },
      };

      setState((state) => ({
        isLoading: false,
        slots: {
          ...state.slots,
          [slotId]: normalized,
        },
        activeSlotId: slotId,
        activeSlot: normalized,
        onlineContext: null,
        isOnlineSession: false,
      }));
    } catch (err) {
      setState({
        isLoading: false,
        error:
          err instanceof Error ? err.message : 'Failed to load world ledger.',
      });
    }
  },

  loadOnlineSlot: (slot, serverId, uid) => {
    onlineAutoSaver?.dispose();
    onlineAutoSaver = createOnlineAutoSaver(serverId, uid, (status) => {
      setState({ onlineSaveStatus: status });
    });
    const hydrated = hydrateOnlineSave(slot);
    setState({
      onlineContext: { serverId, uid },
      isOnlineSession: true,
      onlineSaveStatus: 'saved',
      activeSlotId: null,
      activeSlot: hydrated,
      error: null,
    });
  },

  saveActiveSlot: async () => {
    const { activeSlot, onlineContext } = getState();
    if (!activeSlot) return;

    const updated: SaveSlotData = {
      ...activeSlot,
      updatedAt: new Date().toISOString(),
    };

    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));
    if (onlineContext) {
      try {
        localStorage.setItem(
          `coa_online_char_${onlineContext.serverId}_${onlineContext.uid}`,
          JSON.stringify(updated)
        );
      } catch {
        // ignore quota errors
      }
      await onlineAutoSaver?.flushNow(updated);
      return;
    }
    await persistSlot(updated.slotId);
  },

  saveAndReturnToSlots: async () => {
    setState({ isLoading: true, error: null });
    try {
      await getState().saveActiveSlot();
      onlineAutoSaver?.dispose();
      onlineAutoSaver = null;
      setState({
        isLoading: false,
        activeSlotId: null,
        activeSlot: null,
        onlineContext: null,
        isOnlineSession: false,
        onlineSaveStatus: 'idle',
      });
    } catch (err) {
      setState({
        isLoading: false,
        error:
          err instanceof Error ? err.message : 'Failed to save world ledger.',
      });
    }
  },

  deleteSlot: async (slotId) => {
    setState({ isLoading: true, error: null });
    try {
      const targetSlot = getState().slots[slotId];
      const targetCharId = targetSlot?.character.characterId;
      const curCompendium = getState().compendium;
      const nextClaims: Record<string, HeirloomClaim> = {};
      for (const [k, claim] of Object.entries(curCompendium.heirloomClaims ?? {})) {
        if (claim.slotId === slotId) continue;
        if (targetCharId && claim.claimedByCharacterId === targetCharId) continue;
        nextClaims[k] = claim;
      }
      const nextCompendium: CompendiumData = {
        ...curCompendium,
        heirloomClaims: nextClaims,
      };
      setState((state) => ({
        isLoading: false,
        slots: {
          ...state.slots,
          [slotId]: null,
        },
        compendium: nextCompendium,
        activeSlotId:
          state.activeSlotId === slotId ? null : state.activeSlotId,
        activeSlot: state.activeSlotId === slotId ? null : state.activeSlot,
      }));
      await persistSlot(slotId);
      await persistCompendium();
    } catch (err) {
      setState({
        isLoading: false,
        error:
          err instanceof Error ? err.message : 'Failed to burn world ledger.',
      });
    }
  },

  deleteLineageMember: async ({ nodeId, hofId, slotId, status }) => {
    const { slots, compendium, activeSlotId } = getState();
    const nextSlots: Record<SlotId, SaveSlotData | null> = { ...slots };
    let grandParentId: string | null = null;

    if (status === 'active' && slotId) {
      const targetSlot = nextSlots[slotId];
      grandParentId = targetSlot?.character.parentId ?? null;
      nextSlots[slotId] = null;
    } else {
      const targetHof = (compendium.hallOfFame ?? []).find(
        (h) => (hofId && h.id === hofId) || h.characterId === nodeId
      );
      grandParentId = targetHof?.parentId ?? null;
    }

    const matchesDeleted = (pid?: string | null) =>
      Boolean(pid && (pid === nodeId || (hofId && pid === hofId)));

    // Re-parent or unlink descendants in Hall of Fame
    const nextHallOfFame = (compendium.hallOfFame ?? [])
      .filter((h) => !(hofId ? h.id === hofId : h.characterId === nodeId))
      .map((h) =>
        matchesDeleted(h.parentId)
          ? {
              ...h,
              parentId: grandParentId,
              unrecordedAncestor: !grandParentId ? true : h.unrecordedAncestor,
            }
          : h
      );

    // Re-parent or unlink descendants in Active Slots
    for (const sid of SLOT_IDS) {
      const s = nextSlots[sid];
      if (!s) continue;
      if (matchesDeleted(s.character.parentId)) {
        nextSlots[sid] = {
          ...s,
          character: {
            ...s.character,
            parentId: grandParentId,
            unrecordedAncestor: !grandParentId
              ? true
              : s.character.unrecordedAncestor,
          },
        };
      }
    }

    // Release claims held by this character AND claims referencing this ancestor
    const nextClaims: Record<string, HeirloomClaim> = {};
    for (const [k, claim] of Object.entries(compendium.heirloomClaims ?? {})) {
      if (slotId && claim.slotId === slotId) continue;
      if (claim.claimedByCharacterId === nodeId) continue;
      const ancKey = k.split('::')[0];
      if (ancKey === nodeId || (hofId && ancKey === hofId)) continue;
      nextClaims[k] = claim;
    }

    const nextCompendium: CompendiumData = {
      ...compendium,
      hallOfFame: nextHallOfFame,
      heirloomClaims: nextClaims,
    };

    setState((state) => ({
      slots: nextSlots,
      compendium: nextCompendium,
      activeSlotId:
        status === 'active' && slotId && activeSlotId === slotId
          ? null
          : state.activeSlotId,
      activeSlot:
        status === 'active' && slotId && activeSlotId === slotId
          ? null
          : nextSlots[state.activeSlotId as SlotId] ?? state.activeSlot,
    }));

    if (status === 'active' && slotId) {
      await persistSlot(slotId);
    }
    for (const sid of SLOT_IDS) {
      if (nextSlots[sid] && nextSlots[sid] !== slots[sid]) {
        await persistSlot(sid);
      }
    }
    await persistCompendium();
  },

  importSlot: async (slotId, rawJson) => {
    setState({ isLoading: true, error: null });
    try {
      const parsed = JSON.parse(rawJson) as Partial<SaveSlotData>;
      if (
        !parsed ||
        !parsed.character?.name ||
        !parsed.worldState ||
        !parsed.inventory
      ) {
        throw new Error('Invalid Chronicle of Ash save ledger JSON.');
      }
      const { itemHotbar, skillHotbar } = resolveSkillAndItemHotbars(
        parsed.character
      );
      const normalized: SaveSlotData = {
        ...(parsed as SaveSlotData),
        slotId,
        ironman: Boolean(parsed.ironman),
        updatedAt: new Date().toISOString(),
        worldState: {
          ...parsed.worldState,
          dungeonState: parsed.worldState.dungeonState ?? null,
        },
        character: {
          ...parsed.character,
          characterId:
            parsed.character.characterId ??
            `char-imp-${slotId}-${Date.now()}`,
          hotbar: itemHotbar,
          skillHotbar,
          activeBuffs: parsed.character.activeBuffs ?? [],
        },
      };
      await getState().discoverRace(normalized.character.race, slotId);
      const nextSlots = {
        ...getState().slots,
        [slotId]: normalized,
      };
      const curComp = getState().compendium;
      const reconciledCompendium: CompendiumData = {
        ...curComp,
        heirloomClaims: reconcileHeirloomClaims(nextSlots, curComp),
      };
      setState({
        isLoading: false,
        slots: nextSlots,
        compendium: reconciledCompendium,
      });
      await persistSlot(slotId);
      await persistCompendium();
    } catch (err) {
      setState({
        isLoading: false,
        error:
          err instanceof Error ? err.message : 'Failed to import ledger JSON.',
      });
    }
  },

  discoverRace: async (raceId, slotId) => {
    const current = getState().compendium;
    if (current.discoveredRaces[raceId]) return;

    const nextCompendium: CompendiumData = {
      ...current,
      discoveredRaces: {
        ...current.discoveredRaces,
        [raceId]: {
          raceId,
          discoveredAt: new Date().toISOString(),
          firstSlotId: slotId,
        },
      },
    };

    setState({ compendium: nextCompendium });
    await persistCompendium();
  },

  performAction: async (action) => {
    const { activeSlot, compendium } = getState();
    if (!activeSlot) return;

    const { slot: updated, newlyUnlocked } = applyAchievementUnlocks(
      applyLocationAction(activeSlot, action),
      compendium
    );
    let nextCompendium = compendium;
    if (newlyUnlocked.length > 0) {
      nextCompendium = {
        ...compendium,
        unlockedAchievements: Array.from(
          new Set([
            ...(compendium.unlockedAchievements ?? []),
            ...newlyUnlocked.map((a) => a.id),
          ])
        ),
      };
    }

    setState((state) => ({
      activeSlot: updated,
      slots: {
        ...state.slots,
        [updated.slotId]: updated,
      },
      compendium: nextCompendium,
      achievementToasts:
        newlyUnlocked.length > 0
          ? [...state.achievementToasts, ...newlyUnlocked]
          : state.achievementToasts,
    }));

    await persistSlot(updated.slotId);
    if (newlyUnlocked.length > 0) {
      await persistCompendium();
    }
  },

  applyOutcome: async (input) => {
    const { activeSlot, compendium } = getState();
    if (!activeSlot) return;

    const { slot: updated, newlyUnlocked } = applyAchievementUnlocks(
      applyWorldOutcome(activeSlot, input),
      compendium
    );
    let nextCompendium = compendium;
    if (newlyUnlocked.length > 0) {
      nextCompendium = {
        ...compendium,
        unlockedAchievements: Array.from(
          new Set([
            ...(compendium.unlockedAchievements ?? []),
            ...newlyUnlocked.map((a) => a.id),
          ])
        ),
      };
    }
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
      compendium: nextCompendium,
      achievementToasts:
        newlyUnlocked.length > 0
          ? [...state.achievementToasts, ...newlyUnlocked]
          : state.achievementToasts,
    }));
    await persistSlot(updated.slotId);
    if (newlyUnlocked.length > 0) {
      await persistCompendium();
    }
  },

  allocateStat: async (statKey) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = allocateStatPoint(activeSlot, statKey);
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));
    await persistSlot(updated.slotId);
  },

  selectTitle: async (title) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = setActiveTitle(activeSlot, title);
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));
    await persistSlot(updated.slotId);
  },

  equipItem: async (itemId) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = equipInventoryItem(activeSlot, itemId);
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));
    await persistSlot(updated.slotId);
  },

  unequipItemSlot: async (equipSlot) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = unequipSlot(activeSlot, equipSlot);
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));
    await persistSlot(updated.slotId);
  },

  useItem: async (itemId) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = useInventoryItem(activeSlot, itemId);
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));
    await persistSlot(updated.slotId);
  },

  dropItem: async (itemId) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = dropInventoryItem(activeSlot, itemId);
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));
    await persistSlot(updated.slotId);
  },

  sellItem: async (itemId, quantity = 1) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = sellInventoryItem(activeSlot, itemId, quantity);
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));
    await persistSlot(updated.slotId);
  },

  upgradeSkill: async (skillId) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = upgradeSkillPoint(activeSlot, skillId);
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));
    await persistSlot(updated.slotId);
  },

  changeZone: async (locationId, zoneName) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated: SaveSlotData = {
      ...activeSlot,
      updatedAt: new Date().toISOString(),
      worldState: {
        ...activeSlot.worldState,
        currentLocationId: locationId,
      },
      chronicles: [
        {
          id: `chronicle-${activeSlot.slotId}-zone-${Date.now()}`,
          day: activeSlot.worldState.day,
          hour: activeSlot.worldState.hour,
          locationId,
          category: 'travel' as const,
          text: `Entered ${zoneName}.`,
        },
        ...activeSlot.chronicles,
      ].slice(0, 100),
    };
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));
    await persistSlot(updated.slotId);
  },

  recordCombatVictory: async (payload) => {
    const { activeSlot, compendium } = getState();
    if (!activeSlot) return;
    let nextSlot = applyCombatVictory(activeSlot, payload);
    if (payload.archetypeId === 'sanctum_overlord') {
      nextSlot = {
        ...nextSlot,
        character: { ...nextSlot.character, abyssConquered: true },
      };
    }
    const { slot: updated, newlyUnlocked } = applyAchievementUnlocks(
      nextSlot,
      compendium
    );

    let nextCompendium = compendium;
    if (payload.archetypeId || newlyUnlocked.length > 0) {
      const prevMap = compendium.discoveredMonsters ?? {};
      const existing = payload.archetypeId ? prevMap[payload.archetypeId] : undefined;
      nextCompendium = {
        ...compendium,
        ...(payload.archetypeId
          ? {
              discoveredMonsters: {
                ...prevMap,
                [payload.archetypeId]: {
                  archetypeId: payload.archetypeId,
                  kills: (existing?.kills ?? 0) + 1,
                  firstDiscoveredAt:
                    existing?.firstDiscoveredAt ?? new Date().toISOString(),
                },
              },
            }
          : {}),
        ...(newlyUnlocked.length > 0
          ? {
              unlockedAchievements: Array.from(
                new Set([
                  ...(compendium.unlockedAchievements ?? []),
                  ...newlyUnlocked.map((a) => a.id),
                ])
              ),
            }
          : {}),
      };
    }

    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
      compendium: nextCompendium,
      achievementToasts:
        newlyUnlocked.length > 0
          ? [...state.achievementToasts, ...newlyUnlocked]
          : state.achievementToasts,
    }));

    await persistSlot(updated.slotId);
    if (payload.archetypeId || newlyUnlocked.length > 0) {
      await persistCompendium();
    }
  },

  recordPlayerDefeat: async () => {
    const { activeSlot, compendium } = getState();
    if (!activeSlot) return;

    if (activeSlot.ironman) {
      const fallenEntry = {
        id: `chronicle-${activeSlot.slotId}-fallen-${Date.now()}`,
        day: activeSlot.worldState.day,
        hour: activeSlot.worldState.hour,
        locationId: activeSlot.worldState.currentLocationId,
        category: 'milestone' as const,
        text: `${activeSlot.character.name} fell in Ironman mode on Day ${activeSlot.worldState.day}. Their ledger is permanently sealed.`,
      };
      const sealedSlot: SaveSlotData = {
        ...activeSlot,
        isFallen: true,
        updatedAt: new Date().toISOString(),
        character: {
          ...activeSlot.character,
          vitals: { ...activeSlot.character.vitals, hp: 0 },
        },
        chronicles: [fallenEntry, ...activeSlot.chronicles].slice(0, 100),
      };
      const hofEntry = buildHallOfFameEntry(sealedSlot, 'fallen');
      const nextCompendium: CompendiumData = {
        ...compendium,
        hallOfFame: [hofEntry, ...(compendium.hallOfFame ?? [])],
      };
      setState((state) => ({
        activeSlot: null,
        activeSlotId: null,
        slots: { ...state.slots, [sealedSlot.slotId]: sealedSlot },
        compendium: nextCompendium,
      }));
      await persistSlot(sealedSlot.slotId);
      await persistCompendium();
      return;
    }

    const updated = applyPlayerDefeat(activeSlot);
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));
    await persistSlot(updated.slotId);
  },

  recordSpireFloor: async (floor) => {
    const { activeSlot, compendium } = getState();
    if (!activeSlot || floor < 1) return;

    const prevBest = activeSlot.spireHighestFloor ?? 0;
    const nextBest = Math.max(prevBest, floor);
    const nextCheckpoint = Math.max(
      activeSlot.spireCheckpoint ?? 0,
      Math.floor(nextBest / 10) * 10
    );

    const candidateSlot: SaveSlotData = {
      ...activeSlot,
      spireHighestFloor: nextBest,
      spireCheckpoint: nextCheckpoint,
    };

    const { slot: updated, newlyUnlocked } = applyAchievementUnlocks(
      candidateSlot,
      compendium
    );

    const prevRecords = [...(compendium.spireRecords ?? [])];
    const charKey = `${activeSlot.character.characterId ?? activeSlot.character.name}-g${activeSlot.character.generation ?? 1}`;
    const existingIdx = prevRecords.findIndex((r) => r.id === charKey);
    const newRec: SpireRecord = {
      id: charKey,
      characterName: activeSlot.character.name,
      generation: activeSlot.character.generation ?? 1,
      race: activeSlot.character.race,
      floor: nextBest,
      dayReached: activeSlot.worldState.day,
      timestamp: new Date().toISOString(),
    };
    if (existingIdx >= 0) {
      if (nextBest > prevRecords[existingIdx].floor) {
        prevRecords[existingIdx] = newRec;
      }
    } else {
      prevRecords.push(newRec);
    }
    prevRecords.sort((a, b) => b.floor - a.floor || a.dayReached - b.dayReached);
    const topRecords = prevRecords.slice(0, 10);

    const nextCompendium: CompendiumData = {
      ...compendium,
      spireBestFloor: Math.max(compendium.spireBestFloor ?? 0, nextBest),
      spireRecords: topRecords,
      ...(newlyUnlocked.length > 0
        ? {
            unlockedAchievements: Array.from(
              new Set([
                ...(compendium.unlockedAchievements ?? []),
                ...newlyUnlocked.map((a) => a.id),
              ])
            ),
          }
        : {}),
    };

    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
      compendium: nextCompendium,
      achievementToasts:
        newlyUnlocked.length > 0
          ? [...state.achievementToasts, ...newlyUnlocked]
          : state.achievementToasts,
    }));

    await persistSlot(updated.slotId);
    await persistCompendium();
  },

  plantSeed: async (plotIndex, seedId) => {
    await getState().updateSlot((s) => plantSeedInGarden(s, plotIndex, seedId));
  },

  waterPlot: async (plotIndex) => {
    await getState().updateSlot((s) => waterGardenPlot(s, plotIndex));
  },

  harvestPlot: async (plotIndex) => {
    let summary = '';
    await getState().updateSlot((s) => {
      const res = harvestGardenPlot(s, plotIndex);
      summary = res.summary;
      return res.slot;
    });
    return summary;
  },

  retireActiveCharacter: async (dynastyName) => {
    const { activeSlot, compendium } = getState();
    if (!activeSlot || activeSlot.character.level < 15) return;

    const retireEntry = {
      id: `chronicle-${activeSlot.slotId}-retire-${Date.now()}`,
      day: activeSlot.worldState.day,
      hour: activeSlot.worldState.hour,
      locationId: activeSlot.worldState.currentLocationId,
      category: 'milestone' as const,
      text: `${activeSlot.character.name} retired from the road on Day ${activeSlot.worldState.day} and was enshrined in the Vault of Legends.`,
    };
    const retiredSlot: SaveSlotData = {
      ...activeSlot,
      isRetired: true,
      updatedAt: new Date().toISOString(),
      chronicles: [retireEntry, ...activeSlot.chronicles].slice(0, 100),
    };
    const hofEntry = buildHallOfFameEntry(retiredSlot, 'retired', dynastyName);
    const nextClaims: Record<string, HeirloomClaim> = {};
    for (const [k, claim] of Object.entries(compendium.heirloomClaims ?? {})) {
      if (claim.slotId === activeSlot.slotId) continue;
      if (
        activeSlot.character.characterId &&
        claim.claimedByCharacterId === activeSlot.character.characterId
      ) {
        continue;
      }
      nextClaims[k] = claim;
    }
    const nextCompendium: CompendiumData = {
      ...compendium,
      hallOfFame: [hofEntry, ...(compendium.hallOfFame ?? [])],
      heirloomClaims: nextClaims,
    };
    setState((state) => ({
      activeSlot: null,
      activeSlotId: null,
      slots: { ...state.slots, [activeSlot.slotId]: null },
      compendium: nextCompendium,
    }));
    await persistSlot(activeSlot.slotId);
    await persistCompendium();
  },

  applyTradeTransfer: async (outgoing, incoming) => {
    const { activeSlot } = getState();
    if (!activeSlot) return false;

    const equippedIds = new Set(
      Object.values(activeSlot.inventory.equipped).filter(
        (id): id is string => Boolean(id)
      )
    );

    if (activeSlot.inventory.gold < outgoing.gold) {
      return false;
    }

    const nextItems = activeSlot.inventory.items.map((item) => ({ ...item }));

    // Validate & deduct outgoing items
    for (const outEntry of outgoing.items) {
      if (outEntry.quantity <= 0) continue;
      const idx = nextItems.findIndex(
        (it) =>
          (it.id === outEntry.itemId || it.templateId === outEntry.templateId) &&
          !equippedIds.has(it.id) &&
          !it.heirloomFrom &&
          it.quantity >= outEntry.quantity
      );
      if (idx === -1) {
        return false;
      }
      nextItems[idx].quantity -= outEntry.quantity;
    }

    const remainingItems = nextItems.filter((it) => it.quantity > 0);

    // Add incoming items
    for (const inEntry of incoming.items) {
      if (inEntry.quantity <= 0) continue;
      const canStack = !inEntry.equipSlot && !inEntry.enchantment;
      const existingIdx = canStack
        ? remainingItems.findIndex(
            (it) =>
              it.templateId === inEntry.templateId &&
              !it.enchantment &&
              !it.heirloomFrom
          )
        : -1;

      if (existingIdx !== -1) {
        remainingItems[existingIdx] = {
          ...remainingItems[existingIdx],
          quantity: remainingItems[existingIdx].quantity + inEntry.quantity,
        };
      } else {
        const tpl = ITEM_TEMPLATES[inEntry.templateId];
        remainingItems.push({
          ...(tpl ?? {}),
          id: `trade-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          templateId: inEntry.templateId,
          name: inEntry.name,
          category: inEntry.category,
          quantity: inEntry.quantity,
          weight: inEntry.weight,
          equipSlot: inEntry.equipSlot,
          enchantment: inEntry.enchantment ?? undefined,
          description: inEntry.description,
        });
      }
    }

    const remainingTemplates = new Set(remainingItems.map((i) => i.templateId));
    const prunedHotbar = (activeSlot.character.hotbar ?? [null, null, null, null]).map(
      (tplId) => (tplId && remainingTemplates.has(tplId) ? tplId : null)
    );

    const updated: SaveSlotData = {
      ...activeSlot,
      updatedAt: new Date().toISOString(),
      character: {
        ...activeSlot.character,
        hotbar: prunedHotbar,
      },
      inventory: {
        ...activeSlot.inventory,
        gold: Math.max(0, activeSlot.inventory.gold - outgoing.gold + incoming.gold),
        items: remainingItems,
      },
    };

    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
    }));

    await getState().saveActiveSlot();
    return true;
  },

  updateSlot: async (updater) => {
    const { activeSlot, compendium } = getState();
    if (!activeSlot) return;
    const { slot: updated, newlyUnlocked } = applyAchievementUnlocks(
      updater(activeSlot),
      compendium
    );
    let nextCompendium = compendium;
    if (newlyUnlocked.length > 0) {
      nextCompendium = {
        ...compendium,
        unlockedAchievements: Array.from(
          new Set([
            ...(compendium.unlockedAchievements ?? []),
            ...newlyUnlocked.map((a) => a.id),
          ])
        ),
      };
    }
    setState((state) => ({
      activeSlot: updated,
      slots: withUpdatedSlot(state, updated),
      compendium: nextCompendium,
      achievementToasts:
        newlyUnlocked.length > 0
          ? [...state.achievementToasts, ...newlyUnlocked]
          : state.achievementToasts,
    }));
    await persistSlot(updated.slotId);
    if (newlyUnlocked.length > 0) {
      await persistCompendium();
    }
  },
};
});

export { SLOT_IDS };
