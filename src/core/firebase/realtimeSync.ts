import {
  limitToLast,
  onDisconnect,
  onValue,
  push,
  query,
  ref,
  serverTimestamp,
  set,
  update,
} from 'firebase/database';
import { firebaseDb, isFirebaseConfigured } from './firebaseClient';
import type {
  EmoteId,
  OnlinePlayerPresence,
  PlayerEmote,
  ServerChatMessage,
  ServerWorldState,
} from '../types/server';

export type OutboundPresencePayload = Omit<
  OnlinePlayerPresence,
  'uid' | 'online' | 'lastSeen'
>;

function sanitizePresencePayload(
  payload: OutboundPresencePayload
): OutboundPresencePayload {
  const appearanceTint: { capeColor?: string; hairColor?: string } = {};
  if (payload.appearanceTint?.capeColor) {
    appearanceTint.capeColor = payload.appearanceTint.capeColor;
  }
  if (payload.appearanceTint?.hairColor) {
    appearanceTint.hairColor = payload.appearanceTint.hairColor;
  }
  return {
    ...payload,
    characterName: payload.characterName || 'Traveler',
    race: payload.race || 'human',
    gender: payload.gender || 'male',
    level: payload.level ?? 1,
    zone: payload.zone || 'ashford_outskirts',
    x: Number.isFinite(payload.x) ? payload.x : 18 * 32,
    y: Number.isFinite(payload.y) ? payload.y : 14 * 32,
    facing: payload.facing || 'down',
    state: payload.state || 'idle',
    appearanceTint,
  };
}

export async function startRealtimePresence(
  serverId: string,
  uid: string,
  initial: OutboundPresencePayload
): Promise<() => Promise<void>> {
  if (!isFirebaseConfigured || !firebaseDb) {
    return async () => {};
  }

  const playerRef = ref(firebaseDb, `servers/${serverId}/players/${uid}`);
  const disconnectOp = onDisconnect(playerRef);
  await disconnectOp.update({
    online: false,
    lastSeen: serverTimestamp(),
  });

  const cleanInitial = sanitizePresencePayload(initial);
  await set(playerRef, {
    ...cleanInitial,
    uid,
    online: true,
    lastSeen: Date.now(),
  });

  return async () => {
    try {
      await disconnectOp.cancel();
    } catch {
      // ignore if already disconnected
    }
    try {
      await update(playerRef, {
        online: false,
        lastSeen: Date.now(),
      });
    } catch {
      // ignore offline errors on unmount
    }
  };
}

export function createPresencePublisher(serverId: string, uid: string) {
  let lastSent: OutboundPresencePayload | null = null;
  let pendingPayload: OutboundPresencePayload | null = null;
  let lastSentAt = 0;
  let timerId: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const flush = (payload: OutboundPresencePayload) => {
    if (disposed || !isFirebaseConfigured || !firebaseDb) return;
    const clean = sanitizePresencePayload(payload);
    lastSent = {
      ...clean,
      appearanceTint: { ...clean.appearanceTint },
    };
    lastSentAt = Date.now();
    pendingPayload = null;
    const playerRef = ref(firebaseDb, `servers/${serverId}/players/${uid}`);
    void update(playerRef, {
      ...clean,
      uid,
      online: true,
      lastSeen: lastSentAt,
    }).catch(() => {
      // non-fatal transient network error
    });
  };

  const hasChanged = (next: OutboundPresencePayload): boolean => {
    if (!lastSent) return true;
    return (
      Math.round(next.x) !== Math.round(lastSent.x) ||
      Math.round(next.y) !== Math.round(lastSent.y) ||
      next.facing !== lastSent.facing ||
      next.state !== lastSent.state ||
      next.zone !== lastSent.zone ||
      next.race !== lastSent.race ||
      next.gender !== lastSent.gender ||
      next.level !== lastSent.level ||
      next.characterName !== lastSent.characterName ||
      next.appearanceTint.capeColor !== lastSent.appearanceTint.capeColor ||
      next.appearanceTint.hairColor !== lastSent.appearanceTint.hairColor
    );
  };

  const publish = (next: OutboundPresencePayload) => {
    if (disposed || !isFirebaseConfigured || !firebaseDb) return;
    if (!hasChanged(next)) return;

    const immediate =
      !lastSent ||
      next.zone !== lastSent.zone ||
      next.race !== lastSent.race ||
      (next.state === 'attack' && lastSent.state !== 'attack');

    const now = Date.now();
    if (immediate || now - lastSentAt >= 100) {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      flush(next);
      return;
    }

    pendingPayload = next;
    if (timerId === null) {
      const waitMs = Math.max(10, 100 - (now - lastSentAt));
      timerId = setTimeout(() => {
        timerId = null;
        if (pendingPayload) {
          flush(pendingPayload);
        }
      }, waitMs);
    }
  };

  const dispose = () => {
    disposed = true;
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    pendingPayload = null;
  };

  return { publish, dispose };
}

export function subscribeServerPlayers(
  serverId: string,
  onPlayers: (players: OnlinePlayerPresence[]) => void
): () => void {
  if (!isFirebaseConfigured || !firebaseDb) {
    return () => {};
  }

  const playersRef = ref(firebaseDb, `servers/${serverId}/players`);
  const unsub = onValue(playersRef, (snap) => {
    if (!snap.exists()) {
      onPlayers([]);
      return;
    }
    const raw = snap.val() as Record<string, OnlinePlayerPresence>;
    const list = Object.values(raw).filter(Boolean);
    onPlayers(list);
  });

  return unsub;
}

export async function syncHostWorldState(
  serverId: string,
  worldState: Omit<ServerWorldState, 'updatedAt'>
): Promise<void> {
  if (!isFirebaseConfigured || !firebaseDb) return;
  const worldRef = ref(firebaseDb, `servers/${serverId}/worldState`);
  await set(worldRef, {
    ...worldState,
    updatedAt: Date.now(),
  });
}

export function subscribeServerWorldState(
  serverId: string,
  onWorldState: (worldState: ServerWorldState) => void
): () => void {
  if (!isFirebaseConfigured || !firebaseDb) {
    return () => {};
  }

  const worldRef = ref(firebaseDb, `servers/${serverId}/worldState`);
  const unsub = onValue(worldRef, (snap) => {
    if (!snap.exists()) return;
    const val = snap.val() as ServerWorldState;
    if (val) {
      onWorldState(val);
    }
  });

  return unsub;
}

export function subscribeServerChat(
  serverId: string,
  onMessages: (messages: ServerChatMessage[]) => void
): () => void {
  if (!isFirebaseConfigured || !firebaseDb) {
    return () => {};
  }

  const chatQuery = query(
    ref(firebaseDb, `servers/${serverId}/chat`),
    limitToLast(30)
  );

  const unsub = onValue(chatQuery, (snap) => {
    if (!snap.exists()) {
      onMessages([]);
      return;
    }
    const raw = snap.val() as Record<string, Omit<ServerChatMessage, 'id'>>;
    const messages: ServerChatMessage[] = Object.entries(raw)
      .map(([id, msg]) => ({
        id,
        uid: msg.uid,
        senderName: msg.senderName,
        text: msg.text,
        timestamp: msg.timestamp ?? 0,
      }))
      .sort((a, b) => a.timestamp - b.timestamp);
    onMessages(messages);
  });

  return unsub;
}

export async function sendServerChatMessage(
  serverId: string,
  uid: string,
  senderName: string,
  text: string
): Promise<void> {
  if (!isFirebaseConfigured || !firebaseDb) return;
  const cleaned = text.trim().slice(0, 140);
  if (!cleaned) return;
  const chatRef = ref(firebaseDb, `servers/${serverId}/chat`);
  const msgRef = push(chatRef);
  await set(msgRef, {
    uid,
    senderName,
    text: cleaned,
    timestamp: Date.now(),
  });
}

const EMOTE_COOLDOWN_MS = 1500;
let lastEmoteSentAt = 0;

export async function sendEmote(
  serverId: string,
  uid: string,
  emoteId: EmoteId
): Promise<PlayerEmote | null> {
  if (!isFirebaseConfigured || !firebaseDb) return null;
  const now = Date.now();
  if (now - lastEmoteSentAt < EMOTE_COOLDOWN_MS) {
    return null;
  }
  lastEmoteSentAt = now;
  const emote: PlayerEmote = { id: emoteId, timestamp: now };
  const playerRef = ref(firebaseDb, `servers/${serverId}/players/${uid}`);
  await update(playerRef, { emote, lastSeen: now });
  return emote;
}
