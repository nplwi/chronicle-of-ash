import { useCallback, useEffect, useRef, useState } from 'react';
import { Fish, X } from 'lucide-react';
import { sfxEngine } from '../../core/audio/sfxEngine';
import { ITEM_TEMPLATES } from '../../core/data/items';
import type { WorldOutcomeInput } from '../../core/engine/worldActions';
import type { SaveSlotData } from '../../core/types/saveSlot';
import type { WorldEntity } from '../../core/world/ashfordMap';

interface FishingMiniGameProps {
  entity: WorldEntity;
  slot: SaveSlotData;
  onApplyOutcome: (input: WorldOutcomeInput) => Promise<void>;
  onClose: () => void;
}

const SUNKEN_CHEST_LOOT = [
  'copper_luck_ring',
  'blood_vial',
  'ancient_core',
  'iron_longsword',
  'monster_core',
] as const;

export function FishingMiniGame({
  entity,
  slot,
  onApplyOutcome,
  onClose,
}: FishingMiniGameProps) {
  const [casting, setCasting] = useState(true);
  const [cursor, setCursor] = useState(50);
  const [resultText, setResultText] = useState<string | null>(null);
  const [resultTone, setResultTone] = useState<'gold' | 'green' | 'miss'>('green');
  const cursorRef = useRef(50);

  const hasRod = slot.inventory.items.some(
    (i) => i.templateId === 'fishing_rod' && i.quantity > 0
  );
  const isShadowport = slot.worldState.currentLocationId === 'shadowport';

  useEffect(() => {
    if (!casting || !hasRod) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const pos = 50 + Math.sin(t * 4.2) * 48;
      cursorRef.current = pos;
      setCursor(pos);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [casting, hasRod]);

  const handleReel = useCallback(async () => {
    if (!hasRod) return;
    if (!casting) {
      setResultText(null);
      setCasting(true);
      return;
    }

    setCasting(false);
    const pos = cursorRef.current;
    const isGold = pos >= 46 && pos <= 54;
    const isGreen = pos >= 34 && pos <= 66;

    if (isGold) {
      sfxEngine.playLevelUp();
      setResultTone('gold');
      const roll = Math.random();
      if (roll < 0.35) {
        // Sunken Chest
        const lootId =
          SUNKEN_CHEST_LOOT[Math.floor(Math.random() * SUNKEN_CHEST_LOOT.length)];
        const tpl = ITEM_TEMPLATES[lootId] ?? ITEM_TEMPLATES.monster_core;
        await onApplyOutcome({
          hoursCost: 1,
          staminaDelta: -6,
          hungerDelta: -3,
          xpDelta: 22,
          goldDelta: 25,
          addItem: { ...tpl, quantity: 1 },
          category: 'labor',
          chronicleText: `PERFECT CAST! Hooked a Sunken Chest at ${entity.name} (+25g & ${tpl.name})!`,
        });
        setResultText(`PERFECT! Reeled in a Sunken Chest (+25g & ${tpl.name})!`);
      } else if (roll < 0.7) {
        // Rare Fish + Secret Alchemy Reagent
        const fishTpl = isShadowport
          ? ITEM_TEMPLATES.abyssal_eel
          : ITEM_TEMPLATES.silver_salmon;
        await onApplyOutcome({
          hoursCost: 1,
          staminaDelta: -5,
          hungerDelta: -3,
          xpDelta: 18,
          goldDelta: 15,
          addItem: { ...fishTpl, quantity: 1 },
          category: 'labor',
          chronicleText: `PERFECT CAST! Caught a prized ${fishTpl.name} & +15g at ${entity.name}.`,
        });
        setResultText(`PERFECT! Caught prized ${fishTpl.name} & +15g!`);
      } else {
        // Gold Pouch + Reagent
        const reagent = ITEM_TEMPLATES.wild_herbs;
        await onApplyOutcome({
          hoursCost: 1,
          staminaDelta: -5,
          hungerDelta: -3,
          xpDelta: 16,
          goldDelta: 32,
          addItem: { ...reagent, quantity: 2 },
          category: 'labor',
          chronicleText: `PERFECT CAST! Snagged a waterlogged coin pouch (+32g) & 2x Wild Herbs.`,
        });
        setResultText(`PERFECT! Snagged +32g pouch & 2x Wild Herbs!`);
      }
    } else if (isGreen) {
      sfxEngine.playCoin();
      setResultTone('green');
      const fishTpl = isShadowport
        ? Math.random() < 0.5
          ? ITEM_TEMPLATES.abyssal_eel
          : ITEM_TEMPLATES.ash_trout
        : Math.random() < 0.35
          ? ITEM_TEMPLATES.silver_salmon
          : ITEM_TEMPLATES.ash_trout;
      await onApplyOutcome({
        hoursCost: 1,
        staminaDelta: -5,
        hungerDelta: -3,
        xpDelta: 10,
        addItem: { ...fishTpl, quantity: 1 },
        category: 'labor',
        chronicleText: `Caught 1x ${fishTpl.name} at ${entity.name}.`,
      });
      setResultText(`Caught 1x ${fishTpl.name}!`);
    } else {
      sfxEngine.playHit();
      setResultTone('miss');
      setResultText('Splash! The fish slipped off the hook.');
    }
  }, [casting, entity.name, hasRod, isShadowport, onApplyOutcome]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === ' ' || e.key.toLowerCase() === 'e') {
        e.preventDefault();
        e.stopPropagation();
        void handleReel();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleReel, onClose]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4">
      <div
        className="parchment-surface brass-bezel pointer-events-auto w-full max-w-md p-3.5 shadow-2xl"
        role="dialog"
        aria-label="Fishing Timing Bar"
      >
        <div className="mb-2 flex items-center justify-between border-b border-[#B8AC92] pb-1.5">
          <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#1E1B18]">
            <Fish className="h-4 w-4 text-[#2C4D75]" />
            <span>{entity.name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="keycap-iron p-1 text-[#F4EFE6]"
            aria-label="Close Fishing"
          >
            <X className="h-3 w-3" />
          </button>
        </div>

        {!hasRod ? (
          <div className="space-y-2 text-xs text-[#5C5346]">
            <p>
              You need an <strong>Ashwood Fishing Rod</strong> (sold by General
              Merchants) to fish here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {/* 16-Bit Timing Track: Green Normal (34-66%), Gold Perfect (46-54%) */}
            <div className="relative h-7 w-full overflow-hidden border-2 border-[#241C18] bg-[#211812] shadow-inner">
              <div
                className="absolute inset-y-0 bg-[#3A5A40]/90"
                style={{ left: '34%', width: '32%' }}
              />
              <div
                className="absolute inset-y-0 border-x border-[#FFFDF5]/50 bg-[#D49B4B]"
                style={{ left: '46%', width: '8%' }}
              />
              <div
                className="absolute inset-y-0 w-1.5 -translate-x-1/2 border border-[#14100E] bg-[#FFFDF5] shadow"
                style={{ left: `${cursor}%` }}
              />
            </div>

            {resultText && (
              <div
                className={`border px-2.5 py-1.5 text-center font-mono text-xs font-bold ${
                  resultTone === 'gold'
                    ? 'border-[#C99E4C] bg-[#F7D046]/25 text-[#7A5C29]'
                    : resultTone === 'green'
                      ? 'border-[#3A5A40] bg-[#3A5A40]/15 text-[#3A5A40]'
                      : 'border-[#8B2635] bg-[#8B2635]/15 text-[#8B2635]'
                }`}
              >
                {resultText}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] text-[#5C5346]">
                [SPACE / E / Click]: {casting ? 'Reel In!' : 'Cast Again'}
              </span>
              <button
                type="button"
                onClick={() => void handleReel()}
                className="border border-[#A67C37] bg-[#1E1B18] px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#3A5A40]"
              >
                {casting ? 'Reel In!' : 'Cast Again'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
