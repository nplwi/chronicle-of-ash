import { useRef, useState, type MutableRefObject, type PointerEvent } from 'react';
import { Hand, Sword, Wind } from 'lucide-react';
import { SKILL_BY_ID } from '../../core/data/skills';

interface MobileTouchControlsProps {
  virtualMoveRef: MutableRefObject<{ x: number; y: number }>;
  hasNearbyInteractable: boolean;
  skillHotbar: (string | null)[];
  skillCooldowns: Record<string, number>;
}

function triggerSyntheticKey(key: string) {
  const down = new KeyboardEvent('keydown', { key, bubbles: true });
  window.dispatchEvent(down);
  window.setTimeout(() => {
    const up = new KeyboardEvent('keyup', { key, bubbles: true });
    window.dispatchEvent(up);
  }, 45);
}

export function MobileTouchControls({
  virtualMoveRef,
  hasNearbyInteractable,
  skillHotbar,
  skillCooldowns,
}: MobileTouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const MAX_RADIUS = 32;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0 ? Math.sin(angle) * clamped : 0;
    setKnobOffset({ x: kx, y: ky });
    virtualMoveRef.current = {
      x: kx / MAX_RADIUS,
      y: ky / MAX_RADIUS,
    };
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    virtualMoveRef.current = { x: 0, y: 0 };
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    setIsDragging(true);
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetStick();
  };

  const skillKeys = ['z', 'x', 'c'] as const;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 select-none"
      style={{
        touchAction: 'none',
        WebkitUserSelect: 'none',
        userSelect: 'none',
      }}
    >
      {/* Bottom-Left: Virtual Thumbstick (~100px, translucent at rest) */}
      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          touchAction: 'none',
          bottom: 'max(0.85rem, env(safe-area-inset-bottom))',
          left: 'max(0.85rem, env(safe-area-inset-left))',
        }}
        className={`pointer-events-auto fixed flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#A67C37]/85 bg-[#1E1915]/60 shadow-[0_6px_18px_rgba(0,0,0,0.5)] backdrop-blur-[1px] transition-opacity ${
          isDragging ? 'opacity-95' : 'opacity-55'
        }`}
      >
        <div className="pointer-events-none absolute inset-2.5 rounded-full border border-dashed border-[#C8BFA8]/35" />
        <div
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className="pointer-events-none h-10 w-10 rounded-full border-2 border-[#C99E4C] bg-[#3B261B]/95 shadow-md"
        />
      </div>

      {/* Bottom-Right: Non-Overlapping Thumb Action Arc */}
      <div
        style={{
          touchAction: 'none',
          bottom: 'max(0.85rem, env(safe-area-inset-bottom))',
          right: 'max(0.85rem, env(safe-area-inset-right))',
        }}
        className="pointer-events-auto fixed flex flex-col items-end gap-2"
      >
        {/* Outer Upper Arc: Z / X / C Skill Chips (38px-40px) */}
        <div className="flex items-center gap-2 pr-1">
          {skillKeys.map((k, idx) => {
            const skId = skillHotbar[idx];
            const sk = skId ? SKILL_BY_ID[skId] : undefined;
            const cd = skId ? (skillCooldowns[skId] ?? 0) : 0;
            return (
              <button
                key={k}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  triggerSyntheticKey(k);
                }}
                disabled={!sk || cd > 0}
                title={sk ? sk.name : `Skill Slot ${k.toUpperCase()}`}
                className="relative flex h-10 w-10 flex-col items-center justify-center rounded-full border-2 border-[#A67C37]/85 bg-[#281911]/80 font-display text-[10px] font-bold text-[#F4EFE6] shadow-md active:scale-95 disabled:opacity-40"
              >
                <span className="uppercase">{k}</span>
                {cd > 0 && (
                  <span className="font-mono text-[8px] text-[#F7D046]">
                    {Math.ceil(cd)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Inner Primary Row: JMP (44px), E (44px), ATK (58px) */}
        <div className="flex items-end gap-2.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              triggerSyntheticKey(' ');
            }}
            className="flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 border-[#C8BFA8]/80 bg-[#2A221C]/85 font-display text-[8px] font-bold text-[#F4EFE6] shadow-lg active:scale-95"
          >
            <Wind className="h-3.5 w-3.5 text-[#C99E4C]" />
            <span>JMP</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              triggerSyntheticKey('e');
            }}
            className={`flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 font-display text-[8px] font-bold shadow-lg active:scale-95 ${
              hasNearbyInteractable
                ? 'border-[#F7D046] bg-[#3A5A40]/95 text-[#F4EFE6]'
                : 'border-[#A67C37]/80 bg-[#281911]/85 text-[#C8BFA8]'
            }`}
          >
            <Hand className="h-3.5 w-3.5" />
            <span>E</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              triggerSyntheticKey('j');
            }}
            className="wax-seal flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-[#C99E4C] font-display text-[10px] font-bold text-[#F4EFE6] shadow-xl active:scale-95"
          >
            <Sword className="h-5 w-5" />
            <span>ATK</span>
          </button>
        </div>
      </div>
    </div>
  );
}
