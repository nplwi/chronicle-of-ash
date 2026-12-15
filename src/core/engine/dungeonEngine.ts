import { TILE_SIZE, type TileType, type WorldEntity } from '../world/ashfordMap';
import type { MonsterSpawnDef, ZoneDefinition } from '../world/zones';

export interface DungeonMetadata {
  id: string;
  name: string;
  levelRange: string;
  maxFloors: number;
  exitZoneId: string;
  exitSpawnTx: number;
  exitSpawnTy: number;
  ambientBg: string;
  guardianArchetypeId: string;
  mobPool: string[];
}

export const DUNGEON_DEFS: Record<string, DungeonMetadata> = {
  forgotten_crypt: {
    id: 'forgotten_crypt',
    name: 'Forgotten Crypt',
    levelRange: 'Lv. 8–18',
    maxFloors: 5,
    exitZoneId: 'whispering_woods',
    exitSpawnTx: 20,
    exitSpawnTy: 5,
    ambientBg: '#121015',
    guardianArchetypeId: 'crypt_warden',
    mobPool: ['giant_rat', 'ash_slime', 'goblin_scout', 'forest_bandit'],
  },
  abyssal_sanctum: {
    id: 'abyssal_sanctum',
    name: 'Abyssal Sanctum',
    levelRange: 'Lv. 20–36',
    maxFloors: 5,
    exitZoneId: 'scorched_crags',
    exitSpawnTx: 19,
    exitSpawnTy: 5,
    ambientBg: '#180C0E',
    guardianArchetypeId: 'sanctum_overlord',
    mobPool: ['crag_ogre', 'stone_golem', 'minotaur_raider', 'lesser_demon'],
  },
};

export interface DartEmitter {
  id: string;
  tx: number;
  ty: number;
  dirX: number;
  dirY: number;
  intervalSec: number;
  phaseOffset: number;
  damage: number;
}

export interface GeneratedDungeonFloor {
  zone: ZoneDefinition;
  dartEmitters: DartEmitter[];
}

export function generateDungeonFloor(
  dungeonId: string,
  floor: number,
  leverPulled: boolean,
  clearedChests: string[] = []
): GeneratedDungeonFloor {
  const meta = DUNGEON_DEFS[dungeonId] ?? DUNGEON_DEFS.forgotten_crypt;
  const cols = 26;
  const rows = 18;
  const grid: TileType[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => 'wall' as TileType)
  );

  const carveRect = (x0: number, y0: number, w: number, h: number, t: TileType = 'dirt') => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        if (y > 0 && y < rows - 1 && x > 0 && x < cols - 1) {
          grid[y][x] = t;
        }
      }
    }
  };

  // Entrance chamber (west)
  carveRect(2, 6, 5, 6);
  // Central hall (shifts slightly by floor for variety)
  const midY = floor % 2 === 1 ? 5 : 4;
  carveRect(9, midY, 7, 8);
  // Southern lever alcove
  carveRect(10, 14, 5, 3);
  carveRect(12, midY + 7, 2, 14 - (midY + 7) + 1);
  // Corridor west -> central (with chasm to jump!)
  carveRect(7, 8, 2, 2);
  grid[8][8] = 'chasm';
  grid[9][8] = 'chasm';

  // Eastern vault / guardian chamber
  carveRect(18, 5, 6, 8);
  // Gate corridor central -> east
  carveRect(16, 8, 2, 2);
  if (!leverPulled) {
    grid[8][16] = 'dungeon_gate';
    grid[9][16] = 'dungeon_gate';
  }

  // Spike traps along central hall
  grid[midY + 2][11] = 'spike_trap';
  grid[midY + 5][13] = 'spike_trap';
  if (floor >= 2) {
    grid[midY + 3][14] = 'spike_trap';
  }
  if (floor >= 4) {
    grid[8][20] = 'chasm';
    grid[9][20] = 'chasm';
  }

  const dartEmitters: DartEmitter[] = [
    {
      id: `dart-${floor}-1`,
      tx: 10,
      ty: midY + 1,
      dirX: 1,
      dirY: 0,
      intervalSec: Math.max(1.4, 2.5 - floor * 0.18),
      phaseOffset: 0.2,
      damage: 8 + floor * 4,
    },
    ...(floor >= 2
      ? [
          {
            id: `dart-${floor}-2`,
            tx: 15,
            ty: midY + 6,
            dirX: -1,
            dirY: 0,
            intervalSec: Math.max(1.5, 2.7 - floor * 0.16),
            phaseOffset: 1.1,
            damage: 9 + floor * 4,
          },
        ]
      : []),
  ];

  const chestId = `${dungeonId}-f${floor}-chest`;
  const entities: WorldEntity[] = [
    {
      id: 'dungeon_exit_door',
      kind: 'dungeon_exit',
      name: `Exit to ${meta.exitZoneId === 'whispering_woods' ? 'Whispering Woods' : 'Scorched Crags'}`,
      subtitle: 'Climb back to the surface',
      tx: 2,
      ty: 8,
      strikeable: false,
      solidRadius: 12,
    },
    {
      id: 'dungeon_lever_1',
      kind: 'dungeon_lever',
      name: leverPulled ? 'Iron Lever (Pulled)' : 'Stone Gate Lever',
      subtitle: leverPulled
        ? 'The eastern iron gate stands open'
        : 'Pull [E] to unseal the eastern gate',
      tx: 12,
      ty: 15,
      strikeable: false,
      solidRadius: 12,
    },
  ];

  if (!clearedChests.includes(chestId)) {
    entities.push({
      id: chestId,
      kind: 'dungeon_chest',
      name: `Floor ${floor} Relic Chest`,
      subtitle: 'Loot dungeon treasure [E]',
      tx: 22,
      ty: 6,
      strikeable: false,
      solidRadius: 12,
    });
  }

  if (floor < meta.maxFloors) {
    entities.push({
      id: `dungeon_stairs_${floor}`,
      kind: 'dungeon_stairs',
      name: `Stairs to Floor ${floor + 1}`,
      subtitle: 'Descend deeper into the dark',
      tx: 22,
      ty: 11,
      strikeable: false,
      solidRadius: 12,
    });
  }

  const monsterSpawns: MonsterSpawnDef[] = [];
  const poolLen = meta.mobPool.length;
  const pickMob = (offset: number) =>
    meta.mobPool[Math.min(poolLen - 1, Math.floor((floor - 1 + offset) / 2))];

  monsterSpawns.push(
    { archetypeId: pickMob(0), tx: 11, ty: midY + 4 },
    { archetypeId: pickMob(1), tx: 14, ty: midY + 2 }
  );
  if (floor >= 3) {
    monsterSpawns.push({ archetypeId: pickMob(2), tx: 12, ty: 15 });
  }
  if (floor === meta.maxFloors) {
    monsterSpawns.push({
      archetypeId: meta.guardianArchetypeId,
      tx: 21,
      ty: 9,
    });
  } else {
    monsterSpawns.push({ archetypeId: pickMob(1), tx: 20, ty: 9 });
  }

  return {
    zone: {
      id: `dungeon_${dungeonId}_f${floor}`,
      name: `${meta.name} — Floor ${floor}/${meta.maxFloors}`,
      levelRange: meta.levelRange,
      region: meta.name,
      cols,
      rows,
      grid,
      entities,
      portals: [],
      monsterSpawns,
      defaultSpawn: { x: 4 * TILE_SIZE, y: 8.5 * TILE_SIZE },
      ambientBg: meta.ambientBg,
    },
    dartEmitters,
  };
}
