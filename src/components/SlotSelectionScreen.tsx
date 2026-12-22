import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BookOpen,
  Calendar,
  Coins,
  Download,
  Feather,
  Flame,
  GitBranch,
  Globe,
  ScrollText,
  Trash2,
  Upload,
} from 'lucide-react';
import { RACE_BY_ID } from '../core/data/races';
import { formatGold } from '../core/engine/worldActions';
import type { LegacyLineageInput } from '../core/factories/createSaveSlot';
import type {
  CharacterGender,
  HallOfFameEntry,
  HeirloomClaim,
  SaveSlotData,
  SlotId,
} from '../core/types/saveSlot';
import { SLOT_IDS, useSlotManager } from '../store/useSlotManager';
import { CompendiumModal } from './CompendiumModal';
import { LineageBookModal } from './hud/LineageBookModal';
import { OnlineServersModal } from './OnlineServersModal';

const ROMAN_NUMERALS: Record<SlotId, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
};

interface SlotCardProps {
  slotId: SlotId;
  slot: SaveSlotData | null;
  isBusy: boolean;
  eligibleAncestors: HallOfFameEntry[];
  heirloomClaims: Record<string, HeirloomClaim>;
  onCreate: (
    slotId: SlotId,
    name: string,
    ironman: boolean,
    gender: CharacterGender,
    legacy?: LegacyLineageInput | null
  ) => void;
  onLoad: (slotId: SlotId) => void;
  onDelete: (slotId: SlotId) => void;
  onImport: (slotId: SlotId, rawJson: string) => void;
}

function SlotLedgerCard({
  slotId,
  slot,
  isBusy,
  eligibleAncestors,
  heirloomClaims,
  onCreate,
  onLoad,
  onDelete,
  onImport,
}: SlotCardProps) {
  const [nameInput, setNameInput] = useState('');
  const [genderInput, setGenderInput] = useState<CharacterGender>('male');
  const [ironmanMode, setIronmanMode] = useState(false);
  const [legacyMode, setLegacyMode] = useState(false);
  const [ancestorId, setAncestorId] = useState<string>('');
  const [dynastyInput, setDynastyInput] = useState<string>('');
  const [heirloomKey, setHeirloomKey] = useState<string>('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImport(slotId, reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExport = () => {
    if (!slot) return;
    const blob = new Blob([JSON.stringify(slot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chronicle-of-ash-ledger-${slotId}-${slot.character.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedAncestor =
    eligibleAncestors.find((a) => a.id === ancestorId) ?? eligibleAncestors[0];
  const ancestorPool = selectedAncestor
    ? selectedAncestor.archivedItems && selectedAncestor.archivedItems.length > 0
      ? selectedAncestor.archivedItems
      : (selectedAncestor.heirloomLoadout ?? []).map((h, i) => ({
          itemKey: `${i}-${h.templateId}`,
          templateId: h.templateId,
          name: h.name,
        }))
    : [];
  const firstAvailableHeirloom = ancestorPool.find(
    (h) => !heirloomClaims[`${selectedAncestor?.id ?? ''}::${h.itemKey}`]
  );
  const selectedHeirloom =
    ancestorPool.find((h) => h.itemKey === heirloomKey) ??
    firstAvailableHeirloom ??
    null;
  const selectedHeirloomClaim =
    selectedAncestor && selectedHeirloom
      ? heirloomClaims[`${selectedAncestor.id}::${selectedHeirloom.itemKey}`]
      : undefined;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || isBusy) return;
    const validHeirloom =
      selectedHeirloom && !selectedHeirloomClaim ? selectedHeirloom : null;
    const legacyPayload: LegacyLineageInput | null =
      legacyMode && selectedAncestor
        ? {
            ancestor: selectedAncestor,
            heirloomTemplateId: validHeirloom?.templateId ?? null,
            heirloomItemKey: validHeirloom?.itemKey ?? null,
            dynastyName:
              dynastyInput.trim() || selectedAncestor.dynastyName || null,
          }
        : null;
    onCreate(slotId, nameInput.trim(), ironmanMode, genderInput, legacyPayload);
    setNameInput('');
    setGenderInput('male');
    setIronmanMode(false);
    setLegacyMode(false);
    setDynastyInput('');
    setHeirloomKey('');
  };

  return (
    <article className="relative flex overflow-hidden border border-[#7A5C29] shadow-[0_14px_34px_rgba(0,0,0,0.65)]">
      {/* Stitched Leather Spine */}
      <div className="leather-binding relative flex w-9 shrink-0 flex-col items-center justify-between border-r border-[#1E140E] py-4">
        <div className="h-2 w-2 rounded-full border border-[#C99E4C] bg-[#A67C37]" />
        <div className="h-3/5 border-l border-dashed border-[#A67C37]/55" />
        <span className="font-display text-sm font-bold text-[#C99E4C]">
          {ROMAN_NUMERALS[slotId]}
        </span>
        <div className="h-2 w-2 rounded-full border border-[#C99E4C] bg-[#A67C37]" />
      </div>

      {/* Brass Clasp Hardware on Right Edge */}
      <div className="pointer-events-none absolute top-1/2 right-0 z-10 h-10 w-2 -translate-y-1/2 border-y border-l border-[#7A5C29] bg-gradient-to-b from-[#C99E4C] to-[#8A6424]" />

      {/* Parchment Page Body */}
      <div className="parchment-surface relative flex flex-1 flex-col justify-between p-5">
        {!slot ? (
          <>
            <div>
              <div className="flex items-center justify-between border-b border-[#B8AC92] pb-2">
                <span className="font-display text-xs font-bold tracking-widest text-[#5C5346]">
                  FOLIO {ROMAN_NUMERALS[slotId]}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#8B2635]">
                  Unwritten
                </span>
              </div>

              {/* Inkwell & Quill Motif */}
              <div className="my-5 flex flex-col items-center text-center">
                <div className="brass-bezel mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#281911] text-[#C99E4C]">
                  <Feather className="h-5 w-5" strokeWidth={1.6} />
                </div>
                <h2 className="font-fell text-xl text-[#1E1B18]">
                  Begin New Life
                </h2>
                <p className="mt-1 text-xs italic text-[#5C5346]">
                  Dip the quill and inscribe a name upon blank parchment.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-3 border-t border-[#B8AC92] pt-4"
            >
              <label className="block">
                <span className="mb-1 block font-display text-[10px] font-bold uppercase tracking-widest text-[#5C5346]">
                  Traveler&apos;s Signature
                </span>
                <input
                  type="text"
                  maxLength={24}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Aldric Vance..."
                  disabled={isBusy}
                  className="w-full border-b-2 border-[#7A5C29] bg-[#EAE2D3]/65 px-3 py-2 font-fell text-lg italic text-[#1E1B18] placeholder:text-[#5C5346]/45 focus:border-[#8B2635] focus:outline-none"
                />
              </label>

              <div className="flex items-center gap-2">
                <span className="font-display text-[10px] font-bold tracking-wider text-[#5C5346] uppercase">
                  Gender:
                </span>
                {(['male', 'female'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    disabled={isBusy}
                    onClick={() => setGenderInput(g)}
                    className={`flex-1 border px-2 py-1 font-display text-[10px] font-bold tracking-wider uppercase transition-colors ${
                      genderInput === g
                        ? 'border-[#7A5C29] bg-[#2D231A] text-[#F4EFE6]'
                        : 'border-[#B8AC92] bg-[#EAE2D3]/70 text-[#4A4136] hover:bg-[#DFD4BE]'
                    }`}
                  >
                    {g === 'male' ? '♂ Male' : '♀ Female'}
                  </button>
                ))}
              </div>

              <label className="flex cursor-pointer items-center gap-2 border border-[#B8AC92] bg-[#EAE2D3]/60 px-2.5 py-1.5 text-xs text-[#1E1B18]">
                <input
                  type="checkbox"
                  checked={ironmanMode}
                  onChange={(e) => setIronmanMode(e.target.checked)}
                  disabled={isBusy}
                  className="accent-[#8B2635]"
                />
                <span className="font-display text-[11px] font-bold tracking-wide text-[#8B2635] uppercase">
                  Ironman (Permadeath)
                </span>
              </label>

              {eligibleAncestors.length > 0 && (
                <div className="space-y-1.5 border border-[#A67C37] bg-[#EAE2D3]/75 p-2 text-xs">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={legacyMode}
                      onChange={(e) => setLegacyMode(e.target.checked)}
                      disabled={isBusy}
                      className="accent-[#7A5C29]"
                    />
                    <span className="font-display text-[11px] font-bold tracking-wide text-[#7A5C29] uppercase">
                      Start Legacy Lineage (NG+)
                    </span>
                  </label>
                  {legacyMode && selectedAncestor && (
                    <div className="space-y-1.5 pt-1">
                      <select
                        value={selectedAncestor.id}
                        onChange={(e) => {
                          setAncestorId(e.target.value);
                          setHeirloomKey('');
                        }}
                        className="w-full border border-[#B8AC92] bg-[#F4EFE6] px-2 py-1 text-[11px] text-[#1E1B18]"
                      >
                        {eligibleAncestors.map((anc) => {
                          const inhRace =
                            RACE_BY_ID[anc.lastRace ?? anc.race]?.name ??
                            anc.race;
                          return (
                            <option key={anc.id} value={anc.id}>
                              {anc.name} (Lv.{anc.level} · Gen.{anc.generation ?? 1} · {inhRace})
                            </option>
                          );
                        })}
                      </select>
                      <div className="text-[10px] font-semibold text-[#3A5A40]">
                        Bloodline Inheritance: Born as{' '}
                        {RACE_BY_ID[selectedAncestor.lastRace ?? selectedAncestor.race]
                          ?.name ?? selectedAncestor.race}{' '}
                        (Gen. {(selectedAncestor.generation ?? 1) + 1}) · +2 All Stats &amp; +150g
                      </div>
                      <input
                        type="text"
                        maxLength={20}
                        value={dynastyInput}
                        onChange={(e) => setDynastyInput(e.target.value)}
                        placeholder={
                          selectedAncestor.dynastyName
                            ? `Dynasty: ${selectedAncestor.dynastyName}`
                            : 'Dynasty / Family Name (optional)...'
                        }
                        className="w-full border border-[#B8AC92] bg-[#F4EFE6] px-2 py-1 text-[11px] text-[#1E1B18]"
                      />
                      {ancestorPool.length > 0 ? (
                        <select
                          value={selectedHeirloom?.itemKey ?? ''}
                          onChange={(e) => setHeirloomKey(e.target.value)}
                          className="w-full border border-[#B8AC92] bg-[#F4EFE6] px-2 py-1 text-[11px] text-[#1E1B18]"
                        >
                          {ancestorPool.map((h) => {
                            const claim =
                              heirloomClaims[`${selectedAncestor.id}::${h.itemKey}`];
                            return (
                              <option
                                key={h.itemKey}
                                value={h.itemKey}
                                disabled={Boolean(claim)}
                              >
                                {h.name}{' '}
                                {claim
                                  ? `(Currently claimed by ${claim.claimedByName})`
                                  : '(Available)'}
                              </option>
                            );
                          })}
                        </select>
                      ) : (
                        <p className="text-[10px] italic text-[#5C5346]">
                          No heirloom items archived for this ancestor.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={!nameInput.trim() || isBusy}
                className="wax-seal flex w-full items-center justify-center gap-2 border border-[#470E16] px-4 py-2.5 font-display text-xs font-bold tracking-widest text-[#F4EFE6] uppercase transition-transform active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Feather className="h-3.5 w-3.5" />
                <span>Seal &amp; Begin</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusy}
                className="flex w-full items-center justify-center gap-1.5 border border-[#B8AC92] bg-[#EAE2D3]/70 px-3 py-1.5 text-xs text-[#5C5346] transition-colors hover:border-[#A67C37] hover:text-[#1E1B18] active:translate-y-[1px]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import JSON Backup</span>
              </button>
            </form>
          </>
        ) : (
          <>
            <div>
              {/* Header + Stamped Crimson Wax Seal */}
              <div className="flex items-start justify-between gap-2 border-b border-[#B8AC92] pb-3">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-[11px] font-bold tracking-widest text-[#8B2635]">
                      LEDGER {ROMAN_NUMERALS[slotId]}
                    </span>
                    {slot.ironman && (
                      <span className="border border-[#8B2635] bg-[#8B2635]/10 px-1 py-0.5 font-mono text-[9px] font-bold text-[#8B2635]">
                        IRONMAN
                      </span>
                    )}
                  </div>
                  <h2 className="mt-0.5 font-fell text-2xl leading-tight text-[#1E1B18]">
                    {slot.character.name}
                  </h2>
                  <p className="text-xs text-[#5C5346]">
                    {RACE_BY_ID[slot.character.race]?.name ?? slot.character.race}{' '}
                    &middot;{' '}
                    <span className="italic">
                      {slot.character.activeTitle ?? 'Untitled'}
                    </span>
                  </p>
                </div>

                {/* Crimson Wax Seal */}
                <div
                  title={`Level ${slot.character.level}`}
                  className="wax-seal flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full border border-[#54121B] text-[#F4EFE6]"
                >
                  <span className="font-mono text-[9px] uppercase tracking-wider opacity-85">
                    LVL
                  </span>
                  <span className="font-mono text-xs font-bold leading-none">
                    {slot.character.level}
                  </span>
                </div>
              </div>

              {/* Numerals Plaque */}
              <div className="mt-3.5 grid grid-cols-2 gap-2 border border-[#B8AC92] bg-[#EAE2D3]/80 p-2.5">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-[#5C5346]" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#5C5346]">
                      World Day
                    </div>
                    <div className="font-mono text-sm font-semibold text-[#1E1B18]">
                      Day {slot.worldState.day}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Coins className="h-3.5 w-3.5 text-[#A67C37]" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#5C5346]">
                      Purse
                    </div>
                    <div className="font-mono text-sm font-semibold text-[#1E1B18]">
                      {formatGold(slot.inventory.gold)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Latest Chronicle Snippet */}
              <div className="mt-3.5 border-l-2 border-[#8B2635] bg-[#EAE2D3]/45 py-2 pr-2 pl-3">
                <div className="mb-1 flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#5C5346]">
                  <ScrollText className="h-3 w-3 text-[#8B2635]" />
                  <span>Latest Entry</span>
                </div>
                <p className="line-clamp-3 text-sm leading-snug italic text-[#1E1B18]/90">
                  {slot.chronicles[0]?.text ?? 'No entries recorded yet.'}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-5 space-y-2 border-t border-[#B8AC92] pt-3.5">
              {slot.isFallen || slot.isRetired ? (
                <div
                  className={`flex w-full items-center justify-center gap-2 border-2 px-4 py-2 font-display text-xs font-bold tracking-widest uppercase ${
                    slot.isFallen
                      ? 'border-[#8B2635] bg-[#8B2635]/15 text-[#8B2635]'
                      : 'border-[#7A5C29] bg-[#A67C37]/15 text-[#7A5C29]'
                  }`}
                >
                  <span>
                    {slot.isFallen
                      ? 'FALLEN — SEALED PERMANENTLY'
                      : 'RETIRED — ENSHRINED'}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onLoad(slotId)}
                  disabled={isBusy}
                  className="brass-bezel w-full bg-[#3A5A40] px-4 py-2 font-display text-xs font-bold tracking-widest text-[#F4EFE6] uppercase transition-colors hover:bg-[#2F4A34] active:translate-y-[1px] disabled:opacity-50"
                >
                  Unseal &amp; Enter World
                </button>
              )}

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleExport}
                  disabled={isBusy}
                  className="flex flex-1 items-center justify-center gap-1 border border-[#B8AC92] bg-[#EAE2D3]/80 px-2 py-1.5 text-xs text-[#1E1B18] transition-colors hover:border-[#A67C37] active:translate-y-[1px]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isBusy}
                  className="flex flex-1 items-center justify-center gap-1 border border-[#B8AC92] bg-[#EAE2D3]/80 px-2 py-1.5 text-xs text-[#1E1B18] transition-colors hover:border-[#A67C37] active:translate-y-[1px]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import</span>
                </button>
              </div>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={isBusy}
                  className="flex w-full items-center justify-center gap-1.5 border border-[#B8AC92] bg-transparent px-3 py-1.5 text-xs text-[#5C5346] transition-colors hover:border-[#8B2635] hover:text-[#8B2635]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Burn Ledger</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDelete(false);
                      onDelete(slotId);
                    }}
                    disabled={isBusy}
                    className="flex-1 border border-[#54121B] bg-[#8B2635] px-2 py-1.5 text-xs font-semibold text-[#F4EFE6] hover:bg-[#721E2A]"
                  >
                    Confirm Burn
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 border border-[#B8AC92] bg-[#EAE2D3] px-2 py-1.5 text-xs text-[#1E1B18] hover:bg-[#DFD4BE]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </article>
  );
}

export function SlotSelectionScreen() {
  const {
    slots,
    compendium,
    isLoading,
    error,
    multiTabWarning,
    dismissMultiTabWarning,
    createSlot,
    loadSlot,
    deleteSlot,
    importSlot,
  } = useSlotManager();
  const [compendiumOpen, setCompendiumOpen] = useState(false);
  const [lineageOpen, setLineageOpen] = useState(false);
  const [modeTab, setModeTab] = useState<'solo' | 'online'>('solo');

  const discoveredRaces = Object.keys(compendium.discoveredRaces).length;
  const discoveredMonsters = Object.keys(
    compendium.discoveredMonsters ?? {}
  ).length;

  return (
    <div className="oak-desk min-h-screen px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Masthead */}
        <header className="pb-6 text-center">
          <div className="brass-bezel mb-3 inline-flex items-center gap-2 bg-[#281911] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#C99E4C]">
            <Flame className="h-3.5 w-3.5 text-[#D96B27]" />
            <span>Storyless Sandbox Life-Sim</span>
          </div>
          <h1 className="font-display text-4xl font-extrabold tracking-wider text-[#F4EFE6] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] sm:text-5xl">
            Chronicle of Ash
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl font-fell text-base italic text-[#C8BFA8]">
            Three leather-bound ledgers upon an oak desk. No scripted destiny—only
            time, steel, hunger, and the marks you leave in ink.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setCompendiumOpen(true)}
              className="brass-bezel inline-flex items-center gap-2.5 bg-[#2B1B12] px-5 py-2 font-display text-xs font-bold tracking-wider text-[#F4EFE6] uppercase transition-colors hover:bg-[#3B261B] active:translate-y-[1px]"
            >
              <BookOpen className="h-4 w-4 text-[#C99E4C]" />
              <span>Compendium &amp; Bestiary</span>
              <span className="border-l border-[#7A5C29] pl-2.5 font-mono text-[11px] text-[#C99E4C]">
                {discoveredRaces}R &middot; {discoveredMonsters}M
              </span>
            </button>
            <button
              type="button"
              onClick={() => setLineageOpen(true)}
              className="brass-bezel inline-flex items-center gap-2.5 bg-[#2B1B12] px-5 py-2 font-display text-xs font-bold tracking-wider text-[#F4EFE6] uppercase transition-colors hover:bg-[#3B261B] active:translate-y-[1px]"
            >
              <GitBranch className="h-4 w-4 text-[#C99E4C]" />
              <span>Lineage Book</span>
            </button>
          </div>
        </header>

        <div className="ink-divider mx-auto max-w-3xl opacity-60" />

        {/* Mode Toggle: Solo Ledgers vs Online Servers */}
        <div className="mt-6 flex justify-center">
          <div
            role="tablist"
            aria-label="Play Mode"
            className="brass-bezel inline-flex flex-wrap justify-center gap-1 bg-[#21150E] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={modeTab === 'solo'}
              onClick={() => setModeTab('solo')}
              className={`inline-flex items-center gap-2 px-4 py-2 font-display text-xs font-bold uppercase tracking-wider transition-colors sm:px-5 ${
                modeTab === 'solo'
                  ? 'bg-[#C99E4C] text-[#1E160F] shadow-inner'
                  : 'text-[#C8BFA8] hover:bg-[#2F1F15] hover:text-[#F4EFE6]'
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span>Solo Ledgers (3 Slots)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modeTab === 'online'}
              onClick={() => setModeTab('online')}
              className={`inline-flex items-center gap-2 px-4 py-2 font-display text-xs font-bold uppercase tracking-wider transition-colors sm:px-5 ${
                modeTab === 'online'
                  ? 'bg-[#C99E4C] text-[#1E160F] shadow-inner'
                  : 'text-[#C8BFA8] hover:bg-[#2F1F15] hover:text-[#F4EFE6]'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Online Servers (Max 3)</span>
            </button>
          </div>
        </div>

        {modeTab === 'solo' ? (
          <>
            {multiTabWarning && (
              <div
                onClick={dismissMultiTabWarning}
                role="status"
                className="mt-4 cursor-pointer border border-[#A67C37] bg-[#3D141C] px-4 py-2.5 text-center font-mono text-xs text-[#F4EFE6]"
              >
                ⚠ Another browser tab saved progress. Refresh this tab to see the latest ledgers (click to dismiss).
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-6 border border-[#8B2635] bg-[#3D141C] px-4 py-3 text-sm text-[#F4EFE6]"
              >
                {error}
              </div>
            )}

            {/* 3 Physical Bound Ledgers */}
            <section
              aria-label="World Save Ledgers"
              className="mt-8 grid grid-cols-1 gap-7 md:grid-cols-3"
            >
              {SLOT_IDS.map((slotId) => (
                <SlotLedgerCard
                  key={slotId}
                  slotId={slotId}
                  slot={slots[slotId]}
                  isBusy={isLoading}
                  eligibleAncestors={compendium.hallOfFame ?? []}
                  heirloomClaims={compendium.heirloomClaims ?? {}}
                  onCreate={createSlot}
                  onLoad={loadSlot}
                  onDelete={deleteSlot}
                  onImport={importSlot}
                />
              ))}
            </section>

            <footer className="mt-10 text-center text-xs text-[#9E8F74]">
              Each ledger is stored independently in IndexedDB. Races &amp;
              Bestiary discoveries persist across all worlds.
            </footer>
          </>
        ) : (
          <OnlineServersModal />
        )}
      </div>

      <CompendiumModal
        isOpen={compendiumOpen}
        onClose={() => setCompendiumOpen(false)}
        compendium={compendium}
      />

      <LineageBookModal
        isOpen={lineageOpen}
        onClose={() => setLineageOpen(false)}
        slots={slots}
        compendium={compendium}
      />
    </div>
  );
}
