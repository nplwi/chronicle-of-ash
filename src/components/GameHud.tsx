import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Cloud,
  CloudFog,
  CloudRain,
  Coins,
  Copy,
  Crown,
  Flame,
  Globe,
  Heart,
  HelpCircle,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageSquare,
  Minus,
  Moon,
  Music,
  Plus,
  ScrollText,
  Sparkles,
  Sun,
  User,
  Utensils,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { bgmEngine } from '../core/audio/bgmEngine';
import { sfxEngine } from '../core/audio/sfxEngine';
import { ITEM_TEMPLATES } from '../core/data/items';
import { LOCATIONS } from '../core/data/locations';
import { RACE_BY_ID } from '../core/data/races';
import { SKILL_BY_ID } from '../core/data/skills';
import { computeDerivedStats } from '../core/engine/derivedStats';
import { DUNGEON_DEFS } from '../core/engine/dungeonEngine';
import { arrestPlayerToJail } from '../core/engine/economyEngine';
import {
  ARENA_TIERS,
  awardGuildMerit,
  completeArenaTournament,
  getArenaEntryFee,
  getSpireFloorConfig,
  setCompanionStance,
} from '../core/engine/sandboxEngine';
import {
  clamp,
  formatCompactNumber,
  formatGold,
  isStarvationImmune,
  resolveSkillAndItemHotbars,
} from '../core/engine/worldActions';
import type { ArenaTier, CompanionStance, RaceId, SaveSlotData, WeatherType } from '../core/types/saveSlot';
import type { WorldEntity } from '../core/world/ashfordMap';
import type { MonsterArchetype } from '../core/world/monsters';
import { firebaseAuth } from '../core/firebase/firebaseClient';
import { useSlotManager } from '../store/useSlotManager';
import { useServerManager } from '../store/useServerManager';
import {
  createPresencePublisher,
  sendEmote,
  sendServerChatMessage,
  startRealtimePresence,
  subscribeServerChat,
  subscribeServerPlayers,
  subscribeServerWorldState,
  syncHostWorldState,
  type OutboundPresencePayload,
} from '../core/firebase/realtimeSync';
import {
  cancelTrade,
  confirmTrade,
  markTradeApplied,
  requestTrade,
  respondTrade,
  subscribeServerTrades,
  toggleTradeLock,
  updateTradeOffer,
} from '../core/firebase/tradeSync';
import type {
  EmoteId,
  OnlinePlayerPresence,
  PlayerEmote,
  ServerChatMessage,
  TradeSession,
} from '../core/types/server';
import { LedgerDrawers, type DrawerTab } from './hud/LedgerDrawers';
import { MobileTouchControls } from './hud/MobileTouchControls';
import { ModalErrorBoundary } from './hud/ModalErrorBoundary';
import { QuickEmoteBar } from './hud/QuickEmoteBar';
import { ServerChatDrawer } from './hud/ServerChatDrawer';
import { TradeModal } from './hud/TradeModal';
import { resolveNpcProfile } from '../core/render/npcVisualProfiles';
import {
  ItemIconCanvas,
  NpcPortraitCanvas,
  PlayerPortraitCanvas,
  SkillIconCanvas,
} from './hud/PixelPreviews';
import { RegionMapModal } from './hud/RegionMapModal';
import { GameWorldCanvas } from './world/GameWorldCanvas';
import { FishingMiniGame } from './world/FishingMiniGame';
import { InteractionModal } from './world/InteractionModal';
import { MetamorphosisCutscene } from './world/MetamorphosisCutscene';

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

function isDaytime(hour: number): boolean {
  return hour >= 6 && hour < 19;
}

function WeatherBadge({ weather }: { weather: WeatherType }) {
  const iconClass = 'h-3 w-3 text-[#C8BFA8]';
  let icon = <Cloud className={iconClass} />;
  if (weather === 'clear') icon = <Sun className="h-3 w-3 text-[#C99E4C]" />;
  if (weather === 'rain') icon = <CloudRain className={iconClass} />;
  if (weather === 'fog') icon = <CloudFog className={iconClass} />;
  if (weather === 'ashfall') icon = <Flame className="h-3 w-3 text-[#D96B27]" />;

  return (
    <span className="inline-flex items-center gap-1 border border-[#7A5C29] bg-[#281911] px-2 py-0.5 font-mono text-[10px] capitalize text-[#EAE2D3]">
      {icon}
      <span>{weather}</span>
    </span>
  );
}

function BrassVialBar({
  label,
  value,
  max,
  fillStyle,
  icon,
  suffix = '',
}: {
  label: string;
  value: number;
  max: number;
  fillStyle: string;
  icon: React.ReactNode;
  suffix?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div title={`${Math.round(value).toLocaleString()} / ${Math.round(max).toLocaleString()}${suffix}`}>
      <div className="mb-0.5 flex items-center justify-between text-[10px]">
        <span className="flex items-center gap-1 font-display font-semibold uppercase tracking-wider text-[#5C5346]">
          {icon}
          {label}
        </span>
        <span className="font-mono font-semibold text-[#1E1B18] tabular-nums">
          {formatCompactNumber(value)}/{formatCompactNumber(max)}
          {suffix}
        </span>
      </div>
      <div className="vial-track h-2 w-full overflow-hidden">
        <div
          className={`h-full transition-all duration-200 ${fillStyle}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

interface GameHudProps {
  slot: SaveSlotData;
}

export function GameHud({ slot }: GameHudProps) {
  const {
    saveActiveSlot,
    saveAndReturnToSlots,
    onlineContext,
    onlineSaveStatus,
    applyTradeTransfer,
    applyOutcome,
    useItem,
    changeZone,
    recordCombatVictory,
    recordPlayerDefeat,
    retireActiveCharacter,
    recordSpireFloor,
    discoverRace,
    updateSlot,
    achievementToasts,
    dismissAchievementToast,
    multiTabWarning,
    dismissMultiTabWarning,
    isLoading,
  } = useSlotManager();

  const [activeEntity, setActiveEntity] = useState<WorldEntity | null>(null);
  const [nearbyEntity, setNearbyEntity] = useState<WorldEntity | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [inCombat, setInCombat] = useState(false);
  const [isSneaking, setIsSneaking] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(() => sfxEngine.isMuted());
  const [bgmMuted, setBgmMuted] = useState(() => bgmEngine.isMuted());
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < 768 || window.innerHeight <= 540
      : false
  );
  const [isNarrowPortrait, setIsNarrowPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth <= 480 && window.innerHeight > window.innerWidth
      : false
  );
  const [profileMinimized, setProfileMinimized] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < 768 || window.innerHeight <= 540
      : false
  );
  const [companionCollapsed, setCompanionCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < 768 || window.innerHeight <= 540
      : false
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [portraitHintDismissed, setPortraitHintDismissed] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const {
    activeServer,
    currentUid: serverUid,
    restoreActiveServer,
    leaveActiveServer,
  } = useServerManager();
  const currentUid =
    serverUid ?? onlineContext?.uid ?? firebaseAuth?.currentUser?.uid ?? null;
  const [remotePlayers, setRemotePlayers] = useState<OnlinePlayerPresence[]>([]);
  const [chatMessages, setChatMessages] = useState<ServerChatMessage[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [chatBubbles, setChatBubbles] = useState<
    Record<string, { text: string; expiresAt: number }>
  >({});
  const [emoteMenuOpen, setEmoteMenuOpen] = useState(false);
  const [localEmote, setLocalEmote] = useState<PlayerEmote | null>(null);
  const [emoteCooldown, setEmoteCooldown] = useState(false);
  const [serverTrades, setServerTrades] = useState<TradeSession[]>([]);
  const [tradeToast, setTradeToast] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);
  const [copiedServerId, setCopiedServerId] = useState(false);
  const publisherRef = useRef<ReturnType<typeof createPresencePublisher> | null>(
    null
  );
  const chatOpenRef = useRef(chatOpen);
  chatOpenRef.current = chatOpen;
  const lastSeenMsgIdRef = useRef<string | null>(null);
  const mountWallTimeRef = useRef<number>(Date.now());
  const [showTouchPad, setShowTouchPad] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)')?.matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth < 768 ||
      window.innerHeight <= 540
    );
  });

  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 768 || window.innerHeight <= 540;
      setIsMobileViewport(mobile);
      setIsNarrowPortrait(
        window.innerWidth <= 480 && window.innerHeight > window.innerWidth
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const virtualMoveRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [eventDismissedId, setEventDismissedId] = useState<string | null>(null);
  const [eventCollapsed, setEventCollapsed] = useState(false);
  const [skillCooldowns, setSkillCooldowns] = useState<Record<string, number>>({});
  const [metamorphosisCutscene, setMetamorphosisCutscene] = useState<{
    fromRace: RaceId;
    toRace: RaceId;
  } | null>(null);
  const [fishingEntity, setFishingEntity] = useState<WorldEntity | null>(null);
  const [activeArena, setActiveArena] = useState<{
    tier: ArenaTier;
    wave: number;
    totalWaves: number;
  } | null>(null);
  const [activeSpire, setActiveSpire] = useState<{
    floor: number;
    cleared: boolean;
    chestClaimed: boolean;
    shrineUsed: boolean;
    boon: 'dmg' | 'def' | null;
  } | null>(null);
  const [spireToast, setSpireToast] = useState<string | null>(null);

  useEffect(() => {
    if (!spireToast) return;
    const t = window.setTimeout(() => setSpireToast(null), 5500);
    return () => window.clearTimeout(t);
  }, [spireToast]);
  const [arenaToast, setArenaToast] = useState<{
    kind: 'victory' | 'defeat';
    tierName: string;
    gold?: number;
    rep?: number;
    merit?: number;
    title?: string;
    itemTemplateId?: string;
    itemName?: string;
  } | null>(null);

  useEffect(() => {
    if (!arenaToast) return;
    const timer = window.setTimeout(() => setArenaToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [arenaToast]);

  useEffect(() => {
    if (achievementToasts.length === 0) return;
    const latest = achievementToasts[0];
    const timer = window.setTimeout(() => {
      dismissAchievementToast(latest.id);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [achievementToasts, dismissAchievementToast]);
  const [hoveredQuickSlot, setHoveredQuickSlot] = useState<{
    title: string;
    tag: string;
    desc: string;
    x: number;
    y: number;
  } | null>(null);

  const activeEventId = slot.worldState.activeEvent?.id ?? null;
  useEffect(() => {
    setEventCollapsed(false);
    if (!activeEventId) return;
    const timer = window.setTimeout(() => setEventCollapsed(true), 6000);
    return () => window.clearTimeout(timer);
  }, [activeEventId]);

  const { worldState, character, inventory } = slot;
  const location = LOCATIONS[worldState.currentLocationId];
  const raceName = RACE_BY_ID[character.race]?.name ?? character.race;
  const daytime = isDaytime(worldState.hour);
  const hasUnspentPoints =
    character.statPoints > 0 || character.skillPoints > 0;
  const starving =
    character.vitals.hunger === 0 && !isStarvationImmune(character.race);

  const derivedStats = useMemo(() => computeDerivedStats(slot), [slot]);

  const mainHandItem = inventory.equipped.mainHand
    ? inventory.items.find((i) => i.id === inventory.equipped.mainHand)
    : undefined;
  const equippedTool = mainHandItem?.toolKind ?? null;
  const { itemHotbar: hotbar, skillHotbar } =
    resolveSkillAndItemHotbars(character);

  // Astrolabe rotation angle: 0deg at noon (12:00), 180deg at midnight (00:00)
  const dialAngle = ((worldState.hour - 12) / 24) * 360;

  useEffect(() => {
    const isTown = [
      'ashford_outskirts',
      'ironhold',
      'sylvanreach',
      'shadowport',
    ].includes(worldState.currentLocationId);
    if (inCombat) bgmEngine.setTheme('combat');
    else if (isTown) bgmEngine.setTheme('settlement');
    else bgmEngine.setTheme('wilderness');
    return () => bgmEngine.setTheme('off');
  }, [worldState.currentLocationId, inCombat]);

  useEffect(() => {
    if (onlineContext && !activeServer) {
      void restoreActiveServer(onlineContext.serverId);
    }
  }, [onlineContext?.serverId, activeServer, restoreActiveServer]);

  useEffect(() => {
    if (!activeServer || !currentUid) {
      setRemotePlayers([]);
      setChatMessages([]);
      setUnreadChatCount(0);
      setChatBubbles({});
      publisherRef.current?.dispose();
      publisherRef.current = null;
      return;
    }

    const serverId = activeServer.meta.id;
    const isHost = currentUid === activeServer.meta.hostUid;
    mountWallTimeRef.current = Date.now();
    lastSeenMsgIdRef.current = null;
    console.info(
      `[OnlineEntry] serverId=${serverId} uid=${currentUid} characterName=${character.name} syncStarted=true`
    );

    const publisher = createPresencePublisher(serverId, currentUid);
    publisherRef.current = publisher;

    let stopPresence: (() => Promise<void>) | null = null;
    let cancelled = false;

    void startRealtimePresence(serverId, currentUid, {
      characterName: character.name,
      race: character.race,
      gender: character.gender ?? 'male',
      appearanceTint: {
        capeColor: character.capeColor,
        hairColor: character.hairColor,
      },
      level: character.level,
      zone: worldState.currentLocationId,
      x: 18 * 32,
      y: 14 * 32,
      facing: 'down',
      state: 'idle',
    }).then((cleanup) => {
      if (cancelled) {
        void cleanup();
      } else {
        stopPresence = cleanup;
      }
    });

    const unsubPlayers = subscribeServerPlayers(serverId, setRemotePlayers);
    const unsubTrades = subscribeServerTrades(
      serverId,
      currentUid,
      (trades) => {
        setServerTrades(trades);
        for (const t of trades) {
          if (t.status !== 'completed') continue;
          const isA = t.fromUid === currentUid;
          const alreadyApplied = isA ? t.appliedByA : t.appliedByB;
          if (alreadyApplied) continue;
          const side = isA ? 'A' : 'B';
          const outgoing = isA ? t.offerA : t.offerB;
          const incoming = isA ? t.offerB : t.offerA;
          void markTradeApplied(serverId, t.id, side).then(async (claimed) => {
            if (!claimed) return;
            const ok = await applyTradeTransfer(
              { items: outgoing.items, gold: outgoing.gold },
              { items: incoming.items, gold: incoming.gold }
            );
            if (ok) {
              sfxEngine.playCoin();
              setTradeToast({
                text:
                  t.mode === 'gift'
                    ? 'Gift transfer completed!'
                    : 'Trade completed!',
              });
            }
          });
        }
      },
      (errMsg) => {
        setTradeToast({ text: errMsg, isError: true });
      }
    );

    const unsubChat = subscribeServerChat(serverId, (msgs) => {
      setChatMessages(msgs);
      if (msgs.length === 0) return;
      const newest = msgs[msgs.length - 1];
      if (newest.id !== lastSeenMsgIdRef.current) {
        const isFresh =
          lastSeenMsgIdRef.current !== null ||
          newest.timestamp >= mountWallTimeRef.current - 1500;
        lastSeenMsgIdRef.current = newest.id;
        if (isFresh) {
          setChatBubbles((prev) => ({
            ...prev,
            [newest.uid]: {
              text: newest.text,
              expiresAt: Date.now() + 4000,
            },
          }));
          if (!chatOpenRef.current && newest.uid !== currentUid) {
            setUnreadChatCount((c) => c + 1);
          }
        }
      }
    });

    let unsubWorld = () => {};
    let hostInterval: ReturnType<typeof setInterval> | null = null;

    if (!isHost) {
      unsubWorld = subscribeServerWorldState(serverId, (remoteWorld) => {
        void updateSlot((s) => {
          const isRemoteBloodMoon = Boolean(remoteWorld.bloodMoon);
          const hasBloodMoon = s.worldState.activeEvent?.kind === 'blood_moon';
          const sameTime =
            s.worldState.day === remoteWorld.day &&
            s.worldState.hour === remoteWorld.hour &&
            s.worldState.weather === remoteWorld.weather &&
            hasBloodMoon === isRemoteBloodMoon;
          if (sameTime) return s;

          return {
            ...s,
            worldState: {
              ...s.worldState,
              day: remoteWorld.day ?? s.worldState.day,
              hour: remoteWorld.hour ?? s.worldState.hour,
              weather:
                (remoteWorld.weather as WeatherType) ?? s.worldState.weather,
              activeEvent: isRemoteBloodMoon
                ? {
                    id: 'server-blood-moon',
                    kind: 'blood_moon',
                    title: 'Blood Moon',
                    description: 'Crimson light empowers creatures of the night.',
                    startDay: remoteWorld.day ?? s.worldState.day,
                    endDay: (remoteWorld.day ?? s.worldState.day) + 1,
                  }
                : s.worldState.activeEvent?.kind === 'blood_moon'
                  ? null
                  : s.worldState.activeEvent,
            },
          };
        });
      });
    } else {
      const pushHostWorld = () => {
        const latest = useSlotManager.getState().activeSlot;
        if (!latest) return;
        const ws = latest.worldState;
        void syncHostWorldState(serverId, {
          day: ws.day,
          hour: ws.hour,
          minute: 0,
          weather: ws.weather,
          bloodMoon: ws.activeEvent?.kind === 'blood_moon',
          activeWorldEvent: ws.activeEvent?.title ?? null,
        });
      };
      pushHostWorld();
      hostInterval = setInterval(pushHostWorld, 5000);
    }

    return () => {
      cancelled = true;
      publisher.dispose();
      publisherRef.current = null;
      unsubPlayers();
      unsubTrades();
      unsubChat();
      unsubWorld();
      if (hostInterval !== null) clearInterval(hostInterval);
      if (stopPresence) void stopPresence();
    };
  }, [activeServer?.meta.id, activeServer?.meta.hostUid, currentUid]);

  useEffect(() => {
    if (!activeServer || !currentUid) return;
    if (currentUid !== activeServer.meta.hostUid) return;
    void syncHostWorldState(activeServer.meta.id, {
      day: worldState.day,
      hour: worldState.hour,
      minute: 0,
      weather: worldState.weather,
      bloodMoon: worldState.activeEvent?.kind === 'blood_moon',
      activeWorldEvent: worldState.activeEvent?.title ?? null,
    });
  }, [
    activeServer,
    currentUid,
    worldState.day,
    worldState.hour,
    worldState.weather,
    worldState.activeEvent?.kind,
  ]);

  const handleExitToMenu = async () => {
    if (activeServer) {
      await saveActiveSlot();
      await leaveActiveServer();
    }
    await saveAndReturnToSlots();
  };

  useEffect(() => {
    if (!activeServer) return;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void saveActiveSlot();
      }
    };
    const onBeforeUnload = () => {
      void saveActiveSlot();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [activeServer?.meta.id, saveActiveSlot]);

  const handleSelectEmote = async (emoteId: EmoteId) => {
    if (!activeServer || !currentUid || emoteCooldown) return;
    setEmoteMenuOpen(false);
    const sent = await sendEmote(activeServer.meta.id, currentUid, emoteId);
    if (sent) {
      setLocalEmote(sent);
      sfxEngine.playCoin();
      setEmoteCooldown(true);
      setTimeout(() => setEmoteCooldown(false), 1500);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'escape') {
        e.preventDefault();
        if (activeEntity) {
          setActiveEntity(null);
        } else if (emoteMenuOpen) {
          setEmoteMenuOpen(false);
        } else if (chatOpen) {
          setChatOpen(false);
        } else if (mapOpen) {
          setMapOpen(false);
        } else if (drawerTab) {
          setDrawerTab(null);
        } else {
          void handleExitToMenu();
        }
        return;
      }

      if (activeEntity) return;

      if (key === 'v') {
        e.preventDefault();
        setMapOpen(false);
        setDrawerTab((prev) => (prev === 'character' ? null : 'character'));
      } else if (key === 'i') {
        e.preventDefault();
        setMapOpen(false);
        setDrawerTab((prev) => (prev === 'inventory' ? null : 'inventory'));
      } else if (key === 'l') {
        e.preventDefault();
        setMapOpen(false);
        setDrawerTab((prev) => (prev === 'chronicle' ? null : 'chronicle'));
      } else if (key === 'm') {
        e.preventDefault();
        setDrawerTab(null);
        setMapOpen((prev) => !prev);
      } else if ((key === 't' || key === 'g') && activeServer) {
        e.preventDefault();
        setEmoteMenuOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeEntity, chatOpen, emoteMenuOpen, drawerTab, mapOpen, activeServer]);

  const handleStrikeEntity = (entity: WorldEntity) => {
    if (character.vitals.stamina < 4) return;
    if (entity.kind === 'tree') {
      const qty = equippedTool === 'hatchet' ? 2 : 1;
      void applyOutcome({
        staminaDelta: -4,
        hungerDelta: -2,
        xpDelta: 6,
        laborKind: 'forage',
        category: 'labor',
        chronicleText: `Chopped ${entity.name} and gathered ${qty}x Timber.`,
        addItem: { ...ITEM_TEMPLATES.timber, quantity: qty },
      });
    } else if (entity.kind === 'ore') {
      const baseQty = equippedTool === 'pickaxe' ? 2 : 1;
      const dwarfMiningBonus =
        derivedStats.hasHomelandBlessing &&
        (character.race === 'dwarf' || character.race === 'golem') &&
        Math.random() < 0.4
          ? 1
          : 0;
      const qty = baseQty + dwarfMiningBonus;
      void applyOutcome({
        staminaDelta: -5,
        hungerDelta: -2,
        xpDelta: 8,
        laborKind: 'mine',
        category: 'labor',
        chronicleText: `Mined ${entity.name} and chipped ${qty}x Bog-Iron Ore.`,
        addItem: { ...ITEM_TEMPLATES.bog_iron_ore, quantity: qty },
      });
    } else if (entity.kind === 'herb') {
      void applyOutcome({
        staminaDelta: -3,
        hungerDelta: -1,
        xpDelta: 5,
        laborKind: 'forage',
        category: 'labor',
        chronicleText: `Gathered 1x Wild Herbs from ${entity.name}.`,
        addItem: { ...ITEM_TEMPLATES.wild_herbs, quantity: 1 },
      });
    }
  };

  const handleMonsterDefeated = async (
    arch: MonsterArchetype,
    bountyId?: string
  ) => {
    const gold =
      arch.goldMin +
      Math.floor(Math.random() * (arch.goldMax - arch.goldMin + 1));
    const drops = arch.dropTable
      .filter((d) => Boolean(d.item) && Math.random() < d.chance)
      .map((d) => d.item);
    await recordCombatVictory({
      archetypeId: arch.id,
      monsterName: arch.name,
      xp: arch.xpReward,
      gold,
      drops,
      isBoss: arch.isBoss,
    });

    if (bountyId) {
      sfxEngine.playCoin();
      await updateSlot((s) => {
        const target = (s.bounties ?? []).find((b) => b.id === bountyId);
        if (!target || target.status === 'completed') return s;
        return {
          ...s,
          character: {
            ...s.character,
            reputation: {
              ...s.character.reputation,
              renown: s.character.reputation.renown + target.rewardRenown,
            },
          },
          inventory: {
            ...s.inventory,
            gold: s.inventory.gold + target.rewardGold,
          },
          bounties: (s.bounties ?? []).map((b) =>
            b.id === bountyId ? { ...b, status: 'completed' as const } : b
          ),
          chronicles: [
            {
              id: `chronicle-${s.slotId}-bounty-${Date.now()}`,
              day: s.worldState.day,
              hour: s.worldState.hour,
              locationId: s.worldState.currentLocationId,
              category: 'milestone' as const,
              text: `Completed Bounty: ${target.targetName}! Claimed ${target.rewardGold}g and +${target.rewardRenown} Renown.`,
            },
            ...s.chronicles,
          ].slice(0, 100),
        };
      });
      await updateSlot((s) => awardGuildMerit(s, 25, 'Bounty Contract'));
    }
  };

  const handlePlayerDamaged = (damage: number) => {
    if (character.vitals.hp - damage <= 0) {
      if (activeSpire && worldState.currentLocationId === 'endless_spire') {
        const reached = activeSpire.floor;
        void recordSpireFloor(reached);
        setActiveSpire(null);
        setSpireToast(
          `Fell on Spire Floor ${reached} (Best: ${Math.max(slot.spireHighestFloor ?? 0, reached)}) — Extracted safely at 1 HP (Ironman intact).`
        );
        void updateSlot((s) => ({
          ...s,
          worldState: {
            ...s.worldState,
            currentLocationId: 'abyssal_rift',
          },
          character: {
            ...s.character,
            vitals: { ...s.character.vitals, hp: 1 },
          },
          chronicles: [
            {
              id: `chronicle-${s.slotId}-spire-ko-${Date.now()}`,
              day: s.worldState.day,
              hour: s.worldState.hour,
              locationId: 'abyssal_rift',
              category: 'combat' as const,
              text: `Fell on Endless Spire Floor ${reached} and was pulled back to the Abyssal Rift at 1 HP.`,
            },
            ...s.chronicles,
          ].slice(0, 100),
        }));
        return;
      }
      if (activeArena) {
        const lostDef = ARENA_TIERS.find((t) => t.tier === activeArena.tier);
        setActiveArena(null);
        setArenaToast({
          kind: 'defeat',
          tierName: lostDef?.name ?? activeArena.tier,
        });
        void updateSlot((s) => ({
          ...s,
          character: {
            ...s.character,
            vitals: { ...s.character.vitals, hp: 1 },
          },
          chronicles: [
            {
              id: `chronicle-${s.slotId}-arena-ko-${Date.now()}`,
              day: s.worldState.day,
              hour: s.worldState.hour,
              locationId: 'grog_krag',
              category: 'combat' as const,
              text: 'Defeated in the Grog-Krag War-Pit Arena — dragged to the pit edge at 1 HP (non-lethal).',
            },
            ...s.chronicles,
          ].slice(0, 100),
        }));
        return;
      }
      void recordPlayerDefeat();
      return;
    }
    void updateSlot((s) => ({
      ...s,
      character: {
        ...s.character,
        vitals: {
          ...s.character.vitals,
          hp: Math.max(0, s.character.vitals.hp - damage),
        },
      },
    }));
  };

  const handleUseActiveSkill = (
    _skillId: string,
    mpCost: number,
    staminaCost: number,
    healAmount = 0
  ) => {
    void updateSlot((s) => ({
      ...s,
      character: {
        ...s.character,
        vitals: {
          ...s.character.vitals,
          mp: clamp(s.character.vitals.mp - mpCost, 0, s.character.vitals.maxMp),
          stamina: clamp(
            s.character.vitals.stamina - staminaCost,
            0,
            s.character.vitals.maxStamina
          ),
          hp: clamp(
            s.character.vitals.hp + healAmount,
            0,
            s.character.vitals.maxHp
          ),
        },
      },
    }));
  };

  const handleUseHotbarItem = (templateId: string) => {
    const item = inventory.items.find((i) => i.templateId === templateId);
    if (item) void useItem(item.id);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none bg-[#1E1915] text-[#1E1B18]">
      {/* 100% FULLSCREEN 2D WORLD CANVAS */}
      <GameWorldCanvas
        zoneId={worldState.currentLocationId}
        race={character.race}
        capeColor={character.capeColor}
        hairColor={character.hairColor}
        equippedTool={equippedTool}
        derivedStats={derivedStats}
        skills={character.skills}
        racialQuests={character.racialQuests}
        intStat={character.stats.int}
        vitStat={character.stats.vit}
        dexStat={character.stats.dex}
        mp={character.vitals.mp}
        stamina={character.vitals.stamina}
        hotbar={hotbar}
        skillHotbar={skillHotbar}
        companions={slot.companions ?? []}
        activePetId={character.activePetId ?? null}
        spouseCompanionId={character.spouseCompanionId ?? null}
        spouseName={character.spouseName ?? null}
        spouseRole={character.spouseRole ?? null}
        onGroundGoldPickup={(gold) => {
          void updateSlot((s) => ({
            ...s,
            inventory: { ...s.inventory, gold: s.inventory.gold + gold },
          }));
        }}
        bounties={slot.bounties ?? []}
        isBloodMoonNight={
          worldState.activeEvent?.kind === 'blood_moon' && !daytime
        }
        worldHour={worldState.hour}
        weather={worldState.weather}
        hostileGuards={
          character.reputation.infamy >= 10 ||
          (character.reputation.wantedHeat ?? 0) >= 15 ||
          Boolean(character.reputation.outlawStatus)
        }
        agiStat={character.stats.agi}
        dungeonState={worldState.dungeonState}
        jailCellLocked={Boolean(worldState.jailState?.cellLocked)}
        estateUpgrades={slot.property?.estateUpgrades}
        gardenPlots={slot.property?.gardenPlots}
        estateReturnZone={slot.property?.estateReturnZone}
        estateOwned={Boolean(slot.property?.estateOwned || slot.property?.chestUnlocked)}
        playerName={character.name}
        characterLevel={character.level}
        gender={character.gender}
        activeTitle={character.activeTitle}
        currentUid={currentUid}
        remotePlayers={activeServer ? remotePlayers : undefined}
        chatBubbles={activeServer ? chatBubbles : undefined}
        localEmote={activeServer ? localEmote : null}
        onPublishPresence={
          activeServer
            ? (payload: OutboundPresencePayload) => {
                publisherRef.current?.publish(payload);
              }
            : undefined
        }
        virtualMoveRef={virtualMoveRef}
        activeArena={activeArena}
        onArenaWaveClear={() => {
          if (!activeArena) return;
          if (activeArena.wave < activeArena.totalWaves) {
            sfxEngine.playLevelUp();
            setActiveArena({
              ...activeArena,
              wave: activeArena.wave + 1,
            });
          } else {
            const wonTier = activeArena.tier;
            const def = ARENA_TIERS.find((t) => t.tier === wonTier);
            const rewardTpl = def?.rewardItemId
              ? ITEM_TEMPLATES[def.rewardItemId]
              : undefined;
            setActiveArena(null);
            sfxEngine.playLevelUp();
            void updateSlot((s) => completeArenaTournament(s, wonTier));
            if (def) {
              setArenaToast({
                kind: 'victory',
                tierName: def.name,
                gold: def.rewardGold,
                rep: def.rewardRep,
                merit: def.rewardMerit,
                title: def.rewardTitle,
                itemTemplateId: rewardTpl?.templateId,
                itemName: rewardTpl?.name,
              });
            }
          }
        }}
        activeSpire={activeSpire}
        onSpireFloorClear={() => {
          if (!activeSpire) return;
          const clearedFloor = activeSpire.floor;
          setActiveSpire((prev) => (prev ? { ...prev, cleared: true } : null));
          void recordSpireFloor(clearedFloor);
        }}
        isModalOpen={
          Boolean(activeEntity) ||
          Boolean(fishingEntity) ||
          Boolean(drawerTab) ||
          mapOpen ||
          Boolean(metamorphosisCutscene)
        }
        onCombatStateChange={setInCombat}
        onSkillCooldownsChange={setSkillCooldowns}
        onSneakChange={setIsSneaking}
        onAssaultTownNpc={(npcName) => {
          void updateSlot((s) => ({
            ...s,
            character: {
              ...s.character,
              reputation: {
                ...s.character.reputation,
                infamy: s.character.reputation.infamy + 8,
                wantedHeat: (s.character.reputation.wantedHeat ?? 0) + 25,
              },
            },
            chronicles: [
              {
                id: `chronicle-${s.slotId}-assault-${Date.now()}`,
                day: s.worldState.day,
                hour: s.worldState.hour,
                locationId: s.worldState.currentLocationId,
                category: 'milestone' as const,
                text: `Assaulted ${npcName} in town! Guards are now hostile (+25 Wanted).`,
              },
              ...s.chronicles,
            ].slice(0, 100),
          }));
        }}
        onSentToJail={() => {
          void updateSlot((s) => arrestPlayerToJail(s));
        }}
        onSkirmishAssist={() => {
          sfxEngine.playCoin();
          void applyOutcome({
            goldDelta: 6,
            renownDelta: 2,
            xpDelta: 15,
            category: 'combat',
            chronicleText:
              'Assisted an overland Guard Patrol in a wilderness skirmish (+6g, +2 Renown).',
          });
        }}
        onInteractEntity={(entity) => {
          if (entity.kind === 'fishing_spot') {
            setFishingEntity(entity);
          } else {
            setActiveEntity(entity);
          }
        }}
        onStrikeEntity={handleStrikeEntity}
        onNearbyEntityChange={setNearbyEntity}
        onZoneTransition={(id, name) => void changeZone(id, name)}
        onMonsterDefeated={handleMonsterDefeated}
        onPlayerDamaged={handlePlayerDamaged}
        onUseActiveSkill={handleUseActiveSkill}
        onUseHotbarItem={handleUseHotbarItem}
      />

      {/* TOP-LEFT COLLAPSIBLE CHARACTER MEDALLION & VITALS */}
      <aside
        aria-label="Character Vitals"
        style={{
          top: 'max(0.65rem, env(safe-area-inset-top))',
          left: 'max(0.65rem, env(safe-area-inset-left))',
        }}
        className={`parchment-surface brass-bezel pointer-events-auto fixed z-20 transition-all ${
          profileMinimized ? 'w-36 p-1.5 sm:w-44 sm:p-2' : 'w-64 p-2.5 sm:w-72 sm:p-3'
        }`}
      >
        <button
          type="button"
          onClick={() => setProfileMinimized((p) => !p)}
          title={profileMinimized ? 'Expand Profile' : 'Minimize Profile'}
          className="keycap-iron absolute top-1.5 right-1.5 z-10 flex h-5 w-5 items-center justify-center text-[#F4EFE6]"
          aria-label={profileMinimized ? 'Expand Profile' : 'Minimize Profile'}
        >
          {profileMinimized ? (
            <Plus className="h-3 w-3 text-[#C99E4C]" />
          ) : (
            <Minus className="h-3 w-3 text-[#C99E4C]" />
          )}
        </button>

        {profileMinimized ? (
          <div className="flex items-center gap-2 pr-5">
            <div className="brass-bezel recessed-socket relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden">
              <PlayerPortraitCanvas
                race={character.race}
                equippedTool={equippedTool}
                bodyArmorTier={derivedStats.bodyArmorTier}
                hasShield={derivedStats.hasShield}
                weaponEnchantment={derivedStats.weaponEnchantment}
                size={36}
                scale={1.0}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <span className="truncate font-fell text-xs font-bold text-[#1E1B18]">
                  {character.name}
                </span>
                <span className="font-mono text-[9px] font-bold text-[#8B2635]">
                  Lv.{character.level}
                </span>
              </div>
              <div className="space-y-0.5">
                {[
                  {
                    pct: (character.vitals.hp / Math.max(1, character.vitals.maxHp)) * 100,
                    cls: 'bg-[#9E2B3B]',
                  },
                  {
                    pct: (character.vitals.mp / Math.max(1, character.vitals.maxMp)) * 100,
                    cls: 'bg-[#3B6291]',
                  },
                  {
                    pct:
                      (character.vitals.stamina /
                        Math.max(1, character.vitals.maxStamina)) *
                      100,
                    cls: 'bg-[#4A7352]',
                  },
                  { pct: character.vitals.hunger, cls: 'bg-[#C9913B]' },
                ].map((bar, i) => (
                  <div
                    key={i}
                    className="h-1 w-full overflow-hidden bg-[#241C18]/80"
                  >
                    <div
                      className={`h-full ${bar.cls}`}
                      style={{
                        width: `${Math.max(0, Math.min(100, bar.pct))}%`,
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-[#B8AC92] pr-5 pb-2.5">
              {/* Octagonal / Shield Portrait Frame */}
              <div className="brass-bezel recessed-socket relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden">
                <PlayerPortraitCanvas
                  race={character.race}
                  equippedTool={equippedTool}
                  bodyArmorTier={derivedStats.bodyArmorTier}
                  hasShield={derivedStats.hasShield}
                  weaponEnchantment={derivedStats.weaponEnchantment}
                  size={56}
                  scale={1.55}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-1">
                  <h1 className="truncate font-fell text-lg leading-tight font-bold text-[#1E1B18]">
                    {character.name}
                  </h1>
                  <button
                    type="button"
                    onClick={() => setDrawerTab('character')}
                    title={
                      hasUnspentPoints
                        ? 'Unspent Stat/Skill Points!'
                        : 'Open Character Folio [V]'
                    }
                    className={`wax-seal shrink-0 rounded-full border border-[#54121B] px-2 py-0.5 font-mono text-[10px] font-bold text-[#F4EFE6] transition-transform active:translate-y-[1px] ${
                      hasUnspentPoints ? 'animate-pulse ring-2 ring-[#C99E4C]' : ''
                    }`}
                  >
                    Lv.{character.level}
                  </button>
                </div>
                <p className="truncate text-xs italic text-[#5C5346]">
                  {raceName}
                  {(character.generation ?? 1) > 1
                    ? ` · Gen. ${character.generation}`
                    : ''}
                  {character.activeTitle ? ` · ${character.activeTitle}` : ''}
                </p>
              </div>
            </div>

            <div className="mt-2.5 space-y-1.5">
              <BrassVialBar
                label="HP"
                value={character.vitals.hp}
                max={character.vitals.maxHp}
                fillStyle="bg-gradient-to-r from-[#6E1A26] to-[#9E2B3B]"
                icon={<Heart className="h-2.5 w-2.5 text-[#8B2635]" />}
              />
              <BrassVialBar
                label="MP"
                value={character.vitals.mp}
                max={character.vitals.maxMp}
                fillStyle="bg-gradient-to-r from-[#233D5E] to-[#3B6291]"
                icon={<Sparkles className="h-2.5 w-2.5 text-[#2C4D75]" />}
              />
              <BrassVialBar
                label="Stamina"
                value={character.vitals.stamina}
                max={character.vitals.maxStamina}
                fillStyle="bg-gradient-to-r from-[#2B4631] to-[#4A7352]"
                icon={<Zap className="h-2.5 w-2.5 text-[#3A5A40]" />}
              />
              <BrassVialBar
                label={character.race === 'vampire' ? 'Blood Thirst' : 'Satiety'}
                value={character.vitals.hunger}
                max={100}
                fillStyle={
                  starving
                    ? 'bg-[#8B2635]'
                    : 'bg-gradient-to-r from-[#8F5D1B] to-[#C9913B]'
                }
                icon={<Utensils className="h-2.5 w-2.5 text-[#A67C37]" />}
                suffix="%"
              />
            </div>

            {/* Status Badges & Active Meal Buffs */}
            {(starving ||
              derivedStats.isOverburdened ||
              derivedStats.isVampireDaylight ||
              derivedStats.isVampireNight ||
              derivedStats.hasHomelandBlessing ||
              isSneaking ||
              (character.reputation.wantedHeat ?? 0) >= 15 ||
              character.reputation.infamy >= 10 ||
              character.reputation.outlawStatus ||
              (character.activeBuffs?.length ?? 0) > 0) && (
              <div className="mt-2 flex flex-wrap gap-1">
                {derivedStats.hasHomelandBlessing && (
                  <span
                    title={`${derivedStats.homelandTitle ?? 'Homeland Blessing'}: ${derivedStats.homelandDescription ?? ''}`}
                    className="inline-flex items-center gap-1 border border-[#C99E4C] bg-gradient-to-r from-[#A67C37] to-[#C99E4C] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#1E1B18] shadow-sm"
                  >
                    <Crown className="h-2.5 w-2.5" />
                    Homeland Blessing
                  </span>
                )}
                {((character.reputation.wantedHeat ?? 0) >= 15 ||
                  character.reputation.infamy >= 10) && (
                  <span className="border border-[#8B2635] bg-[#8B2635] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#F4EFE6]">
                    Wanted
                  </span>
                )}
                {character.reputation.outlawStatus && (
                  <span className="border border-[#A67C37] bg-[#1E1B18] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#C99E4C]">
                    Outlaw
                  </span>
                )}
                {isSneaking && (
                  <span className="border border-[#3A5A40] bg-[#3A5A40] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#F4EFE6]">
                    Sneaking
                  </span>
                )}
                {starving && (
                  <span className="border border-[#8B2635] bg-[#8B2635] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#F4EFE6]">
                    Starving
                  </span>
                )}
                {derivedStats.isOverburdened && (
                  <span className="border border-[#8B2635] bg-[#8B2635]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#8B2635]">
                    Overburdened
                  </span>
                )}
                {derivedStats.isVampireDaylight && (
                  <span className="border border-[#8B2635] bg-[#8B2635]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#8B2635]">
                    Daylight Burn
                  </span>
                )}
                {derivedStats.isVampireNight && (
                  <span className="border border-[#3A5A40] bg-[#3A5A40]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#3A5A40]">
                    Night Surge
                  </span>
                )}
                {(character.activeBuffs ?? []).map((buff) => (
                  <span
                    key={buff.id}
                    title={buff.description}
                    className="border border-[#A67C37] bg-[#A67C37]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#7A5C29]"
                  >
                    {buff.name} ({buff.remainingHours}h)
                  </span>
                ))}
              </div>
            )}
          </>
        )}
      </aside>

      {/* MIDDLE-LEFT TRANSLUCENT COMPANION / BOT PARTY PANEL */}
      {(slot.companions?.length ?? 0) > 0 && (
        <aside
          aria-label="Hired Companions"
          style={{
            left: 'max(0.65rem, env(safe-area-inset-left))',
            top: isMobileViewport ? 'max(4.5rem, calc(env(safe-area-inset-top) + 4rem))' : '50%',
          }}
          className={`pointer-events-auto fixed z-20 ${
            isMobileViewport
              ? ''
              : '-translate-y-1/2'
          }`}
        >
          {isMobileViewport && companionCollapsed ? (
            <button
              type="button"
              onClick={() => setCompanionCollapsed(false)}
              className="keycap-iron inline-flex items-center gap-1.5 border border-[#7A5C29] bg-[#1E1915]/85 px-2.5 py-1 font-display text-[10px] font-bold text-[#C99E4C]"
            >
              <span>Party ({slot.companions?.length ?? 0})</span>
            </button>
          ) : (
            <div className="w-44 space-y-2 border border-[#7A5C29]/60 bg-[#1E1915]/75 p-2 backdrop-blur-[1px] sm:w-48">
              {isMobileViewport && (
                <div className="flex items-center justify-between border-b border-[#7A5C29]/40 pb-1">
                  <span className="font-display text-[9px] font-bold uppercase text-[#C99E4C]">
                    Party ({slot.companions?.length ?? 0})
                  </span>
                  <button
                    type="button"
                    onClick={() => setCompanionCollapsed(true)}
                    className="font-mono text-[10px] text-[#C8BFA8]"
                  >
                    [–]
                  </button>
                </div>
              )}
              {(slot.companions ?? []).map((comp) => {
            const compProf = resolveNpcProfile(comp.name);
            const hpPct = Math.max(
              0,
              Math.min(100, (comp.hp / comp.maxHp) * 100)
            );
            const stance: CompanionStance = comp.stance ?? 'follow';
            const bond = comp.bond ?? 10;
            return (
              <div key={comp.id} className="space-y-1">
                <div className="flex items-center gap-2">
                  {compProf && <NpcPortraitCanvas profile={compProf} size={26} />}
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-[10px] font-semibold text-[#F4EFE6]">
                      <span className="truncate">{comp.name.split(' ')[0]}</span>
                      <span className="font-mono text-[9px] text-[#C99E4C]">
                        ♥{bond}
                      </span>
                    </div>
                    <div className="flex justify-between font-mono text-[9px] text-[#C8BFA8]">
                      <span>{comp.role.slice(0, 6).toUpperCase()}</span>
                      <span>
                        {comp.hp}/{comp.maxHp}
                      </span>
                    </div>
                    <div className="mt-0.5 h-1 w-full bg-[#140F0C]">
                      <div
                        className="h-full bg-[#4A7352]"
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-0.5">
                  {(['follow', 'hold', 'retreat'] as CompanionStance[]).map(
                    (mode) => {
                      const active = stance === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() =>
                            void updateSlot((s) =>
                              setCompanionStance(s, comp.id, mode)
                            )
                          }
                          className={`border px-1 py-0.5 font-mono text-[8px] font-bold uppercase transition-colors ${
                            active
                              ? 'border-[#C99E4C] bg-[#A67C37] text-[#1E1B18]'
                              : 'border-[#5C5346]/60 bg-[#140F0C]/70 text-[#C8BFA8] hover:border-[#A67C37]'
                          }`}
                        >
                          {mode}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            );
          })}
            </div>
          )}
        </aside>
      )}

      {/* TOP-RIGHT ASTROLABE SUNDIAL & STITCHED COIN POUCH */}
      <header
        style={{
          top: 'max(0.65rem, env(safe-area-inset-top))',
          right: 'max(0.65rem, env(safe-area-inset-right))',
        }}
        className="pointer-events-auto fixed z-20 flex flex-col items-end gap-1.5"
      >
        <div className="brass-bezel leather-binding flex flex-wrap items-center gap-2 px-2.5 py-1.5 text-[#F4EFE6] sm:gap-3 sm:px-3.5 sm:py-2">
          {/* Rotating Astrolabe Sundial */}
          <div className="flex items-center gap-2">
            <div className="brass-bezel relative flex h-8 w-8 items-center justify-center rounded-full bg-[#1E1915]">
              <div
                className="transition-transform duration-500"
                style={{ transform: `rotate(${dialAngle}deg)` }}
              >
                {daytime ? (
                  <Sun className="h-4 w-4 text-[#C99E4C]" />
                ) : (
                  <Moon className="h-4 w-4 text-[#A8B8D0]" />
                )}
              </div>
            </div>
            <div className="leading-tight">
              <div className="font-mono text-xs font-bold text-[#F4EFE6]">
                Day {worldState.day} &middot; {formatHour(worldState.hour)}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#C8BFA8]">
                <MapPin className="h-3 w-3 text-[#D96B27]" />
                <span className="font-display">
                  {worldState.dungeonState
                    ? `${DUNGEON_DEFS[worldState.dungeonState.dungeonId]?.name ?? 'Dungeon'} F${worldState.dungeonState.floor}`
                    : location
                      ? location.name
                      : worldState.currentLocationId}
                </span>
              </div>
            </div>
          </div>

          <WeatherBadge weather={worldState.weather} />

          {worldState.activeEvent &&
            (eventCollapsed || eventDismissedId === worldState.activeEvent.id) && (
              <button
                type="button"
                onClick={() => {
                  setEventDismissedId(null);
                  setEventCollapsed(false);
                }}
                title={`${worldState.activeEvent.title}: ${worldState.activeEvent.description}`}
                className="inline-flex items-center gap-1 border border-[#8B2635] bg-[#8B2635]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F4EFE6]"
              >
                <Flame className="h-3 w-3 text-[#E66B27]" />
              </button>
            )}

          {/* Stitched Coin Pouch */}
          <div
            title={`${Math.round(inventory.gold).toLocaleString()}g`}
            className="flex items-center gap-1.5 border border-dashed border-[#A67C37]/70 bg-[#1E1915] px-2.5 py-1 font-mono text-xs font-bold text-[#C99E4C] tabular-nums"
          >
            <Coins className="h-3.5 w-3.5 text-[#C99E4C]" />
            <span>{formatGold(inventory.gold)}</span>
          </div>
        </div>

        {/* Relocated Compact Menu, Audio & Save Toolbar */}
        {activeServer && (
          <div className="brass-bezel flex flex-wrap items-center gap-2 bg-[#241810]/95 px-2.5 py-1 text-[11px] text-[#F4EFE6]">
            <Globe className="h-3.5 w-3.5 text-[#C99E4C]" />
            <span className="font-display font-bold text-[#F4EFE6]">
              {activeServer.meta.name}
            </span>
            <span className="font-mono text-[10px] text-[#87C38F]">
              &bull; {Math.max(1, remotePlayers.filter((p) => p.online).length)} Online
            </span>
            {onlineSaveStatus !== 'idle' && (
              <span
                title={
                  onlineSaveStatus === 'error'
                    ? 'Offline — changes cached locally and will sync when reconnected'
                    : 'Cloud character progress sync'
                }
                className={`inline-flex items-center gap-1 font-mono text-[10px] ${
                  onlineSaveStatus === 'saving'
                    ? 'text-[#F7D046]'
                    : onlineSaveStatus === 'error'
                      ? 'text-[#E5484D]'
                      : 'text-[#C8BFA8]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    onlineSaveStatus === 'saving'
                      ? 'animate-pulse bg-[#F7D046]'
                      : onlineSaveStatus === 'error'
                        ? 'bg-[#E5484D]'
                        : 'bg-[#63C76A]'
                  }`}
                />
                <span>
                  {onlineSaveStatus === 'saving'
                    ? 'Saving...'
                    : onlineSaveStatus === 'error'
                      ? 'Sync Error'
                      : 'Saved'}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(activeServer.meta.id);
                  setCopiedServerId(true);
                  setTimeout(() => setCopiedServerId(false), 1600);
                } catch {
                  // ignore
                }
              }}
              title={`Copy Server ID (${activeServer.meta.id})`}
              className="inline-flex items-center gap-1 border border-[#7A5C29] bg-[#1E1915] px-1.5 py-0.5 font-mono text-[10px] text-[#C99E4C] hover:bg-[#2F241B]"
            >
              <span>{activeServer.meta.id}</span>
              {copiedServerId ? (
                <Check className="h-2.5 w-2.5 text-[#87C38F]" />
              ) : (
                <Copy className="h-2.5 w-2.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleExitToMenu()}
              title="Leave Server"
              className="inline-flex items-center gap-1 border border-[#8B2635] bg-[#3D141C] px-1.5 py-0.5 font-mono text-[10px] text-[#F4EFE6] hover:bg-[#571D28]"
            >
              <LogOut className="h-2.5 w-2.5" />
              <span className="hidden sm:inline">Leave</span>
            </button>
          </div>
        )}

        {isMobileViewport ? (
          <div className="relative flex items-center gap-1">
            {activeServer && (
              <>
                <QuickEmoteBar
                  compact
                  isOpen={emoteMenuOpen}
                  cooldownActive={emoteCooldown}
                  onToggle={() => {
                    setMobileMenuOpen(false);
                    setEmoteMenuOpen((p) => !p);
                  }}
                  onSelectEmote={(id) => void handleSelectEmote(id)}
                />
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setEmoteMenuOpen(false);
                    setChatOpen((prev) => {
                      const next = !prev;
                      if (next) setUnreadChatCount(0);
                      return next;
                    });
                  }}
                  className={`keycap-iron relative inline-flex items-center gap-1 px-2 py-1 font-display text-[10px] font-semibold ${
                    chatOpen ? 'border-[#C99E4C] text-[#C99E4C]' : 'text-[#EAE2D3]'
                  }`}
                >
                  <MessageSquare className="h-3 w-3 text-[#C99E4C]" />
                  <span>Chat</span>
                  {unreadChatCount > 0 && (
                    <span className="rounded-full bg-[#8B2635] px-1 font-mono text-[9px] font-bold text-[#F4EFE6]">
                      {unreadChatCount}
                    </span>
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setDrawerTab(null);
                setMobileMenuOpen(false);
                setMapOpen((prev) => !prev);
              }}
              className={`keycap-iron inline-flex items-center gap-1 px-2 py-1 font-display text-[10px] font-semibold ${
                mapOpen ? 'border-[#C99E4C] text-[#C99E4C]' : 'text-[#EAE2D3]'
              }`}
            >
              <MapIcon className="h-3 w-3 text-[#C99E4C]" />
              <span>Map</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              className="keycap-iron relative inline-flex items-center gap-1 px-2.5 py-1 font-display text-[10px] font-semibold text-[#F4EFE6]"
            >
              <Menu className="h-3.5 w-3.5 text-[#C99E4C]" />
              <span>Menu</span>
              {hasUnspentPoints && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#D96B27]" />
              )}
            </button>
            {mobileMenuOpen && (
              <div className="parchment-surface brass-bezel absolute top-full right-0 z-40 mt-1.5 flex w-44 flex-col gap-1 p-2 text-xs shadow-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setDrawerTab('character');
                  }}
                  className="flex items-center justify-between border border-[#B8AC92] bg-[#EAE2D3] px-2.5 py-1.5 font-display text-[11px] font-bold text-[#1E1B18]"
                >
                  <span>Folio &amp; Skills</span>
                  {hasUnspentPoints && (
                    <span className="h-2 w-2 rounded-full bg-[#D96B27]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setDrawerTab('inventory');
                  }}
                  className="border border-[#B8AC92] bg-[#EAE2D3] px-2.5 py-1.5 text-left font-display text-[11px] font-bold text-[#1E1B18]"
                >
                  Pack &amp; Gear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setDrawerTab('chronicle');
                  }}
                  className="border border-[#B8AC92] bg-[#EAE2D3] px-2.5 py-1.5 text-left font-display text-[11px] font-bold text-[#1E1B18]"
                >
                  Journal
                </button>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setBgmMuted(bgmEngine.toggleMute())}
                    className="flex-1 border border-[#B8AC92] bg-[#EAE2D3] px-2 py-1 font-mono text-[10px] font-bold text-[#1E1B18]"
                  >
                    BGM: {bgmMuted ? 'OFF' : 'ON'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSfxMuted(sfxEngine.toggleMute())}
                    className="flex-1 border border-[#B8AC92] bg-[#EAE2D3] px-2 py-1 font-mono text-[10px] font-bold text-[#1E1B18]"
                  >
                    SFX: {sfxMuted ? 'OFF' : 'ON'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTouchPad((p) => !p)}
                  className="border border-[#B8AC92] bg-[#EAE2D3] px-2.5 py-1 text-left font-mono text-[10px] font-bold text-[#1E1B18]"
                >
                  Touch Pad: {showTouchPad ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void handleExitToMenu();
                  }}
                  className="border border-[#54121B] bg-[#8B2635] px-2.5 py-1.5 text-left font-display text-[11px] font-bold text-[#F4EFE6]"
                >
                  {activeServer ? 'Leave Server' : 'Save & Exit'}
                </button>
              </div>
            )}
          </div>
        ) : (
        <div className="flex flex-wrap items-center justify-end gap-1">
          {activeServer && (
            <>
              <QuickEmoteBar
                isOpen={emoteMenuOpen}
                cooldownActive={emoteCooldown}
                onToggle={() => setEmoteMenuOpen((p) => !p)}
                onSelectEmote={(id) => void handleSelectEmote(id)}
              />
              <button
                type="button"
                onClick={() => {
                  setEmoteMenuOpen(false);
                  setChatOpen((prev) => {
                    const next = !prev;
                    if (next) setUnreadChatCount(0);
                    return next;
                  });
                }}
                className={`keycap-iron relative inline-flex items-center gap-1 px-2 py-1 font-display text-[10px] font-semibold ${
                  chatOpen ? 'border-[#C99E4C] text-[#C99E4C]' : 'text-[#EAE2D3]'
                }`}
              >
                <MessageSquare className="h-3 w-3 text-[#C99E4C]" />
                <span>Chat</span>
                {unreadChatCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-[#8B2635] px-1.5 font-mono text-[9px] font-bold text-[#F4EFE6]">
                    {unreadChatCount}
                  </span>
                )}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowTouchPad((prev) => !prev)}
            title="Toggle On-Screen Touch Controls"
            className={`keycap-iron inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] font-semibold ${
              showTouchPad ? 'border-[#C99E4C] text-[#C99E4C]' : 'text-[#C8BFA8]'
            }`}
          >
            <span>[PAD]</span>
          </button>
          <button
            type="button"
            onClick={() => setDrawerTab('character')}
            className={`keycap-iron relative inline-flex items-center gap-1 px-2 py-1 font-display text-[10px] font-semibold ${
              drawerTab === 'character'
                ? 'border-[#C99E4C] text-[#C99E4C]'
                : 'text-[#EAE2D3]'
            }`}
          >
            <User className="h-3 w-3 text-[#C99E4C]" />
            <span>[V] Folio</span>
            {hasUnspentPoints && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#D96B27]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setDrawerTab('chronicle')}
            className={`keycap-iron inline-flex items-center gap-1 px-2 py-1 font-display text-[10px] font-semibold ${
              drawerTab === 'chronicle'
                ? 'border-[#C99E4C] text-[#C99E4C]'
                : 'text-[#EAE2D3]'
            }`}
          >
            <ScrollText className="h-3 w-3 text-[#C99E4C]" />
            <span>[L] Journal</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDrawerTab(null);
              setMapOpen((prev) => !prev);
            }}
            className={`keycap-iron inline-flex items-center gap-1 px-2 py-1 font-display text-[10px] font-semibold ${
              mapOpen ? 'border-[#C99E4C] text-[#C99E4C]' : 'text-[#EAE2D3]'
            }`}
          >
            <MapIcon className="h-3 w-3 text-[#C99E4C]" />
            <span>[M] Map</span>
          </button>

          <button
            type="button"
            onClick={() => setBgmMuted(bgmEngine.toggleMute())}
            title={bgmMuted ? 'Unmute Music (BGM)' : 'Mute Music (BGM)'}
            className="keycap-iron inline-flex items-center px-1.5 py-1"
            aria-label={bgmMuted ? 'Unmute BGM' : 'Mute BGM'}
          >
            <Music
              className={`h-3 w-3 ${bgmMuted ? 'text-[#8B2635] opacity-60' : 'text-[#C99E4C]'}`}
            />
          </button>

          <button
            type="button"
            onClick={() => setSfxMuted(sfxEngine.toggleMute())}
            title={sfxMuted ? 'Unmute Audio SFX' : 'Mute Audio SFX'}
            className="keycap-iron inline-flex items-center px-1.5 py-1"
            aria-label={sfxMuted ? 'Unmute SFX' : 'Mute SFX'}
          >
            {sfxMuted ? (
              <VolumeX className="h-3 w-3 text-[#8B2635]" />
            ) : (
              <Volume2 className="h-3 w-3 text-[#3A5A40]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleExitToMenu()}
            disabled={isLoading}
            className="keycap-iron inline-flex items-center gap-1 px-2 py-1 font-display text-[10px] font-semibold text-[#F4EFE6] disabled:opacity-50"
          >
            <LogOut className="h-3 w-3 text-[#8B2635]" />
            <span>{activeServer ? '[ESC] Leave' : '[ESC] Save'}</span>
          </button>
        </div>
        )}

        {worldState.activeEvent &&
          !eventCollapsed &&
          eventDismissedId !== worldState.activeEvent.id && (
            <div className="parchment-surface brass-bezel flex max-w-xs items-start gap-2 px-3 py-1.5 text-right text-[11px]">
              <div className="flex-1">
                <span className="font-display font-bold text-[#8B2635]">
                  {worldState.activeEvent.title}:
                </span>{' '}
                <span className="italic text-[#5C5346]">
                  {worldState.activeEvent.description}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEventDismissedId(worldState.activeEvent?.id ?? null)
                }
                className="shrink-0 p-0.5 text-[#5C5346] hover:text-[#8B2635]"
                aria-label="Dismiss Event Banner"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
      </header>

      {/* BOTTOM-CENTER SQUARE QUICK SLOTS & OPTIONAL [?] CONTROLS */}
      <div
        style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        className="pointer-events-none fixed right-0 left-0 z-20 flex flex-col items-center gap-2 px-3"
      >
        {nearbyEntity && (
          <button
            type="button"
            onClick={() => setActiveEntity(nearbyEntity)}
            className="brass-bezel pointer-events-auto flex items-center gap-2 bg-[#281911]/95 px-3 py-1 text-[11px] text-[#F4EFE6] transition-transform hover:scale-[1.02] active:translate-y-[1px] sm:gap-2.5 sm:px-4 sm:py-1.5 sm:text-xs"
          >
            <span className="keycap-iron px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#C99E4C]">
              E
            </span>
            <span className="font-display font-bold">{nearbyEntity.name}</span>
            <span className="hidden text-[#C8BFA8] sm:inline">
              — {nearbyEntity.subtitle}
            </span>
          </button>
        )}

        {showTouchPad ? (
          /* Compact Mobile Bottom-Center Pill (Clear of Left Thumbstick & Right Action Arc) */
          <div className="pointer-events-auto flex items-center gap-1.5 border border-[#7A5C29]/80 bg-[#1E1915]/85 px-2 py-1 shadow-lg">
            {[0, 1].map((idx) => {
              const entry = hotbar[idx] ?? null;
              const isItem = Boolean(entry?.startsWith('item:'));
              const rawId = isItem && entry ? entry.slice(5) : '';
              const foundItem = isItem
                ? inventory.items.find((i) => i.templateId === rawId)
                : undefined;
              const itemTpl = isItem ? ITEM_TEMPLATES[rawId] : undefined;
              const displayItem =
                foundItem ??
                (itemTpl
                  ? { ...itemTpl, id: `hb-${idx}`, quantity: 0 }
                  : null);
              if (!displayItem) return null;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!foundItem}
                  onClick={() => {
                    if (foundItem) void useItem(foundItem.id);
                  }}
                  className="recessed-socket relative flex h-9 w-9 items-center justify-center border border-[#A67C37]/80 bg-[#211812] disabled:opacity-40"
                >
                  <ItemIconCanvas item={displayItem} size={24} />
                  {foundItem && foundItem.quantity > 1 && (
                    <span className="absolute right-0.5 bottom-0 bg-[#140F0C]/90 px-0.5 font-mono text-[8px] font-bold text-[#F4EFE6]">
                      {foundItem.quantity}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDrawerTab((p) => (p === 'inventory' ? null : 'inventory'))}
              title="Open Pack & Gear [I]"
              className="recessed-socket flex h-9 w-9 items-center justify-center gap-0.5 border border-[#C99E4C] bg-[#3A5A40] text-[#F4EFE6]"
            >
              <span className="h-1 w-1 bg-[#F4EFE6]" />
              <span className="h-1 w-1 bg-[#F4EFE6]" />
              <span className="h-1 w-1 bg-[#F4EFE6]" />
            </button>
          </div>
        ) : (
        <div className="pointer-events-auto flex items-center gap-2">
          {/* 3 Dedicated Active Skill Slots (Z, X, C) */}
          <div className="flex items-center gap-1.5">
            {(['Z', 'X', 'C'] as const).map((keyLabel, idx) => {
              const rawId = skillHotbar[idx] ?? null;
              const skillId = rawId
                ? rawId.startsWith('skill:')
                  ? rawId.slice(6)
                  : rawId
                : null;
              const skillDef = skillId ? SKILL_BY_ID[skillId] : undefined;
              const learned = skillId ? character.skills[skillId] : undefined;
              const cd = skillId ? (skillCooldowns[skillId] ?? 0) : 0;
              const cdPct =
                skillDef && skillDef.cooldownSec > 0
                  ? Math.min(100, (cd / skillDef.cooldownSec) * 100)
                  : 0;
              const insufficient =
                skillDef &&
                (character.vitals.mp < skillDef.mpCost ||
                  character.vitals.stamina < skillDef.staminaCost);

              return (
                <button
                  key={keyLabel}
                  type="button"
                  onClick={() => {
                    if (skillId && learned) {
                      window.dispatchEvent(
                        new CustomEvent('coa:cast-skill', { detail: skillId })
                      );
                    }
                  }}
                  onMouseEnter={(e) => {
                    if (skillDef) {
                      const costTxt = [
                        skillDef.mpCost > 0 ? `${skillDef.mpCost} MP` : null,
                        skillDef.staminaCost > 0
                          ? `${skillDef.staminaCost} STA`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ');
                      setHoveredQuickSlot({
                        title: `${skillDef.name}${learned ? ` (Lv.${learned.level})` : ' (Unlearned)'}`,
                        tag: `SKILL [${keyLabel}]`,
                        desc: `${skillDef.description} | ${costTxt} | CD: ${skillDef.cooldownSec}s`,
                        x: e.clientX,
                        y: e.clientY,
                      });
                    }
                  }}
                  onMouseMove={(e) =>
                    setHoveredQuickSlot((prev) =>
                      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
                    )
                  }
                  onMouseLeave={() => setHoveredQuickSlot(null)}
                  className={`recessed-socket relative flex h-12 w-12 items-center justify-center overflow-hidden border-2 transition-transform hover:scale-105 active:translate-y-[1px] ${
                    learned && !insufficient
                      ? 'border-[#8B2635] bg-[#281619]'
                      : 'border-[#7A5C29]/70 bg-[#211812]'
                  } ${skillDef && (!learned || insufficient) ? 'opacity-55' : ''}`}
                >
                  <span className="absolute top-0.5 left-1 z-10 font-mono text-[9px] font-bold leading-none text-[#E5C16C]">
                    {keyLabel}
                  </span>
                  {skillId && <SkillIconCanvas skillId={skillId} size={30} />}
                  {skillDef && (
                    <span className="absolute right-0.5 bottom-0.5 z-10 bg-[#140F0C]/90 px-1 font-mono text-[8px] font-bold leading-none text-[#92C5EB]">
                      {skillDef.mpCost > 0
                        ? `${skillDef.mpCost}M`
                        : `${skillDef.staminaCost}S`}
                    </span>
                  )}
                  {cd > 0 && (
                    <div
                      className="pointer-events-none absolute right-0 bottom-0 left-0 flex items-center justify-center bg-[#140F0C]/80 font-mono text-[10px] font-bold text-[#F4EFE6]"
                      style={{ height: `${cdPct}%` }}
                    >
                      {cd.toFixed(1)}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <span className="h-8 w-[1px] bg-[#A67C37]/60" />

          {/* 4 Item Quick Slots (1-4) */}
          {[0, 1, 2, 3].map((idx) => {
            const entry = hotbar[idx] ?? null;
            const isItem = Boolean(entry?.startsWith('item:'));
            const rawId = isItem && entry ? entry.slice(5) : '';
            const foundItem = isItem
              ? inventory.items.find((i) => i.templateId === rawId)
              : undefined;
            const itemTpl = isItem ? ITEM_TEMPLATES[rawId] : undefined;

            const displayItem =
              foundItem ??
              (itemTpl
                ? { ...itemTpl, id: `hud-qs-${rawId}`, quantity: 0 }
                : undefined);

            const handleQuickUse = () => {
              if (foundItem) {
                void useItem(foundItem.id);
              }
            };

            return (
              <button
                key={idx}
                type="button"
                onClick={handleQuickUse}
                onMouseEnter={(e) => {
                  if (displayItem) {
                    setHoveredQuickSlot({
                      title: displayItem.name,
                      tag: displayItem.category.toUpperCase(),
                      desc: displayItem.description,
                      x: e.clientX,
                      y: e.clientY,
                    });
                  }
                }}
                onMouseMove={(e) =>
                  setHoveredQuickSlot((prev) =>
                    prev ? { ...prev, x: e.clientX, y: e.clientY } : null
                  )
                }
                onMouseLeave={() => setHoveredQuickSlot(null)}
                className="recessed-socket relative flex h-12 w-12 items-center justify-center border-2 border-[#7A5C29] bg-[#211812] transition-transform hover:scale-105 active:translate-y-[1px]"
              >
                <span className="absolute top-0.5 left-1 font-mono text-[9px] font-bold leading-none text-[#C99E4C]">
                  {idx + 1}
                </span>
                {displayItem && <ItemIconCanvas item={displayItem} size={30} />}
                {foundItem && foundItem.quantity > 0 && (
                  <span className="absolute right-0.5 bottom-0.5 bg-[#140F0C]/90 px-1 font-mono text-[9px] font-bold leading-none text-[#F4EFE6] tabular-nums">
                    {foundItem.quantity}
                  </span>
                )}
              </button>
            );
          })}

          {/* Classic Three-Dot (...) Square Inventory Slot */}
          <button
            type="button"
            onClick={() =>
              setDrawerTab((prev) => (prev === 'inventory' ? null : 'inventory'))
            }
            onMouseEnter={(e) =>
              setHoveredQuickSlot({
                title: 'Open Pack & Gear [I]',
                tag: 'INVENTORY',
                desc: 'Inspect carried items, equip gear, and manage quick slots.',
                x: e.clientX,
                y: e.clientY,
              })
            }
            onMouseMove={(e) =>
              setHoveredQuickSlot((prev) =>
                prev ? { ...prev, x: e.clientX, y: e.clientY } : null
              )
            }
            onMouseLeave={() => setHoveredQuickSlot(null)}
            aria-label="Open Pack & Gear [I]"
            className={`recessed-socket relative flex h-12 w-12 items-center justify-center gap-1 border-2 transition-transform hover:scale-105 active:translate-y-[1px] ${
              drawerTab === 'inventory'
                ? 'border-[#C99E4C] bg-[#3A5A40]'
                : 'border-[#A67C37] bg-[#2D4732] hover:bg-[#3A5A40]'
            }`}
          >
            <span className="h-1.5 w-1.5 bg-[#F4EFE6] shadow-[1px_1px_0_#241C18]" />
            <span className="h-1.5 w-1.5 bg-[#F4EFE6] shadow-[1px_1px_0_#241C18]" />
            <span className="h-1.5 w-1.5 bg-[#F4EFE6] shadow-[1px_1px_0_#241C18]" />
          </button>

          <button
            type="button"
            onClick={() => setShowControls((p) => !p)}
            title="Toggle Controls Legend"
            className="keycap-iron flex h-8 w-8 items-center justify-center text-[#C99E4C]"
            aria-label="Toggle Controls Legend"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>
        )}

        {!showTouchPad && showControls && (
          <div className="parchment-surface brass-bezel px-3.5 py-1 font-mono text-[10px] text-[#5C5346]">
            <strong className="text-[#1E1B18]">WASD</strong> Move{' '}
            <span className="text-[#B8AC92]">|</span>{' '}
            <strong className="text-[#1E1B18]">SPACE</strong> Jump{' '}
            <span className="text-[#B8AC92]">|</span>{' '}
            <strong className="text-[#1E1B18]">Z/X/C</strong> Skills{' '}
            <span className="text-[#B8AC92]">|</span>{' '}
            <strong className="text-[#1E1B18]">1-4</strong> Items{' '}
            <span className="text-[#B8AC92]">|</span>{' '}
            <strong className="text-[#1E1B18]">V</strong> Folio{' '}
            <span className="text-[#B8AC92]">|</span>{' '}
            <strong className="text-[#1E1B18]">I</strong> Pack{' '}
            <span className="text-[#B8AC92]">|</span>{' '}
            <strong className="text-[#1E1B18]">E</strong> Interact
          </div>
        )}
      </div>

      {hoveredQuickSlot &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              left: Math.max(
                12,
                Math.min(window.innerWidth - 252, hoveredQuickSlot.x + 12)
              ),
              top: Math.max(12, hoveredQuickSlot.y - 105),
              zIndex: 9999,
              pointerEvents: 'none',
            }}
            className="parchment-surface brass-bezel w-[240px] p-2.5 text-xs shadow-[0_12px_26px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#B8AC92] pb-1">
              <span className="font-display font-bold text-[#1E1B18]">
                {hoveredQuickSlot.title}
              </span>
              <span className="border border-[#A67C37] bg-[#EAE2D3] px-1 font-mono text-[8px] font-bold text-[#8B2635]">
                {hoveredQuickSlot.tag}
              </span>
            </div>
            <p className="mt-1 text-[11px] italic leading-snug text-[#5C5346]">
              {hoveredQuickSlot.desc}
            </p>
          </div>,
          document.body
        )}

      {/* CONTEXTUAL WORLD INTERACTION MODAL */}
      <ModalErrorBoundary onReset={() => setActiveEntity(null)}>
        <InteractionModal
          entity={activeEntity}
          slot={slot}
          equippedTool={equippedTool}
          shopDiscountPct={derivedStats.shopDiscountPct}
          onClose={() => setActiveEntity(null)}
          onApplyOutcome={applyOutcome}
          onUpdateSlot={updateSlot}
          onDiscoverRace={(raceId) => discoverRace(raceId, slot.slotId)}
          onRetire={retireActiveCharacter}
          onTriggerMetamorphosis={(fromRace, toRace) =>
            setMetamorphosisCutscene({ fromRace, toRace })
          }
          onStartArena={(tier) => {
            const def = ARENA_TIERS.find((t) => t.tier === tier);
            const fee = getArenaEntryFee(slot, tier);
            if (!def || slot.inventory.gold < fee) return;
            void updateSlot((s) => ({
              ...s,
              inventory: { ...s.inventory, gold: s.inventory.gold - fee },
            }));
            setActiveEntity(null);
            setActiveArena({ tier, wave: 1, totalWaves: def.waves });
          }}
          activeSpire={activeSpire}
          onStartSpire={(startFloor) => {
            setActiveSpire({
              floor: startFloor,
              cleared: false,
              chestClaimed: false,
              shrineUsed: false,
              boon: null,
            });
            void updateSlot((s) => ({
              ...s,
              worldState: {
                ...s.worldState,
                currentLocationId: 'endless_spire',
              },
            }));
          }}
          onAscendSpire={() => {
            setActiveSpire((prev) =>
              prev
                ? {
                    ...prev,
                    floor: prev.floor + 1,
                    cleared: false,
                    chestClaimed: false,
                    shrineUsed: false,
                  }
                : null
            );
          }}
          onExtractSpire={() => {
            const floorReached = activeSpire?.floor ?? 1;
            setActiveSpire(null);
            setSpireToast(
              `Extracted from Endless Spire Floor ${floorReached} with all rewards! (Best: Floor ${Math.max(slot.spireHighestFloor ?? 0, floorReached)})`
            );
            void updateSlot((s) => ({
              ...s,
              worldState: {
                ...s.worldState,
                currentLocationId: 'abyssal_rift',
              },
            }));
          }}
          onClaimSpireChest={() => {
            setActiveSpire((prev) =>
              prev ? { ...prev, chestClaimed: true } : null
            );
          }}
          onUseSpireShrine={(choice) => {
            if (choice === 'heal') {
              void updateSlot((s) => ({
                ...s,
                character: {
                  ...s.character,
                  vitals: {
                    ...s.character.vitals,
                    hp: Math.min(
                      s.character.vitals.maxHp,
                      s.character.vitals.hp + Math.round(s.character.vitals.maxHp * 0.5)
                    ),
                    mp: Math.min(
                      s.character.vitals.maxMp,
                      s.character.vitals.mp + Math.round(s.character.vitals.maxMp * 0.5)
                    ),
                  },
                },
              }));
              setActiveSpire((prev) => (prev ? { ...prev, shrineUsed: true } : null));
            } else {
              setActiveSpire((prev) =>
                prev ? { ...prev, shrineUsed: true, boon: choice } : null
              );
            }
          }}
        />
      </ModalErrorBoundary>

      {worldState.currentLocationId === 'endless_spire' && activeSpire && (() => {
        const cfg = getSpireFloorConfig(activeSpire.floor);
        return (
          <div
            style={{ top: isMobileViewport ? 'max(3.6rem, calc(env(safe-area-inset-top) + 3rem))' : 'max(0.75rem, env(safe-area-inset-top))' }}
            className="pointer-events-none fixed inset-x-0 z-30 flex justify-center px-3"
          >
            <div className="parchment-surface brass-bezel px-3.5 py-1 text-center shadow-lg">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#8B2635]">
                FLOOR {activeSpire.floor} &mdash; BEST: {Math.max(slot.spireHighestFloor ?? 0, activeSpire.floor)}
              </div>
              <div className="font-mono text-[9px] text-[#5C5346]">
                {cfg.biome.name}
                {cfg.affix ? ` · ✦ ${cfg.affix.name}` : ''}
                {activeSpire.boon ? ` · Boon: +15% ${activeSpire.boon.toUpperCase()}` : ''}
              </div>
            </div>
          </div>
        );
      })()}

      {spireToast && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-50 -translate-x-1/2 px-4">
          <div
            onClick={() => setSpireToast(null)}
            className="pointer-events-auto cursor-pointer border-2 border-[#A67C37] bg-[#1E1915]/95 px-4 py-2 text-center font-mono text-xs text-[#F7D046] shadow-2xl"
          >
            {spireToast}
          </div>
        </div>
      )}

      {activeArena && (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-30 flex justify-center">
          <div className="parchment-surface brass-bezel px-5 py-1.5 text-center shadow-lg">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-[#8B2635]">
              War-Pit Arena: {activeArena.tier} &middot; Wave {activeArena.wave}/{activeArena.totalWaves}
            </div>
            <div className="font-mono text-[10px] text-[#5C5346]">
              Gate Locked &middot; Solo Combat (Non-Lethal)
            </div>
          </div>
        </div>
      )}

      {fishingEntity && (
        <FishingMiniGame
          entity={fishingEntity}
          slot={slot}
          onApplyOutcome={applyOutcome}
          onClose={() => setFishingEntity(null)}
        />
      )}

      {showTouchPad &&
        !activeEntity &&
        !fishingEntity &&
        !drawerTab &&
        !mapOpen &&
        !metamorphosisCutscene && (
          <MobileTouchControls
            virtualMoveRef={virtualMoveRef}
            hasNearbyInteractable={Boolean(nearbyEntity)}
            skillHotbar={skillHotbar}
            skillCooldowns={skillCooldowns}
          />
        )}

      {isNarrowPortrait && !portraitHintDismissed && (
        <div className="pointer-events-none fixed top-20 inset-x-0 z-40 flex justify-center px-4">
          <div
            onClick={() => setPortraitHintDismissed(true)}
            className="pointer-events-auto cursor-pointer border border-[#A67C37] bg-[#1E1915]/90 px-3 py-1.5 text-center font-mono text-[10px] text-[#EAE2D3] shadow-lg"
          >
            Rotate to landscape for the widest view (tap to dismiss)
          </div>
        </div>
      )}

      {multiTabWarning && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2">
          <div
            onClick={dismissMultiTabWarning}
            className="pointer-events-auto cursor-pointer border-2 border-[#A67C37] bg-[#3D141C]/95 px-4 py-2 text-center font-mono text-[11px] text-[#F4EFE6] shadow-xl"
          >
            ⚠ Another browser tab saved progress. Refresh this tab to avoid stale overwrites (click to dismiss).
          </div>
        </div>
      )}

      {arenaToast && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2">
          <div
            onClick={() => setArenaToast(null)}
            className={`pointer-events-auto cursor-pointer border-2 px-5 py-3 text-center shadow-2xl ${
              arenaToast.kind === 'victory'
                ? 'border-[#A67C37] bg-[#1E1915]/95'
                : 'border-[#8B2635] bg-[#241315]/95'
            }`}
          >
            {arenaToast.kind === 'victory' ? (
              <div className="space-y-1.5">
                <div className="font-display text-[11px] font-bold tracking-widest text-[#F7D046] uppercase">
                  ★ {arenaToast.tierName} Victory ★
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-xs text-[#F4EFE6]">
                  <span className="text-[#F7D046]">+{arenaToast.gold}g</span>
                  <span className="text-[#87C38F]">+{arenaToast.rep} Rep Grog-Krag</span>
                  <span className="text-[#C99E4C]">+{arenaToast.merit} Guild Merit</span>
                </div>
                {arenaToast.title && (
                  <div className="font-display text-xs font-bold text-[#F4EFE6]">
                    New Title Unlocked:{' '}
                    <span className="text-[#F7D046]">&ldquo;{arenaToast.title}&rdquo;</span>
                  </div>
                )}
                {arenaToast.itemTemplateId && ITEM_TEMPLATES[arenaToast.itemTemplateId] && (
                  <div className="mx-auto inline-flex items-center gap-2 border border-[#7A5C29] bg-[#2A2018] px-2.5 py-1 text-xs text-[#F4EFE6]">
                    <ItemIconCanvas
                      item={{
                        ...ITEM_TEMPLATES[arenaToast.itemTemplateId],
                        id: `toast-${arenaToast.itemTemplateId}`,
                        quantity: 1,
                      }}
                      size={22}
                    />
                    <span>Arena Reward: {arenaToast.itemName}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                <div className="font-display text-xs font-bold tracking-wider text-[#E88A96] uppercase">
                  Defeated in {arenaToast.tierName}
                </div>
                <div className="font-mono text-[11px] text-[#EAE2D3]">
                  Pulled safely outside the gate at 1 HP (Ironman intact).
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {achievementToasts.length > 0 && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2">
          {achievementToasts.map((toast) => (
            <div
              key={toast.id}
              onClick={() => dismissAchievementToast(toast.id)}
              className="pointer-events-auto cursor-pointer border-2 border-[#A67C37] bg-[#1E1915]/95 px-4 py-2 text-center shadow-xl"
            >
              <div className="font-display text-[10px] font-bold tracking-widest text-[#F7D046] uppercase">
                ★ Deed Unlocked ★
              </div>
              <div className="font-display text-sm font-bold text-[#F4EFE6]">
                {toast.name}
              </div>
              <div className="font-mono text-[10px] text-[#C99E4C]">
                Title Earned: &ldquo;{toast.titleReward}&rdquo;
              </div>
            </div>
          ))}
        </div>
      )}

      {metamorphosisCutscene && (
        <MetamorphosisCutscene
          fromRace={metamorphosisCutscene.fromRace}
          toRace={metamorphosisCutscene.toRace}
          onComplete={() => setMetamorphosisCutscene(null)}
        />
      )}

      {tradeToast && (
        <div className="pointer-events-none fixed top-14 left-1/2 z-50 -translate-x-1/2 px-3">
          <div
            onClick={() => setTradeToast(null)}
            className={`pointer-events-auto cursor-pointer border-2 px-4 py-2 text-center font-mono text-xs shadow-2xl ${
              tradeToast.isError
                ? 'border-[#8B2635] bg-[#3D141C]/95 text-[#F4EFE6]'
                : 'border-[#A67C37] bg-[#1E1915]/95 text-[#F7D046]'
            }`}
          >
            {tradeToast.text}
          </div>
        </div>
      )}

      {/* INCOMING ONLINE TRADE / GIFT INVITE BANNER */}
      {activeServer &&
        currentUid &&
        (() => {
          const invite = serverTrades.find(
            (t) => t.status === 'pending' && t.toUid === currentUid
          );
          if (!invite) return null;
          return (
            <div className="pointer-events-none fixed top-24 left-1/2 z-50 -translate-x-1/2 px-3">
              <div className="parchment-surface brass-bezel pointer-events-auto flex flex-wrap items-center justify-center gap-3 px-4 py-2 text-xs text-[#1E1B18] shadow-2xl">
                <span className="font-display font-bold">
                  {invite.fromName}{' '}
                  {invite.mode === 'gift'
                    ? 'wants to send you a gift'
                    : 'wants to trade'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void respondTrade(activeServer.meta.id, invite.id, true)
                    }
                    className="brass-bezel bg-[#3A5A40] px-2.5 py-1 font-display text-[10px] font-bold uppercase text-[#F4EFE6] hover:bg-[#497050]"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void respondTrade(activeServer.meta.id, invite.id, false)
                    }
                    className="border border-[#8B2635] bg-[#3D141C] px-2.5 py-1 font-display text-[10px] font-bold uppercase text-[#F4EFE6] hover:bg-[#571D28]"
                  >
                    Decline
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* PARCHMENT LEDGER DRAWERS ([V], [I], [L]) */}
      <ModalErrorBoundary onReset={() => setDrawerTab(null)}>
        <LedgerDrawers
          activeTab={drawerTab}
          slot={slot}
          onClose={() => setDrawerTab(null)}
          isOnlineMode={Boolean(activeServer)}
          onlinePlayers={remotePlayers}
          currentUid={currentUid}
          pendingInviteCount={
            serverTrades.filter(
              (t) => t.status === 'pending' && t.toUid === currentUid
            ).length
          }
          onStartTrade={
            activeServer && currentUid
              ? (target, mode) => {
                  setDrawerTab(null);
                  const targetName =
                    target.characterName || target.name || 'Traveler';
                  void requestTrade(activeServer.meta.id, {
                    fromUid: currentUid,
                    fromName: character.name,
                    toUid: target.uid,
                    toName: targetName,
                    mode,
                  })
                    .then(() => {
                      setTradeToast({
                        text:
                          mode === 'gift'
                            ? `Gift invitation sent to ${targetName}.`
                            : `Trade request sent to ${targetName}.`,
                      });
                    })
                    .catch((err) => {
                      setTradeToast({
                        text:
                          err instanceof Error
                            ? err.message
                            : 'Failed to send trade request.',
                        isError: true,
                      });
                    });
                }
              : undefined
          }
        />
      </ModalErrorBoundary>

      {activeServer &&
        currentUid &&
        (() => {
          const activeTrade = serverTrades.find(
            (t) =>
              t.status === 'open' ||
              (t.status === 'pending' && t.fromUid === currentUid)
          );
          if (!activeTrade) return null;
          const side = activeTrade.fromUid === currentUid ? 'A' : 'B';
          return (
            <TradeModal
              trade={activeTrade}
              currentUid={currentUid}
              slot={slot}
              onUpdateOffer={(items, gold) =>
                updateTradeOffer(activeServer.meta.id, activeTrade.id, side, {
                  items,
                  gold,
                })
              }
              onToggleLock={(locked) =>
                toggleTradeLock(
                  activeServer.meta.id,
                  activeTrade.id,
                  side,
                  locked
                )
              }
              onConfirm={() =>
                confirmTrade(activeServer.meta.id, activeTrade.id, side)
              }
              onCancel={() =>
                cancelTrade(activeServer.meta.id, activeTrade.id)
              }
            />
          );
        })()}

      {/* PARCHMENT REGION MAP ([M]) */}
      <ModalErrorBoundary onReset={() => setMapOpen(false)}>
        <RegionMapModal
          isOpen={mapOpen}
          currentZoneId={worldState.currentLocationId}
          playerRace={character.race}
          bounties={slot.bounties}
          onClose={() => setMapOpen(false)}
        />
      </ModalErrorBoundary>

      {activeServer && (
        <ServerChatDrawer
          isOpen={chatOpen}
          onClose={() => setChatOpen(false)}
          messages={chatMessages}
          currentUid={currentUid}
          onSendMessage={async (text) => {
            if (!currentUid) return;
            await sendServerChatMessage(
              activeServer.meta.id,
              currentUid,
              character.name,
              text
            );
          }}
        />
      )}
    </div>
  );
}
