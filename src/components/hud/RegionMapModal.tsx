import { Compass, Map as MapIcon, X } from 'lucide-react';
import { WORLD_ZONES } from '../../core/world/zones';

interface RegionMapModalProps {
  isOpen: boolean;
  currentZoneId: string;
  onClose: () => void;
}

const TILE_MINI_COLOR: Record<string, string> = {
  grass: '#7B946B',
  dirt: '#B59E7E',
  wilds_path: '#967E5E',
  fence: '#8A6548',
  wall: '#4F4944',
  tavern_roof: '#8B2635',
  tavern_wall: '#D6CBB8',
  tavern_door: '#A67C37',
  warehouse_roof: '#635243',
  warehouse_wall: '#B9AE9A',
  kiln: '#D96B27',
  stall: '#8B2635',
};

const SETTLEMENT_NODES = [
  { id: 'ironhold', name: 'Ironhold', desc: 'Dwarven Fortress (North)' },
  { id: 'ashford_outskirts', name: 'Ashford', desc: 'Human Border Town (Center)' },
  { id: 'sylvanreach', name: 'Sylvanreach', desc: 'Elven Canopy (East)' },
  { id: 'shadowport', name: 'Shadowport', desc: 'Black-Market Harbor (South)' },
];

const WILDERNESS_CHAIN = [
  { id: 'ashford_sewers', name: 'Ashford Sewers', lvl: 'Lv. 1–5' },
  { id: 'whispering_woods', name: 'Whispering Woods', lvl: 'Lv. 5–15' },
  { id: 'scorched_crags', name: 'Scorched Crags', lvl: 'Lv. 15–30' },
  { id: 'abyssal_rift', name: 'Abyssal Rift', lvl: 'Lv. 30+' },
];

export function RegionMapModal({
  isOpen,
  currentZoneId,
  onClose,
}: RegionMapModalProps) {
  if (!isOpen) return null;

  const zone = WORLD_ZONES[currentZoneId] ?? WORLD_ZONES.ashford_outskirts;
  const cellSize = Math.max(6, Math.floor(300 / Math.max(zone.cols, zone.rows)));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B18]/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto border border-[#C8BFA8] bg-[#F4EFE6] shadow-[0_12px_36px_rgba(30,27,24,0.32)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#C8BFA8] bg-[#EAE2D3] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <MapIcon className="h-4 w-4 text-[#8B2635]" />
            <div>
              <h2 className="font-display text-base font-bold uppercase tracking-wider text-[#1E1B18]">
                Parchment Region Map
              </h2>
              <p className="text-xs text-[#5C5346]">
                Current Zone: {zone.name} ({zone.levelRange})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#C8BFA8] bg-[#F4EFE6] p-1 text-[#1E1B18] hover:bg-[#E2D8C5]"
            aria-label="Close Map"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2">
          {/* Left: Current Zone Minimap */}
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#5C5346]">
              <Compass className="h-3.5 w-3.5 text-[#A67C37]" />
              <span>Local Survey: {zone.name}</span>
            </h3>
            <div className="inline-block border-2 border-[#C8BFA8] bg-[#EAE2D3] p-2">
              <div
                className="relative"
                style={{
                  width: zone.cols * cellSize,
                  height: zone.rows * cellSize,
                }}
              >
                {zone.grid.map((row, ty) =>
                  row.map((tile, tx) => (
                    <div
                      key={`${tx}-${ty}`}
                      style={{
                        position: 'absolute',
                        left: tx * cellSize,
                        top: ty * cellSize,
                        width: cellSize,
                        height: cellSize,
                        backgroundColor: TILE_MINI_COLOR[tile] ?? '#7B946B',
                      }}
                    />
                  ))
                )}

                {zone.entities.map((ent) => (
                  <div
                    key={ent.id}
                    title={ent.name}
                    style={{
                      position: 'absolute',
                      left: ent.tx * cellSize - 3,
                      top: ent.ty * cellSize - 3,
                      width: 6,
                      height: 6,
                    }}
                    className="rounded-full border border-[#1E1B18] bg-[#F2A649]"
                  />
                ))}

                {zone.portals.map((pt) => (
                  <div
                    key={pt.id}
                    title={pt.label}
                    style={{
                      position: 'absolute',
                      left: pt.tx * cellSize - 4,
                      top: pt.ty * cellSize - 4,
                      width: 8,
                      height: 8,
                    }}
                    className="border border-[#F4EFE6] bg-[#8B2635]"
                  />
                ))}
              </div>
            </div>

            <div className="mt-2.5 max-h-32 space-y-1 overflow-y-auto border border-[#C8BFA8] bg-[#EAE2D3]/60 p-2 text-[11px] text-[#5C5346]">
              <div className="font-semibold text-[#1E1B18]">
                Points of Interest:
              </div>
              {zone.entities.map((e) => (
                <div key={e.id} className="truncate">
                  &bull; <strong className="text-[#1E1B18]">{e.name}</strong> —{' '}
                  {e.subtitle}
                </div>
              ))}
              {zone.portals.map((p) => (
                <div key={p.id} className="truncate text-[#8B2635]">
                  &rarr; Portal: {p.label}
                </div>
              ))}
            </div>
          </div>

          {/* Right: World Settlements & Wilderness Connections */}
          <div className="space-y-4">
            <div>
              <h3 className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-[#5C5346]">
                4 Connected Settlements (Overland Gate)
              </h3>
              <div className="space-y-1.5">
                {SETTLEMENT_NODES.map((node) => {
                  const active = currentZoneId === node.id;
                  return (
                    <div
                      key={node.id}
                      className={`border px-3 py-2 text-xs ${
                        active
                          ? 'border-[#8B2635] bg-[#8B2635]/10 font-semibold text-[#8B2635]'
                          : 'border-[#C8BFA8] bg-[#EAE2D3]/60 text-[#1E1B18]'
                      }`}
                    >
                      <div className="flex justify-between">
                        <span className="font-display">{node.name}</span>
                        <span className="font-mono text-[10px]">
                          {active ? 'YOU ARE HERE' : node.desc}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[#C8BFA8] pt-3">
              <h3 className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-[#5C5346]">
                Wilderness Hunting Progression
              </h3>
              <div className="space-y-1.5">
                {WILDERNESS_CHAIN.map((w, idx) => {
                  const active = currentZoneId === w.id;
                  return (
                    <div
                      key={w.id}
                      className={`flex items-center justify-between border px-3 py-1.5 text-xs ${
                        active
                          ? 'border-[#8B2635] bg-[#8B2635]/10 font-semibold text-[#8B2635]'
                          : 'border-[#C8BFA8] bg-[#EAE2D3]/45 text-[#1E1B18]'
                      }`}
                    >
                      <span>
                        {idx + 1}. {w.name}
                      </span>
                      <span className="font-mono text-[11px]">{w.lvl}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
