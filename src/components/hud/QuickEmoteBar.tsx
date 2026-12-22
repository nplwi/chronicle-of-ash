import { Smile } from 'lucide-react';
import type { EmoteId } from '../../core/types/server';

export const QUICK_EMOTES: Array<{
  id: EmoteId;
  icon: string;
  label: string;
}> = [
  { id: 'wave', icon: '👋', label: 'Halo' },
  { id: 'attack', icon: '⚔️', label: 'Serang' },
  { id: 'follow', icon: '🚩', label: 'Ikut Aku' },
  { id: 'warning', icon: '⚠️', label: 'Hati-hati' },
  { id: 'gg', icon: '👑', label: 'GG' },
];

interface QuickEmoteBarProps {
  isOpen: boolean;
  onToggle: () => void;
  onSelectEmote: (id: EmoteId) => void;
  cooldownActive?: boolean;
  compact?: boolean;
}

export function QuickEmoteBar({
  isOpen,
  onToggle,
  onSelectEmote,
  cooldownActive = false,
  compact = false,
}: QuickEmoteBarProps) {
  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={onToggle}
        title="Quick Emotes [T / G]"
        className={`keycap-iron relative inline-flex items-center gap-1 font-display font-semibold ${
          compact ? 'px-2 py-1 text-[10px]' : 'px-2 py-1 text-[10px]'
        } ${isOpen ? 'border-[#C99E4C] text-[#C99E4C]' : 'text-[#EAE2D3]'}`}
      >
        <Smile className="h-3 w-3 text-[#C99E4C]" />
        <span>Emote</span>
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Quick Emotes"
          className="parchment-surface brass-bezel absolute top-full right-0 z-40 mt-1.5 flex items-center gap-1 px-1.5 py-1 shadow-2xl"
        >
          {QUICK_EMOTES.map((em) => (
            <button
              key={em.id}
              type="button"
              disabled={cooldownActive}
              onClick={() => onSelectEmote(em.id)}
              title={`${em.label} (${em.id})`}
              className="flex flex-col items-center rounded-sm border border-transparent px-1.5 py-1 text-[#1E1B18] transition-colors hover:border-[#A67C37] hover:bg-[#DFD4BE] disabled:opacity-45"
            >
              <span className="text-sm leading-none">{em.icon}</span>
              <span className="mt-0.5 font-mono text-[8px] font-bold whitespace-nowrap text-[#4A3B28]">
                {em.label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
