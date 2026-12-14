import { useEffect, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, Lock, Skull, Users, X } from 'lucide-react';
import { RACE_CATALOG } from '../core/data/races';
import { drawMonsterSprite } from '../core/render/monsterSprites';
import type { CompendiumData } from '../core/types/saveSlot';
import {
  MONSTER_ARCHETYPES,
  type MonsterArchetype,
} from '../core/world/monsters';

interface CompendiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  compendium: CompendiumData;
}

function MonsterPreviewCanvas({ arch }: { arch: MonsterArchetype }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 56, 56);
    drawMonsterSprite(ctx, {
      archetypeId: arch.id,
      x: 28,
      y: 38,
      hp: arch.maxHp,
      maxHp: arch.maxHp,
      name: arch.name,
      level: arch.level,
      radius: arch.radius,
      isBoss: arch.isBoss,
      facingRight: true,
      isMoving: false,
      windupProgress: 0,
      attackKind: arch.attackKind,
      attackRange: arch.attackRange,
      hitFlash: false,
      timeMs: 400,
      showOverlay: false,
    });
  }, [arch]);

  return (
    <canvas
      ref={ref}
      width={56}
      height={56}
      className="h-14 w-14 shrink-0 border border-[#C8BFA8] bg-[#2A2521] [image-rendering:pixelated]"
    />
  );
}

export function CompendiumModal({
  isOpen,
  onClose,
  compendium,
}: CompendiumModalProps) {
  const [tab, setTab] = useState<'races' | 'bestiary'>('races');

  if (!isOpen) return null;

  const discoveredRacesCount = Object.keys(compendium.discoveredRaces).length;
  const monsterList = Object.values(MONSTER_ARCHETYPES);
  const discoveredMonsters = compendium.discoveredMonsters ?? {};
  const discoveredMonstersCount = Object.keys(discoveredMonsters).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140F0C]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compendium-title"
    >
      <div className="parchment-surface brass-bezel ink-fade-in w-full max-w-3xl overflow-hidden">
        {/* Ledger Header */}
        <div className="leather-binding flex flex-wrap items-center justify-between gap-3 border-b border-[#7A5C29] px-6 py-4 text-[#F4EFE6]">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-[#C99E4C]" strokeWidth={1.75} />
            <div>
              <h2
                id="compendium-title"
                className="font-display text-lg font-bold tracking-wide text-[#F4EFE6]"
              >
                Account Compendium
              </h2>
              <p className="text-xs italic text-[#C8BFA8]">
                Permanent archive of discovered lineages and defeated beasts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('races')}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold ${
                tab === 'races'
                  ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                  : 'border-[#C8BFA8] bg-[#F4EFE6] text-[#1E1B18]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>
                Races ({discoveredRacesCount}/{RACE_CATALOG.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab('bestiary')}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold ${
                tab === 'bestiary'
                  ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                  : 'border-[#C8BFA8] bg-[#F4EFE6] text-[#1E1B18]'
              }`}
            >
              <Skull className="h-3.5 w-3.5" />
              <span>
                Bestiary ({discoveredMonstersCount}/{monsterList.length})
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ml-2 border border-[#C8BFA8] bg-[#F4EFE6] p-1.5 text-[#1E1B18] transition-colors hover:bg-[#E2D8C5]"
              aria-label="Close Compendium"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Entries */}
        <div className="max-h-[68vh] divide-y divide-[#C8BFA8] overflow-y-auto px-6 py-2">
          {tab === 'races'
            ? RACE_CATALOG.map((race) => {
                const record = compendium.discoveredRaces[race.id];
                const isDiscovered = Boolean(record);

                return (
                  <div key={race.id} className="py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {isDiscovered ? (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-[#3A5A40]"
                            strokeWidth={1.75}
                          />
                        ) : (
                          <Lock
                            className="h-4 w-4 shrink-0 text-[#5C5346]"
                            strokeWidth={1.75}
                          />
                        )}
                        <h3 className="font-display text-base font-semibold text-[#1E1B18]">
                          {isDiscovered ? race.name : 'Unrecorded Lineage'}
                        </h3>
                        {isDiscovered && (
                          <span className="text-xs italic text-[#5C5346]">
                            — &ldquo;{race.epigraph}&rdquo;
                          </span>
                        )}
                      </div>

                      {isDiscovered && record ? (
                        <span className="font-mono text-[11px] text-[#5C5346]">
                          {record.firstSlotId
                            ? `First seen: Ledger ${record.firstSlotId}`
                            : 'Base Archive'}
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[#5C5346]">
                          Undiscovered
                        </span>
                      )}
                    </div>

                    {isDiscovered ? (
                      <div className="mt-2 pl-6.5">
                        <p className="text-sm leading-relaxed text-[#1E1B18]/90">
                          {race.description}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {race.traits.map((trait) => (
                            <span
                              key={trait}
                              className="border border-[#C8BFA8] bg-[#EAE2D3] px-2 py-0.5 text-xs text-[#1E1B18]"
                            >
                              {trait}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="mt-1.5 pl-6.5 text-sm italic text-[#5C5346]">
                        Hint: {race.originHint}
                      </p>
                    )}
                  </div>
                );
              })
            : monsterList.map((arch) => {
                const record = discoveredMonsters[arch.id];
                const isDiscovered = Boolean(record);

                return (
                  <div key={arch.id} className="flex gap-4 py-4">
                    {isDiscovered ? (
                      <MonsterPreviewCanvas arch={arch} />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#C8BFA8] bg-[#EAE2D3] text-[#5C5346]">
                        <Lock className="h-5 w-5" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-base font-semibold text-[#1E1B18]">
                            {isDiscovered ? arch.name : 'Unknown Creature'}
                          </h3>
                          <span className="border border-[#C8BFA8] bg-[#EAE2D3] px-1.5 py-0.5 font-mono text-[10px] text-[#5C5346]">
                            Lv.{arch.level}{' '}
                            {arch.isBoss ? '· BOSS' : `· ${arch.attackKind.toUpperCase()}`}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-[#5C5346]">
                          {isDiscovered ? `Slain: ${record.kills}` : 'Unrecorded'}
                        </span>
                      </div>

                      {isDiscovered ? (
                        <div className="mt-1.5 space-y-1 text-xs text-[#5C5346]">
                          <div className="font-mono text-[#1E1B18]">
                            HP: {arch.maxHp} &middot; DMG: {arch.damage} &middot;
                            XP: {arch.xpReward}
                          </div>
                          <div>
                            Known Drops:{' '}
                            {arch.dropTable
                              .map((d) => d.item.name)
                              .join(', ')}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-1 text-xs italic text-[#5C5346]">
                          Slay this creature in the wilderness to record its
                          anatomy and drops.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[#C8BFA8] bg-[#EAE2D3] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="border border-[#1E1B18] bg-[#1E1B18] px-4 py-1.5 text-sm font-medium text-[#F4EFE6] transition-colors hover:border-[#8B2635] hover:bg-[#8B2635]"
          >
            Close Compendium
          </button>
        </div>
      </div>
    </div>
  );
}
