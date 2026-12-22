import type {
  CharacterGender,
  EnchantmentKind,
  ItemCategory,
  EquipmentSlot,
  RaceId,
} from './saveSlot';

export type ServerMode = 'normal' | 'ironman';
export type PlayerFacing = 'up' | 'down' | 'left' | 'right';
export type PlayerAnimState = 'idle' | 'walk' | 'attack';
export type EmoteId = 'wave' | 'attack' | 'follow' | 'warning' | 'gg';

export interface PlayerEmote {
  id: EmoteId;
  timestamp: number;
}

export interface ServerMeta {
  id: string;
  name: string;
  passwordHash: string;
  hasPassword: boolean;
  hostUid: string;
  hostName: string;
  maxPlayers: number;
  mode: ServerMode;
  createdAt: number;
  updatedAt: number;
}

export interface ServerWorldState {
  day: number;
  hour: number;
  minute: number;
  weather: string;
  bloodMoon: boolean;
  activeWorldEvent: string | null;
  updatedAt: number;
}

export interface OnlinePlayerPresence {
  uid: string;
  characterName: string;
  /** @deprecated legacy alias kept for Phase 1 compatibility */
  name?: string;
  race: RaceId | string;
  gender: CharacterGender;
  appearanceTint: {
    capeColor?: string;
    hairColor?: string;
  };
  level: number;
  zone: string;
  /** @deprecated legacy alias kept for Phase 1 compatibility */
  zoneId?: string;
  x: number;
  y: number;
  facing: PlayerFacing;
  state: PlayerAnimState;
  emote?: PlayerEmote | null;
  online: boolean;
  lastSeen: number;
}

export interface ServerChatMessage {
  id: string;
  uid: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export interface ServerRecord {
  meta: ServerMeta;
  worldState?: ServerWorldState;
  playerCount?: number;
}

export type TradeStatus = 'pending' | 'open' | 'completed' | 'cancelled';
export type TradeMode = 'trade' | 'gift';

export interface TradeItemEntry {
  itemId: string;
  templateId: string;
  name: string;
  quantity: number;
  weight: number;
  category: ItemCategory;
  equipSlot?: EquipmentSlot;
  enchantment?: EnchantmentKind | null;
  description: string;
}

export interface TradeOffer {
  items: TradeItemEntry[];
  gold: number;
  locked: boolean;
  confirmed: boolean;
}

export interface TradeSession {
  id: string;
  serverId: string;
  mode: TradeMode;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  status: TradeStatus;
  offerA: TradeOffer;
  offerB: TradeOffer;
  appliedByA?: boolean;
  appliedByB?: boolean;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

/**
 * Hashes a server password using the browser's SHA-256 SubtleCrypto API.
 * Returns an empty string when the password is blank (open server).
 */
export async function hashServerPassword(password: string): Promise<string> {
  const trimmed = password.trim();
  if (!trimmed) return '';
  const data = new TextEncoder().encode(trimmed);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

const PREFIX_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generates a short, easy-to-share server ID (4 uppercase letters + 4 digits, e.g. `ASHK-4821`).
 */
export function generateServerId(): string {
  let prefix = '';
  for (let i = 0; i < 4; i++) {
    prefix += PREFIX_LETTERS[Math.floor(Math.random() * PREFIX_LETTERS.length)];
  }
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${digits}`;
}
