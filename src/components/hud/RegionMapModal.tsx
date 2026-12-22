import { Compass, Crown, Map as MapIcon, Skull, X } from 'lucide-react';
import {
  hasHomelandBlessing,
  KINGDOM_SOVEREIGNTY,
} from '../../core/data/races';
import type { BountyContract, RaceId } from '../../core/types/saveSlot';
import { WORLD_ZONES } from '../../core/world/zones';

interface RegionMapModalProps {
  isOpen: boolean;
  currentZoneId: string;
  playerRace?: RaceId;
  bounties?: BountyContract[];
  onClose: () => void;
}

const TILE_MINI_COLOR: Record<string, string> = {
  grass: '#6F995B',
  dirt: '#C49A5B',
  wilds_path: '#A3988C',
  fence: '#754C2E',
  wall: '#4F4944',
  tavern_roof: '#8B2635',
  tavern_wall: '#E2D4BC',
  tavern_door: '#D49B4B',
  warehouse_roof: '#3F6E58',
  warehouse_wall: '#C5B8A5',
  kiln: '#D96B27',
  stall: '#B53344',
  water: '#3E7A9E',
};

interface MapNode {
  id: string;
  name: string;
  sub: string;
  x: number;
  y: number;
  kind: 'settlement' | 'wilds' | 'dungeon' | 'jail';
}

const CARTOGRAPHY_NODES: MapNode[] = [
  { id: 'ironhold', name: 'Ironhold', sub: 'Dwarf · Golem', x: 140, y: 46, kind: 'settlement' },
  { id: 'ashford_outskirts', name: 'Ashford', sub: 'Human Kingdom', x: 140, y: 155, kind: 'settlement' },
  { id: 'town_jail', name: 'Town Jail', sub: 'Sub-Keep', x: 56, y: 120, kind: 'jail' },
  { id: 'sylvanreach', name: 'Sylvanreach', sub: 'Elven Court', x: 225, y: 66, kind: 'settlement' },
  { id: 'nocturnia', name: 'Nocturnia', sub: 'Vampire · Undead', x: 270, y: 46, kind: 'settlement' },
  { id: 'shadowport', name: 'Shadowport', sub: 'Free Harbor', x: 140, y: 268, kind: 'settlement' },
  { id: 'ashford_sewers', name: 'Ashford Sewers', sub: 'Lv. 1–5', x: 205, y: 198, kind: 'wilds' },
  { id: 'whispering_woods', name: 'Whispering Woods', sub: 'Lv. 5–15', x: 275, y: 145, kind: 'wilds' },
  { id: 'forgotten_crypt', name: 'Forgotten Crypt', sub: '5-Floor Dungeon', x: 325, y: 92, kind: 'dungeon' },
  { id: 'scorched_crags', name: 'Scorched Crags', sub: 'Lv. 15–30', x: 375, y: 162, kind: 'wilds' },
  { id: 'grog_krag', name: 'Grog-Krag', sub: 'Ogre · Goblin', x: 365, y: 245, kind: 'settlement' },
  { id: 'abyssal_sanctum', name: 'Abyssal Sanctum', sub: '5-Floor Dungeon', x: 400, y: 95, kind: 'dungeon' },
  { id: 'endless_spire', name: 'Endless Spire', sub: 'Infinite Tower', x: 448, y: 148, kind: 'dungeon' },
  { id: 'abyssal_rift', name: 'Abyssal Rift', sub: 'Lv. 30+', x: 418, y: 198, kind: 'wilds' },
  { id: 'ignis_abyss', name: 'Ignis Citadel', sub: 'Archdemon · Minotaur', x: 412, y: 272, kind: 'settlement' },
];

const CARTOGRAPHY_ROADS: [string, string][] = [
  ['ironhold', 'ashford_outskirts'],
  ['ashford_outskirts', 'sylvanreach'],
  ['ashford_outskirts', 'shadowport'],
  ['ashford_outskirts', 'town_jail'],
  ['ashford_outskirts', 'ashford_sewers'],
  ['ashford_outskirts', 'whispering_woods'],
  ['ashford_sewers', 'whispering_woods'],
  ['whispering_woods', 'nocturnia'],
  ['whispering_woods', 'forgotten_crypt'],
  ['whispering_woods', 'scorched_crags'],
  ['scorched_crags', 'grog_krag'],
  ['scorched_crags', 'abyssal_sanctum'],
  ['scorched_crags', 'abyssal_rift'],
  ['abyssal_rift', 'endless_spire'],
  ['abyssal_rift', 'ignis_abyss'],
  ['grog_krag', 'shadowport'],
];

export function RegionMapModal({
  isOpen,
  currentZoneId,
  playerRace,
  bounties = [],
  onClose,
}: RegionMapModalProps) {
  if (!isOpen) return null;

  const normalizedZoneId = currentZoneId.startsWith('dungeon_forgotten_crypt')
    ? 'forgotten_crypt'
    : currentZoneId.startsWith('dungeon_abyssal_sanctum')
      ? 'abyssal_sanctum'
      : currentZoneId;

  const zone = WORLD_ZONES[currentZoneId] ?? WORLD_ZONES.ashford_outskirts;
  const cellSize = Math.max(6, Math.floor(260 / Math.max(zone.cols, zone.rows)));
  const activeBountyZones = new Set(
    bounties.filter((b) => b.status === 'active').map((b) => b.zoneId)
  );
  const nodeMap = new Map(CARTOGRAPHY_NODES.map((n) => [n.id, n]));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140F0C]/75 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="parchment-surface brass-bezel ink-fade-in parchment-scroll max-h-[90vh] w-full max-w-4xl overflow-y-auto">
        {/* Header */}
        <div className="leather-binding flex items-center justify-between border-b border-[#7A5C29] px-5 py-3.5 text-[#F4EFE6]">
          <div className="flex items-center gap-2.5">
            <MapIcon className="h-4 w-4 text-[#C99E4C]" />
            <div>
              <h2 className="font-display text-base font-bold uppercase tracking-wider text-[#F4EFE6]">
                Atlas of the Grey Marches
              </h2>
              <p className="text-xs italic text-[#C8BFA8]">
                Surveyed Position: {zone.name} ({zone.levelRange})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="keycap-iron p-1 text-[#F4EFE6]"
            aria-label="Close Map"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
          {/* Left: Local Survey Minimap */}
          <div className="lg:col-span-5">
            <h3 className="mb-2 flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#5C5346]">
              <Compass className="h-3.5 w-3.5 text-[#A67C37]" />
              <span>Local Survey: {zone.name}</span>
            </h3>
            <div className="inline-block border-2 border-[#7A5C29] bg-[#EAE2D3] p-2">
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
                        backgroundColor: TILE_MINI_COLOR[tile] ?? '#6F995B',
                      }}
                    />
                  ))
                )}
                {zone.entities.map((e) => (
                  <div
                    key={e.id}
                    title={`${e.name} — ${e.subtitle}`}
                    style={{
                      position: 'absolute',
                      left: e.tx * cellSize - 2.5,
                      top: e.ty * cellSize - 2.5,
                      width: 5,
                      height: 5,
                    }}
                    className={`rounded-full border border-[#1E1B18] ${
                      e.kind === 'overland_gate'
                        ? 'bg-[#D96B27]'
                        : e.kind === 'bounty_board'
                          ? 'bg-[#8B2635]'
                          : e.kind === 'market' || e.kind === 'tavern'
                            ? 'bg-[#F7D046]'
                            : 'bg-[#F4EFE6]'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2 text-[10px] text-[#5C5346]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#F7D046] ring-1 ring-[#1E1B18]" />
                Tavern / Market
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#D96B27] ring-1 ring-[#1E1B18]" />
                Travel Gate
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#8B2635] ring-1 ring-[#1E1B18]" />
                Bounty Board
              </span>
            </div>
          </div>

          {/* Right: Hand-Drawn Medieval Parchment Cartography Map */}
          <div className="lg:col-span-7">
            <h3 className="mb-2 flex items-center justify-between font-display text-xs font-bold uppercase tracking-wider text-[#5C5346]">
              <span>Regional Cartography (6 Kingdoms &amp; Shadowport)</span>
              {activeBountyZones.size > 0 && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#8B2635]">
                  <Skull className="h-3 w-3" /> Active Bounty Marked
                </span>
              )}
            </h3>

            <div className="relative overflow-hidden border-2 border-[#7A5C29] bg-[#E8DEC9] p-1 shadow-inner">
              <svg
                viewBox="0 0 460 310"
                className="h-auto w-full select-none"
                role="img"
                aria-label="Medieval Cartography Map"
              >
                {/* Parchment Vignette & Double Ink Border */}
                <rect
                  x="4"
                  y="4"
                  width="452"
                  height="302"
                  fill="#EFE5D0"
                  stroke="#5C4430"
                  strokeWidth="1.5"
                />
                <rect
                  x="8"
                  y="8"
                  width="444"
                  height="294"
                  fill="none"
                  stroke="#8C7355"
                  strokeWidth="0.75"
                  strokeDasharray="4 2"
                />

                {/* Hand-drawn Terrain Illustrations */}
                {/* Northern Peaks (Ironhold) */}
                <path
                  d="M95 36 L110 16 L124 36 M152 38 L168 14 L184 38 M180 38 L192 22 L205 38"
                  fill="none"
                  stroke="#6E6559"
                  strokeWidth="1.5"
                />
                {/* Southern Harbor Coastline & River */}
                <path
                  d="M8 248 Q65 236 105 262 T205 295"
                  fill="none"
                  stroke="#4E7AA8"
                  strokeWidth="2.5"
                  opacity="0.65"
                />
                <path
                  d="M96 168 Q92 208 112 246"
                  fill="none"
                  stroke="#4E7AA8"
                  strokeWidth="1.5"
                  opacity="0.55"
                />
                {/* Eastern Forest Canopies */}
                <g fill="none" stroke="#3A5A40" strokeWidth="1.3" opacity="0.75">
                  <circle cx="245" cy="54" r="6" />
                  <circle cx="255" cy="58" r="5" />
                  <circle cx="272" cy="128" r="6" />
                  <circle cx="283" cy="132" r="5" />
                  <circle cx="312" cy="175" r="6" />
                </g>

                {/* Compass Rose */}
                <g transform="translate(36, 36)" stroke="#5C4430" fill="#8B2635">
                  <circle cx="0" cy="0" r="14" fill="none" strokeWidth="1" />
                  <polygon points="0,-16 3,-3 0,-5 -3,-3" />
                  <polygon points="0,16 3,3 0,5 -3,3" fill="#5C4430" />
                  <polygon points="16,0 3,3 5,0 3,-3" fill="#5C4430" />
                  <polygon points="-16,0 -3,3 -5,0 -3,-3" fill="#5C4430" />
                  <text
                    x="0"
                    y="-19"
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="bold"
                    fill="#1E1B18"
                    stroke="none"
                  >
                    N
                  </text>
                </g>

                {/* Inked Trade Roads */}
                {CARTOGRAPHY_ROADS.map(([fromId, toId]) => {
                  const a = nodeMap.get(fromId);
                  const b = nodeMap.get(toId);
                  if (!a || !b) return null;
                  return (
                    <line
                      key={`${fromId}-${toId}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="#6E4E32"
                      strokeWidth="1.6"
                      strokeDasharray="4 3"
                    />
                  );
                })}

                {/* Zone & Dungeon Nodes */}
                {CARTOGRAPHY_NODES.map((node) => {
                  const isCurrent = node.id === normalizedZoneId;
                  const hasBounty = activeBountyZones.has(node.id);
                  const isHomeland = Boolean(
                    playerRace && hasHomelandBlessing(playerRace, node.id)
                  );
                  const fill =
                    node.kind === 'settlement'
                      ? '#A67C37'
                      : node.kind === 'dungeon'
                        ? '#54121B'
                        : node.kind === 'jail'
                          ? '#59606B'
                          : '#3A5A40';

                  return (
                    <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                      {isHomeland && (
                        <circle
                          r="10"
                          fill="rgba(247, 208, 70, 0.25)"
                          stroke="#C99E4C"
                          strokeWidth="1.5"
                        />
                      )}
                      {isCurrent && (
                        <circle
                          r="13"
                          fill="none"
                          stroke="#8B2635"
                          strokeWidth="2"
                          strokeDasharray="3 2"
                        />
                      )}
                      {hasBounty && (
                        <circle
                          r="10"
                          fill="rgba(217, 107, 39, 0.25)"
                          stroke="#D96B27"
                          strokeWidth="1.5"
                        />
                      )}
                      <circle
                        r={node.kind === 'settlement' ? 6 : 4.5}
                        fill={isCurrent ? '#8B2635' : fill}
                        stroke={isHomeland ? '#F7D046' : '#1E1B18'}
                        strokeWidth="1.5"
                      />
                      <text
                        x="0"
                        y={node.kind === 'settlement' ? 16 : 14}
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="bold"
                        fill="#1E1B18"
                      >
                        {isHomeland ? `★ ${node.name}` : node.name}
                      </text>
                      <text
                        x="0"
                        y={node.kind === 'settlement' ? 24 : 22}
                        textAnchor="middle"
                        fontSize="7"
                        fill={isHomeland ? '#8B2635' : '#5C5346'}
                        fontWeight={isHomeland ? 'bold' : 'normal'}
                      >
                        {node.sub}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* 6 Kingdoms Sovereignty & Overland Route Legend */}
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {Object.values(KINGDOM_SOVEREIGNTY).map((k) => {
                const isHomeland = Boolean(
                  playerRace && hasHomelandBlessing(playerRace, k.locationId)
                );
                const isHere = normalizedZoneId === k.locationId;
                return (
                  <div
                    key={k.locationId}
                    className={`border px-2 py-1 text-[10px] ${
                      isHomeland
                        ? 'border-[#C99E4C] bg-[#F7D046]/20'
                        : 'border-[#C8BFA8] bg-[#EAE2D3]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 font-bold text-[#1E1B18]">
                      <span className="truncate">{k.kingdomName}</span>
                      {isHomeland && (
                        <Crown className="h-3 w-3 shrink-0 text-[#A67C37]" />
                      )}
                    </div>
                    <div className="truncate font-mono text-[9px] text-[#5C5346]">
                      {k.isNeutralFreeHarbor
                        ? 'Neutral Free Harbor'
                        : `Kin: ${k.rulingRaces.join(', ').toUpperCase()}`}
                      {isHere ? ' · HERE' : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
