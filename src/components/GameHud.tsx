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
import { DUNGEON_DEFS } from '../core/engine/dungeonEngine';
import {
  clamp,
  formatGold,
  isStarvationImmune,
} from '../core/engine/worldActions';
import type { SaveSlotData, WeatherType } from '../core/types/saveSlot';
import type { WorldEntity } from '../core/world/ashfordMap';
import type { MonsterArchetype } from '../core/world/monsters';
import { useSlotManager } from '../store/useSlotManager';
import { LedgerDrawers, type DrawerTab } from './hud/LedgerDrawers';
import { resolveNpcProfile } from '../core/render/npcVisualProfiles';
import { NpcPortraitCanvas, PlayerPortraitCanvas } from './hud/PixelPreviews';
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
    <div>
      <div className="mb-0.5 flex items-center justify-between text-[10px]">
        <span className="flex items-center gap-1 font-display font-semibold uppercase tracking-wider text-[#5C5346]">
          {icon}
          {label}
        </span>
        <span className="font-mono font-semibold text-[#1E1B18]">
          {value}/{max}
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
    saveAndReturnToSlots,
    applyOutcome,
    useItem,
    changeZone,
    recordCombatVictory,
    recordPlayerDefeat,
    retireActiveCharacter,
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
    <div className="relative h-screen w-screen overflow-hidden select-none bg-[#1E1915] text-[#1E1B18]">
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
        dungeonState={worldState.dungeonState}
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

      {/* TOP-LEFT CHARACTER MEDALLION & BRASS-RIMMED VITALS */}
      <aside
        aria-label="Character Vitals"
        className="parchment-surface brass-bezel pointer-events-auto fixed top-3 left-3 z-20 w-72 p-3"
      >
        <div className="flex items-center gap-3 border-b border-[#B8AC92] pb-2.5">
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
                    : 'Open Character Folio [C]'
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
          isSneaking ||
          (character.activeBuffs?.length ?? 0) > 0) && (
          <div className="mt-2 flex flex-wrap gap-1">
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

        {/* Party / Companion Indicators */}
        {(slot.companions?.length ?? 0) > 0 && (
          <div className="mt-2 space-y-1 border-t border-[#B8AC92]/70 pt-1.5">
            {(slot.companions ?? []).map((comp) => {
              const compProf = resolveNpcProfile(comp.name);
              const hpPct = Math.max(0, Math.min(100, (comp.hp / comp.maxHp) * 100));
              return (
                <div
                  key={comp.id}
                  className="flex items-center gap-2 bg-[#EAE2D3]/60 px-1.5 py-1"
                >
                  {compProf && <NpcPortraitCanvas profile={compProf} size={28} />}
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-[10px] font-semibold text-[#1E1B18]">
                      <span className="truncate">{comp.name}</span>
                      <span className="font-mono text-[9px] text-[#5C5346]">
                        {comp.hp}/{comp.maxHp}
                      </span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full border border-[#7A5C29]/60 bg-[#241C18]">
                      <div
                        className="h-full bg-[#4A7352]"
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </aside>

      {/* TOP-RIGHT ASTROLABE SUNDIAL & STITCHED COIN POUCH */}
      <header className="pointer-events-auto fixed top-3 right-3 z-20 flex flex-col items-end gap-2">
        <div className="brass-bezel leather-binding flex flex-wrap items-center gap-3 px-3.5 py-2 text-[#F4EFE6]">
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

          {/* Stitched Coin Pouch */}
          <div className="flex items-center gap-1.5 border border-dashed border-[#A67C37]/70 bg-[#1E1915] px-2.5 py-1 font-mono text-xs font-bold text-[#C99E4C]">
            <Coins className="h-3.5 w-3.5 text-[#C99E4C]" />
            <span>{formatGold(inventory.gold)}</span>
          </div>
        </div>

        {worldState.activeEvent && (
          <div className="parchment-surface brass-bezel max-w-xs px-3 py-1.5 text-right text-[11px]">
            <span className="font-display font-bold text-[#8B2635]">
              {worldState.activeEvent.title}:
            </span>{' '}
            <span className="italic text-[#5C5346]">
              {worldState.activeEvent.description}
            </span>
          </div>
        )}
      </header>

      {/* BOTTOM ACTION DOCK: CONTEXT PROMPT, 1-4 KEYCAPS & MENU KEYCAPS */}
      <div className="pointer-events-none fixed right-0 bottom-3 left-0 z-20 flex flex-col items-center gap-2 px-3">
        {nearbyEntity && (
          <button
            type="button"
            onClick={() => setActiveEntity(nearbyEntity)}
            className="brass-bezel pointer-events-auto flex items-center gap-2.5 bg-[#281911]/95 px-4 py-1.5 text-xs text-[#F4EFE6] transition-transform hover:scale-[1.02] active:translate-y-[1px]"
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

        {/* Heavy Iron-Rimmed Tactile Keycaps Dock */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="keycap-iron flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[10px] text-[#EAE2D3]"
            >
              <span className="border border-[#7A5C29] bg-[#1E1915] px-1 font-bold text-[#C99E4C]">
                {idx + 1}
              </span>
              <span className="max-w-[110px] truncate">
                {renderHotbarLabel(hotbar[idx] ?? null)}
              </span>
            </div>
          ))}

          <span className="mx-1 hidden h-6 w-[1px] bg-[#7A5C29]/50 sm:inline-block" />

          <button
            type="button"
            onClick={() => setDrawerTab('character')}
            className={`keycap-iron relative inline-flex items-center gap-1.5 px-2.5 py-1.5 font-display text-[11px] font-semibold ${
              drawerTab === 'character'
                ? 'border-[#C99E4C] text-[#C99E4C]'
                : 'text-[#EAE2D3]'
            }`}
          >
            <User className="h-3.5 w-3.5 text-[#C99E4C]" />
            <span>[C] Folio</span>
            {hasUnspentPoints && (
              <span className="h-2 w-2 rounded-full bg-[#D96B27]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setDrawerTab('inventory')}
            className={`keycap-iron inline-flex items-center gap-1.5 px-2.5 py-1.5 font-display text-[11px] font-semibold ${
              drawerTab === 'inventory'
                ? 'border-[#C99E4C] text-[#C99E4C]'
                : 'text-[#EAE2D3]'
            }`}
          >
            <Backpack className="h-3.5 w-3.5 text-[#C99E4C]" />
            <span>[I] Pack</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerTab('chronicle')}
            className={`keycap-iron inline-flex items-center gap-1.5 px-2.5 py-1.5 font-display text-[11px] font-semibold ${
              drawerTab === 'chronicle'
                ? 'border-[#C99E4C] text-[#C99E4C]'
                : 'text-[#EAE2D3]'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5 text-[#C99E4C]" />
            <span>[L] Journal</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDrawerTab(null);
              setMapOpen((prev) => !prev);
            }}
            className={`keycap-iron inline-flex items-center gap-1.5 px-2.5 py-1.5 font-display text-[11px] font-semibold ${
              mapOpen ? 'border-[#C99E4C] text-[#C99E4C]' : 'text-[#EAE2D3]'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5 text-[#C99E4C]" />
            <span>[M] Map</span>
          </button>

          <button
            type="button"
            onClick={() => setBgmMuted(bgmEngine.toggleMute())}
            title={bgmMuted ? 'Unmute Music (BGM)' : 'Mute Music (BGM)'}
            className="keycap-iron inline-flex items-center px-2 py-1.5"
            aria-label={bgmMuted ? 'Unmute BGM' : 'Mute BGM'}
          >
            <Music
              className={`h-3.5 w-3.5 ${bgmMuted ? 'text-[#8B2635] opacity-60' : 'text-[#C99E4C]'}`}
            />
          </button>

          <button
            type="button"
            onClick={() => setSfxMuted(sfxEngine.toggleMute())}
            title={sfxMuted ? 'Unmute Audio SFX' : 'Mute Audio SFX'}
            className="keycap-iron inline-flex items-center px-2 py-1.5"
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
            className="keycap-iron inline-flex items-center gap-1.5 px-2.5 py-1.5 font-display text-[11px] font-semibold text-[#F4EFE6] disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5 text-[#8B2635]" />
            <span>[ESC] Save</span>
          </button>
        </div>

        <div className="parchment-surface brass-bezel px-3.5 py-1 font-mono text-[10px] text-[#5C5346]">
          <strong className="text-[#1E1B18]">WASD</strong> Move{' '}
          <span className="text-[#B8AC92]">|</span>{' '}
          <strong className="text-[#1E1B18]">SPACE</strong> Jump{' '}
          <span className="text-[#B8AC92]">|</span>{' '}
          <strong className="text-[#1E1B18]">SHIFT</strong> Sneak{' '}
          <span className="text-[#B8AC92]">|</span>{' '}
          <strong className="text-[#1E1B18]">CLICK/J</strong> Strike{' '}
          <span className="text-[#B8AC92]">|</span>{' '}
          <strong className="text-[#1E1B18]">E</strong> Interact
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
        onRetire={retireActiveCharacter}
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
