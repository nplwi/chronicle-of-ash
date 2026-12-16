import type { RaceId } from '../../core/types/saveSlot';
import {
  drawChibiCompanion,
  drawChibiGuard,
  drawChibiNpc,
  drawChibiPlayer,
  type FacingDir,
  type PlayerChibiState,
} from '../../core/render/characterSprites';
import {
  drawFenceTileYSorted,
  drawPixelTile,
  getRegionPalette,
  type RegionPaletteId,
} from '../../core/render/pixelTileset';
import {
  drawStructureTileYSorted,
  drawWorldProp,
} from '../../core/render/worldProps';
import type { CompanionRole } from '../../core/types/saveSlot';
import {
  TILE_SIZE,
  type TileType,
  type WorldEntity,
} from '../../core/world/ashfordMap';

export type { FacingDir, RegionPaletteId };
export type PlayerRenderState = PlayerChibiState;

export { drawFenceTileYSorted, drawStructureTileYSorted, getRegionPalette };

export function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  px: number,
  py: number,
  tx: number,
  ty: number,
  timeMs = 0,
  grid?: TileType[][],
  palette: RegionPaletteId = 'meadow'
) {
  drawPixelTile(
    ctx,
    tile,
    px,
    py,
    tx,
    ty,
    grid ?? [],
    palette,
    timeMs
  );
}

export function drawEntity(
  ctx: CanvasRenderingContext2D,
  entity: WorldEntity,
  timeMs: number,
  isHighlighted: boolean,
  hitFlash: boolean,
  palette: RegionPaletteId = 'meadow'
) {
  if (
    entity.kind === 'npc' ||
    entity.kind === 'scholar' ||
    entity.kind === 'trainer_captain' ||
    entity.kind === 'trainer_smith' ||
    entity.kind === 'jail_warden'
  ) {
    drawChibiNpc(
      ctx,
      entity.kind,
      Math.round(entity.tx * TILE_SIZE),
      Math.round(entity.ty * TILE_SIZE),
      timeMs,
      isHighlighted,
      entity.id
    );
    return;
  }

  drawWorldProp(ctx, entity, timeMs, isHighlighted, hitFlash, palette);
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerRenderState,
  timeMs = 0
) {
  drawChibiPlayer(ctx, player, timeMs);
}

export function drawTownGuard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hasTorch: boolean,
  hostile: boolean,
  timeMs: number,
  race: RaceId = 'human'
) {
  drawChibiGuard(ctx, x, y, hasTorch, hostile, timeMs, race);
}

export function drawCompanion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  role: CompanionRole,
  name: string,
  timeMs: number
) {
  drawChibiCompanion(ctx, x, y, role, name, timeMs);
}

export function drawPortal(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  label: string,
  timeMs: number
) {
  const cx = Math.round(tx * TILE_SIZE);
  const cy = Math.round(ty * TILE_SIZE);
  const pulse = 0.7 + Math.sin(timeMs / 280) * 0.25;

  ctx.save();
  ctx.strokeStyle = `rgba(212, 155, 75, ${pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 13, 8, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = `rgba(242, 166, 73, ${pulse * 0.25})`;
  ctx.fill();

  ctx.fillStyle = '#241C18';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx + 1, cy - 12);
  ctx.fillStyle = '#F7BA4F';
  ctx.fillText(label, cx, cy - 13);
  ctx.restore();
}

export function drawProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  radius = 4
) {
  ctx.save();
  ctx.fillStyle = '#241C18';
  ctx.beginPath();
  ctx.arc(Math.round(x), Math.round(y), radius + 1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(Math.round(x), Math.round(y), radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}
