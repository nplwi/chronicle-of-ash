# Chronicle of Ash

> *A tactile, storyless 16-bit sandbox life-sim RPG rendered on HTML5 Canvas — forge a bloodline, master 10 races, trade across 6 kingdoms, and leave your mark in ink.*

![React](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-State-443E38?style=flat-square)
![HTML5 Canvas](https://img.shields.io/badge/HTML5-Canvas%2016--bit-E34F26?style=flat-square&logo=html5&logoColor=white)
![Web Audio API](https://img.shields.io/badge/Web%20Audio-Procedural%20BGM%2FSFX-1E1915?style=flat-square)
![IndexedDB](https://img.shields.io/badge/IndexedDB-Local%20Ledgers-A67C37?style=flat-square)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)

---

## Core Systems & Features

- **6 Ruling Kingdoms & `Homeland Blessing`:** Explore `64×48` pixel-art capitals for **Ashford** (*Human*), **Ironhold** (*Dwarf* & *Golem*), **Sylvanreach** (*Elf*), **Nocturnia** (*Vampire* & *Skeleton*), **Grog-Krag** (*Ogre* & *Goblin*), and **Ignis-Abyss** (*Archdemon* & *Minotaur*), plus the lawless free harbor of **Shadowport**. Matching your race to the ruling kingdom activates **Homeland Blessing** (combat resonance, `25%` shop discounts, free Inn rest, and `50%` estate deed discounts).
- **10 Playable Races & 90-Combination (`10 × 9`) Metamorphosis Engine:** Undergo Bloodline Metamorphosis at Malakor's Altar with a full-screen 16-bit ritual cutscene featuring unique dissolution, transformation, and emergence animations for all 90 directed `(fromRace → toRace)` pairs plus procedural Web Audio ritual SFX.
- **Dynamic Day–Night Lighting & Weather Particles:** Smooth atmospheric lighting across Dawn, Day, Dusk, Night, perpetual twilight in *Nocturnia*, *Blood Moon* events, and subterranean dungeons, paired with warm radial point-lights (lanterns, hearths, lava, player aura) and pooled biome weather particles.
- **Personal Estate & 4 Functional Upgrades:** Purchase kingdom-themed multi-tile estates and enter your private interior to unlock the **Royal Canopy Bed** (`Well-Rested` buff & time skip), **Armory Mannequin** (one-click `Loadout A / B` swap), **Private Workshop** (`+10%` material refund), and **Family Vault**.
- **Grog-Krag War-Pit Arena, Shadowport Black Market & Adventurer's Guild (`F–S`):** Fight locked solo survival waves (`Bronze Pit`, `Iron Pit`, `Blood Champion`) with non-lethal `1 HP` ejection even in Ironman, browse the nighttime `21:00–04:00` Night Broker & Dark Auction, and climb Guild Ranks `F → S`.
- **Fishing Mini-Game, 10 Ancient Obelisks, Battle Pets & Soulmate Marriage:** Time the fishing reel bar for rare catches and Sunken Chests, awaken 10 lore obelisks, hatch 4 floating 16-bit Familiars (`Emerald Slime` with auto-loot, `Baby Drake`, `Shadow Cat`, `Moon Owl`), and forge an opposite-gender **Soulmate Vow** at `Bond 100` with `Soulbound Aura`.
- **Legacy Lineage (`Lineage Book`) & Heirloom Lock:** Retire Lv. 15+ heroes into the permanent *Vault of Legends* (freeing the active Ledger slot), inherit your ancestor's final race (`lastRace`), browse multi-generation family trees in the **Lineage Book**, and pass down 1 unique Heirloom protected by `heirloomClaims` anti-duplication locks.
- **Offline-First Local Persistence:** 3 isolated Ledger save slots in IndexedDB with serialized FIFO write-queue protection, multi-tab save detection, JSON Export/Import, and optional **Ironman (Permadeath)**.

---

## Controls

### Desktop (Keyboard & Mouse)
| Input | Action |
| :--- | :--- |
| `W A S D` / `Arrow Keys` | 8-directional movement |
| `Space` | Jump (Z-axis hop over low fences & dungeon traps) |
| `Left Click` / `J` | Attack / Gather tool swing |
| `E` / `Enter` | Interact with NPCs, doors, benches, fishing spots, obelisks |
| `Z` / `X` / `C` | Trigger Active Skill Slots 1–3 |
| `1` – `4` | Use Item Quick Slots 1–4 |
| `Shift` | Toggle Sneak / Stealth |
| `V` / `I` / `L` / `M` | Open Folio / Pack & Gear / Journal / Region Map |
| `ESC` | Save & return to 3-Ledger Title Screen |

### Mobile & Touch Devices
- **Auto-Detect Virtual Pad:** Automatically activates on touch-capable or narrow viewports (`[PAD]` toggle available in the top-right HUD for manual override).
- **Bottom-Left:** Multi-touch **Virtual Thumbstick** for smooth 360°/8-way movement.
- **Bottom-Right:** Tactile **ATK**, **[E] Interact**, **JUMP**, and **`Z / X / C`** skill arc buttons.

---

## Local Development

```bash
npm install
npm run dev
```

Build and preview the production bundle:

```bash
npx tsc --noEmit
npm run build
npm run preview
```

---

## Deployment

### Vercel
Includes `vercel.json` with SPA rewrite fallback and immutable asset caching headers. Import the repository into Vercel and deploy with default Vite settings (`npm run build`, output directory `dist`).

### GitHub Pages
Includes `.github/workflows/deploy.yml` configured with relative `VITE_BASE_PATH=./` and automatic deployment on push to `main`. In your repository settings, set **Pages → Source** to **GitHub Actions**.
