import {
  onDisconnect,
  onValue,
  push,
  ref,
  remove,
  runTransaction,
  serverTimestamp,
  set,
  update,
} from 'firebase/database';
import type {
  TradeItemEntry,
  TradeMode,
  TradeOffer,
  TradeSession,
} from '../types/server';
import {
  firebaseDb,
  formatFirebaseError,
  isFirebaseConfigured,
} from './firebaseClient';
import { stripUndefinedDeep } from './onlineSave';

const PENDING_EXPIRY_MS = 45_000;

function emptyOffer(locked = false): TradeOffer {
  return {
    items: [],
    gold: 0,
    locked,
    confirmed: false,
  };
}

function normalizeOffer(raw?: Partial<TradeOffer> | null): TradeOffer {
  return {
    items: Array.isArray(raw?.items) ? raw!.items : [],
    gold: Number(raw?.gold ?? 0),
    locked: Boolean(raw?.locked),
    confirmed: Boolean(raw?.confirmed),
  };
}

export async function requestTrade(
  serverId: string,
  params: {
    fromUid: string;
    fromName: string;
    toUid: string;
    toName: string;
    mode: TradeMode;
  }
): Promise<TradeSession | null> {
  if (!isFirebaseConfigured || !firebaseDb) return null;
  const tradesRef = ref(firebaseDb, `servers/${serverId}/trades`);
  const newRef = push(tradesRef);
  const tradeId = newRef.key;
  if (!tradeId) return null;

  const now = Date.now();
  const session: TradeSession = {
    id: tradeId,
    serverId,
    mode: params.mode,
    fromUid: params.fromUid,
    fromName: params.fromName,
    toUid: params.toUid,
    toName: params.toName,
    status: 'pending',
    offerA: emptyOffer(false),
    // In gift mode, recipient side B is auto-locked with empty offer
    offerB: emptyOffer(params.mode === 'gift'),
    appliedByA: false,
    appliedByB: false,
    createdAt: now,
    updatedAt: now,
    expiresAt: now + PENDING_EXPIRY_MS,
  };

  try {
    await onDisconnect(newRef).update({
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    await set(newRef, stripUndefinedDeep(session));
    console.info(
      `[Trade] Sent request tradeId=${tradeId} from=${params.fromUid} to=${params.toUid} mode=${params.mode}`
    );
    return session;
  } catch (err) {
    const msg = formatFirebaseError(err);
    console.error('[Trade] Failed to send trade request:', msg, err);
    throw new Error(msg);
  }
}

export async function respondTrade(
  serverId: string,
  tradeId: string,
  accept: boolean
): Promise<void> {
  if (!isFirebaseConfigured || !firebaseDb) return;
  const tradeRef = ref(firebaseDb, `servers/${serverId}/trades/${tradeId}`);
  if (accept) {
    await onDisconnect(tradeRef).update({
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    await update(tradeRef, {
      status: 'open',
      updatedAt: Date.now(),
    });
  } else {
    await cancelTrade(serverId, tradeId);
  }
}

export async function updateTradeOffer(
  serverId: string,
  tradeId: string,
  side: 'A' | 'B',
  offer: { items: TradeItemEntry[]; gold: number }
): Promise<void> {
  if (!isFirebaseConfigured || !firebaseDb) return;
  const tradeRef = ref(firebaseDb, `servers/${serverId}/trades/${tradeId}`);
  const cleanItems = stripUndefinedDeep(offer.items.slice(0, 6));
  const cleanGold = Math.max(0, Math.floor(offer.gold));

  await runTransaction(tradeRef, (current: TradeSession | null) => {
    if (!current || current.status !== 'open') return current;
    const nextOfferA = normalizeOffer(current.offerA);
    const nextOfferB = normalizeOffer(current.offerB);

    if (side === 'A') {
      nextOfferA.items = cleanItems;
      nextOfferA.gold = cleanGold;
    } else {
      nextOfferB.items = cleanItems;
      nextOfferB.gold = cleanGold;
    }

    // Modifying either offer unlocks both sides (except gift recipient B stays locked)
    nextOfferA.locked = false;
    nextOfferA.confirmed = false;
    nextOfferB.locked = current.mode === 'gift';
    nextOfferB.confirmed = false;

    return {
      ...current,
      offerA: nextOfferA,
      offerB: nextOfferB,
      updatedAt: Date.now(),
    };
  });
}

export async function toggleTradeLock(
  serverId: string,
  tradeId: string,
  side: 'A' | 'B',
  locked: boolean
): Promise<void> {
  if (!isFirebaseConfigured || !firebaseDb) return;
  const tradeRef = ref(firebaseDb, `servers/${serverId}/trades/${tradeId}`);

  await runTransaction(tradeRef, (current: TradeSession | null) => {
    if (!current || current.status !== 'open') return current;
    const nextOfferA = normalizeOffer(current.offerA);
    const nextOfferB = normalizeOffer(current.offerB);

    if (side === 'A') {
      nextOfferA.locked = locked;
    } else {
      nextOfferB.locked = locked;
    }

    if (!locked) {
      nextOfferA.confirmed = false;
      nextOfferB.confirmed = false;
    }

    return {
      ...current,
      offerA: nextOfferA,
      offerB: nextOfferB,
      updatedAt: Date.now(),
    };
  });
}

export async function confirmTrade(
  serverId: string,
  tradeId: string,
  side: 'A' | 'B'
): Promise<void> {
  if (!isFirebaseConfigured || !firebaseDb) return;
  const tradeRef = ref(firebaseDb, `servers/${serverId}/trades/${tradeId}`);

  await runTransaction(tradeRef, (current: TradeSession | null) => {
    if (!current || current.status !== 'open') return current;
    const nextOfferA = normalizeOffer(current.offerA);
    const nextOfferB = normalizeOffer(current.offerB);

    if (!nextOfferA.locked || !nextOfferB.locked) {
      return current;
    }

    if (side === 'A') {
      nextOfferA.confirmed = true;
    } else {
      nextOfferB.confirmed = true;
    }

    const bothConfirmed = nextOfferA.confirmed && nextOfferB.confirmed;
    return {
      ...current,
      offerA: nextOfferA,
      offerB: nextOfferB,
      status: bothConfirmed ? 'completed' : 'open',
      updatedAt: Date.now(),
    };
  });
}

/**
 * Atomically marks a completed trade as applied by side A or B so items/gold
 * are transferred exactly once per participant.
 */
export async function markTradeApplied(
  serverId: string,
  tradeId: string,
  side: 'A' | 'B'
): Promise<boolean> {
  if (!isFirebaseConfigured || !firebaseDb) return false;
  const tradeRef = ref(firebaseDb, `servers/${serverId}/trades/${tradeId}`);
  let claimed = false;

  await runTransaction(tradeRef, (current: TradeSession | null) => {
    if (!current || current.status !== 'completed') return current;
    const field = side === 'A' ? 'appliedByA' : 'appliedByB';
    if (current[field]) {
      claimed = false;
      return current;
    }
    claimed = true;
    return {
      ...current,
      [field]: true,
      updatedAt: Date.now(),
    };
  });

  return claimed;
}

export async function cancelTrade(
  serverId: string,
  tradeId: string
): Promise<void> {
  if (!isFirebaseConfigured || !firebaseDb) return;
  const tradeRef = ref(firebaseDb, `servers/${serverId}/trades/${tradeId}`);
  try {
    await onDisconnect(tradeRef).cancel();
  } catch {
    // ignore
  }
  await update(tradeRef, {
    status: 'cancelled',
    updatedAt: Date.now(),
  }).catch(() => undefined);
  setTimeout(() => {
    void remove(tradeRef).catch(() => undefined);
  }, 4000);
}

export function subscribeServerTrades(
  serverId: string,
  uid: string,
  onTrades: (trades: TradeSession[]) => void,
  onError?: (message: string) => void
): () => void {
  if (!isFirebaseConfigured || !firebaseDb) {
    return () => {};
  }

  const tradesRef = ref(firebaseDb, `servers/${serverId}/trades`);
  return onValue(
    tradesRef,
    (snap) => {
      if (!snap.exists()) {
        onTrades([]);
        return;
      }

      const now = Date.now();
      const raw = snap.val() as Record<string, TradeSession>;
      const relevant: TradeSession[] = [];

      for (const [id, t] of Object.entries(raw)) {
        if (!t || (t.fromUid !== uid && t.toUid !== uid)) continue;
        if (t.status === 'pending' && t.expiresAt && now > t.expiresAt) {
          if (t.fromUid === uid) {
            void cancelTrade(serverId, id);
          }
          continue;
        }
        if (t.toUid === uid && t.status === 'pending') {
          console.info(
            `[Trade] Incoming trade detected tradeId=${id} from=${t.fromUid} status=${t.status}`
          );
        }
        relevant.push({
          ...t,
          id,
          offerA: normalizeOffer(t.offerA),
          offerB: normalizeOffer(t.offerB),
        });
      }

      relevant.sort((a, b) => b.createdAt - a.createdAt);
      onTrades(relevant);
    },
    (err) => {
      const msg = formatFirebaseError(err);
      console.error('[Trade] Listener error:', msg, err);
      onError?.(msg);
    }
  );
}
