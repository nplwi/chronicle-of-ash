import { create } from 'zustand';
import { get, ref, remove, set, update } from 'firebase/database';
import {
  ensureAnonymousAuth,
  firebaseDb,
  formatFirebaseError,
  isFirebaseConfigured,
  isPermissionDeniedError,
  subscribeRtdbConnection,
} from '../core/firebase/firebaseClient';
import {
  loadOnlineCharacterSave,
  saveOnlineCharacterSave,
} from '../core/firebase/onlineSave';
import { createInitialSaveSlot } from '../core/factories/createSaveSlot';
import type { CharacterGender, RaceId, SaveSlotData } from '../core/types/saveSlot';
import {
  generateServerId,
  hashServerPassword,
  type OnlinePlayerPresence,
  type ServerMeta,
  type ServerMode,
  type ServerRecord,
  type ServerWorldState,
} from '../core/types/server';
import { useSlotManager } from './useSlotManager';

function getOnlineCharStorageKey(serverId: string, uid: string): string {
  return `coa_online_char_${serverId}_${uid}`;
}

export function getSavedOnlineCharacter(
  serverId: string,
  uid: string
): SaveSlotData | null {
  try {
    const raw = localStorage.getItem(getOnlineCharStorageKey(serverId, uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveSlotData;
    if (!parsed?.character?.name || !parsed?.worldState) return null;
    if (parsed.character.name.trim() === 'Traveler') return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveOnlineCharacterLocally(
  serverId: string,
  uid: string,
  slot: SaveSlotData
): void {
  try {
    localStorage.setItem(
      getOnlineCharStorageKey(serverId, uid),
      JSON.stringify(slot)
    );
  } catch {
    // ignore quota errors
  }
}

function buildPresenceFromSlot(
  uid: string,
  slot: SaveSlotData,
  existing?: OnlinePlayerPresence
): OnlinePlayerPresence {
  const appearanceTint: { capeColor?: string; hairColor?: string } = {};
  if (slot.character.capeColor) {
    appearanceTint.capeColor = slot.character.capeColor;
  }
  if (slot.character.hairColor) {
    appearanceTint.hairColor = slot.character.hairColor;
  }
  return {
    uid,
    characterName: slot.character.name,
    race: slot.character.race,
    gender: slot.character.gender ?? 'male',
    appearanceTint,
    level: slot.character.level,
    zone: slot.worldState.currentLocationId,
    x: existing?.x ?? 18 * 32,
    y: existing?.y ?? 14 * 32,
    facing: 'down',
    state: 'idle',
    online: true,
    lastSeen: Date.now(),
  };
}

export const MAX_OWNED_SERVERS = 3;

export interface CreateServerInput {
  name: string;
  password: string;
  maxPlayers: number;
  mode: ServerMode;
  hostName?: string;
}

export interface JoinServerInput {
  serverId: string;
  password: string;
  playerName?: string;
}

export type FirebaseConnectionStatus =
  | 'missing_env'
  | 'connecting'
  | 'connected'
  | 'offline'
  | 'permission_denied';

export interface OnlineCharacterCreateInput {
  name: string;
  gender: CharacterGender;
  race: RaceId;
  capeColor?: string;
  hairColor?: string;
}

interface ServerManagerState {
  currentUid: string | null;
  connectionStatus: FirebaseConnectionStatus;
  ownedServers: ServerRecord[];
  joinedServers: ServerRecord[];
  activeServer: ServerRecord | null;
  pendingCreationServer: ServerRecord | null;
  isInitializing: boolean;
  isBusy: boolean;
  error: string | null;
  toast: string | null;

  clearError: () => void;
  clearToast: () => void;
  initOnlineSession: () => Promise<void>;
  refreshServers: () => Promise<void>;
  createServer: (input: CreateServerInput) => Promise<ServerRecord | null>;
  joinServer: (input: JoinServerInput) => Promise<ServerRecord | null>;
  enterServer: (serverId: string, playerName?: string) => Promise<ServerRecord | null>;
  completeOnlineCharacterCreation: (
    serverId: string,
    input: OnlineCharacterCreateInput
  ) => Promise<ServerRecord | null>;
  cancelOnlineCharacterCreation: () => void;
  restoreActiveServer: (serverId: string) => Promise<void>;
  leaveActiveServer: () => Promise<void>;
  deleteServer: (serverId: string) => Promise<boolean>;
  updateServerPassword: (serverId: string, newPassword: string) => Promise<boolean>;
}

async function fetchServerRecord(serverId: string): Promise<ServerRecord | null> {
  if (!firebaseDb) return null;
  const metaSnap = await get(ref(firebaseDb, `servers/${serverId}/meta`));
  if (!metaSnap.exists()) return null;

  const meta = metaSnap.val() as ServerMeta | null;
  if (!meta) return null;

  const [worldSnap, playersSnap] = await Promise.all([
    get(ref(firebaseDb, `servers/${serverId}/worldState`)),
    get(ref(firebaseDb, `servers/${serverId}/players`)),
  ]);

  const worldState = worldSnap.exists()
    ? (worldSnap.val() as ServerWorldState)
    : undefined;
  const players = playersSnap.exists()
    ? (playersSnap.val() as Record<string, OnlinePlayerPresence>)
    : null;
  const playerCount = players ? Object.keys(players).length : 0;

  return {
    meta,
    worldState,
    playerCount,
  };
}

let unsubRtdbConn: (() => void) | null = null;

export const useServerManager = create<ServerManagerState>((setState, getState) => ({
  currentUid: null,
  connectionStatus: isFirebaseConfigured ? 'connecting' : 'missing_env',
  ownedServers: [],
  joinedServers: [],
  activeServer: null,
  pendingCreationServer: null,
  isInitializing: false,
  isBusy: false,
  error: null,
  toast: null,

  clearError: () => setState({ error: null }),
  clearToast: () => setState({ toast: null }),

  initOnlineSession: async () => {
    if (!isFirebaseConfigured || !firebaseDb) {
      setState({
        isInitializing: false,
        currentUid: null,
        connectionStatus: 'missing_env',
      });
      return;
    }

    if (!unsubRtdbConn) {
      unsubRtdbConn = subscribeRtdbConnection((connected) => {
        setState((s) => ({
          connectionStatus:
            s.connectionStatus === 'permission_denied'
              ? 'permission_denied'
              : connected
                ? 'connected'
                : 'offline',
        }));
      });
    }

    setState({ isInitializing: true, error: null, connectionStatus: 'connecting' });
    try {
      const user = await ensureAnonymousAuth();
      if (!user) {
        setState({
          isInitializing: false,
          connectionStatus: 'offline',
          error: 'Failed to establish anonymous Firebase session.',
        });
        return;
      }

      setState({ currentUid: user.uid });
      await getState().refreshServers();
      setState((s) => ({
        isInitializing: false,
        connectionStatus:
          s.connectionStatus === 'permission_denied'
            ? 'permission_denied'
            : 'connected',
      }));
    } catch (err) {
      setState({
        isInitializing: false,
        connectionStatus: isPermissionDeniedError(err)
          ? 'permission_denied'
          : 'offline',
        error: formatFirebaseError(err),
      });
    }
  },

  refreshServers: async () => {
    const uid = getState().currentUid;
    if (!isFirebaseConfigured || !firebaseDb || !uid) return;

    try {
      const [ownedSnap, joinedSnap] = await Promise.all([
        get(ref(firebaseDb, `users/${uid}/ownedServers`)),
        get(ref(firebaseDb, `users/${uid}/joinedServers`)),
      ]);

      const ownedIds = ownedSnap.exists()
        ? Object.keys(ownedSnap.val() as Record<string, boolean>)
        : [];
      const joinedIds = joinedSnap.exists()
        ? Object.keys(joinedSnap.val() as Record<string, boolean>)
        : [];

      const ownedRecords = (
        await Promise.all(ownedIds.map((id) => fetchServerRecord(id)))
      ).filter((r): r is ServerRecord => r !== null);

      const ownedSet = new Set(ownedIds);
      const uniqueJoinedIds = joinedIds.filter((id) => !ownedSet.has(id));
      const joinedRecords = (
        await Promise.all(uniqueJoinedIds.map((id) => fetchServerRecord(id)))
      ).filter((r): r is ServerRecord => r !== null);

      ownedRecords.sort((a, b) => b.meta.updatedAt - a.meta.updatedAt);
      joinedRecords.sort((a, b) => b.meta.updatedAt - a.meta.updatedAt);

      setState({
        ownedServers: ownedRecords,
        joinedServers: joinedRecords,
      });
    } catch (err) {
      setState((s) => ({
        connectionStatus: isPermissionDeniedError(err)
          ? 'permission_denied'
          : s.connectionStatus,
        error: formatFirebaseError(err),
      }));
    }
  },

  createServer: async ({ name, password, maxPlayers, mode, hostName }) => {
    if (!isFirebaseConfigured || !firebaseDb) {
      setState({ error: 'Firebase is not configured.' });
      return null;
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      setState({ error: 'Please enter a server name.' });
      return null;
    }

    setState({ isBusy: true, error: null, toast: null });
    try {
      let uid = getState().currentUid;
      if (!uid) {
        const user = await ensureAnonymousAuth();
        if (!user) {
          setState({ isBusy: false, error: 'Anonymous sign-in failed.' });
          return null;
        }
        uid = user.uid;
        setState({ currentUid: uid });
      }

      // Enforce strict max 3 owned servers per user
      const ownedSnap = await get(ref(firebaseDb, `users/${uid}/ownedServers`));
      const existingOwnedIds = ownedSnap.exists()
        ? Object.keys(ownedSnap.val() as Record<string, boolean>)
        : [];

      if (existingOwnedIds.length >= MAX_OWNED_SERVERS) {
        setState({
          isBusy: false,
          error: `Server limit reached (${MAX_OWNED_SERVERS}/${MAX_OWNED_SERVERS}). Delete an existing server to create a new one.`,
        });
        return null;
      }

      // Generate unique serverId (retry on collision)
      let serverId = '';
      for (let attempt = 0; attempt < 6; attempt++) {
        const candidate = generateServerId();
        const existing = await get(ref(firebaseDb, `servers/${candidate}/meta`));
        if (!existing.exists()) {
          serverId = candidate;
          break;
        }
      }

      if (!serverId) {
        setState({
          isBusy: false,
          error: 'Could not allocate a unique Server ID. Please try again.',
        });
        return null;
      }

      const now = Date.now();
      const passwordHash = await hashServerPassword(password);
      const clampedMaxPlayers = Math.max(2, Math.min(8, Math.round(maxPlayers)));

      const meta: ServerMeta = {
        id: serverId,
        name: trimmedName,
        passwordHash,
        hasPassword: passwordHash.length > 0,
        hostUid: uid,
        hostName: hostName?.trim() || 'Warden',
        maxPlayers: clampedMaxPlayers,
        mode,
        createdAt: now,
        updatedAt: now,
      };

      const worldState: ServerWorldState = {
        day: 1,
        hour: 8,
        minute: 0,
        weather: 'clear',
        bloodMoon: false,
        activeWorldEvent: null,
        updatedAt: now,
      };

      await Promise.all([
        set(ref(firebaseDb, `servers/${serverId}/meta`), meta),
        set(ref(firebaseDb, `servers/${serverId}/worldState`), worldState),
        set(ref(firebaseDb, `users/${uid}/ownedServers/${serverId}`), true),
      ]);

      const created: ServerRecord = {
        meta,
        worldState,
        playerCount: 0,
      };

      await getState().refreshServers();
      setState({
        isBusy: false,
        toast: `Created server "${meta.name}" (${meta.id}).`,
      });
      return created;
    } catch (err) {
      setState((s) => ({
        isBusy: false,
        connectionStatus: isPermissionDeniedError(err)
          ? 'permission_denied'
          : s.connectionStatus,
        error: formatFirebaseError(err),
      }));
      return null;
    }
  },

  joinServer: async ({ serverId, password, playerName: _playerName }) => {
    if (!isFirebaseConfigured || !firebaseDb) {
      setState({ error: 'Firebase is not configured.' });
      return null;
    }

    const normalizedId = serverId.trim().toUpperCase();
    if (!normalizedId) {
      setState({ error: 'Please enter a Server ID.' });
      return null;
    }

    setState({ isBusy: true, error: null, toast: null });
    try {
      let uid = getState().currentUid;
      if (!uid) {
        const user = await ensureAnonymousAuth();
        if (!user) {
          setState({ isBusy: false, error: 'Anonymous sign-in failed.' });
          return null;
        }
        uid = user.uid;
        setState({ currentUid: uid });
      }

      const record = await fetchServerRecord(normalizedId);
      if (!record) {
        setState({ isBusy: false, error: 'Server ID not found.' });
        return null;
      }

      if (record.meta.hasPassword) {
        const candidateHash = await hashServerPassword(password);
        if (!candidateHash || candidateHash !== record.meta.passwordHash) {
          setState({ isBusy: false, error: 'Incorrect server password.' });
          return null;
        }
      }

      // Check player capacity (don't double-count if this uid is already registered)
      const playersSnap = await get(
        ref(firebaseDb, `servers/${normalizedId}/players`)
      );
      const playersMap = playersSnap.exists()
        ? (playersSnap.val() as Record<string, OnlinePlayerPresence>)
        : {};
      const alreadyInServer = Boolean(playersMap[uid]);
      const currentCount = Object.keys(playersMap).length;

      if (!alreadyInServer && currentCount >= record.meta.maxPlayers) {
        setState({
          isBusy: false,
          error: `Server is full (${currentCount}/${record.meta.maxPlayers} players).`,
        });
        return null;
      }

      await set(ref(firebaseDb, `users/${uid}/joinedServers/${normalizedId}`), true);

      const updatedRecord = (await fetchServerRecord(normalizedId)) ?? record;
      await getState().refreshServers();

      let onlineChar = await loadOnlineCharacterSave(normalizedId, uid);
      if (!onlineChar) {
        onlineChar = getSavedOnlineCharacter(normalizedId, uid);
        if (onlineChar) {
          await saveOnlineCharacterSave(normalizedId, uid, onlineChar);
        }
      }
      if (!onlineChar) {
        const remoteName = (
          playersMap[uid]?.characterName ||
          playersMap[uid]?.name ||
          ''
        ).trim();
        if (remoteName && remoteName !== 'Traveler') {
          const base = createInitialSaveSlot(
            1,
            remoteName,
            record.meta.mode === 'ironman',
            playersMap[uid]?.gender ?? 'male'
          );
          const race = (playersMap[uid]?.race as RaceId) || 'human';
          onlineChar = {
            ...base,
            character: {
              ...base.character,
              race,
              originRace: race,
              level: playersMap[uid]?.level || 1,
              capeColor: playersMap[uid]?.appearanceTint?.capeColor,
              hairColor: playersMap[uid]?.appearanceTint?.hairColor,
            },
          };
          saveOnlineCharacterLocally(normalizedId, uid, onlineChar);
          await saveOnlineCharacterSave(normalizedId, uid, onlineChar);
        }
      }

      if (!onlineChar) {
        setState({
          isBusy: false,
          pendingCreationServer: updatedRecord,
        });
        return null;
      }

      const presence = buildPresenceFromSlot(uid, onlineChar, playersMap[uid]);
      await set(
        ref(firebaseDb, `servers/${normalizedId}/players/${uid}`),
        presence
      );

      setState({
        isBusy: false,
        activeServer: updatedRecord,
        pendingCreationServer: null,
        toast: `Joined "${updatedRecord.meta.name}" as ${onlineChar.character.name}.`,
      });
      useSlotManager.getState().loadOnlineSlot(onlineChar, normalizedId, uid);
      return updatedRecord;
    } catch (err) {
      setState((s) => ({
        isBusy: false,
        connectionStatus: isPermissionDeniedError(err)
          ? 'permission_denied'
          : s.connectionStatus,
        error: formatFirebaseError(err),
      }));
      return null;
    }
  },

  enterServer: async (serverId, _playerName) => {
    if (!isFirebaseConfigured || !firebaseDb) {
      setState({ error: 'Firebase is not configured.' });
      return null;
    }

    const uid = getState().currentUid;
    if (!uid) {
      setState({ error: 'Not signed in to Firebase.' });
      return null;
    }

    setState({ isBusy: true, error: null, toast: null });
    try {
      const record = await fetchServerRecord(serverId);
      if (!record) {
        setState({ isBusy: false, error: 'Server ID not found.' });
        return null;
      }

      const playersSnap = await get(
        ref(firebaseDb, `servers/${serverId}/players`)
      );
      const playersMap = playersSnap.exists()
        ? (playersSnap.val() as Record<string, OnlinePlayerPresence>)
        : {};
      const alreadyInServer = Boolean(playersMap[uid]);
      const currentCount = Object.keys(playersMap).length;

      if (!alreadyInServer && currentCount >= record.meta.maxPlayers) {
        setState({
          isBusy: false,
          error: `Server is full (${currentCount}/${record.meta.maxPlayers} players).`,
        });
        return null;
      }

      const updatedRecord = (await fetchServerRecord(serverId)) ?? record;

      let onlineChar = await loadOnlineCharacterSave(serverId, uid);
      if (!onlineChar) {
        onlineChar = getSavedOnlineCharacter(serverId, uid);
        if (onlineChar) {
          await saveOnlineCharacterSave(serverId, uid, onlineChar);
        }
      }
      if (!onlineChar) {
        const remoteName = (
          playersMap[uid]?.characterName ||
          playersMap[uid]?.name ||
          ''
        ).trim();
        if (remoteName && remoteName !== 'Traveler') {
          const base = createInitialSaveSlot(
            1,
            remoteName,
            record.meta.mode === 'ironman',
            playersMap[uid]?.gender ?? 'male'
          );
          const race = (playersMap[uid]?.race as RaceId) || 'human';
          onlineChar = {
            ...base,
            character: {
              ...base.character,
              race,
              originRace: race,
              level: playersMap[uid]?.level || 1,
              capeColor: playersMap[uid]?.appearanceTint?.capeColor,
              hairColor: playersMap[uid]?.appearanceTint?.hairColor,
            },
          };
          saveOnlineCharacterLocally(serverId, uid, onlineChar);
          await saveOnlineCharacterSave(serverId, uid, onlineChar);
        }
      }

      if (!onlineChar) {
        setState({
          isBusy: false,
          pendingCreationServer: updatedRecord,
        });
        return null;
      }

      const presence = buildPresenceFromSlot(uid, onlineChar, playersMap[uid]);
      await set(ref(firebaseDb, `servers/${serverId}/players/${uid}`), presence);

      setState({
        isBusy: false,
        activeServer: updatedRecord,
        pendingCreationServer: null,
        toast: `Entered "${updatedRecord.meta.name}" as ${onlineChar.character.name}.`,
      });
      useSlotManager.getState().loadOnlineSlot(onlineChar, serverId, uid);
      return updatedRecord;
    } catch (err) {
      setState((s) => ({
        isBusy: false,
        connectionStatus: isPermissionDeniedError(err)
          ? 'permission_denied'
          : s.connectionStatus,
        error: formatFirebaseError(err),
      }));
      return null;
    }
  },

  cancelOnlineCharacterCreation: () => {
    setState({ pendingCreationServer: null });
  },

  restoreActiveServer: async (serverId) => {
    if (!isFirebaseConfigured || !firebaseDb) return;
    try {
      const user = await ensureAnonymousAuth();
      const record = await fetchServerRecord(serverId);
      if (record) {
        setState((s) => ({
          activeServer: record,
          currentUid: s.currentUid ?? user?.uid ?? null,
        }));
      }
    } catch {
      // non-fatal
    }
  },

  completeOnlineCharacterCreation: async (serverId, input) => {
    if (!isFirebaseConfigured || !firebaseDb) {
      setState({ error: 'Firebase is not configured.' });
      return null;
    }

    const uid = getState().currentUid;
    if (!uid) {
      setState({ error: 'Not signed in to Firebase.' });
      return null;
    }

    const cleanName = input.name.trim();
    if (cleanName.length < 2 || cleanName.length > 20 || cleanName === 'Traveler') {
      setState({ error: 'Character name must be 2–20 characters.' });
      return null;
    }

    setState({ isBusy: true, error: null, toast: null });
    try {
      const record = await fetchServerRecord(serverId);
      if (!record) {
        setState({
          isBusy: false,
          pendingCreationServer: null,
          error: 'Server ID not found.',
        });
        return null;
      }

      const base = createInitialSaveSlot(
        1,
        cleanName,
        record.meta.mode === 'ironman',
        input.gender
      );

      const newSlot: SaveSlotData = {
        ...base,
        character: {
          ...base.character,
          race: input.race,
          originRace: input.race,
          capeColor: input.capeColor,
          hairColor: input.hairColor,
        },
      };

      saveOnlineCharacterLocally(serverId, uid, newSlot);
      const presence = buildPresenceFromSlot(uid, newSlot);
      await Promise.all([
        saveOnlineCharacterSave(serverId, uid, newSlot),
        set(ref(firebaseDb, `servers/${serverId}/players/${uid}`), presence),
      ]);

      const updatedRecord = (await fetchServerRecord(serverId)) ?? record;
      setState({
        isBusy: false,
        activeServer: updatedRecord,
        pendingCreationServer: null,
        toast: `Entered "${updatedRecord.meta.name}" as ${newSlot.character.name}.`,
      });
      useSlotManager.getState().loadOnlineSlot(newSlot, serverId, uid);
      return updatedRecord;
    } catch (err) {
      setState((s) => ({
        isBusy: false,
        connectionStatus: isPermissionDeniedError(err)
          ? 'permission_denied'
          : s.connectionStatus,
        error: formatFirebaseError(err),
      }));
      return null;
    }
  },

  leaveActiveServer: async () => {
    const { activeServer, currentUid } = getState();
    if (activeServer && currentUid && firebaseDb) {
      try {
        await update(
          ref(
            firebaseDb,
            `servers/${activeServer.meta.id}/players/${currentUid}`
          ),
          {
            online: false,
            lastSeen: Date.now(),
          }
        );
      } catch {
        // Non-fatal cleanup
      }
    }
    setState({ activeServer: null });
  },

  deleteServer: async (serverId) => {
    if (!isFirebaseConfigured || !firebaseDb) {
      setState({ error: 'Firebase is not configured.' });
      return false;
    }

    const uid = getState().currentUid;
    if (!uid) {
      setState({ error: 'Not signed in.' });
      return false;
    }

    setState({ isBusy: true, error: null, toast: null });
    try {
      const metaSnap = await get(ref(firebaseDb, `servers/${serverId}/meta`));
      if (metaSnap.exists()) {
        const meta = metaSnap.val() as ServerMeta;
        if (meta.hostUid !== uid) {
          setState({
            isBusy: false,
            error: 'Only the server host can delete this server.',
          });
          return false;
        }
      }

      await Promise.all([
        remove(ref(firebaseDb, `servers/${serverId}/meta`)),
        remove(ref(firebaseDb, `servers/${serverId}/worldState`)),
        remove(ref(firebaseDb, `servers/${serverId}/players`)),
        remove(ref(firebaseDb, `servers/${serverId}/chat`)),
        remove(ref(firebaseDb, `servers/${serverId}/saves/${uid}`)),
        remove(ref(firebaseDb, `users/${uid}/ownedServers/${serverId}`)),
        remove(ref(firebaseDb, `users/${uid}/joinedServers/${serverId}`)),
      ]);

      if (getState().activeServer?.meta.id === serverId) {
        setState({ activeServer: null });
      }

      await getState().refreshServers();
      setState({
        isBusy: false,
        toast: `Deleted server ${serverId}.`,
      });
      return true;
    } catch (err) {
      setState((s) => ({
        isBusy: false,
        connectionStatus: isPermissionDeniedError(err)
          ? 'permission_denied'
          : s.connectionStatus,
        error: formatFirebaseError(err),
      }));
      return false;
    }
  },

  updateServerPassword: async (serverId, newPassword) => {
    if (!isFirebaseConfigured || !firebaseDb) {
      setState({ error: 'Firebase is not configured.' });
      return false;
    }

    const uid = getState().currentUid;
    if (!uid) {
      setState({ error: 'Not signed in.' });
      return false;
    }

    setState({ isBusy: true, error: null, toast: null });
    try {
      const metaSnap = await get(ref(firebaseDb, `servers/${serverId}/meta`));
      if (!metaSnap.exists()) {
        setState({ isBusy: false, error: 'Server ID not found.' });
        return false;
      }

      const meta = metaSnap.val() as ServerMeta;
      if (meta.hostUid !== uid) {
        setState({
          isBusy: false,
          error: 'Only the server host can change the server password.',
        });
        return false;
      }

      const passwordHash = await hashServerPassword(newPassword);
      const hasPassword = passwordHash.length > 0;

      await update(ref(firebaseDb, `servers/${serverId}/meta`), {
        passwordHash,
        hasPassword,
        updatedAt: Date.now(),
      });

      await getState().refreshServers();
      setState({
        isBusy: false,
        toast: hasPassword
          ? `Updated password for ${serverId}.`
          : `Cleared password for ${serverId} (now open).`,
      });
      return true;
    } catch (err) {
      setState((s) => ({
        isBusy: false,
        connectionStatus: isPermissionDeniedError(err)
          ? 'permission_denied'
          : s.connectionStatus,
        error: formatFirebaseError(err),
      }));
      return false;
    }
  },
}));
