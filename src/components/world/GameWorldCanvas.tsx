import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { sfxEngine } from '../../core/audio/sfxEngine';
import { RACIAL_QUEST_BY_NPC_ID } from '../../core/data/quests';
import { SKILL_BY_ID } from '../../core/data/skills';
import type { DerivedStats } from '../../core/engine/derivedStats';
import { getSpireFloorConfig } from '../../core/engine/sandboxEngine';
import {
  generateDungeonFloor,
  type DartEmitter,
} from '../../core/engine/dungeonEngine';
import type { OutboundPresencePayload } from '../../core/firebase/realtimeSync';
import type {
  OnlinePlayerPresence,
  PlayerEmote,
} from '../../core/types/server';
import type {
  ArenaTier,
  BountyContract,
  CharacterGender,
  CharacterSkill,
  CompanionRole,
  CompanionState,
  DungeonState,
  EstateUpgradeId,
  GardenPlot,
  PetId,
  RaceId,
  RacialQuestProgress,
  ToolKind,
} from '../../core/types/saveSlot';
import { drawPetSprite } from '../../core/render/petSprites';
import { TILE_COLLISION, TILE_SIZE, type TileType, type WorldEntity } from '../../core/world/ashfordMap';
import {
  MONSTER_ARCHETYPES,
  type MonsterArchetype,
} from '../../core/world/monsters';
import { drawMonsterSprite } from '../../core/render/monsterSprites';
import { drawPlayerEstateExterior } from '../../core/render/worldProps';
import {
  getKingdomGuardRace,
  KINGDOM_CITIZENS,
  type AmbientCitizenDef,
} from '../../core/world/kingdomCitizens';
import { WORLD_ZONES, type ZoneDefinition } from '../../core/world/zones';
import {
  drawCompanion,
  drawEntity,
  drawFenceTileYSorted,
  drawPlayer,
  drawPortal,
  drawProjectile,
  drawStructureTileYSorted,
  drawTile,
  drawTownGuard,
  getRegionPalette,
  type FacingDir,
} from './pixelArtRenderer';

const PIXEL_SCALE = 2.25;
const BASE_MOVE_SPEED = 124;
const GRAVITY = 640;
const JUMP_VELOCITY = 205;
const BASE_SWING_DURATION = 0.22;

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface BiomeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'firefly' | 'ash' | 'ember' | 'petal' | 'rain';
  color: string;
  phase: number;
}

interface ActiveMonster {
  uid: string;
  archetype: MonsterArchetype;
  bountyId?: string;
  spawnX: number;
  spawnY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  patrolAngle: number;
  patrolTimer: number;
  windupTimer: number;
  cooldownTimer: number;
  hitFlash: number;
  respawnTimer: number;
  facingRight: boolean;
  isMoving: boolean;
  slowTimer: number;
  stuckTimer?: number;
  lastCheckX?: number;
  lastCheckY?: number;
}

interface GuardActor {
  id: string;
  x: number;
  y: number;
  spawnX: number;
  spawnY: number;
  patrolAngle: number;
  patrolTimer: number;
  cooldown: number;
  isWildernessPatrol: boolean;
}

interface CompanionActor {
  id: string;
  x: number;
  y: number;
  cooldown: number;
}

interface ActiveProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  fromPlayer: boolean;
  lifeDrain?: boolean;
  color: string;
  radius: number;
  life: number;
}

interface GroundLoot {
  id: string;
  x: number;
  y: number;
  gold: number;
  life: number;
}

interface GameWorldCanvasProps {
  zoneId: string;
  race: RaceId;
  capeColor?: string;
  hairColor?: string;
  equippedTool: ToolKind | null;
  derivedStats: DerivedStats;
  skills: Record<string, CharacterSkill>;
  racialQuests?: Record<string, RacialQuestProgress>;
  intStat: number;
  vitStat?: number;
  dexStat?: number;
  mp: number;
  stamina: number;
  hotbar: (string | null)[];
  skillHotbar: (string | null)[];
  companions: CompanionState[];
  activePetId?: PetId | null;
  spouseCompanionId?: string | null;
  spouseName?: string | null;
  spouseRole?: CompanionRole | null;
  onGroundGoldPickup?: (gold: number) => void;
  bounties: BountyContract[];
  isBloodMoonNight: boolean;
  worldHour: number;
  weather: string;
  hostileGuards: boolean;
  agiStat: number;
  isModalOpen: boolean;
  dungeonState?: DungeonState | null;
  jailCellLocked?: boolean;
  estateUpgrades?: Partial<Record<EstateUpgradeId, boolean>>;
  gardenPlots?: GardenPlot[];
  estateReturnZone?: { zoneId: string; tx: number; ty: number } | null;
  estateOwned?: boolean;
  playerName?: string;
  characterLevel?: number;
  gender?: CharacterGender;
  activeTitle?: string | null;
  currentUid?: string | null;
  remotePlayers?: OnlinePlayerPresence[];
  chatBubbles?: Record<string, { text: string; expiresAt: number }>;
  localEmote?: PlayerEmote | null;
  onPublishPresence?: (payload: OutboundPresencePayload) => void;
  virtualMoveRef?: MutableRefObject<{ x: number; y: number }>;
  activeArena?: { tier: ArenaTier; wave: number; totalWaves: number } | null;
  onArenaWaveClear?: () => void;
  activeSpire?: {
    floor: number;
    cleared: boolean;
    chestClaimed: boolean;
    shrineUsed: boolean;
    boon: 'dmg' | 'def' | null;
  } | null;
  onSpireFloorClear?: () => void;
  onAssaultTownNpc?: (npcName: string) => void;
  onCombatStateChange?: (inCombat: boolean) => void;
  onSkillCooldownsChange?: (cds: Record<string, number>) => void;
  onSneakChange?: (sneaking: boolean) => void;
  onSentToJail: () => void;
  onSkirmishAssist: () => void;
  onInteractEntity: (entity: WorldEntity) => void;
  onStrikeEntity: (entity: WorldEntity) => void;
  onNearbyEntityChange: (entity: WorldEntity | null) => void;
  onZoneTransition: (targetZoneId: string, targetZoneName: string) => void;
  onMonsterDefeated: (archetype: MonsterArchetype, bountyId?: string) => void;
  onPlayerDamaged: (damage: number) => void;
  onUseActiveSkill: (
    skillId: string,
    mpCost: number,
    staminaCost: number,
    healAmount?: number
  ) => void;
  onUseHotbarItem: (templateId: string) => void;
}

function createZoneMonsters(
  zone: ZoneDefinition,
  bounties: BountyContract[] = [],
  isBloodMoonNight = false
): ActiveMonster[] {
  const base: ActiveMonster[] = zone.monsterSpawns
    .map((sp, idx) => {
      const arch = MONSTER_ARCHETYPES[sp.archetypeId];
      if (!arch) return null;
      const safe = findNearestWalkableTile(
        zone,
        sp.tx * TILE_SIZE,
        sp.ty * TILE_SIZE
      );
      const sx = safe.x;
      const sy = safe.y;
      return {
        uid: `${zone.id}-m-${idx}`,
        archetype: arch,
        spawnX: sx,
        spawnY: sy,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        hp: arch.maxHp,
        patrolAngle: Math.random() * Math.PI * 2,
        patrolTimer: 1 + Math.random() * 2,
        windupTimer: 0,
        cooldownTimer: 0,
        hitFlash: 0,
        respawnTimer: 0,
        facingRight: true,
        isMoving: false,
        slowTimer: 0,
      };
    })
    .filter((m): m is ActiveMonster => Boolean(m));

  // Spawn active Bounty Elite in this zone
  for (const b of bounties) {
    if (b.status === 'active' && b.zoneId === zone.id) {
      const arch = MONSTER_ARCHETYPES[b.archetypeId];
      if (arch) {
        const safeB = findNearestWalkableTile(
          zone,
          Math.floor(zone.cols * 0.65) * TILE_SIZE,
          Math.floor(zone.rows * 0.5) * TILE_SIZE
        );
        const sx = safeB.x;
        const sy = safeB.y;
        base.push({
          uid: `bounty-${b.id}`,
          bountyId: b.id,
          archetype: {
            ...arch,
            name: b.targetName,
            maxHp: Math.round(arch.maxHp * 1.5),
            damage: Math.round(arch.damage * 1.25),
            isBoss: true,
          },
          spawnX: sx,
          spawnY: sy,
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          hp: Math.round(arch.maxHp * 1.5),
          patrolAngle: 0,
          patrolTimer: 1,
          windupTimer: 0,
          cooldownTimer: 0,
          hitFlash: 0,
          respawnTimer: 0,
          facingRight: true,
          isMoving: false,
          slowTimer: 0,
        });
      }
    }
  }

  // Blood Moon spawns a rare Lesser Demon in wilderness zones
  if (isBloodMoonNight && zone.monsterSpawns.length > 0) {
    const demon = MONSTER_ARCHETYPES.lesser_demon;
    if (demon) {
      const sx = Math.floor(zone.cols * 0.5) * TILE_SIZE;
      const sy = Math.floor(zone.rows * 0.5) * TILE_SIZE;
      base.push({
        uid: `bloodmoon-${zone.id}`,
        archetype: demon,
        spawnX: sx,
        spawnY: sy,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        hp: demon.maxHp,
        patrolAngle: 0,
        patrolTimer: 1,
        windupTimer: 0,
        cooldownTimer: 0,
        hitFlash: 0,
        respawnTimer: 0,
        facingRight: true,
        isMoving: false,
        slowTimer: 0,
      });
    }
  }

  return base;
}

function createZoneGuards(zone: ZoneDefinition): GuardActor[] {
  const isTown = [
    'ashford_outskirts',
    'ironhold',
    'sylvanreach',
    'shadowport',
    'nocturnia',
    'grog_krag',
    'ignis_abyss',
  ].includes(zone.id);

  if (isTown) {
    const spots =
      zone.cols >= 48
        ? [
            [0.42, 0.42],
            [0.58, 0.42],
            [0.42, 0.58],
            [0.58, 0.58],
          ]
        : [
            [0.45, 0.45],
            [0.65, 0.5],
          ];
    return spots.map(([fx, fy], idx) => ({
      id: `${zone.id}-g${idx + 1}`,
      x: Math.floor(zone.cols * fx) * TILE_SIZE,
      y: Math.floor(zone.rows * fy) * TILE_SIZE,
      spawnX: Math.floor(zone.cols * fx) * TILE_SIZE,
      spawnY: Math.floor(zone.rows * fy) * TILE_SIZE,
      patrolAngle: idx * 1.5,
      patrolTimer: 2,
      cooldown: 0,
      isWildernessPatrol: false,
    }));
  }

  // Wilderness allied patrol for Faction Skirmishes (except Abyssal Rift & Town Jail)
  if (zone.monsterSpawns.length > 0 && zone.id !== 'abyssal_rift') {
    const sx = Math.floor(zone.cols * 0.45) * TILE_SIZE;
    const sy = Math.floor(zone.rows * 0.5) * TILE_SIZE;
    return [
      {
        id: `${zone.id}-patrol-1`,
        x: sx,
        y: sy,
        spawnX: sx,
        spawnY: sy,
        patrolAngle: 0,
        patrolTimer: 2,
        cooldown: 0,
        isWildernessPatrol: true,
      },
    ];
  }

  return [];
}

function isTileBlocked(
  zone: ZoneDefinition,
  tx: number,
  ty: number,
  z: number
): boolean {
  if (tx < 0 || ty < 0 || tx >= zone.cols || ty >= zone.rows) return true;
  const tile = zone.grid[ty]?.[tx] ?? 'wall';
  const col = TILE_COLLISION[tile];
  if (col === 'solid') return true;
  if (col === 'low' && z < 6) return true;
  return false;
}

function canStandAt(
  zone: ZoneDefinition,
  x: number,
  y: number,
  z: number,
  jailCellLocked = false
): boolean {
  const r = 7;
  const corners = [
    [x - r, y - r + 4],
    [x + r, y - r + 4],
    [x - r, y + r],
    [x + r, y + r],
  ];

  for (const [cx, cy] of corners) {
    const tx = Math.floor(cx / TILE_SIZE);
    const ty = Math.floor(cy / TILE_SIZE);
    if (isTileBlocked(zone, tx, ty, z)) return false;
  }

  for (const entity of zone.entities) {
    const ex = entity.tx * TILE_SIZE;
    const ey = entity.ty * TILE_SIZE;
    if (entity.kind === 'estate_door') {
      // Solid 5x2 manor building footprint above the front porch
      if (Math.abs(x - ex) < 74 && y < ey - 4 && y > ey - 72) {
        return false;
      }
      continue;
    }
    const effectiveRadius =
      jailCellLocked && entity.kind === 'jail_door' ? 14 : entity.solidRadius;
    if (effectiveRadius <= 0) continue;
    if (Math.hypot(x - ex, y - ey) < effectiveRadius + 6) {
      return false;
    }
  }

  return true;
}

function drawEmoteBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  emote: PlayerEmote
) {
  const age = Date.now() - emote.timestamp;
  if (age < 0 || age >= 3000) return;

  const alpha = age > 2500 ? Math.max(0, (3000 - age) / 500) : 1;
  const popOffset =
    age < 220 ? Math.sin((age / 220) * Math.PI) * -4 : Math.sin(age / 260) * 1;
  const bx = Math.round(x);
  const by = Math.round(y + popOffset);

  ctx.save();
  ctx.globalAlpha = alpha;

  // Parchment & Brass Bubble
  ctx.fillStyle = '#1E160F';
  ctx.fillRect(bx - 11, by - 10, 22, 18);
  ctx.fillStyle = '#F4EFE6';
  ctx.fillRect(bx - 10, by - 9, 20, 16);
  ctx.strokeStyle = '#A67C37';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx - 9.5, by - 8.5, 19, 15);
  // Small pointer triangle
  ctx.fillStyle = '#F4EFE6';
  ctx.fillRect(bx - 2, by + 7, 4, 2);
  ctx.fillStyle = '#1E160F';
  ctx.fillRect(bx - 1, by + 9, 2, 1);

  // Crisp pixel/vector icon inside bubble
  if (emote.id === 'wave') {
    // Waving golden-tan hand
    ctx.fillStyle = '#D99B66';
    ctx.fillRect(bx - 3, by - 4, 6, 7);
    ctx.fillRect(bx - 4, by - 6, 2, 4);
    ctx.fillRect(bx - 1, by - 7, 2, 4);
    ctx.fillRect(bx + 2, by - 6, 2, 4);
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(bx - 3, by + 2, 6, 2);
  } else if (emote.id === 'attack') {
    // Crossed crimson/steel swords
    ctx.strokeStyle = '#8B2635';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx - 5, by + 4);
    ctx.lineTo(bx + 5, by - 6);
    ctx.moveTo(bx + 5, by + 4);
    ctx.lineTo(bx - 5, by - 6);
    ctx.stroke();
    ctx.fillStyle = '#C99E4C';
    ctx.fillRect(bx - 5, by + 2, 2, 2);
    ctx.fillRect(bx + 3, by + 2, 2, 2);
  } else if (emote.id === 'follow') {
    // Beckoning pennant flag
    ctx.fillStyle = '#5E3D25';
    ctx.fillRect(bx - 4, by - 6, 2, 11);
    ctx.fillStyle = '#3A5A40';
    ctx.fillRect(bx - 2, by - 6, 7, 5);
    ctx.fillStyle = '#F7D046';
    ctx.fillRect(bx + 2, by - 5, 2, 2);
  } else if (emote.id === 'warning') {
    // Amber/crimson exclamation triangle
    ctx.fillStyle = '#D96B27';
    ctx.beginPath();
    ctx.moveTo(bx, by - 7);
    ctx.lineTo(bx + 6, by + 4);
    ctx.lineTo(bx - 6, by + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1E160F';
    ctx.fillRect(bx - 1, by - 3, 2, 4);
    ctx.fillRect(bx - 1, by + 2, 2, 1);
  } else {
    // GG Golden Crown
    ctx.fillStyle = '#C99E4C';
    ctx.fillRect(bx - 6, by - 1, 12, 5);
    ctx.fillRect(bx - 6, by - 5, 2, 4);
    ctx.fillRect(bx - 1, by - 6, 2, 5);
    ctx.fillRect(bx + 4, by - 5, 2, 4);
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(bx - 1, by + 1, 2, 2);
  }

  ctx.restore();
}

export function findNearestWalkableTile(
  zone: ZoneDefinition,
  x: number,
  y: number
): { x: number; y: number } {
  if (canStandAt(zone, x, y, 0)) return { x, y };
  const tx0 = Math.floor(x / TILE_SIZE);
  const ty0 = Math.floor(y / TILE_SIZE);
  for (let r = 1; r <= 8; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const cx = (tx0 + dx + 0.5) * TILE_SIZE;
        const cy = (ty0 + dy + 0.5) * TILE_SIZE;
        if (canStandAt(zone, cx, cy, 0)) {
          return { x: cx, y: cy };
        }
      }
    }
  }
  return { x: zone.defaultSpawn.x, y: zone.defaultSpawn.y };
}

interface CitizenActor {
  def: AmbientCitizenDef;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  targetX: number;
  targetY: number;
  pauseTimer: number;
  facing: FacingDir;
  isMoving: boolean;
}

function createZoneCitizens(zoneId: string): CitizenActor[] {
  const defs = KINGDOM_CITIZENS[zoneId] ?? [];
  return defs.map((def, idx) => {
    const hx = def.tx * TILE_SIZE;
    const hy = def.ty * TILE_SIZE;
    return {
      def,
      x: hx,
      y: hy,
      homeX: hx,
      homeY: hy,
      targetX: hx,
      targetY: hy,
      pauseTimer: 0.6 + (idx % 3) * 0.9,
      facing: 'down',
      isMoving: false,
    };
  });
}

export function GameWorldCanvas({
  zoneId,
  race,
  capeColor,
  hairColor,
  equippedTool,
  derivedStats,
  skills,
  racialQuests,
  intStat,
  vitStat = 5,
  dexStat = 5,
  mp,
  stamina,
  hotbar,
  skillHotbar,
  companions,
  activePetId,
  spouseCompanionId,
  spouseName,
  spouseRole,
  onGroundGoldPickup,
  bounties,
  isBloodMoonNight,
  worldHour,
  weather,
  hostileGuards,
  agiStat,
  isModalOpen,
  jailCellLocked,
  estateUpgrades,
  gardenPlots,
  estateReturnZone,
  estateOwned,
  playerName,
  characterLevel,
  gender,
  activeTitle,
  currentUid,
  remotePlayers,
  chatBubbles,
  localEmote,
  onPublishPresence,
  virtualMoveRef,
  activeArena,
  onArenaWaveClear,
  activeSpire,
  onSpireFloorClear,
  onAssaultTownNpc,
  onCombatStateChange,
  onSkillCooldownsChange,
  onSneakChange,
  onSentToJail,
  onSkirmishAssist,
  onInteractEntity,
  onStrikeEntity,
  onNearbyEntityChange,
  onZoneTransition,
  onMonsterDefeated,
  onPlayerDamaged,
  onUseActiveSkill,
  onUseHotbarItem,
  dungeonState,
}: GameWorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const seenEmotesRef = useRef<Map<string, number>>(new Map());
  const remoteLerpRef = useRef<
    Map<string, { x: number; y: number; lastRace: string; attackTimer: number }>
  >(new Map());
  const ritualBurstsRef = useRef<
    Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      color: string;
    }>
  >([]);
  const [viewport, setViewport] = useState(() => ({
    w: Math.max(320, Math.ceil(window.innerWidth / PIXEL_SCALE)),
    h: Math.max(240, Math.ceil(window.innerHeight / PIXEL_SCALE)),
  }));

  const resolveActiveZone = (
    zId: string,
    dState?: DungeonState | null
  ): { zone: ZoneDefinition; dartEmitters: DartEmitter[] } => {
    if (dState && zId.startsWith('dungeon_')) {
      return generateDungeonFloor(
        dState.dungeonId,
        dState.floor,
        dState.leverPulled,
        dState.clearedChests ?? []
      );
    }
    return {
      zone: WORLD_ZONES[zId] ?? WORLD_ZONES.ashford_outskirts,
      dartEmitters: [],
    };
  };

  const initialZone = resolveActiveZone(zoneId, dungeonState).zone;
  const initialSafe = findNearestWalkableTile(
    initialZone,
    initialZone.defaultSpawn.x,
    initialZone.defaultSpawn.y
  );
  const stateRef = useRef({
    zoneId: initialZone.id,
    x: initialSafe.x,
    y: initialSafe.y,
    lastSafePos: {
      x: initialSafe.x,
      y: initialSafe.y,
    },
    trapCooldown: 0,
    dartTimers: new Map<string, number>(),
    z: 0,
    vz: 0,
    camX: 0,
    camY: 0,
    facing: 'down' as FacingDir,
    isMoving: false,
    isSneaking: false,
    swingTimer: 0,
    swingCooldown: 0,
    portalCooldown: 0.8,
    skillCooldowns: new Map<string, number>(),
    cooldownSyncTimer: 0,
    hadCooldowns: false,
    hitFlashes: new Map<string, number>(),
    monsters: createZoneMonsters(initialZone, bounties, isBloodMoonNight),
    guards: createZoneGuards(initialZone),
    citizenActors: createZoneCitizens(initialZone.id),
    companionActors: [] as CompanionActor[],
    petPos: { x: initialZone.defaultSpawn.x - 16, y: initialZone.defaultSpawn.y - 10 },
    petCooldown: 0,
    groundLoots: [] as GroundLoot[],
    projectiles: [] as ActiveProjectile[],
    biomeParticles: [] as BiomeParticle[],
    slashWaveTimer: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    inCombat: false,
    feedbacks: [] as FloatingText[],
    keys: new Set<string>(),
    lastNearbyId: null as string | null,
    arenaWaveCleared: false,
    spireFloorCleared: false,
    wasInArena: false,
    pendingSpawn: null as { tx: number; ty: number } | null,
  });

  const propsRef = useRef({
    zoneId,
    race,
    capeColor,
    hairColor,
    equippedTool,
    derivedStats,
    skills,
    racialQuests,
    intStat,
    vitStat,
    dexStat,
    mp,
    stamina,
    hotbar,
    skillHotbar,
    companions,
    activePetId,
    spouseCompanionId,
    spouseName,
    spouseRole,
    onGroundGoldPickup,
    bounties,
    isBloodMoonNight,
    worldHour,
    weather,
    hostileGuards,
    agiStat,
    isModalOpen,
    dungeonState,
    jailCellLocked,
    estateUpgrades,
    gardenPlots,
    estateReturnZone,
    estateOwned,
    playerName,
    characterLevel,
    gender,
    activeTitle,
    currentUid,
    remotePlayers,
    chatBubbles,
    localEmote,
    onPublishPresence,
    virtualMoveRef,
    activeArena,
    onArenaWaveClear,
    activeSpire,
    onSpireFloorClear,
    onAssaultTownNpc,
    onCombatStateChange,
    onSkillCooldownsChange,
    onSneakChange,
    onSentToJail,
    onSkirmishAssist,
    onInteractEntity,
    onStrikeEntity,
    onNearbyEntityChange,
    onZoneTransition,
    onMonsterDefeated,
    onPlayerDamaged,
    onUseActiveSkill,
    onUseHotbarItem,
    viewport,
  });
  propsRef.current = {
    zoneId,
    race,
    capeColor,
    hairColor,
    equippedTool,
    derivedStats,
    skills,
    racialQuests,
    intStat,
    vitStat,
    dexStat,
    mp,
    stamina,
    hotbar,
    skillHotbar,
    companions,
    activePetId,
    spouseCompanionId,
    spouseName,
    spouseRole,
    onGroundGoldPickup,
    bounties,
    isBloodMoonNight,
    worldHour,
    weather,
    hostileGuards,
    agiStat,
    isModalOpen,
    dungeonState,
    jailCellLocked,
    estateUpgrades,
    gardenPlots,
    estateReturnZone,
    estateOwned,
    playerName,
    characterLevel,
    gender,
    activeTitle,
    currentUid,
    remotePlayers,
    chatBubbles,
    localEmote,
    onPublishPresence,
    virtualMoveRef,
    activeArena,
    onArenaWaveClear,
    activeSpire,
    onSpireFloorClear,
    onAssaultTownNpc,
    onCombatStateChange,
    onSkillCooldownsChange,
    onSneakChange,
    onSentToJail,
    onSkirmishAssist,
    onInteractEntity,
    onStrikeEntity,
    onNearbyEntityChange,
    onZoneTransition,
    onMonsterDefeated,
    onPlayerDamaged,
    onUseActiveSkill,
    onUseHotbarItem,
    viewport,
  };

  // Sync zone changes (including respawn in ashford_outskirts on defeat or portal entry)
  useEffect(() => {
    const st = stateRef.current;
    if (st.zoneId !== zoneId) {
      const nextZone = resolveActiveZone(
        zoneId,
        propsRef.current.dungeonState
      ).zone;
      const prevZoneId = st.zoneId;
      st.zoneId = nextZone.id;
      if (st.pendingSpawn) {
        const safe = findNearestWalkableTile(
          nextZone,
          st.pendingSpawn.tx * TILE_SIZE,
          st.pendingSpawn.ty * TILE_SIZE
        );
        st.x = safe.x;
        st.y = safe.y;
        st.pendingSpawn = null;
      } else if (
        prevZoneId === 'player_estate' &&
        propsRef.current.estateReturnZone?.zoneId === nextZone.id
      ) {
        const ret = propsRef.current.estateReturnZone;
        const safe = findNearestWalkableTile(
          nextZone,
          ret.tx * TILE_SIZE,
          (ret.ty + 1.5) * TILE_SIZE
        );
        st.x = safe.x;
        st.y = safe.y;
      } else {
        const safe = findNearestWalkableTile(
          nextZone,
          nextZone.defaultSpawn.x,
          nextZone.defaultSpawn.y
        );
        st.x = safe.x;
        st.y = safe.y;
      }
      st.lastSafePos = { x: st.x, y: st.y };
      st.trapCooldown = 0.5;
      st.dartTimers.clear();
      st.z = 0;
      st.vz = 0;
      st.portalCooldown = 0.9;
      st.monsters = createZoneMonsters(
        nextZone,
        propsRef.current.bounties,
        propsRef.current.isBloodMoonNight
      );
      st.guards = createZoneGuards(nextZone);
      st.citizenActors = createZoneCitizens(nextZone.id);
      st.companionActors = propsRef.current.companions.map((c, idx) => ({
        id: c.id,
        x: st.x - 18 * (idx + 1),
        y: st.y + 10,
        cooldown: 0,
      }));
      st.projectiles = [];
      st.groundLoots = [];
      st.petPos = { x: st.x - 16, y: st.y - 10 };
      st.biomeParticles = [];
      st.lastNearbyId = null;
      propsRef.current.onNearbyEntityChange(null);
    }
  }, [zoneId]);

  // Grog-Krag Arena Wave Spawner & Cleanup
  useEffect(() => {
    const st = stateRef.current;
    if (!activeArena) {
      if (st.zoneId === 'grog_krag') {
        st.monsters = [];
        if (st.wasInArena) {
          st.wasInArena = false;
          const curZone = resolveActiveZone(
            st.zoneId,
            propsRef.current.dungeonState
          ).zone;
          const safeOut = findNearestWalkableTile(
            curZone,
            31.5 * TILE_SIZE,
            17.0 * TILE_SIZE
          );
          st.x = safeOut.x;
          st.y = safeOut.y;
        }
      }
      st.arenaWaveCleared = false;
      return;
    }
    if (st.zoneId !== 'grog_krag') return;

    st.arenaWaveCleared = false;
    st.wasInArena = true;
    if (activeArena.wave === 1) {
      st.x = 31.5 * TILE_SIZE;
      st.y = 24.5 * TILE_SIZE;
    }

    const waveDefs: Record<ArenaTier, string[][]> = {
      bronze: [
        ['goblin_scout', 'goblin_scout'],
        ['dire_wolf', 'goblin_scout'],
        ['forest_bandit', 'forest_bandit'],
      ],
      iron: [
        ['crag_ogre', 'goblin_scout'],
        ['crag_ogre', 'dire_wolf'],
        ['crag_ogre', 'crag_ogre'],
        ['minotaur', 'dire_wolf'],
        ['minotaur', 'crag_ogre'],
      ],
      champion: [
        ['crag_ogre', 'forest_bandit'],
        ['crag_ogre', 'crag_ogre'],
        ['minotaur', 'crag_ogre'],
        ['minotaur', 'minotaur'],
        ['lesser_demon', 'minotaur'],
        ['lesser_demon', 'lesser_demon'],
        ['archdemon_boss'],
      ],
    };

    const picks = waveDefs[activeArena.tier][activeArena.wave - 1] ?? ['goblin_scout'];
    st.monsters = picks
      .map((archId, idx) => {
        const baseArch = MONSTER_ARCHETYPES[archId];
        if (!baseArch) return null;
        const isJuggernaut =
          activeArena.tier === 'champion' &&
          activeArena.wave === activeArena.totalWaves &&
          archId === 'archdemon_boss';
        const arch: MonsterArchetype = isJuggernaut
          ? {
              ...baseArch,
              name: 'War-Pit Juggernaut',
              maxHp: 380,
              damage: 28,
            }
          : baseArch;
        const sx = (27.5 + (idx % 3) * 3.5) * TILE_SIZE;
        const sy = (20.5 + Math.floor(idx / 3) * 2.5) * TILE_SIZE;
        return {
          uid: `arena-${activeArena.tier}-w${activeArena.wave}-${idx}`,
          archetype: arch,
          spawnX: sx,
          spawnY: sy,
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          hp: arch.maxHp,
          patrolAngle: 0,
          patrolTimer: 0.5,
          windupTimer: 0,
          cooldownTimer: 0.6,
          hitFlash: 0,
          respawnTimer: 999,
          facingRight: true,
          isMoving: false,
          slowTimer: 0,
        };
      })
      .filter((m): m is ActiveMonster => Boolean(m));
  }, [activeArena?.tier, activeArena?.wave, activeArena?.totalWaves, zoneId]);

  // Endless Spire Floor Spawner
  useEffect(() => {
    const st = stateRef.current;
    if (zoneId !== 'endless_spire' || !activeSpire) {
      st.spireFloorCleared = false;
      return;
    }
    st.spireFloorCleared = activeSpire.cleared;
    st.x = 16.0 * TILE_SIZE;
    st.y = 19.5 * TILE_SIZE;
    st.projectiles = [];

    if (activeSpire.cleared) {
      st.monsters = [];
      return;
    }

    const cfg = getSpireFloorConfig(activeSpire.floor);
    const atkAffixMult = cfg.affix?.id === 'scorched_air' ? 1.15 : 1;
    st.monsters = cfg.enemyIds
      .map((archId, idx) => {
        const baseArch = MONSTER_ARCHETYPES[archId];
        if (!baseArch) return null;
        const isBoss = cfg.isBossFloor && idx === 0;
        const arch: MonsterArchetype = {
          ...baseArch,
          name: isBoss ? cfg.biome.bossName : baseArch.name,
          level: Math.max(baseArch.level, activeSpire.floor * 2),
          maxHp: Math.round(baseArch.maxHp * cfg.hpScale * (isBoss ? 2.2 : 1)),
          damage: Math.round(
            baseArch.damage * cfg.atkScale * atkAffixMult * (isBoss ? 1.25 : 1)
          ),
          radius: isBoss ? Math.round(baseArch.radius * 1.35) : baseArch.radius,
          isBoss: isBoss || baseArch.isBoss,
        };
        const sx = (8 + (idx % 4) * 5) * TILE_SIZE;
        const sy = (8 + Math.floor(idx / 4) * 4) * TILE_SIZE;
        return {
          uid: `spire-f${activeSpire.floor}-${idx}`,
          archetype: arch,
          spawnX: sx,
          spawnY: sy,
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          hp: arch.maxHp,
          patrolAngle: 0,
          patrolTimer: 0.5,
          windupTimer: 0,
          cooldownTimer: 0.6,
          hitFlash: 0,
          respawnTimer: 999,
          facingRight: true,
          isMoving: false,
          slowTimer: 0,
        };
      })
      .filter((m): m is ActiveMonster => Boolean(m));
  }, [activeSpire?.floor, activeSpire?.cleared, zoneId]);

  useEffect(() => {
    const onResize = () => {
      setViewport({
        w: Math.max(320, Math.ceil(window.innerWidth / PIXEL_SCALE)),
        h: Math.max(240, Math.ceil(window.innerHeight / PIXEL_SCALE)),
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const damageMonster = (
    m: ActiveMonster,
    rawDmg: number,
    isCrit: boolean,
    kbX: number,
    kbY: number
  ) => {
    const st = stateRef.current;
    sfxEngine.playHit();
    m.hp -= rawDmg;
    m.hitFlash = 0.14;
    m.vx += kbX;
    m.vy += kbY;
    st.feedbacks.push({
      x: m.x,
      y: m.y - m.archetype.radius - 10,
      text: isCrit ? `CRIT -${rawDmg}!` : `-${rawDmg}`,
      color: isCrit ? '#F2A649' : '#F4EFE6',
      life: 0.85,
    });
    if (isCrit) {
      st.shakeTimer = 0.14;
      st.shakeIntensity = 3;
    }
    if (m.hp <= 0) {
      m.hp = 0;
      m.respawnTimer = 14;
      m.windupTimer = 0;
      st.feedbacks.push({
        x: m.x,
        y: m.y - 24,
        text: `+${m.archetype.xpReward} XP`,
        color: '#A67C37',
        life: 1.1,
      });
      propsRef.current.onMonsterDefeated(m.archetype, m.bountyId);
      const bonusGold = Math.max(2, Math.round(m.archetype.level * 1.5));
      st.groundLoots.push({
        id: `loot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        x: m.x + (Math.random() - 0.5) * 14,
        y: m.y + (Math.random() - 0.5) * 10,
        gold: bonusGold,
        life: 30,
      });
    }
  };

  const triggerSwing = (forcedFacing?: FacingDir) => {
    const st = stateRef.current;
    const { derivedStats: ds, isModalOpen: modalOpen } = propsRef.current;
    if (st.swingCooldown > 0 || modalOpen) return;
    if (forcedFacing) st.facing = forcedFacing;

    const swingDur = BASE_SWING_DURATION / ds.swingSpeedMultiplier;
    st.swingTimer = swingDur;
    st.swingCooldown = 0.28 / ds.swingSpeedMultiplier;
    sfxEngine.playSwing();

    const dirVec =
      st.facing === 'right'
        ? { dx: 1, dy: 0 }
        : st.facing === 'left'
          ? { dx: -1, dy: 0 }
          : st.facing === 'up'
            ? { dx: 0, dy: -1 }
            : { dx: 0, dy: 1 };

    const hitX = st.x + dirVec.dx * 24;
    const hitY = st.y + dirVec.dy * 24;

    // 1. Check Monsters
    let hitMonster = false;
    for (const m of st.monsters) {
      if (m.hp <= 0) continue;
      const isUndeadOrDemon =
        m.archetype.id === 'lesser_demon' ||
        m.archetype.id === 'archdemon_boss' ||
        m.archetype.id === 'skeleton';
      const holyMult =
        ds.weaponEnchantment === 'holy' && isUndeadOrDemon ? 1.5 : 1;
      if (Math.hypot(hitX - m.x, hitY - m.y) <= m.archetype.radius + 20) {
        const spireCfg =
          st.zoneId === 'endless_spire' && propsRef.current.activeSpire
            ? getSpireFloorConfig(propsRef.current.activeSpire.floor)
            : null;
        const spireCritBonus = spireCfg?.affix?.id === 'blood_frenzy' ? 20 : 0;
        const spireDmgMult =
          (propsRef.current.activeSpire?.boon === 'dmg' ? 1.15 : 1) *
          (spireCfg?.affix?.id === 'scorched_air' ? 1.15 : 1);
        const isCrit = Math.random() * 100 < ds.critChancePct + spireCritBonus;
        const dmg = Math.round(
          ds.meleeDamage * holyMult * spireDmgMult * (isCrit ? 1.65 : 1)
        );
        damageMonster(m, dmg, isCrit, dirVec.dx * 110, dirVec.dy * 110);
        if (ds.weaponEnchantment === 'frost') {
          m.slowTimer = 2.5;
        } else if (ds.weaponEnchantment === 'fire') {
          st.feedbacks.push({
            x: m.x,
            y: m.y - 28,
            text: 'BURN!',
            color: '#D96B27',
            life: 0.65,
          });
        }
        if (ds.lifestealPct > 0) {
          const heal = Math.max(1, Math.round((dmg * ds.lifestealPct) / 100));
          propsRef.current.onUseActiveSkill('vamp_lifesteal', 0, 0, heal);
          st.feedbacks.push({
            x: st.x,
            y: st.y - 24,
            text: `+${heal} HP`,
            color: '#8B2635',
            life: 0.75,
          });
        }
        hitMonster = true;
      }
    }

    if (hitMonster) return;

    // 2. Check Gatherable Entities
    const zone = resolveActiveZone(
      st.zoneId,
      propsRef.current.dungeonState
    ).zone;
    for (const entity of zone.entities) {
      if (!entity.strikeable) continue;
      const ex = entity.tx * TILE_SIZE;
      const ey = entity.ty * TILE_SIZE;
      if (Math.hypot(hitX - ex, hitY - ey) <= 26) {
        st.hitFlashes.set(entity.id, 0.14);
        sfxEngine.playHit();
        const label =
          entity.kind === 'tree'
            ? '+Timber'
            : entity.kind === 'ore'
              ? '+Bog-Iron'
              : '+Wild Herbs';
        st.feedbacks.push({
          x: ex,
          y: ey - 24,
          text: label,
          color: '#F4EFE6',
          life: 0.9,
        });
        propsRef.current.onStrikeEntity(entity);
        break;
      }
    }

    // 3. Check Assault on Non-Hostile Town NPCs
    if (!hitMonster) {
      const assaultableKinds = new Set([
        'npc',
        'market',
        'scholar',
        'trainer_captain',
        'trainer_smith',
        'jail_warden',
      ]);
      for (const entity of zone.entities) {
        if (!assaultableKinds.has(entity.kind)) continue;
        const ex = entity.tx * TILE_SIZE;
        const ey = entity.ty * TILE_SIZE;
        if (Math.hypot(hitX - ex, hitY - ey) <= 26) {
          st.hitFlashes.set(entity.id, 0.2);
          sfxEngine.playHit();
          st.feedbacks.push({
            x: ex,
            y: ey - 24,
            text: 'ASSAULT! +25 Wanted',
            color: '#8B2635',
            life: 1.1,
          });
          propsRef.current.onAssaultTownNpc?.(entity.name);
          break;
        }
      }
    }
  };

  const triggerActiveSkill = (skillId: string) => {
    const st = stateRef.current;
    const p = propsRef.current;
    if (p.isModalOpen) return;

    const learned = p.skills[skillId];
    const def = SKILL_BY_ID[skillId];
    if (!learned || !def || def.kind !== 'active') return;
    if ((st.skillCooldowns.get(skillId) ?? 0) > 0) return;
    if (p.mp < def.mpCost || p.stamina < def.staminaCost) {
      st.feedbacks.push({
        x: st.x,
        y: st.y - 24,
        text: p.mp < def.mpCost ? 'Low MP' : 'Low Stamina',
        color: '#8B2635',
        life: 0.8,
      });
      return;
    }

    st.skillCooldowns.set(skillId, def.cooldownSec);

    const dirVec =
      st.facing === 'right'
        ? { dx: 1, dy: 0 }
        : st.facing === 'left'
          ? { dx: -1, dy: 0 }
          : st.facing === 'up'
            ? { dx: 0, dy: -1 }
            : { dx: 0, dy: 1 };

    if (skillId === 'heavy_smash') {
      st.slashWaveTimer = 0.25;
      const dmg = Math.round(
        p.derivedStats.meleeDamage * (1.6 + learned.level * 0.04)
      );
      for (const m of st.monsters) {
        if (m.hp <= 0) continue;
        if (Math.hypot(m.x - st.x, m.y - st.y) <= 56) {
          const dx = m.x - st.x || 1;
          const dy = m.y - st.y;
          const len = Math.hypot(dx, dy) || 1;
          damageMonster(m, dmg, true, (dx / len) * 160, (dy / len) * 160);
        }
      }
      p.onUseActiveSkill(skillId, def.mpCost, def.staminaCost);
    } else if (skillId === 'fireball') {
      const dmg = Math.round(14 + p.intStat * 2.2 + learned.level * 2);
      st.projectiles.push({
        x: st.x + dirVec.dx * 10,
        y: st.y + dirVec.dy * 10,
        vx: dirVec.dx * 210,
        vy: dirVec.dy * 210,
        damage: dmg,
        fromPlayer: true,
        color: '#D96B27',
        radius: 5,
        life: 1.4,
      });
      p.onUseActiveSkill(skillId, def.mpCost, def.staminaCost);
    } else if (skillId === 'dark_necromancy') {
      const dmg = Math.round(12 + p.intStat * 1.8 + learned.level * 1.5);
      st.projectiles.push({
        x: st.x + dirVec.dx * 10,
        y: st.y + dirVec.dy * 10,
        vx: dirVec.dx * 195,
        vy: dirVec.dy * 195,
        damage: dmg,
        fromPlayer: true,
        lifeDrain: true,
        color: '#8B2635',
        radius: 5,
        life: 1.4,
      });
      p.onUseActiveSkill(skillId, def.mpCost, def.staminaCost);
    } else if (skillId === 'whirlwind_cleave') {
      st.slashWaveTimer = 0.28;
      const dmg = Math.round(
        p.derivedStats.meleeDamage * (1.35 + learned.level * 0.03)
      );
      for (const m of st.monsters) {
        if (m.hp <= 0) continue;
        if (Math.hypot(m.x - st.x, m.y - st.y) <= 64) {
          const dx = m.x - st.x || 1;
          const dy = m.y - st.y;
          const len = Math.hypot(dx, dy) || 1;
          damageMonster(m, dmg, false, (dx / len) * 140, (dy / len) * 140);
        }
      }
      p.onUseActiveSkill(skillId, def.mpCost, def.staminaCost);
    } else if (skillId === 'shadow_dash') {
      const zone = resolveActiveZone(st.zoneId, p.dungeonState).zone;
      for (let step = 1; step <= 4; step++) {
        const nx = st.x + dirVec.dx * 12;
        const ny = st.y + dirVec.dy * 12;
        if (canStandAt(zone, nx, ny, st.z)) {
          st.x = nx;
          st.y = ny;
        }
      }
      st.feedbacks.push({
        x: st.x,
        y: st.y - 20,
        text: 'SHADOW STEP!',
        color: '#C9A4E8',
        life: 0.75,
      });
      p.onUseActiveSkill(skillId, def.mpCost, def.staminaCost);
    } else if (skillId === 'frost_nova') {
      st.slashWaveTimer = 0.28;
      const dmg = Math.round(14 + p.intStat * 1.8 + learned.level * 1.6);
      for (const m of st.monsters) {
        if (m.hp <= 0) continue;
        if (Math.hypot(m.x - st.x, m.y - st.y) <= 68) {
          m.slowTimer = 3.5;
          damageMonster(m, dmg, false, 0, 0);
        }
      }
      st.feedbacks.push({
        x: st.x,
        y: st.y - 22,
        text: 'FROST NOVA!',
        color: '#4FD1C5',
        life: 0.8,
      });
      p.onUseActiveSkill(skillId, def.mpCost, def.staminaCost);
    } else if (skillId === 'sanctuary_mend') {
      const heal = Math.round(
        20 + p.intStat * 1.2 + (p.vitStat ?? 5) * 0.8 + learned.level * 2
      );
      st.feedbacks.push({
        x: st.x,
        y: st.y - 22,
        text: `+${heal} HP`,
        color: '#96D463',
        life: 0.9,
      });
      p.onUseActiveSkill(skillId, def.mpCost, def.staminaCost, heal);
    } else if (skillId === 'venom_volley') {
      const dmg = Math.round(
        12 + (p.dexStat ?? 5) * 2.0 + learned.level * 1.5
      );
      st.projectiles.push({
        x: st.x + dirVec.dx * 10,
        y: st.y + dirVec.dy * 10,
        vx: dirVec.dx * 255,
        vy: dirVec.dy * 255,
        damage: dmg,
        fromPlayer: true,
        color: '#4B943D',
        radius: 4,
        life: 1.3,
      });
      p.onUseActiveSkill(skillId, def.mpCost, def.staminaCost);
    }
  };

  const triggerSkillSlot = (skillIdx: number) => {
    const p = propsRef.current;
    if (p.isModalOpen) return;
    const raw = p.skillHotbar[skillIdx];
    if (!raw) return;
    const skillId = raw.startsWith('skill:') ? raw.slice(6) : raw;
    triggerActiveSkill(skillId);
  };

  const triggerHotbarSlot = (slotIdx: number) => {
    const p = propsRef.current;
    if (p.isModalOpen) return;
    const entry = p.hotbar[slotIdx];
    if (!entry) return;

    if (entry.startsWith('item:')) {
      p.onUseHotbarItem(entry.slice(5));
    }
  };

  useEffect(() => {
    const findNearest = (): WorldEntity | null => {
      const st = stateRef.current;
      const zone = resolveActiveZone(
        st.zoneId,
        propsRef.current.dungeonState
      ).zone;
      let best: WorldEntity | null = null;
      let bestDist = 46;
      for (const entity of zone.entities) {
        if (
          entity.kind === 'night_broker' &&
          !(propsRef.current.worldHour >= 21 || propsRef.current.worldHour < 4)
        ) {
          continue;
        }
        if (
          st.zoneId === 'player_estate' &&
          ((entity.id === 'estate_bed' &&
            !propsRef.current.estateUpgrades?.canopy_bed) ||
            (entity.id === 'estate_mannequin' &&
              !propsRef.current.estateUpgrades?.armory_mannequin) ||
            ((entity.id === 'estate_anvil' ||
              entity.id === 'estate_alchemy' ||
              entity.id === 'estate_hearth') &&
              !propsRef.current.estateUpgrades?.artisan_workshop))
        ) {
          continue;
        }
        const dist = Math.hypot(
          st.x - entity.tx * TILE_SIZE,
          st.y - entity.ty * TILE_SIZE
        );
        if (dist < bestDist) {
          bestDist = dist;
          best = entity;
        }
      }
      if (st.zoneId === 'player_estate' && propsRef.current.spouseName && propsRef.current.spouseRole) {
        const spX = 11 * TILE_SIZE;
        const spY = 6.5 * TILE_SIZE;
        const spDist = Math.hypot(st.x - spX, st.y - spY);
        if (spDist < bestDist) {
          bestDist = spDist;
          best = {
            id: propsRef.current.spouseCompanionId ?? 'spouse',
            kind: 'estate_spouse',
            name: propsRef.current.spouseName,
            subtitle: 'Soulbound Spouse · Comfort & Rest',
            tx: 11,
            ty: 6.5,
            solidRadius: 0,
            strikeable: false,
          };
        }
      }
      if (st.zoneId !== 'town_jail') {
        for (const comp of propsRef.current.companions) {
          const actor = st.companionActors.find((a) => a.id === comp.id);
          if (!actor) continue;
          const dist = Math.hypot(st.x - actor.x, st.y - actor.y);
          if (dist < bestDist) {
            bestDist = dist;
            best = {
              id: comp.id,
              kind: 'companion',
              name: comp.name,
              subtitle: `Talk / Gift · Bond ${comp.bond ?? 10}/100`,
              tx: actor.x / TILE_SIZE,
              ty: actor.y / TILE_SIZE,
              solidRadius: 0,
              strikeable: false,
            };
          }
        }
      }
      for (const cit of st.citizenActors) {
        const dist = Math.hypot(st.x - cit.x, st.y - cit.y);
        if (dist < bestDist) {
          bestDist = dist;
          best = {
            id: cit.def.id,
            kind: 'citizen',
            name: cit.def.name,
            subtitle: cit.def.roleTitle,
            tx: cit.x / TILE_SIZE,
            ty: cit.y / TILE_SIZE,
            solidRadius: 0,
            strikeable: false,
          };
        }
      }
      return best;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (propsRef.current.isModalOpen) return;

      const key = e.key.toLowerCase();
      if (
        [
          'w',
          'a',
          's',
          'd',
          'arrowup',
          'arrowdown',
          'arrowleft',
          'arrowright',
          ' ',
        ].includes(key)
      ) {
        e.preventDefault();
      }

      stateRef.current.keys.add(key);

      if (key === 'shift') {
        stateRef.current.isSneaking = !stateRef.current.isSneaking;
        propsRef.current.onSneakChange?.(stateRef.current.isSneaking);
        return;
      }

      if (key === ' ' && stateRef.current.z === 0) {
        stateRef.current.vz = JUMP_VELOCITY;
      } else if (key === 'j') {
        triggerSwing();
      } else if (key === 'e' || key === 'enter') {
        const nearest = findNearest();
        if (nearest) {
          e.preventDefault();
          propsRef.current.onInteractEntity(nearest);
        }
      } else if (['1', '2', '3', '4'].includes(key)) {
        triggerHotbarSlot(Number(key) - 1);
      } else if (key === 'z') {
        triggerSkillSlot(0);
      } else if (key === 'x') {
        triggerSkillSlot(1);
      } else if (key === 'c') {
        triggerSkillSlot(2);
      }
    };

    const handleCastSkillEvent = (e: Event) => {
      const skillId = (e as CustomEvent<string>).detail;
      if (skillId) triggerActiveSkill(skillId);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      stateRef.current.keys.delete(e.key.toLowerCase());
    };

    const handleBlur = () => {
      stateRef.current.keys.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('coa:cast-skill', handleCastSkillEvent);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('coa:cast-skill', handleCastSkillEvent);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const st = stateRef.current;
      const p = propsRef.current;
      const { zone, dartEmitters } = resolveActiveZone(
        st.zoneId,
        p.dungeonState
      );

      if (p.isModalOpen) {
        st.keys.clear();
      }

      if (p.onPublishPresence) {
        p.onPublishPresence({
          characterName: p.playerName || 'Traveler',
          race: p.race,
          gender: p.gender ?? 'male',
          appearanceTint: {
            capeColor: p.capeColor,
            hairColor: p.hairColor,
          },
          level: p.characterLevel ?? 1,
          zone: st.zoneId,
          x: st.x,
          y: st.y,
          facing: st.facing,
          state:
            st.swingTimer > 0
              ? 'attack'
              : st.isMoving
                ? 'walk'
                : 'idle',
        });
      }

      if (st.trapCooldown > 0) {
        st.trapCooldown = Math.max(0, st.trapCooldown - dt);
      }

      // Dungeon Traps & Dart Emitters
      if (!p.isModalOpen) {
        const curTx = Math.floor(st.x / TILE_SIZE);
        const curTy = Math.floor(st.y / TILE_SIZE);
        const curTile = zone.grid[curTy]?.[curTx];
        if (
          curTile &&
          curTile !== 'chasm' &&
          curTile !== 'spike_trap' &&
          st.z === 0
        ) {
          st.lastSafePos = { x: st.x, y: st.y };
        }
        if (st.trapCooldown <= 0) {
          if (curTile === 'chasm' && st.z < 6) {
            st.trapCooldown = 1.0;
            st.x = st.lastSafePos.x;
            st.y = st.lastSafePos.y;
            p.onPlayerDamaged(12);
            st.feedbacks.push({
              x: st.x,
              y: st.y - 16,
              text: '-12 CHASM!',
              color: '#E55A4A',
              life: 0.9,
            });
          } else if (
            curTile === 'spike_trap' &&
            Math.floor(now / 1400) % 2 === 1 &&
            st.z < 6
          ) {
            st.trapCooldown = 0.9;
            if (p.derivedStats.fireLavaImmune) {
              st.feedbacks.push({
                x: st.x,
                y: st.y - 16,
                text: 'IMMUNE!',
                color: '#F7BA4F',
                life: 0.75,
              });
            } else {
              p.onPlayerDamaged(10);
              st.feedbacks.push({
                x: st.x,
                y: st.y - 16,
                text: '-10 SPIKES!',
                color: '#E55A4A',
                life: 0.85,
              });
            }
          }
        }

        for (const emitter of dartEmitters) {
          const prevT = st.dartTimers.get(emitter.id) ?? emitter.phaseOffset;
          const nextT = prevT + dt;
          if (nextT >= emitter.intervalSec) {
            st.dartTimers.set(emitter.id, nextT - emitter.intervalSec);
            st.projectiles.push({
              x: (emitter.tx + 0.5) * TILE_SIZE,
              y: (emitter.ty + 0.5) * TILE_SIZE,
              vx: emitter.dirX * 165,
              vy: emitter.dirY * 165,
              damage: emitter.damage,
              fromPlayer: false,
              color: '#D96B27',
              radius: 4,
              life: 2.2,
            });
          } else {
            st.dartTimers.set(emitter.id, nextT);
          }
        }
      }

      // Cooldowns
      if (st.portalCooldown > 0)
        st.portalCooldown = Math.max(0, st.portalCooldown - dt);
      if (st.slashWaveTimer > 0)
        st.slashWaveTimer = Math.max(0, st.slashWaveTimer - dt);
      for (const [sid, cd] of st.skillCooldowns.entries()) {
        if (cd - dt <= 0) st.skillCooldowns.delete(sid);
        else st.skillCooldowns.set(sid, cd - dt);
      }
      st.cooldownSyncTimer += dt;
      if (
        p.onSkillCooldownsChange &&
        (st.skillCooldowns.size > 0 || st.hadCooldowns) &&
        st.cooldownSyncTimer >= 0.08
      ) {
        st.cooldownSyncTimer = 0;
        st.hadCooldowns = st.skillCooldowns.size > 0;
        p.onSkillCooldownsChange(Object.fromEntries(st.skillCooldowns.entries()));
      }

      // Player Movement (affected by Equipment Weight Penalty)
      let vx = 0;
      let vy = 0;
      if (st.keys.has('w') || st.keys.has('arrowup')) vy -= 1;
      if (st.keys.has('s') || st.keys.has('arrowdown')) vy += 1;
      if (st.keys.has('a') || st.keys.has('arrowleft')) vx -= 1;
      if (st.keys.has('d') || st.keys.has('arrowright')) vx += 1;

      const vm = p.virtualMoveRef?.current;
      if (vm && (Math.abs(vm.x) > 0.12 || Math.abs(vm.y) > 0.12)) {
        vx += vm.x;
        vy += vm.y;
      }

      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        vx /= len;
        vy /= len;
        st.isMoving = true;

        if (Math.abs(vx) > Math.abs(vy)) {
          st.facing = vx > 0 ? 'right' : 'left';
        } else {
          st.facing = vy > 0 ? 'down' : 'up';
        }

        const sneakMult = st.isSneaking ? 0.72 : 1;
        const speed =
          BASE_MOVE_SPEED * p.derivedStats.moveSpeedMultiplier * sneakMult;
        const nx = st.x + vx * speed * dt;
        const ny = st.y + vy * speed * dt;

        const insideArena = (txX: number, txY: number) =>
          !p.activeArena ||
          (txX >= 25 * TILE_SIZE &&
            txX <= 38 * TILE_SIZE &&
            txY >= 19 * TILE_SIZE &&
            txY <= 28 * TILE_SIZE);

        if (insideArena(nx, st.y) && canStandAt(zone, nx, st.y, st.z, p.jailCellLocked)) {
          st.x = nx;
        }
        if (insideArena(st.x, ny) && canStandAt(zone, st.x, ny, st.z, p.jailCellLocked)) {
          st.y = ny;
        }
      } else {
        st.isMoving = false;
      }

      if (st.z > 0 || st.vz !== 0) {
        st.z += st.vz * dt;
        st.vz -= GRAVITY * dt;
        if (st.z <= 0) {
          st.z = 0;
          st.vz = 0;
        }
      }

      if (st.swingTimer > 0) st.swingTimer = Math.max(0, st.swingTimer - dt);
      if (st.swingCooldown > 0)
        st.swingCooldown = Math.max(0, st.swingCooldown - dt);

      // Portal Check
      if (st.portalCooldown <= 0 && !p.isModalOpen) {
        for (const portal of zone.portals) {
          const dist = Math.hypot(
            st.x - portal.tx * TILE_SIZE,
            st.y - portal.ty * TILE_SIZE
          );
          if (dist < 18) {
            const target = WORLD_ZONES[portal.targetZoneId];
            if (target) {
              st.pendingSpawn = {
                tx: portal.targetSpawnTx,
                ty: portal.targetSpawnTy,
              };
              st.portalCooldown = 1.0;
              p.onZoneTransition(target.id, target.name);
              break;
            }
          }
        }
      }

      // Monster AI Update
      let anyAggro = false;
      if (!p.isModalOpen) {
        for (const m of st.monsters) {
          m.isMoving = false;
          if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
          if (m.slowTimer > 0) m.slowTimer = Math.max(0, m.slowTimer - dt);
          if (m.cooldownTimer > 0)
            m.cooldownTimer = Math.max(0, m.cooldownTimer - dt);

          // Knockback decay
          if (Math.abs(m.vx) > 1 || Math.abs(m.vy) > 1) {
            const knx = m.x + m.vx * dt;
            const kny = m.y + m.vy * dt;
            if (canStandAt(zone, knx, m.y, 0)) m.x = knx;
            if (canStandAt(zone, m.x, kny, 0)) m.y = kny;
            m.vx *= Math.pow(0.05, dt);
            m.vy *= Math.pow(0.05, dt);
          }

          if (m.hp <= 0) {
            if (p.activeArena) continue;
            m.respawnTimer -= dt;
            if (m.respawnTimer <= 0) {
              m.hp = m.archetype.maxHp;
              m.x = m.spawnX;
              m.y = m.spawnY;
            }
            continue;
          }

          const distToPlayer = Math.hypot(st.x - m.x, st.y - m.y);
          const sneakAggroMult = st.isSneaking
            ? Math.max(0.35, 0.65 - p.agiStat * 0.01)
            : 1;
          const effectiveAggro =
            m.archetype.aggroRadius *
            p.derivedStats.aggroMultiplier *
            sneakAggroMult;

          // Wind-up state
          if (m.windupTimer > 0) {
            m.windupTimer -= dt;
            if (m.windupTimer <= 0) {
              m.cooldownTimer = m.archetype.cooldownSec;
              if (m.archetype.attackKind === 'projectile') {
                const dx = st.x - m.x;
                const dy = st.y - m.y;
                const len = Math.hypot(dx, dy) || 1;
                st.projectiles.push({
                  x: m.x,
                  y: m.y,
                  vx: (dx / len) * 145,
                  vy: (dy / len) * 145,
                  damage: m.archetype.damage,
                  fromPlayer: false,
                  color: m.archetype.colorSecondary,
                  radius: 4,
                  life: 1.6,
                });
              } else if (m.archetype.attackKind === 'slam') {
                // Ground slam can be dodged by jumping (Spacebar)!
                if (distToPlayer <= m.archetype.attackRange + 6 && st.z < 8) {
                  applyHitToPlayer(m.archetype.damage);
                } else if (distToPlayer <= m.archetype.attackRange + 6) {
                  st.feedbacks.push({
                    x: st.x,
                    y: st.y - 22,
                    text: 'JUMP DODGE!',
                    color: '#A67C37',
                    life: 0.75,
                  });
                }
              } else if (distToPlayer <= m.archetype.attackRange + 10) {
                applyHitToPlayer(m.archetype.damage);
              }
            }
            continue;
          }

          if (distToPlayer <= effectiveAggro) {
            anyAggro = true;
            m.facingRight = st.x >= m.x;
            if (
              distToPlayer <= m.archetype.attackRange &&
              m.cooldownTimer <= 0
            ) {
              m.windupTimer = m.archetype.windupSec;
            } else if (distToPlayer > m.archetype.attackRange * 0.85) {
              const dx = st.x - m.x;
              const dy = st.y - m.y;
              const len = Math.hypot(dx, dy) || 1;
              const slowMult = m.slowTimer > 0 ? 0.55 : 1;
              const mx = m.x + (dx / len) * m.archetype.speed * slowMult * dt;
              const my = m.y + (dy / len) * m.archetype.speed * slowMult * dt;
              const prevX = m.x;
              const prevY = m.y;
              if (canStandAt(zone, mx, m.y, 0)) m.x = mx;
              if (canStandAt(zone, m.x, my, 0)) m.y = my;
              m.isMoving = true;

              const movedDist = Math.hypot(
                m.x - (m.lastCheckX ?? prevX),
                m.y - (m.lastCheckY ?? prevY)
              );
              if (movedDist < 2) {
                m.stuckTimer = (m.stuckTimer ?? 0) + dt;
                if (m.stuckTimer > 1.5) {
                  m.stuckTimer = 0;
                  const perpX = -dy / len;
                  const perpY = dx / len;
                  const alt = findNearestWalkableTile(
                    zone,
                    m.x + perpX * TILE_SIZE,
                    m.y + perpY * TILE_SIZE
                  );
                  m.x = alt.x;
                  m.y = alt.y;
                  m.lastCheckX = m.x;
                  m.lastCheckY = m.y;
                }
              } else {
                m.stuckTimer = 0;
                m.lastCheckX = m.x;
                m.lastCheckY = m.y;
              }
            }
          } else {
            // Patrol
            m.patrolTimer -= dt;
            if (m.patrolTimer <= 0) {
              m.patrolAngle = Math.random() * Math.PI * 2;
              m.patrolTimer = 1.5 + Math.random() * 2;
            }
            const cosA = Math.cos(m.patrolAngle);
            m.facingRight = cosA >= 0;
            const px = m.x + cosA * (m.archetype.speed * 0.35) * dt;
            const py =
              m.y + Math.sin(m.patrolAngle) * (m.archetype.speed * 0.35) * dt;
            if (
              Math.hypot(px - m.spawnX, py - m.spawnY) < 48 &&
              canStandAt(zone, px, py, 0)
            ) {
              m.x = px;
              m.y = py;
              m.isMoving = true;
            }
          }
        }
      }
      if (anyAggro !== st.inCombat) {
        st.inCombat = anyAggro;
        p.onCombatStateChange?.(anyAggro);
      }

      if (
        p.activeArena &&
        !st.arenaWaveCleared &&
        st.monsters.length > 0 &&
        st.monsters.every((m) => m.hp <= 0)
      ) {
        st.arenaWaveCleared = true;
        p.onArenaWaveClear?.();
      }

      if (
        st.zoneId === 'endless_spire' &&
        p.activeSpire &&
        !st.spireFloorCleared &&
        st.monsters.length > 0 &&
        st.monsters.every((m) => m.hp <= 0)
      ) {
        st.spireFloorCleared = true;
        st.feedbacks.push({
          x: st.x,
          y: st.y - 28,
          text: `Floor ${p.activeSpire.floor} Cleared!`,
          color: '#F7D046',
          life: 1.6,
        });
        p.onSpireFloorClear?.();
      }

      function applyHitToPlayer(rawDamage: number) {
        if (Math.random() * 100 < p.derivedStats.dodgeChancePct) {
          st.feedbacks.push({
            x: st.x,
            y: st.y - 22,
            text: 'DODGED',
            color: '#A67C37',
            life: 0.7,
          });
          return;
        }
        const boonDefMult = p.activeSpire?.boon === 'def' ? 0.85 : 1;
        const mitigated = Math.max(
          1,
          Math.round((rawDamage - Math.floor(p.derivedStats.defense * 0.65)) * boonDefMult)
        );
        st.feedbacks.push({
          x: st.x,
          y: st.y - 22,
          text: `-${mitigated}`,
          color: '#8B2635',
          life: 0.8,
        });
        st.shakeTimer = 0.16;
        st.shakeIntensity = 3.5;
        p.onPlayerDamaged(mitigated);
      }

      // Companions AI (follow / hold / retreat & fight nearby monsters; solo in Arena)
      if (!p.isModalOpen && !p.activeArena && p.companions.length > 0 && st.zoneId !== 'town_jail') {
        for (let idx = 0; idx < p.companions.length; idx++) {
          const comp = p.companions[idx];
          let actor = st.companionActors.find((a) => a.id === comp.id);
          if (!actor) {
            actor = {
              id: comp.id,
              x: st.x - 18 * (idx + 1),
              y: st.y + 10,
              cooldown: 0,
            };
            st.companionActors.push(actor);
          }
          if (actor.cooldown > 0) actor.cooldown = Math.max(0, actor.cooldown - dt);

          const stance = comp.stance ?? 'follow';
          const bond = comp.bond ?? 10;
          const isSpouse = p.spouseCompanionId === comp.id;
          const effDamage = Math.round(
            comp.damage * (bond >= 25 ? 1.1 : 1) * (isSpouse ? 1.15 : 1)
          );
          const lowHpRetreat = comp.hp < comp.maxHp * 0.35;

          // Find nearest living monster within 140px
          let targetMonster: ActiveMonster | null = null;
          let bestMDist = 140;
          for (const m of st.monsters) {
            if (m.hp <= 0) continue;
            const d = Math.hypot(m.x - actor.x, m.y - actor.y);
            if (d < bestMDist) {
              bestMDist = d;
              targetMonster = m;
            }
          }

          if (stance === 'retreat' || (lowHpRetreat && stance !== 'hold')) {
            // Cease attacking, stay behind player, evade close monsters
            if (targetMonster && bestMDist < 65) {
              const dx = actor.x - targetMonster.x;
              const dy = actor.y - targetMonster.y;
              const len = Math.hypot(dx, dy) || 1;
              const nx = actor.x + (dx / len) * 116 * dt;
              const ny = actor.y + (dy / len) * 116 * dt;
              if (canStandAt(zone, nx, actor.y, 0)) actor.x = nx;
              if (canStandAt(zone, actor.x, ny, 0)) actor.y = ny;
            } else {
              const backX = st.x + (idx === 0 ? -28 : 28);
              const backY = st.y + 22;
              const d = Math.hypot(backX - actor.x, backY - actor.y);
              if (d > 14) {
                const nx = actor.x + ((backX - actor.x) / d) * 114 * dt;
                const ny = actor.y + ((backY - actor.y) / d) * 114 * dt;
                if (canStandAt(zone, nx, actor.y, 0)) actor.x = nx;
                if (canStandAt(zone, actor.x, ny, 0)) actor.y = ny;
              }
            }
          } else if (stance === 'hold') {
            // Hold exact position & attack enemies within reach
            const range = comp.role === 'shieldbearer' ? 32 : 120;
            if (targetMonster && bestMDist <= range && actor.cooldown <= 0) {
              actor.cooldown = comp.role === 'shieldbearer' ? 1.1 : 1.35;
              if (comp.role === 'shieldbearer') {
                damageMonster(targetMonster, effDamage, false, 40, 0);
              } else {
                const dx = targetMonster.x - actor.x;
                const dy = targetMonster.y - actor.y;
                const len = Math.hypot(dx, dy) || 1;
                st.projectiles.push({
                  x: actor.x,
                  y: actor.y,
                  vx: (dx / len) * 190,
                  vy: (dy / len) * 190,
                  damage: effDamage,
                  fromPlayer: true,
                  color: comp.role === 'mage' ? '#D96B27' : '#EAE2D3',
                  radius: 3.5,
                  life: 1.2,
                });
              }
            }
          } else if (targetMonster) {
            // Follow stance: chase & fight
            const range = comp.role === 'shieldbearer' ? 28 : 115;
            if (bestMDist > range) {
              const dx = targetMonster.x - actor.x;
              const dy = targetMonster.y - actor.y;
              const len = Math.hypot(dx, dy) || 1;
              const nx = actor.x + (dx / len) * 100 * dt;
              const ny = actor.y + (dy / len) * 100 * dt;
              if (canStandAt(zone, nx, actor.y, 0)) actor.x = nx;
              if (canStandAt(zone, actor.x, ny, 0)) actor.y = ny;
            } else if (actor.cooldown <= 0) {
              actor.cooldown = comp.role === 'shieldbearer' ? 1.1 : 1.35;
              if (comp.role === 'shieldbearer') {
                damageMonster(targetMonster, effDamage, false, 40, 0);
              } else {
                const dx = targetMonster.x - actor.x;
                const dy = targetMonster.y - actor.y;
                const len = Math.hypot(dx, dy) || 1;
                st.projectiles.push({
                  x: actor.x,
                  y: actor.y,
                  vx: (dx / len) * 190,
                  vy: (dy / len) * 190,
                  damage: effDamage,
                  fromPlayer: true,
                  color: comp.role === 'mage' ? '#D96B27' : '#EAE2D3',
                  radius: 3.5,
                  life: 1.2,
                });
              }
            }
          } else {
            // Follow player at offset
            const targetX = st.x + (idx === 0 ? -24 : 24);
            const targetY = st.y + 16;
            const d = Math.hypot(targetX - actor.x, targetY - actor.y);
            if (d > 14) {
              const nx = actor.x + ((targetX - actor.x) / d) * 114 * dt;
              const ny = actor.y + ((targetY - actor.y) / d) * 114 * dt;
              if (canStandAt(zone, nx, actor.y, 0)) actor.x = nx;
              if (canStandAt(zone, actor.x, ny, 0)) actor.y = ny;
            }
          }
        }
      }

      // Battle Pet / Familiar AI & Ground Loot Magnet
      if (!p.isModalOpen && p.activePetId) {
        const targetPetX = st.x - 18;
        const targetPetY = st.y - 10;
        const pdx = targetPetX - st.petPos.x;
        const pdy = targetPetY - st.petPos.y;
        const pdist = Math.hypot(pdx, pdy);
        if (pdist > 4) {
          st.petPos.x += (pdx / Math.max(pdist, 1)) * Math.min(pdist, 145 * dt);
          st.petPos.y += (pdy / Math.max(pdist, 1)) * Math.min(pdist, 145 * dt);
        }
        if (st.petCooldown > 0) st.petCooldown = Math.max(0, st.petCooldown - dt);
        if (p.activePetId === 'baby_drake' && st.petCooldown <= 0) {
          let nearM: ActiveMonster | null = null;
          let nearD = 135;
          for (const m of st.monsters) {
            if (m.hp <= 0) continue;
            const md = Math.hypot(m.x - st.petPos.x, m.y - st.petPos.y);
            if (md < nearD) {
              nearD = md;
              nearM = m;
            }
          }
          if (nearM) {
            st.petCooldown = 1.8;
            const dx = nearM.x - st.petPos.x;
            const dy = nearM.y - st.petPos.y;
            const len = Math.hypot(dx, dy) || 1;
            st.projectiles.push({
              x: st.petPos.x,
              y: st.petPos.y,
              vx: (dx / len) * 200,
              vy: (dy / len) * 200,
              damage: 6 + Math.floor((p.intStat ?? 5) * 0.5),
              fromPlayer: true,
              color: '#FF7A2F',
              radius: 3,
              life: 0.9,
            });
          }
        }
      }

      if (!p.isModalOpen && st.groundLoots.length > 0) {
        const autoMagnet = Boolean(p.derivedStats.petAutoLoot);
        const keptLoots: GroundLoot[] = [];
        for (const loot of st.groundLoots) {
          loot.life -= dt;
          if (loot.life <= 0) continue;
          const targetX = autoMagnet ? st.petPos.x : st.x;
          const targetY = autoMagnet ? st.petPos.y : st.y;
          const d = Math.hypot(targetX - loot.x, targetY - loot.y);
          const pullRadius = autoMagnet ? 140 : 28;
          if (d < pullRadius && d > 1) {
            const speed = autoMagnet ? 210 : 120;
            loot.x += ((targetX - loot.x) / d) * speed * dt;
            loot.y += ((targetY - loot.y) / d) * speed * dt;
          }
          if (
            Math.hypot(st.x - loot.x, st.y - loot.y) < 16 ||
            (autoMagnet && Math.hypot(st.petPos.x - loot.x, st.petPos.y - loot.y) < 16)
          ) {
            sfxEngine.playCoin();
            p.onGroundGoldPickup?.(loot.gold);
            st.feedbacks.push({
              x: loot.x,
              y: loot.y - 10,
              text: `+${loot.gold}g`,
              color: '#F7D046',
              life: 0.9,
            });
          } else {
            keptLoots.push(loot);
          }
        }
        st.groundLoots = keptLoots;
      }

      // Ambient Racial Citizens Gentle Wandering AI
      if (!p.isModalOpen && st.citizenActors.length > 0) {
        for (const cit of st.citizenActors) {
          if (cit.pauseTimer > 0) {
            cit.pauseTimer = Math.max(0, cit.pauseTimer - dt);
            cit.isMoving = false;
            if (cit.pauseTimer === 0) {
              const angle = Math.random() * Math.PI * 2;
              const dist = 18 + Math.random() * cit.def.patrolRadius;
              cit.targetX = cit.homeX + Math.cos(angle) * dist;
              cit.targetY = cit.homeY + Math.sin(angle) * dist;
            }
            continue;
          }
          const dx = cit.targetX - cit.x;
          const dy = cit.targetY - cit.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 4) {
            cit.isMoving = false;
            cit.pauseTimer = 1.6 + Math.random() * 2.2;
          } else {
            const speed = 34;
            const nx = cit.x + (dx / dist) * speed * dt;
            const ny = cit.y + (dy / dist) * speed * dt;
            let moved = false;
            if (canStandAt(zone, nx, cit.y, 0)) {
              cit.x = nx;
              moved = true;
            }
            if (canStandAt(zone, cit.x, ny, 0)) {
              cit.y = ny;
              moved = true;
            }
            if (!moved) {
              cit.isMoving = false;
              cit.pauseTimer = 1.4;
            } else {
              cit.isMoving = true;
              cit.facing =
                Math.abs(dx) > Math.abs(dy)
                  ? dx > 0
                    ? 'right'
                    : 'left'
                  : dy > 0
                    ? 'down'
                    : 'up';
            }
          }
        }
      }

      // Guards Patrol (Towns) & Faction Skirmishes (Wilderness)
      if (!p.isModalOpen && st.guards.length > 0) {
        for (const g of st.guards) {
          if (g.cooldown > 0) g.cooldown = Math.max(0, g.cooldown - dt);

          if (g.isWildernessPatrol) {
            // Skirmish: fight nearest living monster within 160px
            let targetM: ActiveMonster | null = null;
            let bestD = 160;
            for (const m of st.monsters) {
              if (m.hp <= 0) continue;
              const d = Math.hypot(m.x - g.x, m.y - g.y);
              if (d < bestD) {
                bestD = d;
                targetM = m;
              }
            }
            if (targetM) {
              if (bestD > 26) {
                const nx = g.x + ((targetM.x - g.x) / bestD) * 76 * dt;
                const ny = g.y + ((targetM.y - g.y) / bestD) * 76 * dt;
                if (canStandAt(zone, nx, g.y, 0)) g.x = nx;
                if (canStandAt(zone, g.x, ny, 0)) g.y = ny;
              } else if (g.cooldown <= 0) {
                g.cooldown = 1.1;
                const wasAlive = targetM.hp > 0;
                damageMonster(targetM, 14, false, 35, 0);
                if (wasAlive && targetM.hp <= 0) {
                  p.onSkirmishAssist();
                }
              }
              continue;
            }
          } else if (p.hostileGuards) {
            // Town Guard chases & arrests criminal player
            const dToP = Math.hypot(st.x - g.x, st.y - g.y);
            if (dToP < 220) {
              if (dToP > 24) {
                const nx = g.x + ((st.x - g.x) / dToP) * 95 * dt;
                const ny = g.y + ((st.y - g.y) / dToP) * 95 * dt;
                if (canStandAt(zone, nx, g.y, 0)) g.x = nx;
                if (canStandAt(zone, g.x, ny, 0)) g.y = ny;
              } else if (g.cooldown <= 0) {
                g.cooldown = 1.0;
                st.feedbacks.push({
                  x: st.x,
                  y: st.y - 24,
                  text: 'HALT! -12',
                  color: '#8B2635',
                  life: 0.8,
                });
                p.onSentToJail();
              }
              continue;
            }
          }

          // Standard Patrol
          g.patrolTimer -= dt;
          if (g.patrolTimer <= 0) {
            g.patrolAngle = Math.random() * Math.PI * 2;
            g.patrolTimer = 2 + Math.random() * 2;
          }
          const nx = g.x + Math.cos(g.patrolAngle) * 32 * dt;
          const ny = g.y + Math.sin(g.patrolAngle) * 32 * dt;
          if (
            Math.hypot(nx - g.spawnX, ny - g.spawnY) < 65 &&
            canStandAt(zone, nx, ny, 0)
          ) {
            g.x = nx;
            g.y = ny;
          }
        }
      }

      // Projectiles Update
      const remainingProj: ActiveProjectile[] = [];
      for (const proj of st.projectiles) {
        proj.x += proj.vx * dt;
        proj.y += proj.vy * dt;
        proj.life -= dt;
        if (proj.life <= 0) continue;

        const tx = Math.floor(proj.x / TILE_SIZE);
        const ty = Math.floor(proj.y / TILE_SIZE);
        if (isTileBlocked(zone, tx, ty, 8)) continue;

        let hit = false;
        if (proj.fromPlayer) {
          for (const m of st.monsters) {
            if (m.hp <= 0) continue;
            if (
              Math.hypot(proj.x - m.x, proj.y - m.y) <=
              m.archetype.radius + proj.radius
            ) {
              damageMonster(m, proj.damage, false, proj.vx * 0.25, proj.vy * 0.25);
              if (proj.lifeDrain) {
                const heal = Math.max(2, Math.round(proj.damage * 0.35));
                p.onUseActiveSkill('dark_necromancy_heal', 0, 0, heal);
                st.feedbacks.push({
                  x: st.x,
                  y: st.y - 22,
                  text: `+${heal} HP`,
                  color: '#3A5A40',
                  life: 0.8,
                });
              }
              hit = true;
              break;
            }
          }
        } else if (Math.hypot(proj.x - st.x, proj.y - st.y) <= 10 + proj.radius) {
          applyHitToPlayer(proj.damage);
          hit = true;
        }

        if (!hit) remainingProj.push(proj);
      }
      st.projectiles = remainingProj;

      // Hit flashes & floating text
      for (const [id, t] of st.hitFlashes.entries()) {
        if (t - dt <= 0) st.hitFlashes.delete(id);
        else st.hitFlashes.set(id, t - dt);
      }
      st.feedbacks = st.feedbacks
        .map((fb) => ({ ...fb, y: fb.y - 18 * dt, life: fb.life - dt }))
        .filter((fb) => fb.life > 0);

      // Nearby entity prompt
      let nearest: WorldEntity | null = null;
      let bestDist = 46;
      for (const entity of zone.entities) {
        if (
          entity.kind === 'night_broker' &&
          !(propsRef.current.worldHour >= 21 || propsRef.current.worldHour < 4)
        ) {
          continue;
        }
        if (
          st.zoneId === 'player_estate' &&
          ((entity.id === 'estate_bed' && !p.estateUpgrades?.canopy_bed) ||
            (entity.id === 'estate_mannequin' &&
              !p.estateUpgrades?.armory_mannequin) ||
            (entity.kind === 'garden_plot' &&
              !p.estateUpgrades?.alchemy_garden) ||
            ((entity.id === 'estate_anvil' ||
              entity.id === 'estate_alchemy' ||
              entity.id === 'estate_hearth') &&
              !p.estateUpgrades?.artisan_workshop))
        ) {
          continue;
        }
        if (
          st.zoneId === 'endless_spire' &&
          ((entity.kind === 'spire_chest' &&
            !(
              p.activeSpire &&
              p.activeSpire.floor % 5 === 0 &&
              p.activeSpire.cleared &&
              !p.activeSpire.chestClaimed
            )) ||
            (entity.kind === 'spire_shrine' &&
              !(
                p.activeSpire &&
                p.activeSpire.floor % 5 === 0 &&
                p.activeSpire.cleared &&
                !p.activeSpire.shrineUsed
              )))
        ) {
          continue;
        }
        const d = Math.hypot(
          st.x - entity.tx * TILE_SIZE,
          st.y - entity.ty * TILE_SIZE
        );
        if (d < bestDist) {
          bestDist = d;
          nearest = entity;
        }
      }
      const nearestId = nearest?.id ?? null;
      if (nearestId !== st.lastNearbyId) {
        st.lastNearbyId = nearestId;
        p.onNearbyEntityChange(nearest);
      }

      // Smooth camera centered on player
      const worldW = zone.cols * TILE_SIZE;
      const worldH = zone.rows * TILE_SIZE;
      const targetCamX =
        p.viewport.w >= worldW
          ? -(p.viewport.w - worldW) / 2
          : Math.max(0, Math.min(worldW - p.viewport.w, st.x - p.viewport.w / 2));
      const targetCamY =
        p.viewport.h >= worldH
          ? -(p.viewport.h - worldH) / 2
          : Math.max(0, Math.min(worldH - p.viewport.h, st.y - p.viewport.h / 2));

      st.camX += (targetCamX - st.camX) * Math.min(1, dt * 10);
      st.camY += (targetCamY - st.camY) * Math.min(1, dt * 10);

      // Render
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = zone.ambientBg;
        ctx.fillRect(0, 0, p.viewport.w, p.viewport.h);

        if (st.shakeTimer > 0) st.shakeTimer = Math.max(0, st.shakeTimer - dt);
        const shakeX =
          st.shakeTimer > 0
            ? (Math.random() - 0.5) * 2 * st.shakeIntensity
            : 0;
        const shakeY =
          st.shakeTimer > 0
            ? (Math.random() - 0.5) * 2 * st.shakeIntensity
            : 0;

        const camX = Math.round(st.camX + shakeX);
        const camY = Math.round(st.camY + shakeY);

        ctx.save();
        ctx.translate(-camX, -camY);

        const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
        const endCol = Math.min(
          zone.cols - 1,
          Math.ceil((camX + p.viewport.w) / TILE_SIZE)
        );
        const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
        const endRow = Math.min(
          zone.rows - 1,
          Math.ceil((camY + p.viewport.h) / TILE_SIZE)
        );

        const palette = getRegionPalette(zone.id);
        for (let ty = startRow; ty <= endRow; ty++) {
          for (let tx = startCol; tx <= endCol; tx++) {
            const tile = zone.grid[ty]?.[tx] ?? 'grass';
            drawTile(
              ctx,
              tile,
              tx * TILE_SIZE,
              ty * TILE_SIZE,
              tx,
              ty,
              now,
              zone.grid,
              palette
            );
          }
        }

        for (const portal of zone.portals) {
          drawPortal(ctx, portal.tx, portal.ty, portal.label, now);
        }

        // Heavy Smash AoE ring
        if (st.slashWaveTimer > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(242, 166, 73, ${st.slashWaveTimer * 3.5})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(
            st.x,
            st.y,
            56 * (1 - st.slashWaveTimer * 2.2),
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }

        type Renderable =
          | { kind: 'entity'; y: number; entity: WorldEntity }
          | { kind: 'fence'; y: number; tx: number; ty: number }
          | { kind: 'structure'; y: number; tx: number; ty: number; tile: TileType }
          | { kind: 'monster'; y: number; monster: ActiveMonster }
          | { kind: 'guard'; y: number; guard: GuardActor }
          | { kind: 'citizen'; y: number; cit: CitizenActor }
          | { kind: 'companion'; y: number; actor: CompanionActor; comp: CompanionState }
          | { kind: 'estate_spouse'; y: number; x: number; name: string; role: CompanionRole }
          | { kind: 'pet'; y: number; petId: PetId; x: number }
          | {
              kind: 'remote_player';
              y: number;
              rp: OnlinePlayerPresence;
              rx: number;
              ry: number;
              attackProgress: number;
            }
          | { kind: 'player'; y: number };

        const ySortedTiles: Renderable[] = [];
        for (let ty = startRow; ty <= endRow; ty++) {
          for (let tx = startCol; tx <= endCol; tx++) {
            const t = zone.grid[ty]?.[tx];
            if (t === 'fence') {
              ySortedTiles.push({
                kind: 'fence',
                y: (ty + 0.72) * TILE_SIZE,
                tx,
                ty,
              });
            } else if (
              t === 'tavern_wall' ||
              t === 'tavern_roof' ||
              t === 'tavern_door' ||
              t === 'warehouse_roof' ||
              t === 'warehouse_wall' ||
              t === 'kiln' ||
              t === 'stall'
            ) {
              ySortedTiles.push({
                kind: 'structure',
                y: (ty + 0.92) * TILE_SIZE,
                tx,
                ty,
                tile: t,
              });
            }
          }
        }

        const companionRenderables: Renderable[] =
          st.zoneId === 'town_jail'
            ? []
            : p.companions
                .map((comp) => {
                  const actor = st.companionActors.find((a) => a.id === comp.id);
                  return actor
                    ? { kind: 'companion' as const, y: actor.y, actor, comp }
                    : null;
                })
                .filter((x): x is Extract<Renderable, { kind: 'companion' }> =>
                  Boolean(x)
                );

        const renderables: Renderable[] = [
          ...ySortedTiles,
          ...zone.entities
            .filter((entity) => {
              if (
                entity.kind === 'night_broker' &&
                !(p.worldHour >= 21 || p.worldHour < 4)
              ) {
                return false;
              }
              if (zone.id !== 'player_estate') return true;
              if (entity.id === 'estate_bed') {
                return Boolean(p.estateUpgrades?.canopy_bed);
              }
              if (entity.id === 'estate_mannequin') {
                return Boolean(p.estateUpgrades?.armory_mannequin);
              }
              if (entity.kind === 'garden_plot') {
                return Boolean(p.estateUpgrades?.alchemy_garden);
              }
              if (
                entity.id === 'estate_anvil' ||
                entity.id === 'estate_alchemy' ||
                entity.id === 'estate_hearth'
              ) {
                return Boolean(p.estateUpgrades?.artisan_workshop);
              }
              return true;
            })
            .filter((entity) => {
              if (zone.id !== 'endless_spire') return true;
              if (entity.kind === 'spire_chest') {
                return Boolean(
                  p.activeSpire &&
                    p.activeSpire.floor % 5 === 0 &&
                    p.activeSpire.cleared &&
                    !p.activeSpire.chestClaimed
                );
              }
              if (entity.kind === 'spire_shrine') {
                return Boolean(
                  p.activeSpire &&
                    p.activeSpire.floor % 5 === 0 &&
                    p.activeSpire.cleared &&
                    !p.activeSpire.shrineUsed
                );
              }
              return true;
            })
            .map((entity) => ({
            kind: 'entity' as const,
            y:
              entity.kind === 'tree'
                ? (entity.ty + 0.35) * TILE_SIZE
                : entity.ty * TILE_SIZE,
            entity,
          })),
          ...st.monsters
            .filter((m) => m.hp > 0)
            .map((monster) => ({
              kind: 'monster' as const,
              y: monster.y,
              monster,
            })),
          ...st.guards.map((guard) => ({
            kind: 'guard' as const,
            y: guard.y,
            guard,
          })),
          ...st.citizenActors.map((cit) => ({
            kind: 'citizen' as const,
            y: cit.y,
            cit,
          })),
          ...companionRenderables,
          ...(st.zoneId === 'player_estate' && p.spouseName && p.spouseRole
            ? [
                {
                  kind: 'estate_spouse' as const,
                  y: 6.5 * TILE_SIZE,
                  x: 11 * TILE_SIZE,
                  name: p.spouseName,
                  role: p.spouseRole,
                },
              ]
            : []),
          ...(p.activePetId
            ? [
                {
                  kind: 'pet' as const,
                  y: st.petPos.y,
                  petId: p.activePetId,
                  x: st.petPos.x,
                },
              ]
            : []),
          ...(() => {
            const list = p.remotePlayers ?? [];
            const visible = list.filter(
              (rp) =>
                rp.uid !== p.currentUid &&
                rp.online &&
                (rp.zone || rp.zoneId) === st.zoneId
            );
            const activeIds = new Set(visible.map((v) => v.uid));
            for (const existingUid of Array.from(remoteLerpRef.current.keys())) {
              if (!activeIds.has(existingUid)) {
                remoteLerpRef.current.delete(existingUid);
              }
            }
            const lerpAlpha = Math.min(1, dt * 12);
            return visible.map((rp) => {
              let entry = remoteLerpRef.current.get(rp.uid);
              if (!entry) {
                entry = {
                  x: rp.x,
                  y: rp.y,
                  lastRace: String(rp.race || 'human'),
                  attackTimer: 0,
                };
                remoteLerpRef.current.set(rp.uid, entry);
              } else {
                entry.x += (rp.x - entry.x) * lerpAlpha;
                entry.y += (rp.y - entry.y) * lerpAlpha;
              }
              if (entry.lastRace !== String(rp.race)) {
                entry.lastRace = String(rp.race);
                for (let b = 0; b < 18; b++) {
                  const ang = (Math.PI * 2 * b) / 18;
                  const spd = 24 + Math.random() * 44;
                  ritualBurstsRef.current.push({
                    x: entry.x,
                    y: entry.y - 8,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - 14,
                    life: 0.9,
                    maxLife: 0.9,
                    color: b % 2 === 0 ? '#F7D046' : '#C084FC',
                  });
                }
              }
              if (rp.state === 'attack') {
                entry.attackTimer = (entry.attackTimer + dt * 4) % 1;
              } else {
                entry.attackTimer = 0;
              }
              if (rp.emote && rp.emote.timestamp) {
                const age = Date.now() - rp.emote.timestamp;
                const prevTs = seenEmotesRef.current.get(rp.uid) ?? 0;
                if (rp.emote.timestamp > prevTs && age >= 0 && age < 3000) {
                  seenEmotesRef.current.set(rp.uid, rp.emote.timestamp);
                  sfxEngine.playCoin();
                } else if (rp.emote.timestamp > prevTs) {
                  seenEmotesRef.current.set(rp.uid, rp.emote.timestamp);
                }
              }
              return {
                kind: 'remote_player' as const,
                y: entry.y,
                rp,
                rx: entry.x,
                ry: entry.y,
                attackProgress: rp.state === 'attack' ? entry.attackTimer : 0,
              };
            });
          })(),
          { kind: 'player' as const, y: st.y },
        ];
        renderables.sort((a, b) => a.y - b.y);

        const swingDur =
          BASE_SWING_DURATION / p.derivedStats.swingSpeedMultiplier;

        for (const item of renderables) {
          if (item.kind === 'fence') {
            drawFenceTileYSorted(
              ctx,
              item.tx * TILE_SIZE,
              item.ty * TILE_SIZE,
              item.tx,
              item.ty,
              zone.grid
            );
          } else if (item.kind === 'structure') {
            drawStructureTileYSorted(
              ctx,
              item.tile,
              item.tx * TILE_SIZE,
              item.ty * TILE_SIZE,
              item.tx,
              item.ty,
              palette,
              now
            );
          } else if (item.kind === 'entity') {
            if (item.entity.kind === 'racial_quest_npc') {
              const quest = RACIAL_QUEST_BY_NPC_ID[item.entity.id];
              const qProg = quest ? p.racialQuests?.[quest.id] : undefined;
              const qRace: RaceId = quest?.race ?? 'human';
              const ex = item.entity.tx * TILE_SIZE;
              const ey = item.entity.ty * TILE_SIZE;
              drawPlayer(
                ctx,
                {
                  x: ex,
                  y: ey,
                  z: 0,
                  facing: 'down',
                  isMoving: false,
                  race: qRace,
                  equippedTool:
                    qRace === 'elf'
                      ? 'bow'
                      : qRace === 'dwarf' || qRace === 'ogre' || qRace === 'minotaur'
                        ? 'axe'
                        : qRace === 'vampire' || qRace === 'skeleton' || qRace === 'archdemon'
                          ? 'staff'
                          : 'sword',
                  attackProgress: 0,
                  bodyArmorTier: 'iron',
                  hasShield: qRace === 'human' || qRace === 'golem',
                },
                now
              );
              if (!qProg?.completed) {
                const bob = Math.sin(now / 210) * 2;
                const badgeY = ey - 32 + bob;
                const mark = qProg ? '?' : '!';
                ctx.fillStyle = '#241C18';
                ctx.fillRect(ex - 7, badgeY - 8, 14, 14);
                ctx.fillStyle = '#F7D046';
                ctx.fillRect(ex - 6, badgeY - 7, 12, 12);
                ctx.fillStyle = '#241C18';
                ctx.font = 'bold 11px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(mark, ex, badgeY - 1);
              }
              } else if (item.entity.kind === 'estate_door') {
              const ex = Math.round(item.entity.tx * TILE_SIZE);
              const ey = Math.round(item.entity.ty * TILE_SIZE);
              drawPlayerEstateExterior(
                ctx,
                ex,
                ey,
                zone.id,
                now,
                Boolean(p.estateOwned),
                p.playerName ?? 'Traveler',
                p.worldHour >= 17 || p.worldHour < 6 || zone.id === 'nocturnia',
                item.entity.id === nearestId
              );
            } else if (item.entity.kind === 'garden_plot') {
              const idx = Number(item.entity.id.replace('garden_plot_', '')) || 0;
              const plot = p.gardenPlots?.find((gp) => gp.plotIndex === idx);
              const px = item.entity.tx * TILE_SIZE;
              const py = item.entity.ty * TILE_SIZE;
              // Fenced soil plot base
              ctx.fillStyle = '#241C18';
              ctx.fillRect(px - 13, py - 11, 26, 22);
              ctx.fillStyle = '#754C2E';
              ctx.fillRect(px - 12, py - 10, 24, 20);
              ctx.fillStyle = plot?.wateredToday ? '#3D2719' : '#563925';
              ctx.fillRect(px - 10, py - 8, 20, 16);
              if (plot?.seedId) {
                const ratio = plot.daysRequired > 0 ? plot.growthProgress / plot.daysRequired : 0;
                const bloomCol =
                  plot.seedId === 'seed_crimson_herb'
                    ? '#D94352'
                    : plot.seedId === 'seed_moonleaf'
                      ? '#7BCFE0'
                      : plot.seedId === 'seed_ember_root'
                        ? '#E66B27'
                        : plot.seedId === 'seed_nightshade'
                          ? '#9B6EE8'
                          : '#D17BFF';
                if (plot.readyToHarvest) {
                  // Stage 3: Ready-to-harvest with golden pulse
                  const glow = Math.floor(now / 260) % 2 === 0;
                  ctx.fillStyle = glow ? 'rgba(247, 208, 70, 0.35)' : 'rgba(247, 208, 70, 0.16)';
                  ctx.fillRect(px - 10, py - 8, 20, 16);
                  ctx.fillStyle = '#346B2A';
                  ctx.fillRect(px - 6, py - 3, 12, 7);
                  ctx.fillStyle = bloomCol;
                  ctx.fillRect(px - 4, py - 6, 8, 5);
                  ctx.fillStyle = '#F7D046';
                  ctx.fillRect(px - 1, py - 5, 2, 2);
                } else if (ratio >= 0.5) {
                  // Stage 2: Growing/budding
                  ctx.fillStyle = '#4B943D';
                  ctx.fillRect(px - 5, py - 2, 10, 6);
                  ctx.fillStyle = bloomCol;
                  ctx.fillRect(px - 2, py - 4, 4, 3);
                } else {
                  // Stage 1: Sprout
                  ctx.fillStyle = '#68AC4D';
                  ctx.fillRect(px - 3, py - 1, 6, 4);
                }
                if (plot.wateredToday) {
                  const dy = Math.sin(now / 280 + idx) * 1.5;
                  ctx.fillStyle = '#66C2FF';
                  ctx.fillRect(px + 6, py - 7 + dy, 2, 3);
                  ctx.fillRect(px - 8, py - 5 - dy, 2, 3);
                }
              }
            } else {
              drawEntity(
                ctx,
                item.entity,
                now,
                item.entity.id === nearestId,
                st.hitFlashes.has(item.entity.id),
                palette
              );
            }
          } else if (item.kind === 'guard') {
            const isNight = p.worldHour >= 19 || p.worldHour < 6;
            drawTownGuard(
              ctx,
              item.guard.x,
              item.guard.y,
              isNight && !item.guard.isWildernessPatrol,
              !item.guard.isWildernessPatrol && p.hostileGuards,
              now,
              item.guard.isWildernessPatrol ? 'human' : getKingdomGuardRace(zone.id)
            );
          } else if (item.kind === 'citizen') {
            const cit = item.cit;
            drawPlayer(
              ctx,
              {
                x: cit.x,
                y: cit.y,
                z: 0,
                facing: cit.facing,
                isMoving: cit.isMoving,
                race: cit.def.race,
                equippedTool: cit.def.weaponKind ?? null,
                attackProgress: 0,
                bodyArmorTier: cit.def.bodyArmorTier,
                hasShield: Boolean(cit.def.hasShield),
              },
              now
            );
            if (cit.def.id === nearestId) {
              const bob = Math.sin(now / 180) * 2;
              const badgeY = cit.y - 32 + bob;
              ctx.fillStyle = '#241C18';
              ctx.fillRect(cit.x - 10, badgeY - 9, 20, 16);
              ctx.fillStyle = '#F4EFE6';
              ctx.fillRect(cit.x - 9, badgeY - 8, 18, 14);
              ctx.fillStyle = '#241C18';
              ctx.font = 'bold 10px monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('E', cit.x, badgeY - 1);
            }
          } else if (item.kind === 'companion') {
            if ((item.comp.stance ?? 'follow') === 'hold') {
              ctx.save();
              ctx.strokeStyle = 'rgba(166, 124, 55, 0.7)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.ellipse(item.actor.x, item.actor.y + 8, 14, 7, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
            drawCompanion(
              ctx,
              item.actor.x,
              item.actor.y,
              item.comp.role,
              item.comp.name,
              now
            );
          } else if (item.kind === 'estate_spouse') {
            drawCompanion(ctx, item.x, item.y, item.role, item.name, now);
          } else if (item.kind === 'pet') {
            drawPetSprite(ctx, item.petId, item.x, item.y, now);
          } else if (item.kind === 'monster') {
            const m = item.monster;
            drawMonsterSprite(ctx, {
              archetypeId: m.archetype.id,
              x: m.x,
              y: m.y,
              hp: m.hp,
              maxHp: m.archetype.maxHp,
              name: m.archetype.name,
              level: m.archetype.level,
              radius: m.archetype.radius,
              isBoss: m.archetype.isBoss,
              facingRight: m.facingRight,
              isMoving: m.isMoving,
              windupProgress:
                m.windupTimer > 0
                  ? 1 - m.windupTimer / m.archetype.windupSec
                  : 0,
              attackKind: m.archetype.attackKind,
              attackRange: m.archetype.attackRange,
              hitFlash: m.hitFlash > 0,
              timeMs: now,
              showOverlay: true,
            });
          } else if (item.kind === 'player') {
            // Subtle Underfoot Protagonist Ring (glows royal gold under Homeland Blessing)
            ctx.save();
            if (p.derivedStats.hasHomelandBlessing) {
              ctx.strokeStyle = 'rgba(247, 208, 70, 0.92)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(st.x, st.y + 8, 12, 5.5, 0, 0, Math.PI * 2);
              ctx.stroke();
            } else {
              ctx.strokeStyle = 'rgba(201, 158, 76, 0.68)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.ellipse(st.x, st.y + 8, 11, 5, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();

            const attackProgress =
              st.swingTimer > 0 ? 1 - st.swingTimer / swingDur : 0;
            drawPlayer(
              ctx,
              {
                x: st.x,
                y: st.y,
                z: st.z,
                facing: st.facing,
                isMoving: st.isMoving,
                race: p.race,
                attackProgress,
                equippedTool: p.equippedTool,
                bodyArmorTier: p.derivedStats.bodyArmorTier,
                hasShield: p.derivedStats.hasShield,
                weaponEnchantment: p.derivedStats.weaponEnchantment,
                isSneaking: st.isSneaking,
                isHero: true,
                capeColor: p.capeColor,
                hairColor: p.hairColor,
              },
              now
            );
            if (p.activeTitle) {
              ctx.save();
              ctx.font = 'bold 8px monospace';
              ctx.textAlign = 'center';
              ctx.fillStyle = 'rgba(20, 15, 12, 0.72)';
              const tw = ctx.measureText(p.activeTitle).width + 8;
              ctx.fillRect(st.x - tw / 2, st.y - st.z - 37, tw, 10);
              ctx.fillStyle = '#F7D046';
              ctx.fillText(p.activeTitle, st.x, st.y - st.z - 29);
              ctx.restore();
            }
            const localBubble = p.currentUid
              ? p.chatBubbles?.[p.currentUid]
              : undefined;
            if (localBubble && localBubble.expiresAt > Date.now()) {
              ctx.save();
              ctx.font = 'bold 8px sans-serif';
              ctx.textAlign = 'center';
              const msg =
                localBubble.text.length > 34
                  ? `${localBubble.text.slice(0, 32)}…`
                  : localBubble.text;
              const bw = Math.min(130, ctx.measureText(msg).width + 10);
              const by = st.y - st.z - (p.activeTitle ? 51 : 40);
              ctx.fillStyle = 'rgba(244, 239, 230, 0.94)';
              ctx.fillRect(st.x - bw / 2, by, bw, 12);
              ctx.strokeStyle = '#7A5C29';
              ctx.lineWidth = 1;
              ctx.strokeRect(st.x - bw / 2, by, bw, 12);
              ctx.fillStyle = '#1E1B18';
              ctx.fillText(msg, st.x, by + 9);
              ctx.restore();
            }
            if (p.localEmote && Date.now() - p.localEmote.timestamp < 3000) {
              drawEmoteBubble(
                ctx,
                st.x,
                st.y - st.z - (p.activeTitle ? 58 : 48),
                p.localEmote
              );
            }
          } else if (item.kind === 'remote_player') {
            const { rp, rx, ry, attackProgress: rpAtk } = item;
            drawPlayer(
              ctx,
              {
                x: rx,
                y: ry,
                z: 0,
                facing: rp.facing || 'down',
                isMoving: rp.state === 'walk',
                race: (rp.race as RaceId) || 'human',
                attackProgress: rpAtk,
                equippedTool: 'sword',
                bodyArmorTier: 'iron',
                hasShield: false,
                isHero: true,
                capeColor: rp.appearanceTint?.capeColor,
                hairColor: rp.appearanceTint?.hairColor,
              },
              now
            );
            const label = `${rp.characterName || rp.name || 'Traveler'} • Lv.${rp.level ?? 1}`;
            ctx.save();
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            const nw = ctx.measureText(label).width + 8;
            ctx.fillStyle = 'rgba(20, 15, 12, 0.78)';
            ctx.fillRect(rx - nw / 2, ry - 36, nw, 10);
            ctx.fillStyle = '#EAE2D3';
            ctx.fillText(label, rx, ry - 28);
            const bubble = p.chatBubbles?.[rp.uid];
            if (bubble && bubble.expiresAt > Date.now()) {
              ctx.font = 'bold 8px sans-serif';
              const msg =
                bubble.text.length > 34
                  ? `${bubble.text.slice(0, 32)}…`
                  : bubble.text;
              const bw = Math.min(130, ctx.measureText(msg).width + 10);
              const by = ry - 50;
              ctx.fillStyle = 'rgba(244, 239, 230, 0.94)';
              ctx.fillRect(rx - bw / 2, by, bw, 12);
              ctx.strokeStyle = '#7A5C29';
              ctx.lineWidth = 1;
              ctx.strokeRect(rx - bw / 2, by, bw, 12);
              ctx.fillStyle = '#1E1B18';
              ctx.fillText(msg, rx, by + 9);
            }
            if (rp.emote && Date.now() - rp.emote.timestamp < 3000) {
              drawEmoteBubble(ctx, rx, ry - 54, rp.emote);
            }
            ctx.restore();
          }
        }

        if (ritualBurstsRef.current.length > 0) {
          ritualBurstsRef.current = ritualBurstsRef.current.filter((pt) => {
            pt.life -= dt;
            if (pt.life <= 0) return false;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
            ctx.restore();
            return true;
          });
        }

        for (const loot of st.groundLoots) {
          ctx.fillStyle = '#241C18';
          ctx.beginPath();
          ctx.arc(loot.x, loot.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F7D046';
          ctx.beginPath();
          ctx.arc(loot.x, loot.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        if (st.zoneId === 'grog_krag' && p.activeArena) {
          const gateX = 30 * TILE_SIZE;
          const gateY = 18 * TILE_SIZE;
          const gateW = 3 * TILE_SIZE;
          ctx.fillStyle = 'rgba(30, 25, 21, 0.72)';
          ctx.fillRect(gateX, gateY + 6, gateW, 20);
          ctx.fillStyle = '#8C8479';
          for (let bx = gateX + 6; bx < gateX + gateW - 4; bx += 10) {
            ctx.fillRect(bx, gateY + 2, 3, 26);
          }
          ctx.fillStyle = '#A67C37';
          ctx.fillRect(gateX, gateY + 12, gateW, 3);
        }

        for (const proj of st.projectiles) {
          drawProjectile(ctx, proj.x, proj.y, proj.color, proj.radius);
        }

        for (const fb of st.feedbacks) {
          ctx.fillStyle = fb.color;
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(fb.text, fb.x, fb.y);
        }

        ctx.restore();

        // Off-camera Bounty Target Directional Pointer
        const activeBountyTarget = st.monsters.find(
          (m) => m.bountyId && m.hp > 0
        );
        if (activeBountyTarget) {
          const sx = activeBountyTarget.x - camX;
          const sy = activeBountyTarget.y - camY;
          if (
            sx < 8 ||
            sx > p.viewport.w - 8 ||
            sy < 8 ||
            sy > p.viewport.h - 8
          ) {
            const cx = p.viewport.w / 2;
            const cy = p.viewport.h / 2;
            const angle = Math.atan2(sy - cy, sx - cx);
            const pad = 20;
            const px = Math.max(pad, Math.min(p.viewport.w - pad, sx));
            const py = Math.max(pad, Math.min(p.viewport.h - pad, sy));

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(angle);
            ctx.fillStyle = '#241C18';
            ctx.beginPath();
            ctx.moveTo(9, 0);
            ctx.lineTo(-6, -6);
            ctx.lineTo(-4, 0);
            ctx.lineTo(-6, 6);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#D96B27';
            ctx.beginPath();
            ctx.moveTo(7, 0);
            ctx.lineTo(-4, -4);
            ctx.lineTo(-2, 0);
            ctx.lineTo(-4, 4);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }

        // 1. Pooled Biome & Weather Particles (~48 max)
        const h = p.worldHour;
        const isNightHour = h >= 19 || h < 5;
        const isDawnHour = h >= 5 && h < 6;
        const isDuskHour = h >= 17 && h < 19;

        const wantRain = p.weather === 'rain' || zone.id === 'shadowport';
        const wantAsh =
          p.weather === 'ashfall' ||
          zone.id === 'scorched_crags' ||
          zone.id === 'ignis_abyss';
        const wantPetals = zone.id === 'sylvanreach';
        const wantFireflies =
          isNightHour &&
          (zone.id === 'ashford_outskirts' ||
            zone.id === 'whispering_woods' ||
            zone.id === 'sylvanreach');

        const maxParticles = 48;
        if (
          (wantRain || wantAsh || wantPetals || wantFireflies) &&
          st.biomeParticles.length < maxParticles
        ) {
          const spawnCount = wantRain ? 3 : 1;
          for (let s = 0; s < spawnCount; s++) {
            if (st.biomeParticles.length >= maxParticles) break;
            let kind: BiomeParticle['kind'] = 'firefly';
            let vx = (Math.random() - 0.5) * 14;
            let vy = (Math.random() - 0.5) * 10;
            let color = '#D9FF66';
            let maxLife = 2.6 + Math.random() * 2.0;

            if (wantRain) {
              kind = 'rain';
              vx = -38;
              vy = 210 + Math.random() * 60;
              color = 'rgba(195, 218, 240, 0.52)';
              maxLife = 0.7 + Math.random() * 0.4;
            } else if (wantAsh) {
              const isEmber =
                zone.id === 'ignis_abyss' ? Math.random() < 0.45 : Math.random() < 0.25;
              kind = isEmber ? 'ember' : 'ash';
              vx = (Math.random() - 0.5) * 18 + 6;
              vy = isEmber ? -(18 + Math.random() * 22) : 14 + Math.random() * 14;
              color = isEmber
                ? Math.random() < 0.5
                  ? '#FF6B35'
                  : '#F7D046'
                : '#D4CCC0';
              maxLife = 2.4 + Math.random() * 1.8;
            } else if (wantPetals) {
              kind = 'petal';
              vx = 10 + Math.random() * 12;
              vy = 10 + Math.random() * 12;
              color =
                Math.random() < 0.45
                  ? '#96D463'
                  : Math.random() < 0.75
                    ? '#F49AC1'
                    : '#F7D046';
              maxLife = 2.8 + Math.random() * 2.0;
            }

            st.biomeParticles.push({
              x: Math.random() * p.viewport.w,
              y:
                kind === 'ember'
                  ? p.viewport.h * (0.4 + Math.random() * 0.6)
                  : kind === 'rain' || kind === 'ash' || kind === 'petal'
                    ? Math.random() * p.viewport.h * 0.4
                    : Math.random() * p.viewport.h,
              vx,
              vy,
              life: maxLife,
              maxLife,
              kind,
              color,
              phase: Math.random() * Math.PI * 2,
            });
          }
        }

        if (st.biomeParticles.length > 0) {
          ctx.save();
          for (let i = st.biomeParticles.length - 1; i >= 0; i--) {
            const pt = st.biomeParticles[i];
            pt.life -= dt;
            if (pt.life <= 0) {
              st.biomeParticles.splice(i, 1);
              continue;
            }
            pt.x += (pt.vx + (pt.kind === 'petal' || pt.kind === 'ash' ? Math.sin(now / 450 + pt.phase) * 10 : 0)) * dt;
            pt.y += pt.vy * dt;
            if (pt.x < 0) pt.x += p.viewport.w;
            if (pt.x > p.viewport.w) pt.x -= p.viewport.w;
            if (pt.y > p.viewport.h && pt.kind !== 'rain') pt.y -= p.viewport.h;

            if (pt.kind === 'rain') {
              ctx.strokeStyle = pt.color;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(pt.x, pt.y);
              ctx.lineTo(pt.x - 3, pt.y + 8);
              ctx.stroke();
              if (pt.life < 0.08) {
                ctx.fillStyle = 'rgba(205, 228, 245, 0.55)';
                ctx.fillRect(Math.round(pt.x - 3), Math.round(pt.y + 8), 3, 1);
              }
            } else if (pt.kind === 'firefly') {
              const pulse = 0.35 + 0.65 * Math.abs(Math.sin(now / 380 + pt.phase));
              ctx.globalAlpha = pulse;
              ctx.fillStyle = pt.color;
              ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
            } else {
              ctx.globalAlpha = Math.min(0.85, (pt.life / pt.maxLife) * 0.9);
              ctx.fillStyle = pt.color;
              ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
            }
          }
          ctx.restore();
        }

        if (p.weather === 'fog') {
          ctx.fillStyle = 'rgba(215, 210, 200, 0.16)';
          ctx.fillRect(0, 0, p.viewport.w, p.viewport.h);
        }

        // 2. Time-of-Day, Biome & Event Ambient Lighting Overlay
        const isSpire = zone.id === 'endless_spire';
        const spireConfig =
          isSpire && p.activeSpire
            ? getSpireFloorConfig(p.activeSpire.floor)
            : null;
        const isDungeon =
          zone.id.startsWith('dungeon_') ||
          zone.id === 'forgotten_crypt' ||
          zone.id === 'abyssal_sanctum' ||
          zone.id === 'ashford_sewers' ||
          isSpire;
        const isNocturnia = zone.id === 'nocturnia';

        let ambientTint: string | null = null;
        if (spireConfig) {
          ambientTint = spireConfig.biome.ambientTint;
        } else if (isDungeon) {
          ambientTint = 'rgba(10, 10, 16, 0.55)';
        } else if (isNocturnia) {
          ambientTint = 'rgba(36, 16, 54, 0.36)';
        } else if (p.isBloodMoonNight) {
          ambientTint = 'rgba(130, 18, 28, 0.38)';
        } else if (isNightHour) {
          ambientTint = 'rgba(14, 22, 48, 0.48)';
        } else if (isDawnHour) {
          ambientTint = 'rgba(45, 38, 82, 0.24)';
        } else if (isDuskHour) {
          ambientTint = 'rgba(255, 145, 60, 0.16)';
        }

        if (ambientTint) {
          ctx.fillStyle = ambientTint;
          ctx.fillRect(0, 0, p.viewport.w, p.viewport.h);

          // 3. Warm Radial Point Lights (Lanterns, Windows, Forges, Lava & Player Aura)
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          const drawWarmLight = (
            wx: number,
            wy: number,
            radius: number,
            innerColor: string,
            midColor: string
          ) => {
            const sx = wx - camX;
            const sy = wy - camY;
            if (
              sx < -radius ||
              sy < -radius ||
              sx > p.viewport.w + radius ||
              sy > p.viewport.h + radius
            ) {
              return;
            }
            const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, radius);
            g.addColorStop(0, innerColor);
            g.addColorStop(0.5, midColor);
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(sx, sy, radius, 0, Math.PI * 2);
            ctx.fill();
          };

          // Player Personal Light Aura (~3.5-tile radius, brighter with fire weapon or inside dungeons)
          const hasFireWeapon = p.derivedStats.weaponEnchantment === 'fire';
          const isSpireGloom = spireConfig?.affix?.id === 'gloom';
          const playerLightRadius =
            (isSpireGloom ? 84 : hasFireWeapon || isDungeon ? 124 : 112) +
            (p.derivedStats.petLightBonus ?? 0);
          const playerInner =
            hasFireWeapon || isDungeon
              ? 'rgba(255, 179, 71, 0.34)'
              : 'rgba(255, 179, 71, 0.25)';
          drawWarmLight(
            st.x,
            st.y - st.z,
            playerLightRadius,
            playerInner,
            'rgba(255, 107, 53, 0.09)'
          );

          // Light-emitting props & street lanterns
          for (const entity of zone.entities) {
            if (entity.kind === 'estate_door') {
              const ex = entity.tx * TILE_SIZE;
              const ey = entity.ty * TILE_SIZE;
              drawWarmLight(ex - 44, ey - 28, 50, 'rgba(255, 195, 95, 0.22)', 'rgba(255, 145, 60, 0.05)');
              drawWarmLight(ex + 42, ey - 28, 50, 'rgba(255, 195, 95, 0.22)', 'rgba(255, 145, 60, 0.05)');
              drawWarmLight(ex - 20, ey - 24, 56, 'rgba(255, 179, 71, 0.25)', 'rgba(255, 107, 53, 0.07)');
            } else if (
              entity.kind === 'anvil' ||
              entity.kind === 'tavern' ||
              entity.kind === 'alchemy_table' ||
              entity.kind === 'blood_altar' ||
              entity.kind === 'bounty_board' ||
              entity.kind === 'overland_gate' ||
              entity.kind === 'royal_quartermaster'
            ) {
              const rad = entity.kind === 'anvil' || entity.kind === 'tavern' ? 78 : 58;
              drawWarmLight(
                entity.tx * TILE_SIZE,
                entity.ty * TILE_SIZE,
                rad,
                'rgba(255, 179, 71, 0.24)',
                'rgba(255, 107, 53, 0.07)'
              );
            }
          }

          // Furnaces, lit building windows & lava channels in Ironhold / Ignis-Abyss
          const isLavaZone = zone.id === 'ironhold' || zone.id === 'ignis_abyss';
          for (let ty = startRow; ty <= endRow; ty++) {
            for (let tx = startCol; tx <= endCol; tx++) {
              const tile = zone.grid[ty]?.[tx];
              if (tile === 'kiln') {
                drawWarmLight(
                  (tx + 0.5) * TILE_SIZE,
                  (ty + 0.5) * TILE_SIZE,
                  70,
                  'rgba(255, 107, 53, 0.28)',
                  'rgba(255, 179, 71, 0.08)'
                );
              } else if (
                (isNightHour || isNocturnia) &&
                (tile === 'tavern_door' ||
                  ((tile === 'tavern_wall' || tile === 'warehouse_wall') &&
                    (tx + ty) % 3 === 0))
              ) {
                drawWarmLight(
                  (tx + 0.5) * TILE_SIZE,
                  (ty + 0.5) * TILE_SIZE,
                  42,
                  'rgba(255, 195, 100, 0.18)',
                  'rgba(255, 145, 60, 0.04)'
                );
              } else if (
                isLavaZone &&
                tile === 'water' &&
                (tx + ty) % 2 === 0
              ) {
                drawWarmLight(
                  (tx + 0.5) * TILE_SIZE,
                  (ty + 0.5) * TILE_SIZE,
                  56,
                  'rgba(255, 107, 53, 0.22)',
                  'rgba(255, 145, 60, 0.06)'
                );
              }
            }
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      triggerSwing();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * viewport.w;
    const clickY = ((e.clientY - rect.top) / rect.height) * viewport.h;

    const st = stateRef.current;
    const dx = Math.round(st.camX) + clickX - st.x;
    const dy = Math.round(st.camY) + clickY - st.y;
    const dir: FacingDir =
      Math.abs(dx) > Math.abs(dy)
        ? dx >= 0
          ? 'right'
          : 'left'
        : dy >= 0
          ? 'down'
          : 'up';

    triggerSwing(dir);
  };

  return (
    <canvas
      ref={canvasRef}
      width={viewport.w}
      height={viewport.h}
      onClick={handleCanvasClick}
      className="fixed inset-0 h-screen w-screen cursor-crosshair [image-rendering:pixelated]"
    />
  );
}
