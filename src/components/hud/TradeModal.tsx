import { useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Coins,
  Gift,
  Lock,
  LockOpen,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { InventoryItem, SaveSlotData } from '../../core/types/saveSlot';
import type { TradeItemEntry, TradeSession } from '../../core/types/server';
import { ItemIconCanvas } from './PixelPreviews';

interface TradeModalProps {
  trade: TradeSession;
  currentUid: string;
  slot: SaveSlotData;
  onUpdateOffer: (items: TradeItemEntry[], gold: number) => Promise<void>;
  onToggleLock: (locked: boolean) => Promise<void>;
  onConfirm: () => Promise<void>;
  onCancel: () => Promise<void>;
}

function isTradableItem(
  item: InventoryItem,
  equippedIds: Set<string>
): boolean {
  if (equippedIds.has(item.id)) return false;
  if (item.heirloomFrom) return false;
  if (item.templateId.includes('quest')) return false;
  return item.quantity > 0;
}

export function TradeModal({
  trade,
  currentUid,
  slot,
  onUpdateOffer,
  onToggleLock,
  onConfirm,
  onCancel,
}: TradeModalProps) {
  const isSideA = trade.fromUid === currentUid;
  const sideLabel = isSideA ? 'A' : 'B';
  const myOffer = isSideA ? trade.offerA : trade.offerB;
  const partnerOffer = isSideA ? trade.offerB : trade.offerA;
  const partnerName = isSideA ? trade.toName : trade.fromName;
  const isGiftRecipient = trade.mode === 'gift' && !isSideA;

  const [goldInput, setGoldInput] = useState<string>(String(myOffer.gold || 0));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const equippedIds = new Set(
    Object.values(slot.inventory.equipped).filter((id): id is string =>
      Boolean(id)
    )
  );
  const tradableItems = slot.inventory.items.filter((it) =>
    isTradableItem(it, equippedIds)
  );

  const offeredQtyByItemId = new Map<string, number>();
  for (const entry of myOffer.items) {
    offeredQtyByItemId.set(
      entry.itemId,
      (offeredQtyByItemId.get(entry.itemId) ?? 0) + entry.quantity
    );
  }

  const handleAddItem = async (item: InventoryItem) => {
    if (isGiftRecipient || myOffer.items.length >= 6 || busy) return;
    const alreadyOffered = offeredQtyByItemId.get(item.id) ?? 0;
    if (alreadyOffered >= item.quantity) return;

    setBusy(true);
    try {
      const existingIdx = myOffer.items.findIndex((e) => e.itemId === item.id);
      let nextItems: TradeItemEntry[];
      if (existingIdx !== -1) {
        nextItems = myOffer.items.map((e, i) =>
          i === existingIdx ? { ...e, quantity: e.quantity + 1 } : e
        );
      } else {
        const entry: TradeItemEntry = {
          itemId: item.id,
          templateId: item.templateId,
          name: item.name,
          quantity: 1,
          weight: item.weight,
          category: item.category,
          equipSlot: item.equipSlot,
          enchantment: item.enchantment ?? null,
          description: item.description,
        };
        nextItems = [...myOffer.items, entry];
      }
      await onUpdateOffer(nextItems, myOffer.gold);
      setPickerOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveItem = async (index: number) => {
    if (isGiftRecipient || busy) return;
    setBusy(true);
    try {
      const nextItems = myOffer.items.filter((_, i) => i !== index);
      await onUpdateOffer(nextItems, myOffer.gold);
    } finally {
      setBusy(false);
    }
  };

  const handleApplyGold = async () => {
    if (isGiftRecipient || busy) return;
    const parsed = Math.max(
      0,
      Math.min(Math.floor(slot.inventory.gold), Math.floor(Number(goldInput) || 0))
    );
    setGoldInput(String(parsed));
    if (parsed === myOffer.gold) return;
    setBusy(true);
    try {
      await onUpdateOffer(myOffer.items, parsed);
    } finally {
      setBusy(false);
    }
  };

  const bothLocked = myOffer.locked && partnerOffer.locked;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Online Trade"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6"
    >
      <div className="parchment-panel brass-bezel flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden text-[#1E1B18] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#8D7D5E] bg-[#281911] px-4 py-3 text-[#F4EFE6]">
          <div className="flex items-center gap-2">
            {trade.mode === 'gift' ? (
              <Gift className="h-4 w-4 text-[#C99E4C]" />
            ) : (
              <ArrowLeftRight className="h-4 w-4 text-[#C99E4C]" />
            )}
            <h2 className="font-display text-base font-bold uppercase tracking-wider">
              {trade.mode === 'gift' ? 'Send Gift' : 'Player Trade'} &mdash;{' '}
              {partnerName}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void onCancel()}
            title="Cancel Trade"
            className="keycap-iron p-1 text-[#F4EFE6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="parchment-scroll flex-1 overflow-y-auto p-4 sm:p-5">
          {trade.status === 'pending' ? (
            <div className="py-10 text-center">
              <p className="font-display text-base font-bold text-[#221912]">
                Waiting for {partnerName} to accept...
              </p>
              <p className="mt-1 font-fell text-sm italic text-[#5B4B36]">
                Invitation expires automatically in 30 seconds if unanswered.
              </p>
              <button
                type="button"
                onClick={() => void onCancel()}
                className="mt-5 border border-[#8B2635] bg-[#3D141C] px-4 py-2 font-display text-xs font-bold uppercase text-[#F4EFE6] hover:bg-[#571D28]"
              >
                Cancel Request
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* YOUR OFFER */}
                <div className="border-2 border-[#8D7D5E] bg-[#EFE5D1] p-3.5">
                  <div className="flex items-center justify-between border-b border-[#CBBBA0] pb-2">
                    <span className="font-display text-sm font-bold text-[#221912]">
                      Your Offer ({sideLabel})
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        myOffer.locked
                          ? 'bg-[#3A5A40] text-[#F4EFE6]'
                          : 'bg-[#D6C7AA] text-[#4A3B28]'
                      }`}
                    >
                      {myOffer.locked ? (
                        <>
                          <Lock className="h-3 w-3" /> Locked
                        </>
                      ) : (
                        <>
                          <LockOpen className="h-3 w-3" /> Unlocked
                        </>
                      )}
                    </span>
                  </div>

                  {isGiftRecipient ? (
                    <p className="py-8 text-center font-fell text-sm italic text-[#5B4B36]">
                      Receiving gift from {partnerName}. No items required from
                      you.
                    </p>
                  ) : (
                    <>
                      {/* Items (up to 6) */}
                      <div className="mt-3 space-y-1.5">
                        {myOffer.items.map((entry, idx) => (
                          <div
                            key={`${entry.itemId}-${idx}`}
                            className="flex items-center justify-between border border-[#B8A582] bg-[#F7F1E5] px-2.5 py-1.5 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <ItemIconCanvas
                                item={{
                                  id: entry.itemId,
                                  templateId: entry.templateId,
                                  name: entry.name,
                                  category: entry.category,
                                  quantity: entry.quantity,
                                  weight: entry.weight,
                                  equipSlot: entry.equipSlot,
                                  enchantment: entry.enchantment ?? undefined,
                                  description: entry.description,
                                }}
                                size={24}
                              />
                              <span className="truncate font-semibold">
                                {entry.name} x{entry.quantity}
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleRemoveItem(idx)}
                              className="p-1 text-[#8B2635] hover:bg-[#F3E4E6]"
                              title="Remove"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}

                        {myOffer.items.length < 6 && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setPickerOpen((v) => !v)}
                            className="flex w-full items-center justify-center gap-1.5 border border-dashed border-[#8D7D5E] bg-[#F7F1E5]/70 py-2 font-display text-xs font-bold uppercase text-[#5B4B36] hover:bg-[#F7F1E5]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>
                              Add Item ({myOffer.items.length}/6)
                            </span>
                          </button>
                        )}
                      </div>

                      {pickerOpen && (
                        <div className="mt-2 max-h-40 space-y-1 overflow-y-auto border border-[#8D7D5E] bg-[#F7F1E5] p-2">
                          {tradableItems.length === 0 ? (
                            <p className="py-2 text-center text-xs italic text-[#6B5D4D]">
                              No tradable items in pack.
                            </p>
                          ) : (
                            tradableItems.map((it) => {
                              const used = offeredQtyByItemId.get(it.id) ?? 0;
                              const avail = it.quantity - used;
                              if (avail <= 0) return null;
                              return (
                                <button
                                  key={it.id}
                                  type="button"
                                  onClick={() => void handleAddItem(it)}
                                  className="flex w-full items-center justify-between border border-transparent px-2 py-1 text-left text-xs hover:border-[#A67C37] hover:bg-[#EAE2D3]"
                                >
                                  <span className="flex items-center gap-2 truncate">
                                    <ItemIconCanvas item={it} size={20} />
                                    <span className="truncate font-semibold">
                                      {it.name}
                                    </span>
                                  </span>
                                  <span className="font-mono text-[10px] text-[#5B4B36]">
                                    x{avail}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}

                      {/* Gold Offer */}
                      <div className="mt-3 flex items-center gap-2 border-t border-[#CBBBA0] pt-2.5">
                        <Coins className="h-4 w-4 text-[#A67C37]" />
                        <input
                          type="number"
                          min={0}
                          max={Math.floor(slot.inventory.gold)}
                          value={goldInput}
                          onChange={(e) => setGoldInput(e.target.value)}
                          onBlur={() => void handleApplyGold()}
                          className="w-28 border border-[#8D7D5E] bg-[#F7F1E5] px-2 py-1 font-mono text-xs text-[#1E1B18]"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleApplyGold()}
                          className="border border-[#7A5C29] bg-[#C99E4C] px-2.5 py-1 text-[11px] font-bold text-[#1E160F] hover:bg-[#D6AC5B]"
                        >
                          Set Gold
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* PARTNER OFFER */}
                <div className="border-2 border-[#8D7D5E] bg-[#EFE5D1] p-3.5">
                  <div className="flex items-center justify-between border-b border-[#CBBBA0] pb-2">
                    <span className="font-display text-sm font-bold text-[#221912]">
                      {partnerName}&apos;s Offer
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        partnerOffer.locked
                          ? 'bg-[#3A5A40] text-[#F4EFE6]'
                          : 'bg-[#D6C7AA] text-[#4A3B28]'
                      }`}
                    >
                      {partnerOffer.locked ? (
                        <>
                          <Lock className="h-3 w-3" /> Locked
                        </>
                      ) : (
                        <>
                          <LockOpen className="h-3 w-3" /> Unlocked
                        </>
                      )}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    {partnerOffer.items.length === 0 ? (
                      <p className="py-4 text-center font-fell text-xs italic text-[#6B5D4D]">
                        No items offered yet.
                      </p>
                    ) : (
                      partnerOffer.items.map((entry, idx) => (
                        <div
                          key={`${entry.itemId}-${idx}`}
                          className="flex items-center gap-2 border border-[#B8A582] bg-[#F7F1E5] px-2.5 py-1.5 text-xs"
                        >
                          <ItemIconCanvas
                            item={{
                              id: entry.itemId,
                              templateId: entry.templateId,
                              name: entry.name,
                              category: entry.category,
                              quantity: entry.quantity,
                              weight: entry.weight,
                              equipSlot: entry.equipSlot,
                              enchantment: entry.enchantment ?? undefined,
                              description: entry.description,
                            }}
                            size={24}
                          />
                          <span className="truncate font-semibold">
                            {entry.name} x{entry.quantity}
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-2 border-t border-[#CBBBA0] pt-2.5 font-mono text-xs font-bold text-[#6D4D18]">
                    <Coins className="h-4 w-4 text-[#A67C37]" />
                    <span>{partnerOffer.gold.toLocaleString()}g</span>
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#B8AC92] pt-3">
                <div className="text-xs text-[#5B4B36]">
                  {myOffer.confirmed
                    ? `Confirmed! Waiting for ${partnerName} to confirm...`
                    : bothLocked
                      ? 'Both offers locked. Click Confirm Trade to complete.'
                      : 'Lock both offers to enable Confirm Trade.'}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy || isGiftRecipient || myOffer.confirmed}
                    onClick={() => void onToggleLock(!myOffer.locked)}
                    className={`inline-flex items-center gap-1.5 border px-3.5 py-2 font-display text-xs font-bold uppercase ${
                      myOffer.locked
                        ? 'border-[#7A5C29] bg-[#C99E4C] text-[#1E160F]'
                        : 'border-[#8D7D5E] bg-[#EAE2D3] text-[#1E1B18]'
                    } disabled:opacity-50`}
                  >
                    {myOffer.locked ? (
                      <>
                        <LockOpen className="h-3.5 w-3.5" />
                        <span>Unlock Offer</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        <span>Lock Offer</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!bothLocked || myOffer.confirmed || busy}
                    onClick={() => void onConfirm()}
                    className="brass-bezel inline-flex items-center gap-1.5 bg-[#3A5A40] px-4 py-2 font-display text-xs font-bold uppercase text-[#F4EFE6] hover:bg-[#497050] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>
                      {myOffer.confirmed
                        ? 'Confirmed'
                        : trade.mode === 'gift'
                          ? 'Confirm Gift'
                          : 'Confirm Trade'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
