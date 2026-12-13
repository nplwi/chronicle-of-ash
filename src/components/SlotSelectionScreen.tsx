import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BookOpen,
  Calendar,
  Coins,
  Download,
  Feather,
  Flame,
  ScrollText,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { RACE_BY_ID } from '../core/data/races';
import type { SaveSlotData, SlotId } from '../core/types/saveSlot';
import { SLOT_IDS, useSlotManager } from '../store/useSlotManager';
import { CompendiumModal } from './CompendiumModal';

const ROMAN_NUMERALS: Record<SlotId, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
};

interface SlotCardProps {
  slotId: SlotId;
  slot: SaveSlotData | null;
  isBusy: boolean;
  onCreate: (slotId: SlotId, name: string) => void;
  onLoad: (slotId: SlotId) => void;
  onDelete: (slotId: SlotId) => void;
  onImport: (slotId: SlotId, rawJson: string) => void;
}

function SlotLedgerCard({
  slotId,
  slot,
  isBusy,
  onCreate,
  onLoad,
  onDelete,
  onImport,
}: SlotCardProps) {
  const [nameInput, setNameInput] = useState('');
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || isBusy) return;
    onCreate(slotId, nameInput.trim());
    setNameInput('');
  };

  if (!slot) {
    return (
      <article className="flex flex-col justify-between border border-[#C8BFA8] bg-[#EAE2D3]/65 p-5 transition-colors hover:bg-[#EAE2D3]">
        <div>
          <div className="flex items-center justify-between border-b border-[#C8BFA8] pb-2.5">
            <span className="font-display text-sm font-bold tracking-wider text-[#5C5346]">
              LEDGER {ROMAN_NUMERALS[slotId]}
            </span>
            <span className="border border-[#C8BFA8] bg-[#F4EFE6] px-2 py-0.5 font-mono text-[11px] uppercase text-[#5C5346]">
              Unwritten
            </span>
          </div>

          <div className="my-6 flex flex-col items-center text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center border border-[#C8BFA8] bg-[#F4EFE6] text-[#A67C37]">
              <Feather className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <h2 className="font-display text-base font-semibold text-[#1E1B18]">
              Begin New Life
            </h2>
            <p className="mt-1 text-sm text-[#5C5346]">
              An isolated world awaits. No destiny is written for you.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 border-t border-[#C8BFA8] pt-4">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5C5346]">
              Traveler&apos;s Name
            </span>
            <input
              type="text"
              maxLength={24}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="e.g. Aldric Vance"
              disabled={isBusy}
              className="w-full border border-[#C8BFA8] bg-[#F4EFE6] px-3 py-2 text-sm text-[#1E1B18] placeholder:text-[#5C5346]/60 focus:border-[#8B2635] focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={!nameInput.trim() || isBusy}
            className="w-full border border-[#1E1B18] bg-[#1E1B18] px-4 py-2 font-display text-xs font-semibold tracking-wider text-[#F4EFE6] uppercase transition-colors hover:border-[#8B2635] hover:bg-[#8B2635] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Inscribe Ledger {ROMAN_NUMERALS[slotId]}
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
            className="flex w-full items-center justify-center gap-1.5 border border-[#C8BFA8] bg-[#F4EFE6] px-3 py-1.5 text-xs text-[#5C5346] transition-colors hover:border-[#A67C37] hover:text-[#1E1B18]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import JSON Backup</span>
          </button>
        </form>
      </article>
    );
  }

  const raceName = RACE_BY_ID[slot.character.race]?.name ?? slot.character.race;
  const latestChronicle = slot.chronicles[0];

  return (
    <article className="flex flex-col justify-between border border-[#C8BFA8] bg-[#F4EFE6] p-5 shadow-[0_2px_0_rgba(200,191,168,0.65)]">
      <div>
        {/* Ledger Header */}
        <div className="flex items-center justify-between border-b border-[#C8BFA8] pb-2.5">
          <span className="font-display text-sm font-bold tracking-wider text-[#8B2635]">
            LEDGER {ROMAN_NUMERALS[slotId]}
          </span>
          <span className="font-mono text-xs text-[#5C5346]">
            LVL <strong className="text-[#1E1B18]">{slot.character.level}</strong>
          </span>
        </div>

        {/* Character Identity */}
        <div className="mt-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold leading-tight text-[#1E1B18]">
                {slot.character.name}
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[#5C5346]">
                <User className="h-3.5 w-3.5 text-[#A67C37]" />
                <span>{raceName}</span>
                <span>&middot;</span>
                <span className="italic">
                  {slot.character.activeTitle ?? 'Untitled'}
                </span>
              </p>
            </div>
          </div>

          {/* Key Ledger Numerals */}
          <div className="mt-4 grid grid-cols-2 gap-2 border border-[#C8BFA8] bg-[#EAE2D3]/70 p-2.5">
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
                  {slot.inventory.gold}g
                </div>
              </div>
            </div>
          </div>

          {/* Latest Chronicle Snippet */}
          <div className="mt-4 border-l-2 border-[#A67C37] bg-[#EAE2D3]/40 py-2 pr-2 pl-3">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
              <ScrollText className="h-3 w-3" />
              <span>Latest Chronicle</span>
            </div>
            <p className="line-clamp-3 text-sm leading-snug text-[#1E1B18]/90">
              {latestChronicle
                ? latestChronicle.text
                : 'No entries recorded yet.'}
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-5 space-y-2 border-t border-[#C8BFA8] pt-4">
        <button
          type="button"
          onClick={() => onLoad(slotId)}
          disabled={isBusy}
          className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 font-display text-xs font-semibold tracking-wider text-[#F4EFE6] uppercase transition-colors hover:bg-[#2F4A34] disabled:opacity-50"
        >
          Open World Ledger
        </button>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={handleExport}
            disabled={isBusy}
            className="flex flex-1 items-center justify-center gap-1 border border-[#C8BFA8] bg-[#EAE2D3]/70 px-2 py-1.5 text-xs text-[#1E1B18] transition-colors hover:border-[#A67C37]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON</span>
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
            className="flex flex-1 items-center justify-center gap-1 border border-[#C8BFA8] bg-[#EAE2D3]/70 px-2 py-1.5 text-xs text-[#1E1B18] transition-colors hover:border-[#A67C37]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import JSON</span>
          </button>
        </div>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            disabled={isBusy}
            className="flex w-full items-center justify-center gap-1.5 border border-[#C8BFA8] bg-transparent px-3 py-1.5 text-xs text-[#5C5346] transition-colors hover:border-[#8B2635] hover:text-[#8B2635]"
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
              className="flex-1 border border-[#8B2635] bg-[#8B2635] px-2 py-1.5 text-xs font-semibold text-[#F4EFE6] hover:bg-[#721E2A]"
            >
              Confirm Burn
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="flex-1 border border-[#C8BFA8] bg-[#EAE2D3] px-2 py-1.5 text-xs text-[#1E1B18] hover:bg-[#E2D8C5]"
            >
              Cancel
            </button>
          </div>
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
    createSlot,
    loadSlot,
    deleteSlot,
    importSlot,
  } = useSlotManager();
  const [compendiumOpen, setCompendiumOpen] = useState(false);

  const discoveredCount = Object.keys(compendium.discoveredRaces).length;

  return (
    <div className="min-h-screen px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Title Masthead */}
        <header className="border-b-2 border-[#C8BFA8] pb-6 text-center">
          <div className="mb-2 inline-flex items-center gap-2 border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-1 text-xs font-semibold uppercase tracking-widest text-[#8B2635]">
            <Flame className="h-3.5 w-3.5" />
            <span>Storyless Sandbox Life-Sim</span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#1E1B18] sm:text-4xl">
            Chronicle of Ash
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-base text-[#5C5346]">
            Three isolated ledgers. No prophesied hero, no scripted questline—only
            time, labor, hunger, and the marks you leave in ink.
          </p>

          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setCompendiumOpen(true)}
              className="inline-flex items-center gap-2 border border-[#C8BFA8] bg-[#EAE2D3] px-4 py-2 text-sm font-medium text-[#1E1B18] transition-colors hover:border-[#A67C37] hover:bg-[#E2D8C5]"
            >
              <BookOpen className="h-4 w-4 text-[#8B2635]" />
              <span>Race Compendium</span>
              <span className="border-l border-[#C8BFA8] pl-2 font-mono text-xs text-[#5C5346]">
                {discoveredCount}
              </span>
            </button>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="mt-6 border border-[#8B2635] bg-[#8B2635]/10 px-4 py-3 text-sm text-[#8B2635]"
          >
            {error}
          </div>
        )}

        {/* 3 Isolated Save Slot Cards */}
        <section
          aria-label="World Save Slots"
          className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3"
        >
          {SLOT_IDS.map((slotId) => (
            <SlotLedgerCard
              key={slotId}
              slotId={slotId}
              slot={slots[slotId]}
              isBusy={isLoading}
              onCreate={createSlot}
              onLoad={loadSlot}
              onDelete={deleteSlot}
              onImport={importSlot}
            />
          ))}
        </section>

        <footer className="mt-10 border-t border-[#C8BFA8] pt-4 text-center text-xs text-[#5C5346]">
          Each ledger is stored independently in your browser&apos;s local archive
          (IndexedDB). Discovering a race in any world records it permanently in
          your Compendium.
        </footer>
      </div>

      <CompendiumModal
        isOpen={compendiumOpen}
        onClose={() => setCompendiumOpen(false)}
        compendium={compendium}
      />
    </div>
  );
}
