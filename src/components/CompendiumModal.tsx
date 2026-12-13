import { BookOpen, CheckCircle2, Lock, X } from 'lucide-react';
import { RACE_CATALOG } from '../core/data/races';
import type { CompendiumData } from '../core/types/saveSlot';

interface CompendiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  compendium: CompendiumData;
}

export function CompendiumModal({
  isOpen,
  onClose,
  compendium,
}: CompendiumModalProps) {
  if (!isOpen) return null;

  const discoveredCount = Object.keys(compendium.discoveredRaces).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B18]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compendium-title"
    >
      <div className="w-full max-w-3xl border border-[#C8BFA8] bg-[#F4EFE6] shadow-[0_8px_30px_rgba(30,27,24,0.22)]">
        {/* Ledger Header */}
        <div className="flex items-center justify-between border-b border-[#C8BFA8] bg-[#EAE2D3] px-6 py-4">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-[#8B2635]" strokeWidth={1.75} />
            <div>
              <h2
                id="compendium-title"
                className="font-display text-lg font-bold tracking-wide text-[#1E1B18]"
              >
                Compendium of Lineages
              </h2>
              <p className="text-xs text-[#5C5346]">
                Account-wide ledger of discovered mortal &amp; ash-touched races
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="border border-[#C8BFA8] bg-[#F4EFE6] px-2.5 py-1 font-mono text-xs text-[#1E1B18]">
              {discoveredCount} / {RACE_CATALOG.length} Recorded
            </span>
            <button
              type="button"
              onClick={onClose}
              className="border border-[#C8BFA8] bg-[#F4EFE6] p-1.5 text-[#1E1B18] transition-colors hover:bg-[#E2D8C5]"
              aria-label="Close Compendium"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Race Entries */}
        <div className="max-h-[70vh] divide-y divide-[#C8BFA8] overflow-y-auto px-6 py-2">
          {RACE_CATALOG.map((race) => {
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
          })}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[#C8BFA8] bg-[#EAE2D3] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="border border-[#1E1B18] bg-[#1E1B18] px-4 py-1.5 text-sm font-medium text-[#F4EFE6] transition-colors hover:bg-[#8B2635] hover:border-[#8B2635]"
          >
            Close Ledger
          </button>
        </div>
      </div>
    </div>
  );
}
