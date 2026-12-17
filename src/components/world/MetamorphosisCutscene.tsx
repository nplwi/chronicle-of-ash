import { useEffect, useRef, useState } from 'react';
import { sfxEngine } from '../../core/audio/sfxEngine';
import { drawChibiPlayer } from '../../core/render/characterSprites';
import {
  getMetamorphosisTransition,
  RACE_RITUAL_META,
} from '../../core/render/metamorphosisAnimations';
import type { RaceId } from '../../core/types/saveSlot';

interface MetamorphosisCutsceneProps {
  fromRace: RaceId;
  toRace: RaceId;
  onComplete: () => void;
}

interface RitualParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  phase: number;
  kind: 'pixel' | 'bat' | 'bone' | 'slab' | 'leaf';
}

const TOTAL_DURATION = 4.0;

export function MetamorphosisCutscene({
  fromRace,
  toRace,
  onComplete,
}: MetamorphosisCutsceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showSkip, setShowSkip] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const transition = getMetamorphosisTransition(fromRace, toRace);
  const fromMeta = RACE_RITUAL_META[fromRace];
  const toMeta = RACE_RITUAL_META[toRace];

  useEffect(() => {
    sfxEngine.playMetamorphosisRitual(fromRace, toRace);

    const spriteBuffer = document.createElement('canvas');
    spriteBuffer.width = 64;
    spriteBuffer.height = 64;
    const sCtx = spriteBuffer.getContext('2d');

    const particles: RitualParticle[] = [];
    for (let i = 0; i < 64; i++) {
      const ang = (i / 64) * Math.PI * 2 + Math.random() * 0.2;
      const spd = 45 + Math.random() * 140;
      let kind: RitualParticle['kind'] = 'pixel';
      if (transition.dissolveStyle === 'bat_flock') kind = 'bat';
      else if (transition.dissolveStyle === 'bone_shards') kind = 'bone';
      else if (transition.dissolveStyle === 'granite_cracks') kind = 'slab';
      else if (transition.dissolveStyle === 'lunar_petals') kind = 'leaf';

      particles.push({
        x: 0,
        y: 0,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (transition.dissolveStyle === 'hellfire_pillar' ? 95 : 18),
        size: kind === 'slab' ? 6 : kind === 'bone' ? 5 : 4,
        color: i % 2 === 0 ? transition.fromColor : transition.fromSecondary,
        alpha: 1,
        phase: Math.random() * Math.PI * 2,
        kind,
      });
    }

    const startMs = performance.now();
    let prevMs = startMs;
    let rafId = 0;
    let skipShown = false;

    const loop = (now: number) => {
      const elapsed = (now - startMs) / 1000;
      const dt = Math.min(0.05, (now - prevMs) / 1000);
      prevMs = now;

      if (!skipShown && elapsed >= 1.5) {
        skipShown = true;
        setShowSkip(true);
      }
      if (elapsed >= TOTAL_DURATION) {
        onCompleteRef.current();
        return;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          const cx = Math.round(w / 2);
          const cy = Math.round(h / 2) - 10;

          // Screen shake during Act II climax & Act III forging
          let shakeX = 0;
          let shakeY = 0;
          if (elapsed >= 2.15 && elapsed <= 3.1) {
            const decay = 1 - (elapsed - 2.15) / 0.95;
            const mag = transition.shakeIntensity * decay;
            shakeX = (Math.random() - 0.5) * mag * 2;
            shakeY = (Math.random() - 0.5) * mag * 2;
          }

          // Darkened sanctuary backdrop
          const bgGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(w, h) * 0.65);
          const coreGlow =
            elapsed < 2.2
              ? `${transition.fromColor}26`
              : `${transition.toColor}38`;
          bgGrad.addColorStop(0, coreGlow);
          bgGrad.addColorStop(0.55, '#140F12');
          bgGrad.addColorStop(1, '#080607');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, w, h);

          ctx.save();
          ctx.translate(shakeX, shakeY);

          // Rotating Alchemical Rune Rings
          const ringColor =
            elapsed < 2.2 ? transition.fromColor : transition.toColor;
          const ringRadius = 115 + Math.sin(elapsed * 3) * 6;
          ctx.save();
          ctx.translate(cx, cy + 12);
          ctx.rotate(elapsed * 0.9);
          ctx.strokeStyle = ringColor;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, ringRadius, ringRadius * 0.42, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.rotate(-elapsed * 1.7);
          ctx.strokeStyle =
            transition.ringStyle === 'clashing_lightning'
              ? transition.toColor
              : transition.fromSecondary;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.ellipse(0, 0, ringRadius * 0.78, ringRadius * 0.32, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Clashing dual-tone lightning arcs for opposite pairs
          if (transition.ringStyle === 'clashing_lightning' && elapsed < 3.4) {
            ctx.strokeStyle = Math.floor(now / 60) % 2 === 0 ? transition.fromColor : transition.toColor;
            ctx.lineWidth = 2;
            for (let b = 0; b < 4; b++) {
              const a = (b * Math.PI) / 2 + elapsed * 3.5;
              ctx.beginPath();
              ctx.moveTo(Math.cos(a) * 36, Math.sin(a) * 18);
              ctx.lineTo(
                Math.cos(a + 0.25) * 84 + (Math.random() - 0.5) * 18,
                Math.sin(a + 0.25) * 38 + (Math.random() - 0.5) * 14
              );
              ctx.lineTo(Math.cos(a) * ringRadius, Math.sin(a) * ringRadius * 0.42);
              ctx.stroke();
            }
          }
          ctx.restore();

          // Act II (1.0s-2.2s): Origin Form Dissolution particles
          if (elapsed >= 1.0 && elapsed <= 2.4) {
            const pT = (elapsed - 1.0) / 1.4;
            ctx.save();
            for (const pt of particles) {
              pt.x += pt.vx * dt;
              pt.y += pt.vy * dt;
              if (transition.dissolveStyle === 'forge_sparks') {
                pt.vy += 180 * dt;
              }
              ctx.globalAlpha = Math.max(0, 1 - pT * 0.9);
              const px = Math.round(cx + pt.x);
              const py = Math.round(cy + pt.y);
              ctx.fillStyle = pt.color;
              if (pt.kind === 'bat') {
                const flap = Math.sin(now / 45 + pt.phase) > 0 ? -2 : 2;
                ctx.fillRect(px - 3, py + flap, 3, 2);
                ctx.fillRect(px, py, 3, 2);
                ctx.fillRect(px + 3, py + flap, 3, 2);
              } else if (pt.kind === 'bone') {
                ctx.fillRect(px - 3, py - 1, 6, 2);
                ctx.fillRect(px - 1, py - 2, 2, 4);
              } else {
                ctx.fillRect(px, py, pt.size, pt.size);
              }
            }
            ctx.restore();
          }

          // Act III (2.2s-3.4s): Target Form Forging manifestation bursts
          if (elapsed >= 2.2 && elapsed <= 3.5) {
            const fT = Math.min(1, (elapsed - 2.2) / 1.2);
            ctx.save();
            const burstAlpha = Math.sin(fT * Math.PI) * 0.85;
            ctx.globalAlpha = burstAlpha;

            if (
              transition.forgeStyle === 'dawn_beam' ||
              transition.forgeStyle === 'moonbeam_leaves'
            ) {
              ctx.fillStyle = transition.toColor;
              ctx.fillRect(cx - 34 * (1 - fT * 0.4), 0, 68 * (1 - fT * 0.4), cy + 25);
            } else if (transition.forgeStyle === 'infernal_wings') {
              // Broad demon wings flaring open + magma fissures
              ctx.fillStyle = '#FF4D38';
              const span = Math.round(45 + fT * 95);
              ctx.fillRect(cx - span, cy - 36, span - 18, 12);
              ctx.fillRect(cx + 18, cy - 36, span - 18, 12);
              ctx.fillStyle = '#F7BA4F';
              ctx.fillRect(cx - 2, cy + 22, 4, h - cy);
            } else if (transition.forgeStyle === 'rune_hammer') {
              ctx.strokeStyle = '#F7BA4F';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.arc(cx, cy + 12, 24 + fT * 110, 0, Math.PI * 2);
              ctx.stroke();
            } else if (transition.forgeStyle === 'blood_mantle') {
              ctx.fillStyle = '#B53344';
              for (let d = 0; d < 12; d++) {
                const dy = cy + 90 - fT * 140 - (d % 4) * 18;
                const dx = cx + Math.sin(d * 1.7) * 55;
                ctx.fillRect(Math.round(dx), Math.round(dy), 4, 8);
              }
            } else if (transition.forgeStyle === 'soul_assembly') {
              ctx.strokeStyle = '#4FD1C5';
              ctx.lineWidth = 3;
              ctx.strokeRect(cx - 48 * (1 - fT * 0.5), cy - 58, 96 * (1 - fT * 0.5), 110);
            } else {
              // Radial manifestation shockwave for goblin/ogre/minotaur/golem
              ctx.strokeStyle = transition.toColor;
              ctx.lineWidth = 3.5;
              ctx.beginPath();
              ctx.ellipse(cx, cy + 14, 28 + fT * 120, 14 + fT * 52, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Render Enlarged Crisp 16-Bit Race Sprite (fromRace -> toRace)
          if (sCtx) {
            sCtx.clearRect(0, 0, 64, 64);
            const showTarget = elapsed >= 2.2;
            const activeRace = showTarget ? toRace : fromRace;
            let spriteAlpha = 1;
            let scale = 4.5;

            if (elapsed >= 1.0 && elapsed < 2.2) {
              const dT = (elapsed - 1.0) / 1.2;
              spriteAlpha = Math.max(0, 1 - dT);
              scale = 4.5 - dT * 0.8;
            } else if (elapsed >= 2.2 && elapsed < 2.75) {
              const rT = (elapsed - 2.2) / 0.55;
              spriteAlpha = Math.min(1, rT);
              scale = 3.2 + rT * 1.5;
            } else if (elapsed >= 3.4) {
              // Act IV Coronation subtle pulse
              scale = 4.7 + Math.sin((elapsed - 3.4) * 6) * 0.1;
            }

            drawChibiPlayer(
              sCtx,
              {
                x: 32,
                y: 44,
                z: 0,
                facing: 'down',
                isMoving: elapsed >= 3.4,
                race: activeRace,
                attackProgress: 0,
                equippedTool: null,
                isHero: true,
              },
              now
            );

            ctx.save();
            ctx.globalAlpha = spriteAlpha;
            const drawSize = Math.round(64 * scale);
            ctx.drawImage(
              spriteBuffer,
              Math.round(cx - drawSize / 2),
              Math.round(cy - drawSize * 0.65),
              drawSize,
              drawSize
            );
            ctx.restore();
          }

          // Act IV (3.4s-4.0s): Bloodline Coronation sparkles
          if (elapsed >= 3.4) {
            ctx.save();
            for (let i = 0; i < 18; i++) {
              const ang = (i / 18) * Math.PI * 2 + elapsed * 2;
              const rad = 60 + ((i * 19) % 55);
              const sx = Math.round(cx + Math.cos(ang) * rad);
              const sy = Math.round(cy - 10 + Math.sin(ang) * rad * 0.6);
              ctx.fillStyle = i % 2 === 0 ? transition.toColor : '#FFFDF5';
              ctx.fillRect(sx, sy, 4, 4);
            }
            ctx.restore();
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [fromRace, toRace, transition]);

  return (
    <div
      className="fixed inset-0 z-[100] h-screen w-screen overflow-hidden select-none bg-[#080607]"
      role="dialog"
      aria-modal="true"
      aria-label="Race Metamorphosis Ritual"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Ceremonial Header Banner */}
      <div className="pointer-events-none fixed inset-x-0 top-6 flex justify-center px-4">
        <div className="parchment-surface brass-bezel px-6 py-2.5 text-center shadow-2xl">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#7A5C29]">
            Bloodline Metamorphosis Ritual
          </div>
          <div className="mt-0.5 font-display text-lg font-bold tracking-wider text-[#1E1B18]">
            {fromMeta.label.toUpperCase()} &#10132; {toMeta.label.toUpperCase()}
          </div>
        </div>
      </div>

      {/* Ceremonial Lore Footer */}
      <div className="pointer-events-none fixed inset-x-0 bottom-8 flex justify-center px-4">
        <div className="parchment-surface brass-bezel max-w-xl px-6 py-3 text-center shadow-2xl">
          <p className="font-fell text-sm italic text-[#1E1B18]">
            &ldquo;{transition.loreSubtitle}&rdquo;
          </p>
        </div>
      </div>

      {/* Skip Ritual Button (appears gently after 1.5s) */}
      {showSkip && (
        <button
          type="button"
          onClick={onComplete}
          className="brass-bezel fixed right-6 bottom-6 z-[110] bg-[#1E1B18]/90 px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#F4EFE6] transition-opacity hover:bg-[#8B2635]"
        >
          Skip Ritual
        </button>
      )}
    </div>
  );
}
