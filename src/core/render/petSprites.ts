import type { PetId } from '../types/saveSlot';

export function drawPetSprite(
  ctx: CanvasRenderingContext2D,
  petId: PetId,
  x: number,
  y: number,
  timeMs: number
) {
  const bob = Math.round(Math.sin(timeMs / 180) * 2);
  const cx = Math.round(x);
  const cy = Math.round(y + bob);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(20, 14, 10, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, Math.round(y + 6), 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  if (petId === 'emerald_slime') {
    ctx.fillStyle = '#14100E';
    ctx.fillRect(cx - 7, cy - 6, 14, 11);
    ctx.fillRect(cx - 5, cy - 8, 10, 3);
    ctx.fillStyle = '#3A8E4C';
    ctx.fillRect(cx - 6, cy - 5, 12, 9);
    ctx.fillRect(cx - 4, cy - 7, 8, 3);
    ctx.fillStyle = '#96D463';
    ctx.fillRect(cx - 4, cy - 6, 4, 3);
    ctx.fillStyle = '#14100E';
    ctx.fillRect(cx - 3, cy - 2, 2, 2);
    ctx.fillRect(cx + 2, cy - 2, 2, 2);
    return;
  }

  if (petId === 'baby_drake') {
    const wing = Math.sin(timeMs / 95) > 0 ? -3 : 1;
    ctx.fillStyle = '#14100E';
    ctx.fillRect(cx - 10, cy - 6 + wing, 5, 6);
    ctx.fillRect(cx + 5, cy - 6 + wing, 5, 6);
    ctx.fillRect(cx - 6, cy - 7, 12, 12);
    ctx.fillStyle = '#9E2B3B';
    ctx.fillRect(cx - 5, cy - 6, 10, 10);
    ctx.fillStyle = '#E66B27';
    ctx.fillRect(cx - 9, cy - 5 + wing, 3, 4);
    ctx.fillRect(cx + 6, cy - 5 + wing, 3, 4);
    ctx.fillRect(cx - 3, cy - 2, 6, 5);
    ctx.fillStyle = '#F7D046';
    ctx.fillRect(cx - 3, cy - 4, 2, 2);
    ctx.fillRect(cx + 1, cy - 4, 2, 2);
    return;
  }

  if (petId === 'shadow_cat') {
    ctx.fillStyle = '#14100E';
    ctx.fillRect(cx - 6, cy - 6, 12, 11);
    ctx.fillRect(cx - 6, cy - 9, 3, 4);
    ctx.fillRect(cx + 3, cy - 9, 3, 4);
    ctx.fillStyle = '#2B2436';
    ctx.fillRect(cx - 5, cy - 5, 10, 9);
    ctx.fillStyle = '#F7D046';
    ctx.fillRect(cx - 3, cy - 3, 2, 2);
    ctx.fillRect(cx + 1, cy - 3, 2, 2);
    // Tail
    const tailWag = Math.round(Math.sin(timeMs / 200) * 2);
    ctx.fillStyle = '#14100E';
    ctx.fillRect(cx + 5, cy - 2 + tailWag, 4, 3);
    return;
  }

  // moon_owl
  const flap = Math.sin(timeMs / 120) > 0 ? -2 : 2;
  ctx.fillStyle = '#14100E';
  ctx.fillRect(cx - 10, cy - 4 + flap, 5, 6);
  ctx.fillRect(cx + 5, cy - 4 + flap, 5, 6);
  ctx.fillRect(cx - 6, cy - 8, 12, 13);
  ctx.fillStyle = '#CBD8E6';
  ctx.fillRect(cx - 5, cy - 7, 10, 11);
  ctx.fillStyle = '#6EB5E5';
  ctx.fillRect(cx - 9, cy - 3 + flap, 3, 4);
  ctx.fillRect(cx + 6, cy - 3 + flap, 3, 4);
  ctx.fillStyle = '#F7D046';
  ctx.fillRect(cx - 3, cy - 4, 2, 2);
  ctx.fillRect(cx + 1, cy - 4, 2, 2);
  ctx.fillStyle = '#D49B4B';
  ctx.fillRect(cx - 1, cy - 2, 2, 2);
}
