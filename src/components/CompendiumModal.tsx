import { useEffect, useRef, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Crown, Lock, Medal, Skull, Trophy, Users, X } from 'lucide-react';
import { ACHIEVEMENTS } from '../core/data/achievements';
import { RACE_BY_ID, RACE_CATALOG } from '../core/data/races';
import { formatGold } from '../core/engine/worldActions';
import { drawMonsterSprite } from '../core/render/monsterSprites';
import type { CompendiumData } from '../core/types/saveSlot';
import {
  MONSTER_ARCHETYPES,
  type MonsterArchetype,
} from '../core/world/monsters';
import { PlayerPortraitCanvas } from './hud/PixelPreviews';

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
      y: arch.isBoss ? 43 : 38,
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
  const [tab, setTab] = useState<'races' | 'bestiary' | 'hall_of_fame' | 'deeds' | 'spire'>('races');
  const [expandedBioId, setExpandedBioId] = useState<string | null>(null);

  if (!isOpen) return null;

  const discoveredRacesCount = Object.keys(compendium.discoveredRaces).length;
  const monsterList = Object.values(MONSTER_ARCHETYPES);
  const discoveredMonsters = compendium.discoveredMonsters ?? {};
  const discoveredMonstersCount = Object.keys(discoveredMonsters).length;
  const hallOfFame = compendium.hallOfFame ?? [];
  const unlockedDeeds = new Set(compendium.unlockedAchievements ?? []);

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
              onClick={() => setTab('hall_of_fame')}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold ${
                tab === 'hall_of_fame'
                  ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                  : 'border-[#C8BFA8] bg-[#F4EFE6] text-[#1E1B18]'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              <span>Hall of Fame ({hallOfFame.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('deeds')}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold ${
                tab === 'deeds'
                  ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                  : 'border-[#C8BFA8] bg-[#F4EFE6] text-[#1E1B18]'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>
                Deeds ({unlockedDeeds.size}/{ACHIEVEMENTS.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab('spire')}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold ${
                tab === 'spire'
                  ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                  : 'border-[#C8BFA8] bg-[#F4EFE6] text-[#1E1B18]'
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>Spire Records</span>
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
          {tab === 'spire' ? (
            <div className="space-y-3 py-3">
              <div className="flex items-center justify-between border border-[#A67C37] bg-[#1E1915] px-4 py-3 text-[#F4EFE6]">
                <div>
                  <div className="font-display text-xs font-bold uppercase tracking-widest text-[#C99E4C]">
                    Endless Spire — Global Best Floor
                  </div>
                  <div className="text-[11px] text-[#C8BFA8]">
                    Highest floor reached across all ledgers and generations
                  </div>
                </div>
                <div className="font-mono text-2xl font-bold text-[#F7D046]">
                  Floor {compendium.spireBestFloor ?? 0}
                </div>
              </div>
              {(compendium.spireRecords ?? []).length === 0 ? (
                <p className="py-6 text-center text-sm italic text-[#5C5346]">
                  No Spire ascents recorded yet. Enter the Endless Spire Gate in the Abyssal Rift.
                </p>
              ) : (
                <div className="divide-y divide-[#C8BFA8] border border-[#C8BFA8] bg-[#EAE2D3]/60">
                  {(compendium.spireRecords ?? []).map((rec, idx) => {
                    const medalCol =
                      idx === 0
                        ? 'text-[#D4AF37]'
                        : idx === 1
                          ? 'text-[#A6A6A6]'
                          : idx === 2
                            ? 'text-[#CD7F32]'
                            : 'text-[#5C5346]';
                    const raceName = RACE_BY_ID[rec.race]?.name ?? rec.race;
                    return (
                      <div
                        key={rec.id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`flex w-6 items-center justify-center font-mono font-bold ${medalCol}`}>
                            {idx < 3 ? <Medal className="h-4 w-4" /> : `#${idx + 1}`}
                          </div>
                          <PlayerPortraitCanvas
                            race={rec.race}
                            equippedTool={null}
                            bodyArmorTier="none"
                            hasShield={false}
                            weaponEnchantment={null}
                            size={32}
                            scale={1.0}
                          />
                          <div>
                            <div className="font-display font-bold text-[#1E1B18]">
                              {rec.characterName}{' '}
                              <span className="font-mono text-[10px] text-[#7A5C29]">
                                Gen. {rec.generation}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#5C5346]">
                              {raceName} &middot; Day {rec.dayReached}
                            </div>
                          </div>
                        </div>
                        <div className="font-mono text-sm font-bold text-[#8B2635]">
                          Floor {rec.floor}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : tab === 'deeds'
            ? ACHIEVEMENTS.map((deed) => {
                const isDone = unlockedDeeds.has(deed.id);
                return (
                  <div
                    key={deed.id}
                    className={`flex items-start gap-3 py-3.5 ${
                      isDone ? 'opacity-100' : 'opacity-65'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5 text-[#3A5A40]" />
                      ) : (
                        <Lock className="h-5 w-5 text-[#5C5346]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-base font-semibold text-[#1E1B18]">
                          {deed.name}
                        </span>
                        <span
                          className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                            isDone
                              ? 'border-[#A67C37] bg-[#A67C37]/15 text-[#7A5C29]'
                              : 'border-[#C8BFA8] bg-[#EAE2D3] text-[#5C5346]'
                          }`}
                        >
                          Title: {deed.titleReward}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5C5346]">
                        {deed.description}
                      </p>
                    </div>
                  </div>
                );
              })
            : tab === 'hall_of_fame'
            ? hallOfFame.length === 0
              ? (
                <div className="my-4 border border-dashed border-[#B8AC92] bg-[#EAE2D3]/60 p-6 text-center text-sm italic text-[#5C5346]">
                  No legends enshrined yet. Retire a Lv. 15+ traveler at Ashford Town Hall, or fall in Ironman mode to be remembered here.
                </div>
              )
              : hallOfFame.map((hof) => {
                  const isExpanded = expandedBioId === hof.id;
                  return (
                    <div key={hof.id} className="space-y-2 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <PlayerPortraitCanvas
                            race={hof.race}
                            equippedTool={null}
                            bodyArmorTier="none"
                            hasShield={Boolean(hof.equippedSummary?.offHand)}
                            weaponEnchantment={null}
                            size={52}
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-fell text-lg font-bold text-[#1E1B18]">
                                {hof.name}
                              </h3>
                              <span
                                className={`border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                  hof.status === 'fallen'
                                    ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                                    : 'border-[#7A5C29] bg-[#A67C37] text-[#F4EFE6]'
                                }`}
                              >
                                {hof.status === 'fallen'
                                  ? 'FALLEN (IRONMAN)'
                                  : 'RETIRED'}
                              </span>
                            </div>
                            <p className="text-xs text-[#5C5346]">
                              {RACE_BY_ID[hof.race]?.name ?? hof.race} &middot; Lv.{' '}
                              <span className="font-mono font-bold text-[#1E1B18]">
                                {hof.level}
                              </span>{' '}
                              &middot; Day {hof.dayReached} &middot;{' '}
                              <span className="font-mono font-semibold text-[#A67C37]">
                                {formatGold(hof.gold)}g
                              </span>
                            </p>
                            {hof.activeTitle && (
                              <p className="text-[11px] italic text-[#8B2635]">
                                &ldquo;{hof.activeTitle}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedBioId(isExpanded ? null : hof.id)
                          }
                          className="border border-[#A67C37] bg-[#EAE2D3] px-2.5 py-1 text-xs font-semibold text-[#1E1B18] hover:bg-[#DFD4BF]"
                        >
                          {isExpanded ? 'Hide Biography' : 'Read Biography'}
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-3 font-mono text-[10px] text-[#5C5346]">
                        <span>STR {hof.stats.str}</span>
                        <span>AGI {hof.stats.agi}</span>
                        <span>VIT {hof.stats.vit}</span>
                        <span>INT {hof.stats.int}</span>
                        <span>DEX {hof.stats.dex}</span>
                        <span>CHA {hof.stats.cha}</span>
                      </div>

                      {isExpanded && (
                        <div className="parchment-scroll max-h-40 space-y-1.5 overflow-y-auto border border-[#C8BFA8] bg-[#EAE2D3]/60 p-2.5 text-xs text-[#1E1B18]">
                          {hof.chronicles.slice(0, 20).map((entry) => (
                            <div key={entry.id} className="leading-snug">
                              <span className="font-mono text-[10px] text-[#8B2635]">
                                [Day {entry.day}]
                              </span>{' '}
                              {entry.text}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
            : tab === 'races'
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
