import { get, ref, set } from 'firebase/database';
import { resolveSkillAndItemHotbars } from '../engine/worldActions';
import type { SaveSlotData } from '../types/saveSlot';
import { firebaseDb, isFirebaseConfigured } from './firebaseClient';

export type OnlineSaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/**
 * Recursively removes `undefined` properties from objects and converts
 * `undefined` array elements to `null` so Firebase RTDB never rejects payloads.
 */
export function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined) {
    return null as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) =>
      item === undefined ? null : stripUndefinedDeep(item)
    ) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

/**
 * Re-hydrates optional/empty arrays and maps that Firebase RTDB omits on storage.
 */
export function hydrateOnlineSave(raw: SaveSlotData): SaveSlotData {
  const character = raw.character ?? ({} as SaveSlotData['character']);
  const { itemHotbar, skillHotbar } = resolveSkillAndItemHotbars(character);

  return {
    ...raw,
    character: {
      ...character,
      skills: character.skills ?? {},
      titles: Array.isArray(character.titles) ? character.titles : [],
      activeBuffs: Array.isArray(character.activeBuffs)
        ? character.activeBuffs
        : [],
      reputation: {
        ...(character.reputation ?? {
          renown: 0,
          infamy: 0,
          factions: {},
        }),
        factions: character.reputation?.factions ?? {},
      },
      hotbar: itemHotbar,
      skillHotbar,
    },
    inventory: {
      ...(raw.inventory ?? {
        gold: 0,
        items: [],
        maxWeight: 50,
        equipped: {
          mainHand: null,
          offHand: null,
          head: null,
          body: null,
          hands: null,
          legs: null,
          feet: null,
          accessory: null,
        },
      }),
      items: Array.isArray(raw.inventory?.items) ? raw.inventory.items : [],
      equipped: raw.inventory?.equipped ?? {
        mainHand: null,
        offHand: null,
        head: null,
        body: null,
        hands: null,
        legs: null,
        feet: null,
        accessory: null,
      },
    },
    worldState: {
      ...(raw.worldState ?? {
        day: 1,
        hour: 8,
        weather: 'clear',
        currentLocationId: 'ashford_outskirts',
        activeEvent: null,
        cityMarkets: {},
      }),
      cityMarkets: raw.worldState?.cityMarkets ?? {},
    },
    property: raw.property
      ? {
          ...raw.property,
          chestItems: Array.isArray(raw.property.chestItems)
            ? raw.property.chestItems
            : [],
          stallListings: Array.isArray(raw.property.stallListings)
            ? raw.property.stallListings
            : [],
        }
      : undefined,
    companions: Array.isArray(raw.companions) ? raw.companions : [],
    bounties: Array.isArray(raw.bounties) ? raw.bounties : [],
    chronicles: Array.isArray(raw.chronicles) ? raw.chronicles : [],
  };
}

export async function loadOnlineCharacterSave(
  serverId: string,
  uid: string
): Promise<SaveSlotData | null> {
  if (!isFirebaseConfigured || !firebaseDb) return null;
  const saveSnap = await get(ref(firebaseDb, `servers/${serverId}/saves/${uid}`));
  if (!saveSnap.exists()) return null;

  const raw = saveSnap.val() as SaveSlotData | null;
  if (!raw?.character?.name || !raw?.worldState) return null;
  if (raw.character.name.trim() === 'Traveler') return null;
  return hydrateOnlineSave(raw);
}

export async function saveOnlineCharacterSave(
  serverId: string,
  uid: string,
  saveData: SaveSlotData
): Promise<void> {
  if (!isFirebaseConfigured || !firebaseDb) return;
  const sanitized = stripUndefinedDeep({
    ...saveData,
    updatedAt: new Date().toISOString(),
  });
  await set(ref(firebaseDb, `servers/${serverId}/saves/${uid}`), sanitized);
}

export function createOnlineAutoSaver(
  serverId: string,
  uid: string,
  onStatusChange: (status: OnlineSaveStatus) => void
) {
  let latestSnapshot: SaveSlotData | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let lastFlushAt = Date.now();
  let inFlight: Promise<void> | null = null;
  let disposed = false;

  const executeWrite = async (snapshot: SaveSlotData) => {
    if (!isFirebaseConfigured || !firebaseDb) return;
    onStatusChange('saving');
    try {
      await saveOnlineCharacterSave(serverId, uid, snapshot);
      lastFlushAt = Date.now();
      if (!disposed) {
        onStatusChange('saved');
      }
    } catch (err) {
      console.warn('[OnlineSave] Failed to sync save to Firebase RTDB:', err);
      if (!disposed) {
        onStatusChange('error');
      }
    }
  };

  const flushNow = async (overrideSnapshot?: SaveSlotData) => {
    if (overrideSnapshot) {
      latestSnapshot = overrideSnapshot;
    }
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    if (!latestSnapshot) return;
    const snap = latestSnapshot;
    const run = (inFlight ?? Promise.resolve()).then(() => executeWrite(snap));
    inFlight = run.catch(() => undefined);
    await run;
  };

  const scheduleSave = (snapshot: SaveSlotData) => {
    if (disposed) return;
    latestSnapshot = snapshot;
    onStatusChange('saving');

    const now = Date.now();
    // Throttle max wait: if > 8s since last flush, flush immediately
    if (now - lastFlushAt >= 8000) {
      void flushNow();
      return;
    }

    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      void flushNow();
    }, 2500);
  };

  const dispose = () => {
    disposed = true;
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  };

  return { scheduleSave, flushNow, dispose };
}
