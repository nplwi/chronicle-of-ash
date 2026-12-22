import { useState, type FormEvent } from 'react';
import { Feather, Flame, Globe, Shield, Sparkles, X } from 'lucide-react';
import { RACE_CATALOG } from '../core/data/races';
import type { CharacterGender, RaceId } from '../core/types/saveSlot';
import type { ServerRecord } from '../core/types/server';
import type { OnlineCharacterCreateInput } from '../store/useServerManager';
import { PlayerPortraitCanvas } from './hud/PixelPreviews';

const CAPE_SWATCHES = [
  { label: 'Crimson', value: '#8B2635' },
  { label: 'Forest', value: '#3A5A40' },
  { label: 'Royal Blue', value: '#2B4C7E' },
  { label: 'Ochre Gold', value: '#A67C37' },
  { label: 'Obsidian', value: '#2A2522' },
  { label: 'Violet', value: '#643A71' },
];

const HAIR_SWATCHES = [
  { label: 'Chestnut', value: '#4A3123' },
  { label: 'Ash Blonde', value: '#C8B074' },
  { label: 'Raven', value: '#1E1B18' },
  { label: 'Copper', value: '#9A4324' },
  { label: 'Silver', value: '#B9C0C8' },
];

interface OnlineCharacterCreatorProps {
  server: ServerRecord;
  isBusy: boolean;
  onConfirm: (input: OnlineCharacterCreateInput) => Promise<void>;
  onCancel: () => void;
}

export function OnlineCharacterCreator({
  server,
  isBusy,
  onConfirm,
  onCancel,
}: OnlineCharacterCreatorProps) {
  const [name, setName] = useState('');
  const [gender, setGender] = useState<CharacterGender>('male');
  const [race, setRace] = useState<RaceId>('human');
  const [capeColor, setCapeColor] = useState<string>(CAPE_SWATCHES[0].value);
  const [hairColor, setHairColor] = useState<string>(HAIR_SWATCHES[0].value);
  const [validationError, setValidationError] = useState<string | null>(null);

  const selectedRaceDef =
    RACE_CATALOG.find((r) => r.id === race) ?? RACE_CATALOG[0];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 20) {
      setValidationError('Hero name must be between 2 and 20 characters.');
      return;
    }
    if (trimmed.toLowerCase() === 'traveler') {
      setValidationError('Please choose a unique hero name.');
      return;
    }
    setValidationError(null);
    await onConfirm({
      name: trimmed,
      gender,
      race,
      capeColor,
      hairColor,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create Online Hero"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6"
    >
      <div className="parchment-panel brass-bezel flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden text-[#1E1B18] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#8D7D5E] bg-[#281911] px-4 py-3 text-[#F4EFE6]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-[#C99E4C]">
              <Globe className="h-3.5 w-3.5" />
              <span>Inscribe Online Hero</span>
            </div>
            <h2 className="truncate font-display text-lg font-bold">
              {server.meta.name}{' '}
              <span className="ml-1 font-mono text-xs text-[#C99E4C]">
                [{server.meta.id}]
              </span>
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {server.meta.mode === 'ironman' ? (
              <span className="inline-flex items-center gap-1 border border-[#8B2635] bg-[#3D141C] px-2 py-0.5 text-[10px] font-bold uppercase text-[#F4EFE6]">
                <Flame className="h-3 w-3 text-[#D96B27]" />
                Ironman
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 border border-[#7A5C29] bg-[#2E1F15] px-2 py-0.5 text-[10px] font-bold uppercase text-[#E6D5B8]">
                <Shield className="h-3 w-3 text-[#C99E4C]" />
                Normal
              </span>
            )}
            <button
              type="button"
              onClick={onCancel}
              disabled={isBusy}
              className="p-1 text-[#C8BFA8] hover:text-[#F4EFE6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5"
        >
          {validationError && (
            <div className="border border-[#8B2635] bg-[#F3E4E6] px-3 py-2 text-xs font-semibold text-[#8B2635]">
              {validationError}
            </div>
          )}

          {/* Top Row: Live Sprite Preview + Name + Gender */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex shrink-0 flex-col items-center">
              <div className="brass-bezel flex h-24 w-24 items-center justify-center bg-[#1E1915] shadow-inner">
                <PlayerPortraitCanvas
                  race={race}
                  equippedTool="sword"
                  bodyArmorTier="none"
                  hasShield={false}
                  weaponEnchantment={null}
                  capeColor={capeColor}
                  hairColor={hairColor}
                  size={84}
                  scale={2.2}
                />
              </div>
              <span className="mt-1 font-mono text-[10px] uppercase text-[#5B4B36]">
                {selectedRaceDef.name} &bull; {gender}
              </span>
            </div>

            <div className="flex-1 space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B28]">
                  Hero Name (2–20 chars)
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={20}
                  disabled={isBusy}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your character's name..."
                  className="mt-1 w-full border border-[#8D7D5E] bg-[#F7F1E5] px-3 py-2 font-display text-sm font-semibold text-[#1E1B18] focus:border-[#A67C37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B28]">
                  Gender
                </label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setGender('male')}
                    className={`border px-3 py-1.5 text-xs font-bold uppercase ${
                      gender === 'male'
                        ? 'border-[#7A5C29] bg-[#C99E4C] text-[#1E160F]'
                        : 'border-[#B8A582] bg-[#EDE3CE] text-[#4A3B28]'
                    }`}
                  >
                    Male
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setGender('female')}
                    className={`border px-3 py-1.5 text-xs font-bold uppercase ${
                      gender === 'female'
                        ? 'border-[#7A5C29] bg-[#C99E4C] text-[#1E160F]'
                        : 'border-[#B8A582] bg-[#EDE3CE] text-[#4A3B28]'
                    }`}
                  >
                    Female
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Starting Race Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B28]">
              Starting Race
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {RACE_CATALOG.map((r) => {
                const active = r.id === race;
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => setRace(r.id)}
                    className={`border px-2 py-1.5 text-center font-display text-xs font-bold transition-colors ${
                      active
                        ? 'border-[#7A5C29] bg-[#2B1B12] text-[#F7D046]'
                        : 'border-[#B8A582] bg-[#EDE3CE] text-[#3B2E1E] hover:bg-[#DFD4BE]'
                    }`}
                  >
                    {r.name}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 border border-[#CBBBA0] bg-[#EFE5D1] p-2.5 text-xs">
              <div className="font-fell italic text-[#4A3B28]">
                &ldquo;{selectedRaceDef.epigraph}&rdquo;
              </div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {selectedRaceDef.traits.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 border border-[#B8A582] bg-[#F7F1E5] px-1.5 py-0.5 text-[10px] font-semibold text-[#3B2E1E]"
                  >
                    <Sparkles className="h-2.5 w-2.5 text-[#8B5E1A]" />
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Appearance Tint Swatches */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B28]">
                Cloak &amp; Cape Tint
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {CAPE_SWATCHES.map((sw) => (
                  <button
                    key={sw.value}
                    type="button"
                    title={sw.label}
                    onClick={() => setCapeColor(sw.value)}
                    style={{ backgroundColor: sw.value }}
                    className={`h-6 w-6 rounded-sm border-2 transition-transform ${
                      capeColor === sw.value
                        ? 'scale-110 border-[#F7D046] ring-2 ring-[#2B1B12]'
                        : 'border-[#241C18]/70'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B28]">
                Hair Tint
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {HAIR_SWATCHES.map((sw) => (
                  <button
                    key={sw.value}
                    type="button"
                    title={sw.label}
                    onClick={() => setHairColor(sw.value)}
                    style={{ backgroundColor: sw.value }}
                    className={`h-6 w-6 rounded-sm border-2 transition-transform ${
                      hairColor === sw.value
                        ? 'scale-110 border-[#F7D046] ring-2 ring-[#2B1B12]'
                        : 'border-[#241C18]/70'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#CBBBA0] pt-3">
            <button
              type="button"
              disabled={isBusy}
              onClick={onCancel}
              className="border border-[#B8AC92] bg-[#EAE2D3] px-4 py-2 font-display text-xs font-bold uppercase text-[#3B2E1E] hover:bg-[#DFD4BE] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="brass-bezel inline-flex items-center gap-2 bg-[#2B1B12] px-5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#3B261B] disabled:opacity-50"
            >
              <Feather className="h-3.5 w-3.5 text-[#C99E4C]" />
              <span>{isBusy ? 'Inscribing...' : 'Begin Journey'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
