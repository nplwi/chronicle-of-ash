import { useEffect, useRef, useState } from 'react';
import type { RaceId, ToolKind } from '../../core/types/saveSlot';
import {
  ASHFORD_GRID,
  INITIAL_WORLD_ENTITIES,
  MAP_COLS,
  MAP_ROWS,
  PLAYER_SPAWN,
  TILE_COLLISION,
  TILE_SIZE,
  type WorldEntity,
} from '../../core/world/ashfordMap';
import {
  drawEntity,
  drawPlayer,
  drawTile,
  type FacingDir,
} from './pixelArtRenderer';

const PIXEL_SCALE = 2.25;
const MOVE_SPEED = 124;
const GRAVITY = 640;
const JUMP_VELOCITY = 200;
const SWING_DURATION = 0.22;

interface FloatingFeedback {
  x: number;
  y: number;
  text: string;
  life: number;
}

interface GameWorldCanvasProps {
  race: RaceId;
  equippedTool: ToolKind | null;
  isModalOpen: boolean;
  onInteractEntity: (entity: WorldEntity) => void;
  onStrikeEntity: (entity: WorldEntity) => void;
  onNearbyEntityChange: (entity: WorldEntity | null) => void;
}

function isTileBlocked(tx: number, ty: number, z: number): boolean {
  if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) return true;
  const tile = ASHFORD_GRID[ty]?.[tx] ?? 'wall';
  const col = TILE_COLLISION[tile];
  if (col === 'solid') return true;
  if (col === 'low' && z < 6) return true;
  return false;
}

function canStandAt(x: number, y: number, z: number): boolean {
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
    if (isTileBlocked(tx, ty, z)) return false;
  }

  for (const entity of INITIAL_WORLD_ENTITIES) {
    if (entity.solidRadius <= 0) continue;
    const ex = entity.tx * TILE_SIZE;
    const ey = entity.ty * TILE_SIZE;
    if (Math.hypot(x - ex, y - ey) < entity.solidRadius + 6) {
      return false;
    }
  }

  return true;
}

export function GameWorldCanvas({
  race,
  equippedTool,
  isModalOpen,
  onInteractEntity,
  onStrikeEntity,
  onNearbyEntityChange,
}: GameWorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: Math.max(320, Math.ceil(window.innerWidth / PIXEL_SCALE)),
    h: Math.max(240, Math.ceil(window.innerHeight / PIXEL_SCALE)),
  }));

  const stateRef = useRef({
    x: PLAYER_SPAWN.x,
    y: PLAYER_SPAWN.y,
    z: 0,
    vz: 0,
    camX: 0,
    camY: 0,
    facing: 'down' as FacingDir,
    isMoving: false,
    swingTimer: 0,
    swingCooldown: 0,
    hitFlashes: new Map<string, number>(),
    feedbacks: [] as FloatingFeedback[],
    keys: new Set<string>(),
    lastNearbyId: null as string | null,
  });

  const propsRef = useRef({
    race,
    equippedTool,
    isModalOpen,
    onInteractEntity,
    onStrikeEntity,
    onNearbyEntityChange,
    viewport,
  });
  propsRef.current = {
    race,
    equippedTool,
    isModalOpen,
    onInteractEntity,
    onStrikeEntity,
    onNearbyEntityChange,
    viewport,
  };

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

  const triggerSwing = (forcedFacing?: FacingDir) => {
    const st = stateRef.current;
    if (st.swingCooldown > 0 || propsRef.current.isModalOpen) return;
    if (forcedFacing) {
      st.facing = forcedFacing;
    }
    st.swingTimer = SWING_DURATION;
    st.swingCooldown = 0.28;

    const dirVec =
      st.facing === 'right'
        ? { dx: 1, dy: 0 }
        : st.facing === 'left'
          ? { dx: -1, dy: 0 }
          : st.facing === 'up'
            ? { dx: 0, dy: -1 }
            : { dx: 0, dy: 1 };

    const hitX = st.x + dirVec.dx * 22;
    const hitY = st.y + dirVec.dy * 22;

    for (const entity of INITIAL_WORLD_ENTITIES) {
      if (!entity.strikeable) continue;
      const ex = entity.tx * TILE_SIZE;
      const ey = entity.ty * TILE_SIZE;
      if (Math.hypot(hitX - ex, hitY - ey) <= 26) {
        st.hitFlashes.set(entity.id, 0.14);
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
          life: 0.9,
        });
        propsRef.current.onStrikeEntity(entity);
        break;
      }
    }
  };

  useEffect(() => {
    const findNearest = (): WorldEntity | null => {
      const st = stateRef.current;
      let best: WorldEntity | null = null;
      let bestDist = 46;
      for (const entity of INITIAL_WORLD_ENTITIES) {
        const dist = Math.hypot(
          st.x - entity.tx * TILE_SIZE,
          st.y - entity.ty * TILE_SIZE
        );
        if (dist < bestDist) {
          bestDist = dist;
          best = entity;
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
      }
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

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const st = stateRef.current;
      const {
        race: curRace,
        equippedTool: curTool,
        isModalOpen: modalOpen,
        viewport: vp,
      } = propsRef.current;

      if (modalOpen) {
        st.keys.clear();
      }

      let vx = 0;
      let vy = 0;
      if (st.keys.has('w') || st.keys.has('arrowup')) vy -= 1;
      if (st.keys.has('s') || st.keys.has('arrowdown')) vy += 1;
      if (st.keys.has('a') || st.keys.has('arrowleft')) vx -= 1;
      if (st.keys.has('d') || st.keys.has('arrowright')) vx += 1;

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

        const nx = st.x + vx * MOVE_SPEED * dt;
        const ny = st.y + vy * MOVE_SPEED * dt;

        if (canStandAt(nx, st.y, st.z)) st.x = nx;
        if (canStandAt(st.x, ny, st.z)) st.y = ny;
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

      for (const [id, t] of st.hitFlashes.entries()) {
        if (t - dt <= 0) st.hitFlashes.delete(id);
        else st.hitFlashes.set(id, t - dt);
      }
      st.feedbacks = st.feedbacks
        .map((fb) => ({ ...fb, y: fb.y - 18 * dt, life: fb.life - dt }))
        .filter((fb) => fb.life > 0);

      let nearest: WorldEntity | null = null;
      let bestDist = 46;
      for (const entity of INITIAL_WORLD_ENTITIES) {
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
        propsRef.current.onNearbyEntityChange(nearest);
      }

      // Smooth camera centered on player
      const worldW = MAP_COLS * TILE_SIZE;
      const worldH = MAP_ROWS * TILE_SIZE;
      const targetCamX =
        vp.w >= worldW
          ? -(vp.w - worldW) / 2
          : Math.max(0, Math.min(worldW - vp.w, st.x - vp.w / 2));
      const targetCamY =
        vp.h >= worldH
          ? -(vp.h - worldH) / 2
          : Math.max(0, Math.min(worldH - vp.h, st.y - vp.h / 2));

      st.camX += (targetCamX - st.camX) * Math.min(1, dt * 10);
      st.camY += (targetCamY - st.camY) * Math.min(1, dt * 10);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = '#2A2521';
        ctx.fillRect(0, 0, vp.w, vp.h);

        const camX = Math.round(st.camX);
        const camY = Math.round(st.camY);

        ctx.save();
        ctx.translate(-camX, -camY);

        const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
        const endCol = Math.min(
          MAP_COLS - 1,
          Math.ceil((camX + vp.w) / TILE_SIZE)
        );
        const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
        const endRow = Math.min(
          MAP_ROWS - 1,
          Math.ceil((camY + vp.h) / TILE_SIZE)
        );

        for (let ty = startRow; ty <= endRow; ty++) {
          for (let tx = startCol; tx <= endCol; tx++) {
            const tile = ASHFORD_GRID[ty]?.[tx] ?? 'grass';
            drawTile(ctx, tile, tx * TILE_SIZE, ty * TILE_SIZE, tx, ty);
          }
        }

        type Renderable =
          | { kind: 'entity'; y: number; entity: WorldEntity }
          | { kind: 'player'; y: number };

        const renderables: Renderable[] = [
          ...INITIAL_WORLD_ENTITIES.map((entity) => ({
            kind: 'entity' as const,
            y: entity.ty * TILE_SIZE,
            entity,
          })),
          { kind: 'player' as const, y: st.y },
        ];
        renderables.sort((a, b) => a.y - b.y);

        for (const item of renderables) {
          if (item.kind === 'entity') {
            drawEntity(
              ctx,
              item.entity,
              now,
              item.entity.id === nearestId,
              st.hitFlashes.has(item.entity.id)
            );
          } else {
            const attackProgress =
              st.swingTimer > 0 ? 1 - st.swingTimer / SWING_DURATION : 0;
            drawPlayer(
              ctx,
              {
                x: st.x,
                y: st.y,
                z: st.z,
                facing: st.facing,
                isMoving: st.isMoving,
                race: curRace,
                attackProgress,
                equippedTool: curTool,
              },
              now
            );
          }
        }

        for (const fb of st.feedbacks) {
          ctx.fillStyle = `rgba(244, 239, 230, ${Math.min(1, fb.life * 1.4)})`;
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(fb.text, fb.x, fb.y);
        }

        ctx.restore();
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
