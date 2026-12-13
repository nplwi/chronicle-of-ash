export interface MonsterSpriteParams {
  archetypeId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  name: string;
  level: number;
  radius: number;
  isBoss?: boolean;
  facingRight: boolean;
  isMoving: boolean;
  windupProgress: number; // 0..1
  attackKind: 'melee' | 'projectile' | 'slam';
  attackRange: number;
  hitFlash: boolean;
  timeMs: number;
  showOverlay?: boolean;
}

export function drawMonsterSprite(
  ctx: CanvasRenderingContext2D,
  p: MonsterSpriteParams
) {
  const gx = Math.round(p.x);
  const gy = Math.round(p.y);
  const r = p.radius;

  // Telegraph windup ring
  if (p.windupProgress > 0) {
    ctx.save();
    if (p.attackKind === 'slam') {
      ctx.strokeStyle = 'rgba(139, 38, 53, 0.9)';
      ctx.fillStyle = `rgba(139, 38, 53, ${0.15 + p.windupProgress * 0.25})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, p.attackRange, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(242, 166, 73, 0.95)';
      ctx.beginPath();
      ctx.arc(gx, gy, p.attackRange * p.windupProgress, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(242, 166, 73, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 18, 16, 0.4)';
  ctx.beginPath();
  ctx.ellipse(gx, gy + 9, r, Math.max(3.5, r * 0.42), 0, 0, Math.PI * 2);
  ctx.fill();

  const walkBob = p.isMoving ? Math.abs(Math.sin(p.timeMs / 95 + gx)) * 2 : 0;
  const breath = Math.sin(p.timeMs / 320 + gx) * 0.8;
  const windupLift = p.windupProgress > 0 ? Math.sin(p.windupProgress * Math.PI) * 3 : 0;
  const cy = Math.round(gy - walkBob - breath - windupLift);
  const stride = p.isMoving ? Math.sin(p.timeMs / 90) * 2 : 0;

  ctx.save();
  ctx.translate(gx, cy);
  if (!p.facingRight) {
    ctx.scale(-1, 1);
  }

  const flash = p.hitFlash;
  const id = p.archetypeId;

  if (id === 'giant_rat') {
    // Pink tail
    ctx.fillStyle = flash ? '#F4EFE6' : '#D98A8A';
    ctx.fillRect(-13, 1, 6, 2);
    ctx.fillRect(-15, -1, 3, 2);
    // Hunched grey body
    ctx.fillStyle = flash ? '#F4EFE6' : '#6E6862';
    ctx.fillRect(-8, -5, 14, 9);
    ctx.fillStyle = flash ? '#F4EFE6' : '#8A837C';
    ctx.fillRect(-6, -7, 10, 4);
    // Snout & ear
    ctx.fillStyle = flash ? '#F4EFE6' : '#57524D';
    ctx.fillRect(5, -4, 5, 6);
    ctx.fillStyle = flash ? '#F4EFE6' : '#D98A8A';
    ctx.fillRect(3, -8, 3, 3); // ear
    ctx.fillRect(9, -2, 2, 2); // nose
    // Eye & whiskers
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(6, -4, 2, 2);
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(8, 0, 3, 1);
    // Feet
    ctx.fillStyle = '#D98A8A';
    ctx.fillRect(-5, 4 + stride * 0.5, 3, 3);
    ctx.fillRect(2, 4 - stride * 0.5, 3, 3);
  } else if (id === 'ash_slime') {
    const wobble = Math.sin(p.timeMs / 180) * 1.5;
    // Translucent outer dome
    ctx.fillStyle = flash ? '#F4EFE6' : 'rgba(120, 114, 106, 0.85)';
    ctx.fillRect(-10 - wobble * 0.5, -6 + wobble * 0.5, 20 + wobble, 13 - wobble * 0.5);
    ctx.fillRect(-7, -10 + wobble * 0.5, 14, 5);
    // Inner ember/ash core
    ctx.fillStyle = flash ? '#F4EFE6' : '#D96B27';
    ctx.fillRect(-3, -4, 6, 6);
    ctx.fillStyle = '#F2A649';
    ctx.fillRect(-1, -2, 3, 3);
    // Highlight
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(-5, -8, 3, 2);
  } else if (id === 'dire_wolf') {
    // Quadruped body
    ctx.fillStyle = flash ? '#F4EFE6' : '#4A4744';
    ctx.fillRect(-10, -5, 16, 8);
    ctx.fillStyle = flash ? '#F4EFE6' : '#635F5A';
    ctx.fillRect(-9, -7, 10, 4); // ruff
    // Tail
    ctx.fillStyle = flash ? '#F4EFE6' : '#3A3734';
    ctx.fillRect(-14, -4, 5, 3);
    // Head & pointed ears
    ctx.fillStyle = flash ? '#F4EFE6' : '#4A4744';
    ctx.fillRect(4, -10, 8, 7);
    ctx.fillRect(9, -7, 5, 4); // snout
    ctx.fillRect(4, -13, 3, 4); // ear
    ctx.fillRect(7, -12, 2, 3);
    // Glowing yellow eye
    ctx.fillStyle = '#F2A649';
    ctx.fillRect(8, -8, 2, 2);
    // Legs
    ctx.fillStyle = '#33302D';
    ctx.fillRect(-8, 3 + stride, 3, 5);
    ctx.fillRect(-3, 3 - stride, 3, 5);
    ctx.fillRect(3, 3 + stride, 3, 5);
  } else if (id === 'goblin_scout') {
    // Legs
    ctx.fillStyle = '#4E6B42';
    ctx.fillRect(-4, 4 + stride, 3, 5);
    ctx.fillRect(1, 4 - stride, 3, 5);
    // Ragged loincloth & torso
    ctx.fillStyle = flash ? '#F4EFE6' : '#5E422E';
    ctx.fillRect(-5, -3, 10, 8);
    ctx.fillStyle = flash ? '#F4EFE6' : '#678C4D';
    ctx.fillRect(-4, -3, 8, 4);
    // Head & pointed ears
    ctx.fillRect(-5, -12, 9, 8);
    ctx.fillRect(-8, -10, 3, 3);
    ctx.fillRect(4, -10, 3, 3);
    // Eye
    ctx.fillStyle = '#F2A649';
    ctx.fillRect(1, -9, 2, 2);
    // Crude dagger
    ctx.fillStyle = '#B8B4AC';
    ctx.fillRect(6, -3, 6, 2);
    ctx.fillStyle = '#6B4C35';
    ctx.fillRect(4, -3, 2, 3);
  } else if (id === 'forest_bandit') {
    // Legs
    ctx.fillStyle = '#2E2823';
    ctx.fillRect(-5, 4 + stride, 4, 5);
    ctx.fillRect(1, 4 - stride, 4, 5);
    // Leather vest & cloak
    ctx.fillStyle = flash ? '#F4EFE6' : '#5E422E';
    ctx.fillRect(-6, -5, 12, 10);
    ctx.fillStyle = flash ? '#F4EFE6' : '#3A5A40';
    ctx.fillRect(-7, -6, 4, 11); // cloak back
    // Hooded head
    ctx.fillStyle = flash ? '#F4EFE6' : '#3A5A40';
    ctx.fillRect(-5, -14, 10, 9);
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(-2, -11, 6, 5);
    ctx.fillStyle = '#DFB995';
    ctx.fillRect(0, -10, 4, 4);
    // Short sword
    ctx.fillStyle = '#D6D2C9';
    ctx.fillRect(6, -5, 8, 2);
    ctx.fillStyle = '#A67C37';
    ctx.fillRect(5, -6, 2, 4);
  } else if (id === 'crag_ogre') {
    // Hulking wide frame
    ctx.fillStyle = '#4A392C';
    ctx.fillRect(-9, 5 + stride, 6, 6);
    ctx.fillRect(3, 5 - stride, 6, 6);
    ctx.fillStyle = flash ? '#F4EFE6' : '#7C6854';
    ctx.fillRect(-12, -9, 24, 16);
    // Loincloth
    ctx.fillStyle = '#4F4944';
    ctx.fillRect(-10, 2, 20, 5);
    // Head & tusks
    ctx.fillStyle = flash ? '#F4EFE6' : '#8A7560';
    ctx.fillRect(-6, -18, 12, 10);
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(2, -11, 2, 3);
    ctx.fillRect(-3, -11, 2, 3);
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(1, -15, 2, 2);
    // Heavy wooden club
    ctx.fillStyle = '#5E422E';
    ctx.fillRect(11, -14, 5, 16);
    ctx.fillStyle = '#4A321F';
    ctx.fillRect(10, -16, 7, 5);
  } else if (id === 'minotaur') {
    // Bull-headed juggernaut
    ctx.fillStyle = '#3B2518';
    ctx.fillRect(-8, 5 + stride, 5, 6);
    ctx.fillRect(3, 5 - stride, 5, 6);
    ctx.fillStyle = flash ? '#F4EFE6' : '#6B442E';
    ctx.fillRect(-11, -9, 22, 15);
    ctx.fillRect(-6, -18, 12, 10);
    // Curved horns
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(-9, -20, 4, 4);
    ctx.fillRect(5, -20, 4, 4);
    ctx.fillRect(-10, -23, 2, 4);
    ctx.fillRect(8, -23, 2, 4);
    // Red eyes & greataxe
    ctx.fillStyle = '#D96B27';
    ctx.fillRect(1, -15, 2, 2);
    ctx.fillStyle = '#5E422E';
    ctx.fillRect(11, -14, 2, 18);
    ctx.fillStyle = '#B8B4AC';
    ctx.fillRect(10, -16, 6, 8);
  } else if (id === 'stone_golem') {
    // Craggy segmented boulders
    ctx.fillStyle = flash ? '#F4EFE6' : '#57534C';
    ctx.fillRect(-11, 4 + stride, 7, 7);
    ctx.fillRect(4, 4 - stride, 7, 7);
    ctx.fillStyle = flash ? '#F4EFE6' : '#6E6A63';
    ctx.fillRect(-13, -10, 26, 16);
    ctx.fillRect(-7, -18, 14, 9);
    // Glowing rune cracks
    ctx.fillStyle = '#D96B27';
    ctx.fillRect(-4, -6, 8, 2);
    ctx.fillRect(-1, -8, 2, 8);
    ctx.fillStyle = '#F2A649';
    ctx.fillRect(1, -15, 3, 2);
    ctx.fillRect(-4, -15, 3, 2);
  } else if (id === 'wyvern') {
    const flap = Math.sin(p.timeMs / 130) * 5;
    // Flapping wings
    ctx.fillStyle = flash ? '#F4EFE6' : '#6E1D2A';
    ctx.fillRect(-14, -14 + flap, 10, 9);
    ctx.fillRect(4, -14 + flap, 10, 9);
    // Body & tail
    ctx.fillStyle = flash ? '#F4EFE6' : '#8B2635';
    ctx.fillRect(-7, -7, 14, 13);
    ctx.fillRect(-14, 2, 8, 3);
    // Head & horns
    ctx.fillRect(4, -13, 9, 8);
    ctx.fillStyle = '#F2A649';
    ctx.fillRect(9, -11, 2, 2);
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(3, -16, 3, 4);
  } else if (id === 'lesser_demon') {
    // Crimson skin & swept horns
    ctx.fillStyle = '#3D141C';
    ctx.fillRect(-5, 4 + stride, 4, 6);
    ctx.fillRect(1, 4 - stride, 4, 6);
    ctx.fillStyle = flash ? '#F4EFE6' : '#8B2635';
    ctx.fillRect(-7, -6, 14, 11);
    ctx.fillRect(-5, -15, 10, 9);
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(-7, -19, 3, 5);
    ctx.fillRect(4, -19, 3, 5);
    // Ember aura & eyes
    ctx.fillStyle = '#F2A649';
    ctx.fillRect(1, -12, 2, 2);
    ctx.fillRect(-3, -12, 2, 2);
    const emberY = Math.round(Math.sin(p.timeMs / 150) * 2);
    ctx.fillStyle = '#D96B27';
    ctx.fillRect(-10, -4 + emberY, 2, 2);
    ctx.fillRect(9, -6 - emberY, 2, 2);
  } else {
    // archdemon_boss: Towering winged fiend with dark flame particles
    const flap = Math.sin(p.timeMs / 170) * 4;
    ctx.fillStyle = flash ? '#F4EFE6' : '#260C11';
    ctx.fillRect(-22, -20 + flap, 12, 16);
    ctx.fillRect(10, -20 + flap, 12, 16);
    // Legs & torso
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(-9, 6 + stride, 6, 7);
    ctx.fillRect(3, 6 - stride, 6, 7);
    ctx.fillStyle = flash ? '#F4EFE6' : '#4D1722';
    ctx.fillRect(-13, -12, 26, 19);
    // Head & huge horns
    ctx.fillRect(-7, -23, 14, 11);
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(-11, -29, 4, 8);
    ctx.fillRect(7, -29, 4, 8);
    // Glowing eyes & chest ember
    ctx.fillStyle = '#F2A649';
    ctx.fillRect(-4, -19, 3, 2);
    ctx.fillRect(2, -19, 3, 2);
    ctx.fillStyle = '#D96B27';
    ctx.fillRect(-3, -6, 6, 6);
    // Dark flame particles
    const flameOff = Math.round((p.timeMs / 80) % 8);
    ctx.fillStyle = '#D96B27';
    ctx.fillRect(-15, -2 - flameOff, 3, 3);
    ctx.fillRect(13, 0 - flameOff, 3, 3);
  }

  ctx.restore();

  // Floating HP bar and level/tier tag
  if (p.showOverlay !== false) {
    const barW = Math.max(26, r * 2.2);
    const barX = gx - barW / 2;
    const barY = cy - r - 14;
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
    ctx.fillStyle = '#8B2635';
    ctx.fillRect(barX, barY, Math.round((p.hp / p.maxHp) * barW), 3);

    ctx.fillStyle = p.isBoss ? '#F2A649' : '#F4EFE6';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Lv.${p.level} ${p.name}`, gx, barY - 3);
  }
}
