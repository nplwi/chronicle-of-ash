import { del, get, set } from 'idb-keyval';
import { create } from 'zustand';
import type { ItemTemplate } from '../core/data/items';
import type { LocationAction } from '../core/data/locations';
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
import { createInitialSaveSlot } from '../core/factories/createSaveSlot';
import type {
  CharacterGender,
  CompendiumData,
  EquipmentSlot,
  HallOfFameEntry,
  RaceId,
  SaveSlotData,
  SlotId,
  StatKey,
} from '../core/types/saveSlot';

const SLOT_IDS: SlotId[] = [1, 2, 3];
const COMPENDIUM_KEY = 'chronicle-of-ash:compendium';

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
  compendium: CompendiumData;

  initialize: () => Promise<void>;
  createSlot: (
    slotId: SlotId,
    characterName: string,
    ironman?: boolean,
    gender?: CharacterGender
  ) => Promise<void>;
  loadSlot: (slotId: SlotId) => Promise<void>;
  saveActiveSlot: () => Promise<void>;
  saveAndReturnToSlots: () => Promise<void>;
  deleteSlot: (slotId: SlotId) => Promise<void>;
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
  retireActiveCharacter: () => Promise<void>;
  updateSlot: (updater: (slot: SaveSlotData) => SaveSlotData) => Promise<void>;
}

function buildHallOfFameEntry(
  slot: SaveSlotData,
  status: 'retired' | 'fallen'
): HallOfFameEntry {
  const itemById = new Map(slot.inventory.items.map((i) => [i.id, i]));
  const equippedSummary: Partial<Record<EquipmentSlot, string | null>> = {};
  for (const [k, itemId] of Object.entries(slot.inventory.equipped)) {
    equippedSummary[k as EquipmentSlot] = itemId
      ? (itemById.get(itemId)?.name ?? null)
      : null;
  }
  return {
    id: `hof-${slot.slotId}-${Date.now()}`,
    name: slot.character.name,
    race: slot.character.race,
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
  };
}

export const useSlotManager = create<SlotManagerState>((setState, getState) => ({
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
  compendium: DEFAULT_COMPENDIUM,

  initialize: async () => {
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
        await set(COMPENDIUM_KEY, compendium);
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

  createSlot: async (slotId, characterName, ironman = false, gender = 'male') => {
    setState({ isLoading: true, error: null });
    try {
      const newSlot = createInitialSaveSlot(slotId, characterName, ironman, gender);
      await set(slotStorageKey(slotId), newSlot);

      const currentCompendium = getState().compendium;
      const existingHuman = currentCompendium.discoveredRaces.human;
      const nextCompendium: CompendiumData =
        existingHuman && existingHuman.firstSlotId !== null
          ? currentCompendium
          : {
              ...currentCompendium,
              discoveredRaces: {
                ...currentCompendium.discoveredRaces,
                human: {
                  raceId: 'human',
                  discoveredAt:
                    existingHuman?.discoveredAt ?? new Date().toISOString(),
                  firstSlotId: existingHuman?.firstSlotId ?? slotId,
                },
              },
            };

      if (nextCompendium !== currentCompendium) {
        await set(COMPENDIUM_KEY, nextCompendium);
      }

      setState((state) => ({
        isLoading: false,
        slots: {
          ...state.slots,
          [slotId]: newSlot,
        },
        activeSlotId: slotId,
        activeSlot: newSlot,
        compendium: nextCompendium,
      }));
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
      }));
    } catch (err) {
      setState({
        isLoading: false,
        error:
          err instanceof Error ? err.message : 'Failed to load world ledger.',
      });
    }
  },

  saveActiveSlot: async () => {
    const { activeSlot } = getState();
    if (!activeSlot) return;

    const updated: SaveSlotData = {
      ...activeSlot,
      updatedAt: new Date().toISOString(),
    };

    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: {
        ...state.slots,
        [updated.slotId]: updated,
      },
    }));
  },

  saveAndReturnToSlots: async () => {
    setState({ isLoading: true, error: null });
    try {
      await getState().saveActiveSlot();
      setState({
        isLoading: false,
        activeSlotId: null,
        activeSlot: null,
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
      await del(slotStorageKey(slotId));
      setState((state) => ({
        isLoading: false,
        slots: {
          ...state.slots,
          [slotId]: null,
        },
        activeSlotId:
          state.activeSlotId === slotId ? null : state.activeSlotId,
        activeSlot: state.activeSlotId === slotId ? null : state.activeSlot,
      }));
    } catch (err) {
      setState({
        isLoading: false,
        error:
          err instanceof Error ? err.message : 'Failed to burn world ledger.',
      });
    }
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
          hotbar: itemHotbar,
          skillHotbar,
          activeBuffs: parsed.character.activeBuffs ?? [],
        },
      };
      await set(slotStorageKey(slotId), normalized);
      await getState().discoverRace(normalized.character.race, slotId);
      setState((state) => ({
        isLoading: false,
        slots: {
          ...state.slots,
          [slotId]: normalized,
        },
      }));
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

    await set(COMPENDIUM_KEY, nextCompendium);
    setState({ compendium: nextCompendium });
  },

  performAction: async (action) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;

    const updated = applyLocationAction(activeSlot, action);
    await set(slotStorageKey(updated.slotId), updated);

    setState((state) => ({
      activeSlot: updated,
      slots: {
        ...state.slots,
        [updated.slotId]: updated,
      },
    }));
  },

  applyOutcome: async (input) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;

    const updated = applyWorldOutcome(activeSlot, input);
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
  },

  allocateStat: async (statKey) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = allocateStatPoint(activeSlot, statKey);
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
  },

  selectTitle: async (title) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = setActiveTitle(activeSlot, title);
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
  },

  equipItem: async (itemId) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = equipInventoryItem(activeSlot, itemId);
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
  },

  unequipItemSlot: async (equipSlot) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = unequipSlot(activeSlot, equipSlot);
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
  },

  useItem: async (itemId) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = useInventoryItem(activeSlot, itemId);
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
  },

  dropItem: async (itemId) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = dropInventoryItem(activeSlot, itemId);
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
  },

  sellItem: async (itemId, quantity = 1) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = sellInventoryItem(activeSlot, itemId, quantity);
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
  },

  upgradeSkill: async (skillId) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = upgradeSkillPoint(activeSlot, skillId);
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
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
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
  },

  recordCombatVictory: async (payload) => {
    const { activeSlot, compendium } = getState();
    if (!activeSlot) return;
    const updated = applyCombatVictory(activeSlot, payload);
    await set(slotStorageKey(updated.slotId), updated);

    let nextCompendium = compendium;
    if (payload.archetypeId) {
      const prevMap = compendium.discoveredMonsters ?? {};
      const existing = prevMap[payload.archetypeId];
      nextCompendium = {
        ...compendium,
        discoveredMonsters: {
          ...prevMap,
          [payload.archetypeId]: {
            archetypeId: payload.archetypeId,
            kills: (existing?.kills ?? 0) + 1,
            firstDiscoveredAt:
              existing?.firstDiscoveredAt ?? new Date().toISOString(),
          },
        },
      };
      await set(COMPENDIUM_KEY, nextCompendium);
    }

    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
      compendium: nextCompendium,
    }));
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
      await Promise.all([
        set(slotStorageKey(sealedSlot.slotId), sealedSlot),
        set(COMPENDIUM_KEY, nextCompendium),
      ]);
      setState((state) => ({
        activeSlot: null,
        activeSlotId: null,
        slots: { ...state.slots, [sealedSlot.slotId]: sealedSlot },
        compendium: nextCompendium,
      }));
      return;
    }

    const updated = applyPlayerDefeat(activeSlot);
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
  },

  retireActiveCharacter: async () => {
    const { activeSlot, compendium } = getState();
    if (!activeSlot || activeSlot.character.level < 15) return;

    const retireEntry = {
      id: `chronicle-${activeSlot.slotId}-retire-${Date.now()}`,
      day: activeSlot.worldState.day,
      hour: activeSlot.worldState.hour,
      locationId: activeSlot.worldState.currentLocationId,
      category: 'milestone' as const,
      text: `${activeSlot.character.name} retired from the road on Day ${activeSlot.worldState.day} and was enshrined in the Hall of Fame.`,
    };
    const retiredSlot: SaveSlotData = {
      ...activeSlot,
      isRetired: true,
      updatedAt: new Date().toISOString(),
      chronicles: [retireEntry, ...activeSlot.chronicles].slice(0, 100),
    };
    const hofEntry = buildHallOfFameEntry(retiredSlot, 'retired');
    const nextCompendium: CompendiumData = {
      ...compendium,
      hallOfFame: [hofEntry, ...(compendium.hallOfFame ?? [])],
    };
    await Promise.all([
      set(slotStorageKey(retiredSlot.slotId), retiredSlot),
      set(COMPENDIUM_KEY, nextCompendium),
    ]);
    setState((state) => ({
      activeSlot: null,
      activeSlotId: null,
      slots: { ...state.slots, [retiredSlot.slotId]: retiredSlot },
      compendium: nextCompendium,
    }));
  },

  updateSlot: async (updater) => {
    const { activeSlot } = getState();
    if (!activeSlot) return;
    const updated = updater(activeSlot);
    await set(slotStorageKey(updated.slotId), updated);
    setState((state) => ({
      activeSlot: updated,
      slots: { ...state.slots, [updated.slotId]: updated },
    }));
  },
}));

export { SLOT_IDS };
