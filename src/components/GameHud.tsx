import { useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  Cloud,
  CloudFog,
  CloudRain,
  Coins,
  Flame,
  Heart,
  LogOut,
  Map as MapIcon,
  MapPin,
  Moon,
  Music,
  ScrollText,
  Sparkles,
  Sun,
  User,
  Utensils,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { bgmEngine } from '../core/audio/bgmEngine';
import { sfxEngine } from '../core/audio/sfxEngine';
import { ITEM_TEMPLATES } from '../core/data/items';
import { LOCATIONS } from '../core/data/locations';
import { RACE_BY_ID } from '../core/data/races';
import { SKILL_BY_ID } from '../core/data/skills';
import { computeDerivedStats } from '../core/engine/derivedStats';
import { clamp, isStarvationImmune } from '../core/engine/worldActions';
import type { SaveSlotData, WeatherType } from '../core/types/saveSlot';
import type { WorldEntity } from '../core/world/ashfordMap';
import type { MonsterArchetype } from '../core/world/monsters';
import { useSlotManager } from '../store/useSlotManager';
import { LedgerDrawers, type DrawerTab } from './hud/LedgerDrawers';
import { RegionMapModal } from './hud/RegionMapModal';
import { GameWorldCanvas } from './world/GameWorldCanvas';
import { InteractionModal } from './world/InteractionModal';

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

function isDaytime(hour: number): boolean {
  return hour >= 6 && hour < 19;
}

function WeatherBadge({ weather }: { weather: WeatherType }) {
  const iconClass = 'h-3 w-3 text-[#5C5346]';
  let icon = <Cloud className={iconClass} />;
  if (weather === 'clear') icon = <Sun className="h-3 w-3 text-[#A67C37]" />;
  if (weather === 'rain') icon = <CloudRain className={iconClass} />;
  if (weather === 'fog') icon = <CloudFog className={iconClass} />;
  if (weather === 'ashfall') icon = <Flame className="h-3 w-3 text-[#8B2635]" />;

  return (
    <span className="inline-flex items-center gap-1 border border-[#C8BFA8] bg-[#EAE2D3] px-1.5 py-0.5 text-[11px] capitalize text-[#5C5346]">
      {icon}
      <span>{weather}</span>
    </span>
  );
}

function CompactBar({
  label,
  value,
  max,
  barColor,
  icon,
  suffix = '',
}: {
  label: string;
  value: number;
  max: number;
  barColor: string;
  icon: React.ReactNode;
  suffix?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="mb-0.5 flex items-center justify-between text-[10px]">
        <span className="flex items-center gap-1 font-semibold uppercase tracking-wider text-[#5C5346]">
          {icon}
          {label}
        </span>
        <span className="font-mono text-[#1E1B18]">
          {value}/{max}
          {suffix}
        </span>
      </div>
      <div className="h-1.5 w-full border border-[#C8BFA8] bg-[#EAE2D3]">
        <div
          className={`h-full transition-all duration-200 ${barColor}`}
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
    saveAndReturnToSlots,
    applyOutcome,
    useItem,
    changeZone,
    recordCombatVictory,
    recordPlayerDefeat,
    discoverRace,
    updateSlot,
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
  const hotbar = character.hotbar ?? [
    null,
    null,
    'item:stale_bread',
    'item:linen_bandage',
  ];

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
        } else if (mapOpen) {
          setMapOpen(false);
        } else if (drawerTab) {
          setDrawerTab(null);
        } else {
          void saveAndReturnToSlots();
        }
        return;
      }

      if (activeEntity) return;

      if (key === 'c') {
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
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeEntity, drawerTab, mapOpen, saveAndReturnToSlots]);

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
      const qty = equippedTool === 'pickaxe' ? 2 : 1;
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
      .filter((d) => Math.random() < d.chance)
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
    }
  };

  const handlePlayerDamaged = (damage: number) => {
    if (character.vitals.hp - damage <= 0) {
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

  const renderHotbarLabel = (entry: string | null) => {
    if (!entry) return 'Empty';
    if (entry.startsWith('skill:')) {
      const sid = entry.slice(6);
      const known = character.skills[sid];
      const def = SKILL_BY_ID[sid];
      if (!known || !def) return `${def?.name ?? sid} (Locked)`;
      return def.name;
    }
    if (entry.startsWith('item:')) {
      const tid = entry.slice(5);
      const found = inventory.items.find((i) => i.templateId === tid);
      const tpl = ITEM_TEMPLATES[tid];
      return found ? `${found.name} (${found.quantity})` : `${tpl?.name ?? tid} (0)`;
    }
    return entry;
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none bg-[#2A2521] text-[#1E1B18]">
      {/* 100% FULLSCREEN 2D WORLD CANVAS */}
      <GameWorldCanvas
        zoneId={worldState.currentLocationId}
        race={character.race}
        equippedTool={equippedTool}
        derivedStats={derivedStats}
        skills={character.skills}
        intStat={character.stats.int}
        mp={character.vitals.mp}
        stamina={character.vitals.stamina}
        hotbar={hotbar}
        companions={slot.companions ?? []}
        bounties={slot.bounties ?? []}
        isBloodMoonNight={
          worldState.activeEvent?.kind === 'blood_moon' && !daytime
        }
        worldHour={worldState.hour}
        weather={worldState.weather}
        hostileGuards={character.reputation.infamy >= 10}
        agiStat={character.stats.agi}
        isModalOpen={Boolean(activeEntity) || Boolean(drawerTab) || mapOpen}
        onCombatStateChange={setInCombat}
        onSneakChange={setIsSneaking}
        onSentToJail={() => {
          void updateSlot((s) => ({
            ...s,
            worldState: {
              ...s.worldState,
              currentLocationId: 'town_jail',
            },
            chronicles: [
              {
                id: `chronicle-${s.slotId}-jailed-${Date.now()}`,
                day: s.worldState.day,
                hour: s.worldState.hour,
                locationId: 'town_jail',
                category: 'milestone' as const,
                text: 'Apprehended by Town Guards and thrown into Ashford Town Jail!',
              },
              ...s.chronicles,
            ].slice(0, 100),
          }));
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
        onInteractEntity={(entity) => setActiveEntity(entity)}
        onStrikeEntity={handleStrikeEntity}
        onNearbyEntityChange={setNearbyEntity}
        onZoneTransition={(id, name) => void changeZone(id, name)}
        onMonsterDefeated={handleMonsterDefeated}
        onPlayerDamaged={handlePlayerDamaged}
        onUseActiveSkill={handleUseActiveSkill}
        onUseHotbarItem={handleUseHotbarItem}
      />

      {/* TOP-LEFT FLOATING COMPACT STATUS */}
      <aside
        aria-label="Character Vitals"
        className="pointer-events-auto fixed top-3 left-3 z-20 w-64 border border-[#C8BFA8] bg-[#F4EFE6]/93 p-3 shadow-[0_4px_14px_rgba(30,27,24,0.22)]"
      >
        <div className="flex items-start justify-between gap-2 border-b border-[#C8BFA8] pb-2">
          <div className="min-w-0">
            <h1 className="truncate font-display text-sm font-bold text-[#1E1B18]">
              {character.name}
            </h1>
            <p className="truncate text-[11px] text-[#5C5346]">
              {raceName}
              {character.activeTitle ? ` · ${character.activeTitle}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDrawerTab('character')}
            title={
              hasUnspentPoints
                ? 'Unspent Stat/Skill Points!'
                : 'Open Character Sheet [C]'
            }
            className={`shrink-0 border px-2 py-0.5 font-mono text-[11px] font-bold transition-colors ${
              hasUnspentPoints
                ? 'animate-pulse border-[#A67C37] bg-[#8B2635] text-[#F4EFE6] shadow-[0_0_10px_rgba(166,124,55,0.65)]'
                : 'border-[#C8BFA8] bg-[#EAE2D3] text-[#1E1B18]'
            }`}
          >
            LVL {character.level}
          </button>
        </div>

        <div className="mt-2 space-y-1.5">
          <CompactBar
            label="HP"
            value={character.vitals.hp}
            max={character.vitals.maxHp}
            barColor="bg-[#8B2635]"
            icon={<Heart className="h-2.5 w-2.5 text-[#8B2635]" />}
          />
          <CompactBar
            label="MP"
            value={character.vitals.mp}
            max={character.vitals.maxMp}
            barColor="bg-[#4B5D67]"
            icon={<Sparkles className="h-2.5 w-2.5 text-[#4B5D67]" />}
          />
          <CompactBar
            label="Stamina"
            value={character.vitals.stamina}
            max={character.vitals.maxStamina}
            barColor="bg-[#3A5A40]"
            icon={<Zap className="h-2.5 w-2.5 text-[#3A5A40]" />}
          />
          <CompactBar
            label={character.race === 'vampire' ? 'Blood Thirst' : 'Satiety'}
            value={character.vitals.hunger}
            max={100}
            barColor={starving ? 'bg-[#8B2635]' : 'bg-[#A67C37]'}
            icon={<Utensils className="h-2.5 w-2.5 text-[#A67C37]" />}
            suffix="%"
          />
        </div>

        {derivedStats.isVampireDaylight && (
          <div className="mt-1.5 border border-[#8B2635] bg-[#8B2635]/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#8B2635]">
            Daylight Burn (-15% Stats)
          </div>
        )}
        {derivedStats.isVampireNight && (
          <div className="mt-1.5 border border-[#3A5A40] bg-[#3A5A40]/15 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#3A5A40]">
            Night Surge (+20% DMG)
          </div>
        )}

        {starving && (
          <div className="mt-2 border border-[#8B2635] bg-[#8B2635]/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#8B2635]">
            Starving! Eat food soon
          </div>
        )}
        {derivedStats.isOverburdened && (
          <div className="mt-1.5 border border-[#A67C37] bg-[#A67C37]/15 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#8B2635]">
            Overburdened ({derivedStats.equippedWeight.toFixed(1)}/
            {derivedStats.strWeightThreshold.toFixed(1)} st)
          </div>
        )}
      </aside>

      {/* TOP-RIGHT WORLD & QUICK MENU BAR */}
      <header className="pointer-events-auto fixed top-3 right-3 z-20 flex flex-col items-end gap-2">
        <div className="flex flex-wrap items-center gap-2.5 border border-[#C8BFA8] bg-[#F4EFE6]/93 px-3 py-2 shadow-[0_4px_14px_rgba(30,27,24,0.22)]">
          <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-[#1E1B18]">
            {daytime ? (
              <Sun className="h-3.5 w-3.5 text-[#A67C37]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[#5C5346]" />
            )}
            <span>
              Day {worldState.day} | {formatHour(worldState.hour)}
            </span>
          </div>

          <WeatherBadge weather={worldState.weather} />

          <div className="hidden items-center gap-1 text-xs font-semibold text-[#1E1B18] sm:flex">
            <MapPin className="h-3.5 w-3.5 text-[#8B2635]" />
            <span className="font-display">
              {location ? location.name : worldState.currentLocationId}
            </span>
          </div>

          <div className="flex items-center gap-1 border-l border-[#C8BFA8] pl-2.5 font-mono text-xs font-bold text-[#1E1B18]">
            <Coins className="h-3.5 w-3.5 text-[#A67C37]" />
            <span>{inventory.gold}g</span>
          </div>
        </div>

        <nav
          aria-label="Ledger Quick Menus"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => setDrawerTab('character')}
            className={`relative inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-semibold shadow-sm transition-colors ${
              drawerTab === 'character'
                ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                : 'border-[#C8BFA8] bg-[#F4EFE6]/93 text-[#1E1B18] hover:bg-[#EAE2D3]'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>[C] Character</span>
            {hasUnspentPoints && (
              <span className="h-2 w-2 rounded-full bg-[#A67C37]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setDrawerTab('inventory')}
            className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-semibold shadow-sm transition-colors ${
              drawerTab === 'inventory'
                ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                : 'border-[#C8BFA8] bg-[#F4EFE6]/93 text-[#1E1B18] hover:bg-[#EAE2D3]'
            }`}
          >
            <Backpack className="h-3.5 w-3.5" />
            <span>[I] Pack</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerTab('chronicle')}
            className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-semibold shadow-sm transition-colors ${
              drawerTab === 'chronicle'
                ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                : 'border-[#C8BFA8] bg-[#F4EFE6]/93 text-[#1E1B18] hover:bg-[#EAE2D3]'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5" />
            <span>[L] Chronicle</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDrawerTab(null);
              setMapOpen((prev) => !prev);
            }}
            className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-semibold shadow-sm transition-colors ${
              mapOpen
                ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                : 'border-[#C8BFA8] bg-[#F4EFE6]/93 text-[#1E1B18] hover:bg-[#EAE2D3]'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>[M] Map</span>
          </button>

          <button
            type="button"
            onClick={() => setBgmMuted(bgmEngine.toggleMute())}
            title={bgmMuted ? 'Unmute Music (BGM)' : 'Mute Music (BGM)'}
            className="inline-flex items-center gap-1 border border-[#C8BFA8] bg-[#F4EFE6]/93 px-2 py-1.5 text-xs font-semibold text-[#1E1B18] shadow-sm transition-colors hover:bg-[#EAE2D3]"
            aria-label={bgmMuted ? 'Unmute BGM' : 'Mute BGM'}
          >
            <Music
              className={`h-3.5 w-3.5 ${bgmMuted ? 'text-[#8B2635] opacity-50' : 'text-[#A67C37]'}`}
            />
          </button>

          <button
            type="button"
            onClick={() => setSfxMuted(sfxEngine.toggleMute())}
            title={sfxMuted ? 'Unmute Audio SFX' : 'Mute Audio SFX'}
            className="inline-flex items-center gap-1 border border-[#C8BFA8] bg-[#F4EFE6]/93 px-2 py-1.5 text-xs font-semibold text-[#1E1B18] shadow-sm transition-colors hover:bg-[#EAE2D3]"
            aria-label={sfxMuted ? 'Unmute SFX' : 'Mute SFX'}
          >
            {sfxMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#8B2635]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#3A5A40]" />
            )}
          </button>

          <button
            type="button"
            onClick={saveAndReturnToSlots}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 border border-[#1E1B18] bg-[#F4EFE6]/93 px-2.5 py-1.5 text-xs font-semibold text-[#1E1B18] shadow-sm transition-colors hover:bg-[#1E1B18] hover:text-[#F4EFE6] disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>[ESC] Save &amp; Slots</span>
          </button>
        </nav>

        {worldState.activeEvent && (
          <div className="max-w-xs border border-[#8B2635] bg-[#F4EFE6]/95 px-2.5 py-1 text-right text-[11px] shadow-sm">
            <span className="font-display font-bold text-[#8B2635]">
              {worldState.activeEvent.title}:
            </span>{' '}
            <span className="text-[#5C5346]">
              {worldState.activeEvent.description}
            </span>
          </div>
        )}
      </header>

      {/* BOTTOM-CENTER HOTBAR, CONTEXT PROMPT & CONTROL PILL */}
      <div className="pointer-events-none fixed right-0 bottom-3 left-0 z-20 flex flex-col items-center gap-1.5 px-3">
        {nearbyEntity && (
          <button
            type="button"
            onClick={() => setActiveEntity(nearbyEntity)}
            className="pointer-events-auto flex items-center gap-2 border border-[#A67C37] bg-[#1E1B18]/92 px-3.5 py-1.5 text-xs text-[#F4EFE6] shadow-md transition-transform hover:scale-[1.02]"
          >
            <span className="border border-[#A67C37] bg-[#8B2635] px-1.5 py-0.5 font-mono text-[10px] font-bold">
              E
            </span>
            <span className="font-display font-semibold">
              {nearbyEntity.name}
            </span>
            <span className="hidden text-[#C8BFA8] sm:inline">
              — {nearbyEntity.subtitle}
            </span>
          </button>
        )}

        {/* 1-4 Hotbar */}
        <div className="pointer-events-auto flex flex-wrap justify-center gap-1.5">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="flex items-center gap-1.5 border border-[#C8BFA8] bg-[#F4EFE6]/92 px-2.5 py-1 font-mono text-[10px] text-[#1E1B18] shadow-sm"
            >
              <span className="border border-[#C8BFA8] bg-[#EAE2D3] px-1 font-bold text-[#8B2635]">
                {idx + 1}
              </span>
              <span className="max-w-[115px] truncate">
                {renderHotbarLabel(hotbar[idx] ?? null)}
              </span>
            </div>
          ))}
        </div>

        <div className="border border-[#C8BFA8] bg-[#F4EFE6]/92 px-4 py-1.5 font-mono text-[11px] text-[#5C5346] shadow-[0_2px_10px_rgba(30,27,24,0.2)]">
          <strong className="text-[#1E1B18]">WASD</strong>: Move{' '}
          <span className="text-[#C8BFA8]">|</span>{' '}
          <strong className="text-[#1E1B18]">SPACE</strong>: Jump{' '}
          <span className="text-[#C8BFA8]">|</span>{' '}
          <strong className="text-[#1E1B18]">CLICK/J</strong>: Strike{' '}
          <span className="text-[#C8BFA8]">|</span>{' '}
          <strong className="text-[#1E1B18]">SHIFT</strong>: Sneak{' '}
          {isSneaking && (
            <span className="border border-[#3A5A40] bg-[#3A5A40] px-1 text-[10px] text-[#F4EFE6]">
              ON
            </span>
          )}{' '}
          <span className="text-[#C8BFA8]">|</span>{' '}
          <strong className="text-[#1E1B18]">1-4</strong>: Skills/Items{' '}
          <span className="text-[#C8BFA8]">|</span>{' '}
          <strong className="text-[#1E1B18]">E</strong>: Interact
        </div>
      </div>

      {/* CONTEXTUAL WORLD INTERACTION MODAL */}
      <InteractionModal
        entity={activeEntity}
        slot={slot}
        equippedTool={equippedTool}
        shopDiscountPct={derivedStats.shopDiscountPct}
        onClose={() => setActiveEntity(null)}
        onApplyOutcome={applyOutcome}
        onUpdateSlot={updateSlot}
        onDiscoverRace={(raceId) => discoverRace(raceId, slot.slotId)}
      />

      {/* PARCHMENT LEDGER DRAWERS ([C], [I], [L]) */}
      <LedgerDrawers
        activeTab={drawerTab}
        slot={slot}
        onClose={() => setDrawerTab(null)}
      />

      {/* PARCHMENT REGION MAP ([M]) */}
      <RegionMapModal
        isOpen={mapOpen}
        currentZoneId={worldState.currentLocationId}
        onClose={() => setMapOpen(false)}
      />
    </div>
  );
}
