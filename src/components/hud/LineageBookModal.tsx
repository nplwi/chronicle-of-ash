import { useEffect, useMemo, useState } from 'react';
import { GitBranch, Heart, Shield, Sparkles, Trash2, X } from 'lucide-react';
import { ITEM_TEMPLATES } from '../../core/data/items';
import { RACE_BY_ID } from '../../core/data/races';
import type {
  CompendiumData,
  RaceId,
  SaveSlotData,
  SlotId,
} from '../../core/types/saveSlot';
import { useSlotManager } from '../../store/useSlotManager';
import { ItemIconCanvas, PlayerPortraitCanvas } from './PixelPreviews';

interface LineageNode {
  id: string;
  hofId?: string;
  slotId?: SlotId;
  parentId: string | null;
  unrecordedAncestor?: boolean;
  dynastyName: string | null;
  name: string;
  generation: number;
  originRace: RaceId;
  lastRace: RaceId;
  activeTitle: string | null;
  level: number;
  status: 'active' | 'retired' | 'fallen';
  spouseName: string | null;
  capeColor?: string;
  hairColor?: string;
  inheritedHeirloom?: {
    templateId: string;
    name: string;
    generation: number;
    ancestorName: string;
  } | null;
  claimedByChildren: string[];
}

const ROMAN_GEN = (g: number) => {
  const romans = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  return romans[g] ?? String(g);
};

function buildLineageNodes(
  slots: Record<SlotId, SaveSlotData | null>,
  compendium: CompendiumData
): LineageNode[] {
  const nodes: LineageNode[] = [];
  const claims = compendium.heirloomClaims ?? {};

  const getChildClaimsForAncestor = (hofId?: string, charId?: string) => {
    const out: string[] = [];
    for (const [k, c] of Object.entries(claims)) {
      const ancPart = k.split('::')[0];
      if ((hofId && ancPart === hofId) || (charId && ancPart === charId)) {
        out.push(c.claimedByName);
      }
    }
    return Array.from(new Set(out));
  };

  for (const hof of compendium.hallOfFame ?? []) {
    const id = hof.characterId ?? hof.id;
    nodes.push({
      id,
      hofId: hof.id,
      parentId: hof.parentId ?? null,
      unrecordedAncestor: hof.unrecordedAncestor,
      dynastyName: hof.dynastyName ?? null,
      name: hof.name,
      generation: hof.generation ?? 1,
      originRace: hof.originRace ?? hof.race,
      lastRace: hof.lastRace ?? hof.race,
      activeTitle: hof.activeTitle,
      level: hof.level,
      status: hof.status,
      spouseName: hof.spouseName ?? null,
      capeColor: hof.appearanceTint?.capeColor,
      hairColor: hof.appearanceTint?.hairColor,
      inheritedHeirloom: null,
      claimedByChildren: getChildClaimsForAncestor(hof.id, hof.characterId),
    });
  }

  for (const sid of [1, 2, 3] as SlotId[]) {
    const s = slots[sid];
    if (!s || s.isFallen || s.isRetired) continue;
    const heirloomItem = s.inventory.items.find((i) => Boolean(i.heirloomFrom));
    const id = s.character.characterId ?? `active-slot-${sid}`;
    nodes.push({
      id,
      slotId: sid,
      parentId: s.character.parentId ?? null,
      unrecordedAncestor: s.character.unrecordedAncestor,
      dynastyName: s.character.dynastyName ?? null,
      name: s.character.name,
      generation: s.character.generation ?? 1,
      originRace: s.character.originRace ?? s.character.race,
      lastRace: s.character.race,
      activeTitle: s.character.activeTitle,
      level: s.character.level,
      status: 'active',
      spouseName: s.character.spouseName ?? null,
      capeColor: s.character.capeColor,
      hairColor: s.character.hairColor,
      inheritedHeirloom: heirloomItem?.heirloomFrom
        ? {
            templateId: heirloomItem.templateId,
            name: heirloomItem.name,
            generation: heirloomItem.heirloomFrom.generation,
            ancestorName: heirloomItem.heirloomFrom.ancestorName,
          }
        : null,
      claimedByChildren: getChildClaimsForAncestor(undefined, s.character.characterId),
    });
  }

  return nodes;
}

interface DynastyGroup {
  key: string;
  label: string;
  nodes: LineageNode[];
}

function groupDynasties(nodes: LineageNode[]): DynastyGroup[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const findRoot = (node: LineageNode): LineageNode => {
    let cur = node;
    const seen = new Set<string>();
    while (cur.parentId && byId.has(cur.parentId) && !seen.has(cur.id)) {
      seen.add(cur.id);
      cur = byId.get(cur.parentId)!;
    }
    return cur;
  };

  const groups = new Map<string, DynastyGroup>();
  for (const n of nodes) {
    const root = findRoot(n);
    const dynastyLabel =
      n.dynastyName || root.dynastyName || `House of ${root.name}`;
    const key = root.dynastyName
      ? `dyn-${root.dynastyName.toLowerCase()}`
      : `root-${root.id}`;
    const existing = groups.get(key);
    if (existing) {
      existing.nodes.push(n);
    } else {
      groups.set(key, { key, label: dynastyLabel, nodes: [n] });
    }
  }
  return Array.from(groups.values());
}

function MemberCard({
  node,
  isFocused,
  onRequestDelete,
}: {
  node: LineageNode;
  isFocused?: boolean;
  onRequestDelete?: (node: LineageNode) => void;
}) {
  const originName = RACE_BY_ID[node.originRace]?.name ?? node.originRace;
  const lastName = RACE_BY_ID[node.lastRace]?.name ?? node.lastRace;
  const morphed = node.originRace !== node.lastRace;
  const heirloomTpl = node.inheritedHeirloom
    ? ITEM_TEMPLATES[node.inheritedHeirloom.templateId]
    : undefined;

  const statusBadge =
    node.status === 'active'
      ? 'border-[#3A5A40] bg-[#3A5A40] text-[#F4EFE6]'
      : node.status === 'retired'
        ? 'border-[#A67C37] bg-[#A67C37] text-[#1E1B18]'
        : 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]';

  return (
    <div
      className={`w-[240px] shrink-0 border-2 p-2.5 text-xs shadow-md ${
        isFocused
          ? 'border-[#8B2635] bg-[#FBF6EC] ring-2 ring-[#C99E4C]'
          : 'border-[#7A5C29] bg-[#F4EFE6]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <div className="recessed-socket flex h-12 w-12 shrink-0 items-center justify-center border border-[#7A5C29] bg-[#211812]">
          <PlayerPortraitCanvas
            race={node.lastRace}
            equippedTool={null}
            bodyArmorTier="none"
            hasShield={false}
            weaponEnchantment={null}
            capeColor={node.capeColor}
            hairColor={node.hairColor}
            size={48}
            scale={1.45}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="truncate font-display text-sm font-bold text-[#1E1B18]">
              {node.name}
            </span>
            <span
              className={`shrink-0 border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${statusBadge}`}
            >
              {node.status}
            </span>
            {onRequestDelete && (
              <button
                type="button"
                onClick={() => onRequestDelete(node)}
                title={`Remove ${node.name} from Lineage Book`}
                aria-label={`Remove ${node.name}`}
                className="shrink-0 p-0.5 text-[#5C5346]/70 transition-colors hover:text-[#8B2635]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1 font-mono text-[10px] text-[#5C5346]">
            <span className="font-bold text-[#7A5C29]">
              Gen. {ROMAN_GEN(node.generation)}
            </span>
            <span>&middot;</span>
            <span>Lv.{node.level}</span>
            {node.unrecordedAncestor && (
              <>
                <span>&middot;</span>
                <span className="italic text-[#5C5346]">Unrecorded Ancestor</span>
              </>
            )}
          </div>
          {node.activeTitle && (
            <div className="mt-0.5 truncate font-display text-[10px] font-semibold text-[#8B2635]">
              &ldquo;{node.activeTitle}&rdquo;
            </div>
          )}
        </div>
      </div>

      {/* Jejak Darah */}
      <div className="mt-2 border-t border-[#C8BFA8] pt-1.5 text-[10px]">
        <div className="flex items-center gap-1 text-[#4A4136]">
          <Sparkles className="h-3 w-3 shrink-0 text-[#A67C37]" />
          <span>
            Bloodline: <strong>{originName}</strong>
            {morphed && (
              <>
                {' '}
                &rarr; <strong className="text-[#8B2635]">{lastName}</strong>
              </>
            )}
          </span>
        </div>
        {node.spouseName && (
          <div className="mt-0.5 flex items-center gap-1 text-[#8B2635]">
            <Heart className="h-3 w-3 shrink-0" />
            <span>With {node.spouseName}</span>
          </div>
        )}
        {node.inheritedHeirloom && (
          <div className="mt-1 flex items-center gap-1.5 border border-[#A67C37]/70 bg-[#EAE2D3] px-1.5 py-1 text-[10px] text-[#1E1B18]">
            {heirloomTpl && (
              <ItemIconCanvas
                item={{
                  ...heirloomTpl,
                  id: `tree-hl-${node.id}`,
                  quantity: 1,
                }}
                size={18}
              />
            )}
            <span className="truncate font-semibold">
              Heirloom: {node.inheritedHeirloom.name}
            </span>
          </div>
        )}
        {node.claimedByChildren.length > 0 && (
          <div className="mt-1 flex items-center gap-1 font-mono text-[9px] text-[#7A5C29]">
            <Shield className="h-3 w-3 shrink-0" />
            <span>
              Heirloom claimed by: {node.claimedByChildren.join(', ')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function LineageTreeView({
  slots,
  compendium,
  focusCharacterId,
}: {
  slots: Record<SlotId, SaveSlotData | null>;
  compendium: CompendiumData;
  focusCharacterId?: string;
}) {
  const { deleteLineageMember } = useSlotManager();
  const [pendingDelete, setPendingDelete] = useState<LineageNode | null>(null);
  const [deleteToast, setDeleteToast] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!deleteToast) return;
    const t = window.setTimeout(() => setDeleteToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [deleteToast]);

  const nodes = useMemo(
    () => buildLineageNodes(slots, compendium),
    [slots, compendium]
  );
  const dynasties = useMemo(() => groupDynasties(nodes), [nodes]);
  const defaultKey = useMemo(() => {
    if (focusCharacterId) {
      const found = dynasties.find((d) =>
        d.nodes.some((n) => n.id === focusCharacterId)
      );
      if (found) return found.key;
    }
    return dynasties[0]?.key ?? '';
  }, [dynasties, focusCharacterId]);

  const [selectedDynastyKey, setSelectedDynastyKey] = useState<string>(defaultKey);
  const activeDynasty =
    dynasties.find((d) => d.key === selectedDynastyKey) ?? dynasties[0];

  if (nodes.length === 0 || !activeDynasty) {
    return (
      <div className="border border-dashed border-[#B8AC92] bg-[#EAE2D3]/60 p-6 text-center text-xs italic text-[#5C5346]">
        No lineage records yet. Begin an adventure or retire a Lv. 15+ hero to establish your first Dynasty.
      </div>
    );
  }

  const maxGen = Math.max(...activeDynasty.nodes.map((n) => n.generation), 1);
  const generations: number[] = [];
  for (let g = 1; g <= maxGen; g++) generations.push(g);

  return (
    <div className="space-y-4">
      {dynasties.length > 1 && (
        <div className="flex flex-wrap gap-1.5 border-b border-[#C8BFA8] pb-3">
          {dynasties.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => setSelectedDynastyKey(d.key)}
              className={`border px-3 py-1 font-display text-xs font-bold transition-colors ${
                d.key === activeDynasty.key
                  ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                  : 'border-[#B8AC92] bg-[#EAE2D3] text-[#1E1B18] hover:bg-[#DFD4BE]'
              }`}
            >
              {d.label} ({d.nodes.length})
            </button>
          ))}
        </div>
      )}

      <div className="space-y-1 overflow-x-auto pb-2">
        {generations.map((gen, gIdx) => {
          const genNodes = activeDynasty.nodes.filter(
            (n) => n.generation === gen
          );
          if (genNodes.length === 0) return null;
          return (
            <div key={gen} className="flex flex-col items-center">
              {gIdx > 0 && (
                <div className="flex flex-col items-center py-1">
                  <div className="h-5 w-0.5 bg-[#7A5C29]" />
                  {genNodes.length > 1 && (
                    <div className="h-0.5 w-3/4 min-w-[200px] bg-[#7A5C29]" />
                  )}
                </div>
              )}
              <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#7A5C29]">
                Generation {ROMAN_GEN(gen)}
              </div>
              <div className="flex flex-wrap justify-center gap-4">
                {genNodes.map((node) => (
                  <MemberCard
                    key={node.id}
                    node={node}
                    isFocused={Boolean(
                      focusCharacterId && node.id === focusCharacterId
                    )}
                    onRequestDelete={(n) => setPendingDelete(n)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {deleteToast && (
        <div className="border border-[#A67C37] bg-[#1E1915] px-4 py-2 text-center font-mono text-xs text-[#F7D046] shadow-md">
          {deleteToast}
        </div>
      )}

      {pendingDelete && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#140F0C]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Lineage Removal"
        >
          <div className="parchment-surface brass-bezel w-full max-w-md space-y-3 p-5 text-xs shadow-2xl">
            <h3 className="font-display text-base font-bold text-[#8B2635]">
              Remove {pendingDelete.name} from Lineage Book?
            </h3>
            {pendingDelete.status === 'active' ? (
              <p className="leading-relaxed text-[#1E1B18]">
                <strong className="text-[#8B2635]">Warning:</strong>{' '}
                {pendingDelete.name} is currently <strong>Active</strong> in Ledger{' '}
                {pendingDelete.slotId}. Removing them will also{' '}
                <strong>permanently delete their Save Slot</strong>, release any
                claimed heirlooms, and unlink any descendants.
              </p>
            ) : (
              <p className="leading-relaxed text-[#1E1B18]">
                This permanently removes <strong>{pendingDelete.name}</strong> (
                {pendingDelete.status}) from the Vault of Legends &amp; Lineage Book,
                releases any heirloom claims, and cleanly unlinks any descendants.
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setPendingDelete(null)}
                className="border border-[#B8AC92] bg-[#EAE2D3] px-3 py-1.5 font-semibold text-[#1E1B18] hover:bg-[#DFD4BE]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={async () => {
                  const target = pendingDelete;
                  setIsDeleting(true);
                  await deleteLineageMember({
                    nodeId: target.id,
                    hofId: target.hofId,
                    slotId: target.slotId,
                    status: target.status,
                  });
                  setIsDeleting(false);
                  setPendingDelete(null);
                  setDeleteToast(
                    `${target.name} has been removed from the Lineage Book.`
                  );
                }}
                className="border border-[#54121B] bg-[#8B2635] px-3 py-1.5 font-semibold text-[#F4EFE6] hover:bg-[#721E2A] disabled:opacity-50"
              >
                {isDeleting ? 'Removing...' : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface LineageBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  slots: Record<SlotId, SaveSlotData | null>;
  compendium: CompendiumData;
}

export function LineageBookModal({
  isOpen,
  onClose,
  slots,
  compendium,
}: LineageBookModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140F0C]/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Dynasty Lineage Book"
    >
      <div className="parchment-surface brass-bezel ink-fade-in flex max-h-[88dvh] w-full max-w-[95vw] flex-col overflow-hidden sm:max-w-4xl">
        <div className="leather-binding flex items-center justify-between border-b border-[#7A5C29] px-6 py-4 text-[#F4EFE6]">
          <div className="flex items-center gap-3">
            <GitBranch className="h-5 w-5 text-[#C99E4C]" />
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide">
                Lineage Book &amp; Family Tree
              </h2>
              <p className="font-fell text-xs italic text-[#C8BFA8]">
                Ancestral bloodlines, metamorphosis trails, soulmate spouses, and inherited heirlooms.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#C8BFA8] bg-[#F4EFE6] p-1.5 text-[#1E1B18] hover:bg-[#E2D8C5]"
            aria-label="Close Lineage Book"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="parchment-scroll flex-1 overflow-y-auto p-6">
          <LineageTreeView slots={slots} compendium={compendium} />
        </div>
      </div>
    </div>
  );
}
