import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import type { ServerChatMessage } from '../../core/types/server';

interface ServerChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ServerChatMessage[];
  currentUid: string | null;
  onSendMessage: (text: string) => Promise<void>;
}

function formatChatTime(timestamp: number): string {
  if (!timestamp) return '';
  const d = new Date(timestamp);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function ServerChatDrawer({
  isOpen,
  onClose,
  messages,
  currentUid,
  onSendMessage,
}: ServerChatDrawerProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [isOpen, messages.length]);

  useEffect(() => {
    if (isOpen) {
      const id = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(id);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || sending) return;
    setSending(true);
    try {
      await onSendMessage(cleaned);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    }
  };

  return (
    <aside
      aria-label="Realm Chat"
      className="parchment-surface brass-bezel pointer-events-auto fixed bottom-20 left-3 z-30 flex w-[calc(100vw-1.5rem)] max-w-sm flex-col shadow-2xl sm:bottom-24 sm:left-4"
    >
      <div className="flex items-center justify-between border-b border-[#B8AC92] bg-[#281911] px-3 py-1.5 text-[#F4EFE6]">
        <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#C99E4C]">
          <MessageSquare className="h-3.5 w-3.5" />
          <span>Realm Chat</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close Chat [ESC]"
          className="text-[#C8BFA8] hover:text-[#F4EFE6]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div
        ref={listRef}
        className="max-h-48 min-h-[120px] space-y-1.5 overflow-y-auto px-3 py-2 text-xs text-[#1E1B18]"
      >
        {messages.length === 0 ? (
          <p className="py-6 text-center font-fell italic text-[#6B5D4D]">
            No messages yet. Say hail to fellow travelers!
          </p>
        ) : (
          messages.map((msg) => {
            const isSelf = Boolean(currentUid && msg.uid === currentUid);
            return (
              <div key={msg.id} className="leading-snug break-words">
                <span className="mr-1.5 font-mono text-[10px] text-[#7A6A56]">
                  {formatChatTime(msg.timestamp)}
                </span>
                <span
                  className={`font-bold ${
                    isSelf ? 'text-[#8B2635]' : 'text-[#3A5A40]'
                  }`}
                >
                  [{msg.senderName}]:
                </span>{' '}
                <span>{msg.text}</span>
              </div>
            );
          })
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-1.5 border-t border-[#B8AC92] bg-[#EAE2D3] p-2"
      >
        <input
          ref={inputRef}
          type="text"
          maxLength={140}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Say something (max 140 chars)..."
          className="min-w-0 flex-1 border border-[#9E8B6B] bg-[#F7F1E5] px-2.5 py-1 text-xs text-[#1E1B18] focus:border-[#7A5C29] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          className="brass-bezel inline-flex items-center gap-1 bg-[#2B1B12] px-2.5 py-1 font-display text-[11px] font-bold uppercase text-[#F4EFE6] hover:bg-[#3B261B] disabled:opacity-50"
        >
          <Send className="h-3 w-3 text-[#C99E4C]" />
          <span>Send</span>
        </button>
      </form>
    </aside>
  );
}
