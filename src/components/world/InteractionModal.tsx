import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { sfxEngine } from '../../core/audio/sfxEngine';
import { ITEM_TEMPLATES } from '../../core/data/items';
import { awakenAncientObelisk, OBELISK_BY_ID } from '../../core/data/obelisks';
import { COOKING_RECIPES, cookMeal } from '../../core/engine/cookingEngine';
import { DUNGEON_DEFS } from '../../core/engine/dungeonEngine';
import {
  CRAFTING_RECIPES,
  craftRecipe,
  ENCHANTMENT_INFO,
  enchantItemWithCore,
  repairGearItem,
} from '../../core/engine/craftingEngine';
import {
  buyFromCityMarket,
  buyFromNightBroker,
  buyFromRoyalQuartermaster,
  claimNightAuction,
  clearOutlawBounty,
  ensureCityMarket,
  ensureNightAuction,
  getEffectiveKingdomReputation,
  getLawfulRaceMarkupPct,
  getNightBrokerStock,
  isPlayerDisguised,
  placeNightAuctionBid,
  sellToCityMarket,
  SETTLEMENTS,
  stealFromMerchant,
  travelToSettlement,
} from '../../core/engine/economyEngine';
import {
  acceptBounty,
  ARENA_TIERS,
  buyEstateDeed,
  buyEstateUpgrade,
  buyPlayerStallDeed,
  buyStorageChestDeed,
  canMarryCompanion,
  cancelStallListing,
  CHEST_DEED_PRICE,
  claimSpireBossChest,
  COMPANION_GENDER_MAP,
  completeGuildErrand,
  depositToChest,
  dismissCompanion,
  ensureBounties,
  ensureGardenPlots,
  equipLoadoutPreset,
  ESTATE_DEED_PRICE,
  ESTATE_UPGRADES,
  GARDEN_SEED_SPECS,
  getArenaEntryFee,
  getEstateUpgradePrice,
  getGuildDiscountPct,
  getGuildRankInfo,
  getPropertyDeedPrice,
  getPropertyState,
  getSpireFloorConfig,
  giftToCompanion,
  harvestGardenPlot,
  HIREABLE_COMPANIONS,
  hireCompanion,
  listOnPlayerStall,
  marryCompanion,
  plantSeedInGarden,
  restInCanopyBed,
  saveLoadoutPreset,
  STALL_DEED_PRICE,
  waterGardenPlot,
  withdrawFromChest,
} from '../../core/engine/sandboxEngine';
import {
  getKingdomSovereignty,
  hasHomelandBlessing,
} from '../../core/data/races';
import { KINGDOM_CITIZENS } from '../../core/world/kingdomCitizens';
import {
  consumeTemplateItems,
  formatGold,
  getInventoryWeight,
  grantSkill,
  incrementRacialQuestCrafts,
  mergeInventoryItem,
  type WorldOutcomeInput,
} from '../../core/engine/worldActions';
import {
  acceptRacialQuest,
  advanceOrCompleteRacialQuest,
  getRacialQuestProgress,
  isQuestStageReady,
  RACIAL_QUEST_BY_NPC_ID,
} from '../../core/data/quests';
import type { ArenaTier, RaceId, SaveSlotData, ToolKind } from '../../core/types/saveSlot';
import type { WorldEntity } from '../../core/world/ashfordMap';
import {
  checkEvolutionRequirements,
  performMetamorphosis,
  RACE_EVOLUTIONS,
} from '../../core/world/raceEvolution';
import { resolveNpcProfile } from '../../core/render/npcVisualProfiles';
import {
  ItemIconCanvas,
  NpcPortraitCanvas,
  PlayerPortraitCanvas,
} from '../hud/PixelPreviews';

interface InteractionModalProps {
  entity: WorldEntity | null;
  slot: SaveSlotData;
  equippedTool: ToolKind | null;
  shopDiscountPct: number;
  onClose: () => void;
  onApplyOutcome: (input: WorldOutcomeInput) => Promise<void>;
  onUpdateSlot: (updater: (slot: SaveSlotData) => SaveSlotData) => Promise<void>;
  onDiscoverRace: (raceId: RaceId) => Promise<void>;
  onRetire?: (dynastyName?: string) => Promise<void>;
  onTriggerMetamorphosis?: (fromRace: RaceId, toRace: RaceId) => void;
  onStartArena?: (tier: ArenaTier) => void;
  activeSpire?: {
    floor: number;
    cleared: boolean;
    chestClaimed: boolean;
    shrineUsed: boolean;
    boon: 'dmg' | 'def' | null;
  } | null;
  onStartSpire?: (startFloor: number) => void;
  onAscendSpire?: () => void;
  onExtractSpire?: () => void;
  onClaimSpireChest?: () => void;
  onUseSpireShrine?: (choice: 'heal' | 'dmg' | 'def') => void;
}

const BOOK_STOCK: { key: keyof typeof ITEM_TEMPLATES; basePrice: number }[] = [
  { key: 'book_blades', basePrice: 24 },
  { key: 'book_bargain', basePrice: 20 },
  { key: 'book_flame', basePrice: 36 },
  { key: 'book_smithing', basePrice: 28 },
  { key: 'book_heavy_smash', basePrice: 32 },
  { key: 'book_alchemy', basePrice: 28 },
  { key: 'book_evasion', basePrice: 26 },
  { key: 'book_stealth', basePrice: 26 },
  { key: 'book_iron_stomach', basePrice: 20 },
  { key: 'book_whirlwind', basePrice: 36 },
  { key: 'book_shadow_dash', basePrice: 36 },
  { key: 'book_frost_nova', basePrice: 40 },
  { key: 'book_sanctuary', basePrice: 36 },
  { key: 'book_venom_strike', basePrice: 36 },
  { key: 'book_necromancy', basePrice: 48 },
];

export function InteractionModal({
  entity,
  slot,
  equippedTool,
  shopDiscountPct,
  onClose,
  onApplyOutcome,
  onUpdateSlot,
  onDiscoverRace,
  onRetire,
  onTriggerMetamorphosis,
  onStartArena,
  activeSpire,
  onStartSpire,
  onAscendSpire,
  onExtractSpire,
  onClaimSpireChest,
  onUseSpireShrine,
}: InteractionModalProps) {
  const [travelNotice, setTravelNotice] = useState<string | null>(null);
  const [stallPriceInput, setStallPriceInput] = useState<number>(15);
  const [benchTab, setBenchTab] = useState<'craft' | 'enchant'>('craft');
  const [crimeResult, setCrimeResult] = useState<string | null>(null);
  const [jailFeedback, setJailFeedback] = useState<string | null>(null);
  const [companionFeedback, setCompanionFeedback] = useState<string | null>(null);
  const [auctionMsg, setAuctionMsg] = useState<string | null>(null);
  const [retireDynastyInput, setRetireDynastyInput] = useState('');
  const [isFishingCasting, setIsFishingCasting] = useState(false);
  const [fishingCursor, setFishingCursor] = useState(50);
  const [fishingResult, setFishingResult] = useState<string | null>(null);
  const [confirmRetire, setConfirmRetire] = useState(false);

  useEffect(() => {
    if (!isFishingCasting) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      setFishingCursor(50 + Math.sin(t * 4.4) * 48);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isFishingCasting]);

  if (!entity) return null;

  const npcProfile = resolveNpcProfile(entity.id);
  const prop = getPropertyState(slot);
  const activeCompanions = slot.companions ?? [];
  const bounties = ensureBounties(slot);

  const { character, inventory, worldState } = slot;
  const stamina = character.vitals.stamina;
  const currentWeight = getInventoryWeight(inventory.items);
  const currentCityId = worldState.currentLocationId;
  const homelandActive = hasHomelandBlessing(character.race, currentCityId);
  const chestDeedPrice = getPropertyDeedPrice(slot, CHEST_DEED_PRICE);
  const stallDeedPrice = getPropertyDeedPrice(slot, STALL_DEED_PRICE);
  const raceMarkupPct = getLawfulRaceMarkupPct(slot, currentCityId);
  const disguised = isPlayerDisguised(slot);

  const discounted = (base: number) =>
    Math.max(
      1,
      Math.round(
        base *
          (1 - shopDiscountPct / 100) *
          (1 + raceMarkupPct / 100) *
          (homelandActive ? 0.75 : 1)
      )
    );

  const runAndClose = async (input: WorldOutcomeInput) => {
    await onApplyOutcome(input);
    onClose();
  };

  const countTemplate = (tplId: string) =>
    inventory.items
      .filter((i) => i.templateId === tplId)
      .reduce((s, i) => s + i.quantity, 0);

  const isClosedHours =
    (worldState.hour < 7 || worldState.hour >= 19) &&
    currentCityId !== 'shadowport';
  const monsterCoresCount = countTemplate('monster_core');
  const enchantableGear = inventory.items.filter((i) => Boolean(i.equipSlot));

  const captainQuest = character.trainingQuests?.captain_combat ?? {
    stage: 0,
    completed: false,
  };
  const smithQuest = character.trainingQuests?.torin_smith ?? {
    stage: 0,
    completed: false,
  };

  const handleAlleyRest = () => {
    const stolenGold =
      inventory.gold > 0 && Math.random() < 0.45
        ? Math.min(inventory.gold, Math.max(1, Math.floor(inventory.gold * 0.25)))
        : 0;

    void runAndClose({
      hoursCost: 4,
      staminaDelta: 40,
      hpDelta: 10,
      hungerDelta: -8,
      goldDelta: -stolenGold,
      category: 'travel',
      chronicleText:
        stolenGold > 0
          ? `Dozed in the tavern alleyway for 4 hours, but a cutpurse lifted ${stolenGold}g from your belt.`
          : 'Rested behind the inn for 4 hours without incident.',
    });
  };

  // Dynamic City Market state
  const cityMarket = ensureCityMarket(
    worldState.cityMarkets,
    currentCityId,
    worldState.day
  );
  const sellableItems = inventory.items.filter(
    (item) => (item.sellPrice ?? 0) > 0 && !item.equipSlot
  );

  // Crafting Workbench recipes
  const stationRecipes =
    entity.kind === 'anvil'
      ? CRAFTING_RECIPES.filter((r) => r.station === 'anvil')
      : entity.kind === 'alchemy_table'
        ? CRAFTING_RECIPES.filter((r) => r.station === 'alchemy_table')
        : [];

  const repairableItems = inventory.items.filter(
    (i) => i.maxDurability && (i.durability ?? i.maxDurability) < i.maxDurability
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140F0C]/70 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="parchment-surface brass-bezel ink-fade-in parchment-scroll max-h-[88dvh] w-full max-w-[95vw] overflow-y-auto sm:max-w-lg">
        {/* Header */}
        <div className="leather-binding flex items-center justify-between gap-3 border-b border-[#7A5C29] px-5 py-3.5 text-[#F4EFE6]">
          <div className="flex items-center gap-3">
            {npcProfile && <NpcPortraitCanvas profile={npcProfile} size={52} />}
            <div>
              <h3 className="font-display text-base font-bold text-[#F4EFE6]">
                {npcProfile ? npcProfile.displayName : entity.name}
              </h3>
              <p className="text-xs italic text-[#C8BFA8]">
                {npcProfile ? `${npcProfile.title} — ${entity.subtitle}` : entity.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="keycap-iron p-1 text-[#F4EFE6]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-3 p-5 text-sm">
          {entity.kind === 'locked_chest' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C5346]">
                A heavy brass-bound strongbox. Attempting to pick the lock
                tests your AGI ({character.stats.agi}), DEX ({character.stats.dex}),
                and Stealth (Lv.{character.skills.stealth?.level ?? 0}).
              </p>
              {crimeResult && (
                <div className="border border-[#8B2635] bg-[#8B2635]/10 p-2 text-xs text-[#8B2635]">
                  {crimeResult}
                </div>
              )}
              <button
                type="button"
                disabled={stamina < 8}
                onClick={async () => {
                  const chance = Math.min(
                    90,
                    28 +
                      character.stats.agi * 2 +
                      character.stats.dex * 2 +
                      (character.skills.stealth?.level ?? 0) * 4
                  );
                  if (Math.random() * 100 < chance) {
                    const lootGold = 18 + Math.floor(Math.random() * 23);
                    sfxEngine.playCoin();
                    await runAndClose({
                      hoursCost: 1,
                      staminaDelta: -8,
                      goldDelta: lootGold,
                      xpDelta: 18,
                      skillGrant: { id: 'stealth', name: 'Stealth', xp: 15 },
                      category: 'labor',
                      chronicleText: `Lockpicked a strongbox and stole ${lootGold}g!`,
                    });
                  } else {
                    await onUpdateSlot((s) => ({
                      ...s,
                      character: {
                        ...s.character,
                        reputation: {
                          ...s.character.reputation,
                          infamy: s.character.reputation.infamy + 15,
                        },
                      },
                      chronicles: [
                        {
                          id: `chronicle-${s.slotId}-crime-${Date.now()}`,
                          day: s.worldState.day,
                          hour: s.worldState.hour,
                          locationId: s.worldState.currentLocationId,
                          category: 'milestone' as const,
                          text: 'Caught lockpicking a strongbox! Infamy +15 — Town Guards are hostile!',
                        },
                        ...s.chronicles,
                      ].slice(0, 100),
                    }));
                    setCrimeResult(
                      'Lock snapped! Guards spotted you (+15 Infamy)!'
                    );
                  }
                }}
                className="w-full border border-[#8B2635] bg-[#8B2635] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#721E2A] disabled:opacity-45"
              >
                Pick Lock (-8 STA)
              </button>
            </div>
          )}

          {entity.kind === 'jail_rocks' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C5346]">
                Current Infamy:{' '}
                <strong className="font-mono text-[#8B2635]">
                  {character.reputation.infamy}
                </strong>
                . Break quarry stone to work off your sentence. Reaching 0
                Infamy grants release.
              </p>
              <button
                type="button"
                disabled={stamina < 10}
                onClick={async () => {
                  await onUpdateSlot((s) => {
                    const nextInfamy = Math.max(
                      0,
                      s.character.reputation.infamy - 5
                    );
                    const freed = nextInfamy === 0;
                    return {
                      ...s,
                      worldState: {
                        ...s.worldState,
                        hour: (s.worldState.hour + 2) % 24,
                        currentLocationId: freed
                          ? 'ashford_outskirts'
                          : 'town_jail',
                      },
                      character: {
                        ...s.character,
                        vitals: {
                          ...s.character.vitals,
                          stamina: Math.max(0, s.character.vitals.stamina - 10),
                        },
                        reputation: {
                          ...s.character.reputation,
                          infamy: nextInfamy,
                        },
                      },
                      chronicles: [
                        {
                          id: `chronicle-${s.slotId}-jailrock-${Date.now()}`,
                          day: s.worldState.day,
                          hour: s.worldState.hour,
                          locationId: s.worldState.currentLocationId,
                          category: 'labor' as const,
                          text: freed
                            ? 'Finished prison labor and walked free into Ashford Outskirts.'
                            : `Broke quarry stone in Town Jail (Infamy reduced to ${nextInfamy}).`,
                        },
                        ...s.chronicles,
                      ].slice(0, 100),
                    };
                  });
                  onClose();
                }}
                className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
              >
                Break Quarry Stone (-10 STA, -5 Infamy)
              </button>
            </div>
          )}

          {entity.kind === 'jail_cot' && (
            <div className="space-y-3">
              {(() => {
                const sentence = Math.max(
                  12,
                  Math.min(48, worldState.jailState?.sentenceHours ?? 18)
                );
                const cellLocked = worldState.jailState?.cellLocked ?? true;
                return (
                  <>
                    <p className="text-xs text-[#5C5346]">
                      {cellLocked
                        ? `A damp straw cot. Serving your ${sentence}-hour sentence clears your local Wanted status and unlocks your cell door.`
                        : 'Your sentence is served and your cell door is unlocked. Speak to the Warden or head out.'}
                    </p>
                    {cellLocked && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onApplyOutcome({
                            hoursCost: sentence,
                            staminaDelta: 40,
                            hpDelta: 20,
                            hungerDelta: -Math.min(35, Math.round(sentence * 0.8)),
                            category: 'travel',
                            chronicleText: `Served ${sentence} hours in Ashford Town Jail and cleared local charges.`,
                          });
                          await onUpdateSlot((s) => ({
                            ...s,
                            worldState: {
                              ...s.worldState,
                              jailState: {
                                cellLocked: false,
                                sentenceHours: 0,
                                bailGold: 0,
                              },
                            },
                            character: {
                              ...s.character,
                              reputation: {
                                ...s.character.reputation,
                                wantedHeat: 0,
                                outlawStatus: false,
                                infamy: 0,
                              },
                            },
                          }));
                          onClose();
                        }}
                        className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34]"
                      >
                        Serve Full Sentence ({sentence}h)
                      </button>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {entity.kind === 'jail_door' && (
            <div className="space-y-3">
              {(() => {
                const cellLocked = worldState.jailState?.cellLocked ?? true;
                const stealthLv = character.skills?.stealth?.level ?? 0;
                const pickScore = character.stats.dex + stealthLv * 2;
                const dc = 14 + Math.min(20, Math.floor((character.reputation.wantedHeat ?? 0) / 4));
                const chancePct = Math.max(15, Math.min(90, 40 + (pickScore - dc) * 4));
                return (
                  <>
                    <p className="text-xs text-[#5C5346]">
                      {cellLocked
                        ? `Heavy iron bars lock your cell. You can try picking the lock (DEX + Stealth: ${chancePct}% chance) to slip out toward the sewer grate, though escaping leaves you branded an Outlaw.`
                        : 'The cell door stands unlocked! You may walk out freely or slip into the sewers.'}
                    </p>
                    {jailFeedback && (
                      <div className="border border-[#8B2635] bg-[#8B2635]/10 px-3 py-2 text-xs text-[#8B2635]">
                        {jailFeedback}
                      </div>
                    )}
                    {cellLocked && (
                      <button
                        type="button"
                        onClick={async () => {
                          const success = Math.random() * 100 < chancePct;
                          if (success) {
                            sfxEngine.playCoin();
                            await onUpdateSlot((s) => ({
                              ...s,
                              worldState: {
                                ...s.worldState,
                                jailState: {
                                  cellLocked: false,
                                  sentenceHours: s.worldState.jailState?.sentenceHours ?? 18,
                                  bailGold: s.worldState.jailState?.bailGold ?? 40,
                                },
                              },
                              character: {
                                ...s.character,
                                reputation: {
                                  ...s.character.reputation,
                                  outlawStatus: true,
                                  wantedHeat: Math.max(25, s.character.reputation.wantedHeat ?? 0),
                                },
                              },
                              chronicles: [
                                {
                                  id: `chronicle-${s.slotId}-lockpick-${Date.now()}`,
                                  day: s.worldState.day,
                                  hour: s.worldState.hour,
                                  locationId: 'town_jail',
                                  category: 'milestone' as const,
                                  text: 'Picked the iron cell lock! Slip past the Warden to the sewer grate (Outlaw status).',
                                },
                                ...s.chronicles,
                              ].slice(0, 100),
                            }));
                            setJailFeedback('Click! The lock gives way quietly. Slip to the sewer grate!');
                          } else {
                            await onUpdateSlot((s) => ({
                              ...s,
                              worldState: {
                                ...s.worldState,
                                jailState: {
                                  cellLocked: true,
                                  sentenceHours: Math.min(48, (s.worldState.jailState?.sentenceHours ?? 18) + 12),
                                  bailGold: (s.worldState.jailState?.bailGold ?? 40) + 25,
                                },
                              },
                              character: {
                                ...s.character,
                                reputation: {
                                  ...s.character.reputation,
                                  infamy: s.character.reputation.infamy + 4,
                                  wantedHeat: (s.character.reputation.wantedHeat ?? 0) + 10,
                                },
                              },
                              chronicles: [
                                {
                                  id: `chronicle-${s.slotId}-lockfail-${Date.now()}`,
                                  day: s.worldState.day,
                                  hour: s.worldState.hour,
                                  locationId: 'town_jail',
                                  category: 'milestone' as const,
                                  text: 'Caught tampering with the cell lock! Sentence extended by 12h (+25g bail).',
                                },
                                ...s.chronicles,
                              ].slice(0, 100),
                            }));
                            setJailFeedback('Snap! The guard heard your pick. Sentence +12h and bail +25g!');
                          }
                        }}
                        className="w-full border border-[#A67C37] bg-[#1E1B18] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#3A2F28]"
                      >
                        Pick Cell Lock ({chancePct}% Success)
                      </button>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {entity.kind === 'jail_warden' && (
            <div className="space-y-3">
              {(() => {
                const rawBail =
                  worldState.jailState?.bailGold ??
                  30 + character.reputation.infamy * 2 + (character.reputation.wantedHeat ?? 0);
                const bail = Math.max(
                  10,
                  Math.round(rawBail * (1 - Math.min(40, shopDiscountPct) / 100))
                );
                return (
                  <>
                    <p className="text-xs text-[#5C5346]">
                      &ldquo;Pay {bail}g bail and we&apos;ll wipe your slate
                      clean. Otherwise, serve your sentence or break rocks.&rdquo;
                    </p>
                    <button
                      type="button"
                      disabled={inventory.gold < bail}
                      onClick={async () => {
                        sfxEngine.playCoin();
                        await onUpdateSlot((s) => ({
                          ...s,
                          worldState: {
                            ...s.worldState,
                            currentLocationId: 'ashford_outskirts',
                            jailState: null,
                          },
                          character: {
                            ...s.character,
                            reputation: {
                              ...s.character.reputation,
                              infamy: 0,
                              wantedHeat: 0,
                              outlawStatus: false,
                            },
                          },
                          inventory: {
                            ...s.inventory,
                            gold: s.inventory.gold - bail,
                          },
                          chronicles: [
                            {
                              id: `chronicle-${s.slotId}-bail-${Date.now()}`,
                              day: s.worldState.day,
                              hour: s.worldState.hour,
                              locationId: 'ashford_outskirts',
                              category: 'market' as const,
                              text: `Paid ${bail}g bail to Warden Hark and walked free.`,
                            },
                            ...s.chronicles,
                          ].slice(0, 100),
                        }));
                        onClose();
                      }}
                      className="w-full border border-[#A67C37] bg-[#1E1B18] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#8B2635] disabled:opacity-45"
                    >
                      Pay Bail / Bribe ({bail}g)
                    </button>
                  </>
                );
              })()}
            </div>
          )}

          {entity.kind === 'sewer_grate' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C5346]">
                The rusted iron bars are loose enough to pry open into the
                Ashford Sewers. Escaping brands you an Outlaw until cleared in
                Shadowport or via bail!
              </p>
              <button
                type="button"
                onClick={async () => {
                  await onUpdateSlot((s) => ({
                    ...s,
                    worldState: {
                      ...s.worldState,
                      currentLocationId: 'ashford_sewers',
                      jailState: null,
                    },
                    character: {
                      ...s.character,
                      jailEscapeCount: (s.character.jailEscapeCount ?? 0) + 1,
                      reputation: {
                        ...s.character.reputation,
                        infamy: s.character.reputation.infamy + 5,
                        wantedHeat: Math.max(25, (s.character.reputation.wantedHeat ?? 0) + 10),
                        outlawStatus: true,
                      },
                    },
                    chronicles: [
                      {
                        id: `chronicle-${s.slotId}-escape-${Date.now()}`,
                        day: s.worldState.day,
                        hour: s.worldState.hour,
                        locationId: 'ashford_sewers',
                        category: 'milestone' as const,
                        text: 'Escaped Town Jail through the loose sewer grate (+5 Infamy)!',
                      },
                      ...s.chronicles,
                    ].slice(0, 100),
                  }));
                  onClose();
                }}
                className="w-full border border-[#8B2635] bg-[#8B2635] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#721E2A]"
              >
                Escape into Ashford Sewers (+5 Infamy)
              </button>
            </div>
          )}

          {entity.kind === 'storage_chest' && (
            <div className="space-y-3">
              {!prop.chestUnlocked ? (
                <>
                  <p className="text-xs text-[#5C5346]">
                    Purchase a permanent Storage Chest Deed to store ores,
                    timber, and spare gear safely without carry weight limits.
                  </p>
                  <button
                    type="button"
                    disabled={inventory.gold < chestDeedPrice}
                    onClick={async () => {
                      sfxEngine.playCoin();
                      await onUpdateSlot((s) => buyStorageChestDeed(s));
                    }}
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
                  >
                    Buy Storage Chest Deed ({chestDeedPrice}g{homelandActive ? ' · 50% Homeland' : ''})
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                      Pack ({currentWeight.toFixed(1)}/{inventory.maxWeight.toFixed(1)} st)
                    </h4>
                    <div className="max-h-[240px] space-y-1 overflow-y-auto pr-1">
                      {inventory.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between border border-[#C8BFA8] bg-[#EAE2D3] px-2 py-1 text-xs"
                        >
                          <span className="truncate">
                            {item.name} x{item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSlot((s) => depositToChest(s, item.id))
                            }
                            className="ml-1 shrink-0 border border-[#1E1B18] bg-[#F4EFE6] px-1.5 py-0.5 text-[10px]"
                          >
                            Store
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                      Chest ({prop.chestItems.length} stacks)
                    </h4>
                    <div className="max-h-[240px] space-y-1 overflow-y-auto pr-1">
                      {prop.chestItems.length === 0 ? (
                        <p className="text-xs italic text-[#5C5346]">Empty.</p>
                      ) : (
                        prop.chestItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 border border-[#C8BFA8] bg-[#EAE2D3] px-2 py-1 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-1.5">
                              <div className="flex h-6 w-6 shrink-0 items-center justify-center bg-[#211812]">
                                <ItemIconCanvas item={item} size={20} />
                              </div>
                              <span className="truncate">
                                {item.name} x{item.quantity}
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={
                                currentWeight + item.weight >
                                inventory.maxWeight
                              }
                              onClick={() =>
                                onUpdateSlot((s) =>
                                  withdrawFromChest(s, item.id)
                                )
                              }
                              className="ml-1 shrink-0 border border-[#3A5A40] bg-[#3A5A40] px-1.5 py-0.5 text-[10px] text-[#F4EFE6] disabled:opacity-40"
                            >
                              Take
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {entity.kind === 'player_stall' && (
            <div className="space-y-3">
              {!prop.stallOwned ? (
                <>
                  <p className="text-xs text-[#5C5346]">
                    Purchase a Merchant Stall Deed to display crafted gear and
                    loot. Townsfolk buy stocked items each passing day based on
                    price and your CHA ({character.stats.cha}).
                  </p>
                  <button
                    type="button"
                    disabled={inventory.gold < stallDeedPrice}
                    onClick={async () => {
                      sfxEngine.playCoin();
                      await onUpdateSlot((s) => buyPlayerStallDeed(s));
                    }}
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
                  >
                    Buy Merchant Stall Deed ({stallDeedPrice}g{homelandActive ? ' · 50% Homeland' : ''})
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between border-b border-[#C8BFA8] pb-2 text-xs">
                    <span className="text-[#5C5346]">Asking Price (g):</span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={stallPriceInput}
                      onChange={(e) =>
                        setStallPriceInput(Math.max(1, Number(e.target.value)))
                      }
                      className="w-20 border border-[#C8BFA8] bg-[#EAE2D3] px-2 py-0.5 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <h4 className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                      List Item from Pack
                    </h4>
                    <div className="max-h-[140px] space-y-1 overflow-y-auto pr-1">
                      {inventory.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between border border-[#C8BFA8] bg-[#EAE2D3]/60 px-2.5 py-1 text-xs"
                        >
                          <span className="truncate">
                            {item.name} x{item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSlot((s) =>
                                listOnPlayerStall(s, item.id, stallPriceInput)
                              )
                            }
                            className="border border-[#3A5A40] bg-[#3A5A40] px-2 py-0.5 font-mono text-[10px] text-[#F4EFE6]"
                          >
                            List @ {stallPriceInput}g
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="border-t border-[#C8BFA8] pt-2">
                    <h4 className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                      Active Stall Listings ({prop.stallListings.length})
                    </h4>
                    {prop.stallListings.length === 0 ? (
                      <p className="text-xs italic text-[#5C5346]">
                        No items listed for townsfolk yet.
                      </p>
                    ) : (
                      <div className="max-h-[130px] space-y-1 overflow-y-auto pr-1">
                        {prop.stallListings.map((l) => (
                          <div
                            key={l.id}
                            className="flex items-center justify-between border border-[#C8BFA8] bg-[#EAE2D3] px-2.5 py-1 text-xs"
                          >
                            <span>
                              {l.item.name} —{' '}
                              <strong className="font-mono">
                                {l.askingPrice}g
                              </strong>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSlot((s) =>
                                  cancelStallListing(s, l.id)
                                )
                              }
                              className="border border-[#C8BFA8] bg-[#F4EFE6] px-2 py-0.5 text-[10px]"
                            >
                              Reclaim
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {entity.kind === 'bounty_board' && (
            <div className="space-y-3">
              {(() => {
                const merit = character.guildMerit ?? 0;
                const { current: rankInfo, next: nextRank } = getGuildRankInfo(merit);
                const rankOrder = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];
                const isRankBPlus = rankOrder.indexOf(rankInfo.rank) >= 4;
                return (
                  <div className="border border-[#A67C37] bg-[#EAE2D3] p-2.5 text-xs">
                    <div className="flex items-center justify-between font-bold text-[#1E1B18]">
                      <span className="font-display">
                        Adventurer&apos;s Guild: Rank {rankInfo.rank} ({rankInfo.title})
                      </span>
                      <span className="font-mono text-[#8B2635]">
                        {merit} Merit
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between font-mono text-[10px] text-[#5C5346]">
                      <span>Service Discount: -{rankInfo.discountPct}%</span>
                      <span>
                        {nextRank
                          ? `Next Rank ${nextRank.rank}: ${nextRank.minMerit} Merit`
                          : 'Max Rank S'}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={stamina < 15}
                        onClick={() => {
                          sfxEngine.playCoin();
                          void onUpdateSlot((s) => completeGuildErrand(s, 'parcel'));
                        }}
                        className="border border-[#7A5C29] bg-[#F4EFE6] px-2 py-1 text-[10px] font-semibold text-[#1E1B18] hover:bg-[#DFD4BE] disabled:opacity-45"
                      >
                        Guild Parcel (+18g, +15 Merit)
                      </button>
                      <button
                        type="button"
                        disabled={stamina < 15}
                        onClick={() => {
                          sfxEngine.playCoin();
                          void onUpdateSlot((s) => completeGuildErrand(s, 'sweep'));
                        }}
                        className="border border-[#7A5C29] bg-[#F4EFE6] px-2 py-1 text-[10px] font-semibold text-[#1E1B18] hover:bg-[#DFD4BE] disabled:opacity-45"
                      >
                        Sewer Sweep (+22g, +20 Merit)
                      </button>
                    </div>
                    {isRankBPlus && (
                      <div className="mt-2 flex items-center justify-between border-t border-[#C8BFA8] pt-1.5 text-[11px]">
                        <span className="font-semibold text-[#3A5A40]">
                          Rank B+ Secret Contract: Abyssal Sanctum Purge
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            sfxEngine.playCoin();
                            void onUpdateSlot((s) => ({
                              ...s,
                              worldState: {
                                ...s.worldState,
                                currentLocationId: 'scorched_crags',
                              },
                            }));
                            onClose();
                          }}
                          className="border border-[#3A5A40] bg-[#3A5A40] px-2 py-0.5 text-[10px] font-semibold text-[#F4EFE6]"
                        >
                          Deploy
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
              <p className="text-xs text-[#5C5346]">
                Hunting contracts posted by local bailiffs. Accept a contract
                and slay the named Elite target in its wilderness zone.
              </p>
              {bounties.map((b) => (
                <div
                  key={b.id}
                  className="border border-[#C8BFA8] bg-[#EAE2D3]/70 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-[#1E1B18]">
                      {b.targetName}
                    </span>
                    <span className="font-mono text-[#3A5A40]">
                      {b.rewardGold}g + {b.rewardRenown} Renown
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[11px] text-[#5C5346]">
                      Zone: {b.zoneName}
                    </span>
                    {b.status === 'available' ? (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSlot((s) => acceptBounty(s, b.id))
                        }
                        className="border border-[#8B2635] bg-[#8B2635] px-2.5 py-1 text-[10px] font-semibold uppercase text-[#F4EFE6]"
                      >
                        Accept
                      </button>
                    ) : (
                      <span className="font-mono text-[10px] uppercase text-[#A67C37]">
                        {b.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {entity.kind === 'overland_gate' && (
            <div className="space-y-2.5">
              <p className="text-xs text-[#5C5346]">
                Travel overland to another settlement. Journeys advance time,
                drain Stamina &amp; Satiety, normalize markets, and risk road
                ambushes.
              </p>
              {travelNotice && (
                <div className="border border-[#8B2635] bg-[#8B2635]/10 p-2.5 text-xs text-[#8B2635]">
                  {travelNotice}
                </div>
              )}
              {Object.values(SETTLEMENTS)
                .filter((s) => s.id !== currentCityId)
                .map((dest) => (
                  <button
                    key={dest.id}
                    type="button"
                    disabled={stamina < dest.staminaCost}
                    onClick={async () => {
                      const res = travelToSettlement(slot, dest.id);
                      if (res.blockedReason) {
                        setTravelNotice(res.blockedReason);
                        return;
                      }
                      await onUpdateSlot(() => res.slot);
                      onClose();
                    }}
                    className="w-full border border-[#C8BFA8] bg-[#EAE2D3] px-3.5 py-2.5 text-left text-xs hover:border-[#8B2635] disabled:opacity-45"
                  >
                    <div className="flex justify-between font-display font-bold text-[#1E1B18]">
                      <span>{dest.name}</span>
                      <span className="font-mono text-[11px] text-[#5C5346]">
                        {dest.travelHours}h &middot; -{dest.staminaCost} STA
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#5C5346]">
                      {dest.subtitle}
                    </div>
                  </button>
                ))}
            </div>
          )}

          {entity.kind === 'blood_altar' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C5346]">
                The Ancient Bloodline Altar hums with dormant ichor. Meet the
                Level, Stat, Skill, and Catalyst requirements to undergo
                Metamorphosis.
              </p>
              {!character.genderAdjusted && (
                <div className="flex flex-wrap items-center justify-between gap-2 border border-[#A67C37] bg-[#EAE2D3]/80 px-3 py-2 text-xs">
                  <span>
                    <strong className="font-display text-[#1E1B18]">
                      Vessel Identity ({(character.gender ?? 'male') === 'male' ? '♂ Male' : '♀ Female'}):
                    </strong>{' '}
                    <span className="text-[#5C5346]">One-time bloodline adjustment</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextGender = (character.gender ?? 'male') === 'male' ? 'female' : 'male';
                      sfxEngine.playPageTurn();
                      void onUpdateSlot((s) => ({
                        ...s,
                        character: {
                          ...s.character,
                          gender: nextGender,
                          genderAdjusted: true,
                        },
                        chronicles: [
                          {
                            id: `chronicle-${s.slotId}-gender-${Date.now()}`,
                            day: s.worldState.day,
                            hour: s.worldState.hour,
                            locationId: s.worldState.currentLocationId,
                            category: 'milestone',
                            text: `Reshaped mortal vessel identity at the Altar to ${nextGender === 'male' ? 'Male' : 'Female'}.`,
                          },
                          ...s.chronicles,
                        ],
                      }));
                    }}
                    className="border border-[#7A5C29] bg-[#1E1B18] px-2.5 py-1 font-display text-[10px] font-bold uppercase text-[#F4EFE6] hover:bg-[#A67C37] hover:text-[#1E1B18]"
                  >
                    Shift to {(character.gender ?? 'male') === 'male' ? '♀ Female' : '♂ Male'}
                  </button>
                </div>
              )}
              <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                {RACE_EVOLUTIONS.map((rule) => {
                  const check = checkEvolutionRequirements(slot, rule);
                  return (
                    <div
                      key={rule.raceId}
                      className="flex items-start gap-3 border border-[#C8BFA8] bg-[#EAE2D3]/70 p-3 text-xs"
                    >
                      <div className="recessed-socket flex h-16 w-16 shrink-0 items-center justify-center border-2 border-[#7A5C29] bg-[#1B140E]">
                        <PlayerPortraitCanvas
                          race={rule.raceId}
                          equippedTool={null}
                          bodyArmorTier="none"
                          hasShield={false}
                          weaponEnchantment={null}
                          size={64}
                          scale={1.75}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#1E1B18]">
                            {rule.name}
                          </span>
                          <button
                            type="button"
                            disabled={!check.eligible}
                            onClick={async () => {
                              const prevRace = character.race;
                              await onUpdateSlot((s) =>
                                performMetamorphosis(s, rule)
                              );
                              await onDiscoverRace(rule.raceId);
                              onClose();
                              if (onTriggerMetamorphosis && prevRace !== rule.raceId) {
                                onTriggerMetamorphosis(prevRace, rule.raceId);
                              }
                            }}
                            className="border border-[#8B2635] bg-[#8B2635] px-2.5 py-1 font-display text-[11px] font-semibold text-[#F4EFE6] hover:bg-[#721E2A] disabled:opacity-40"
                          >
                            Transform
                          </button>
                        </div>
                        <p className="mt-1 text-[11px] text-[#5C5346]">
                          {rule.summary}
                        </p>
                        {!check.eligible && (
                          <p className="mt-1 font-mono text-[10px] text-[#8B2635]">
                            Missing: {check.reasons.join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(entity.kind === 'anvil' || entity.kind === 'alchemy_table') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#C8BFA8] pb-2 text-xs">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBenchTab('craft')}
                    className={`border px-2.5 py-1 text-xs font-semibold ${
                      benchTab === 'craft'
                        ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                        : 'border-[#C8BFA8] bg-[#EAE2D3] text-[#1E1B18]'
                    }`}
                  >
                    {entity.kind === 'anvil' ? 'Forge & Repair' : 'Brew'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBenchTab('enchant')}
                    className={`border px-2.5 py-1 text-xs font-semibold ${
                      benchTab === 'enchant'
                        ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                        : 'border-[#C8BFA8] bg-[#EAE2D3] text-[#1E1B18]'
                    }`}
                  >
                    Enchant ({monsterCoresCount} Cores)
                  </button>
                </div>
                <span className="font-mono text-[#5C5346]">
                  DEX {character.stats.dex}
                </span>
              </div>

              {benchTab === 'enchant' ? (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#5C5346]">
                    Socket a Monster Core into equipped or carried gear to
                    imbue elemental power.
                  </p>
                  {enchantableGear.length === 0 ? (
                    <p className="text-xs italic text-[#5C5346]">
                      No equippable weapons or armor in pack.
                    </p>
                  ) : (
                    <div className="max-h-[250px] space-y-2 overflow-y-auto pr-1">
                      {enchantableGear.map((item) => (
                        <div
                          key={item.id}
                          className="border border-[#C8BFA8] bg-[#EAE2D3]/70 p-2.5 text-xs"
                        >
                          <div className="font-semibold text-[#1E1B18]">
                            {item.name}
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {ENCHANTMENT_INFO.map((enc) => (
                              <button
                                key={enc.kind}
                                type="button"
                                disabled={monsterCoresCount < 1 || stamina < 10}
                                title={enc.effect}
                                onClick={() =>
                                  onUpdateSlot((s) =>
                                    incrementRacialQuestCrafts(
                                      enchantItemWithCore(s, item.id, enc.kind)
                                    )
                                  )
                                }
                                className="border border-[#A67C37] bg-[#F4EFE6] px-2 py-1 text-[10px] font-semibold hover:bg-[#8B2635] hover:text-[#F4EFE6] disabled:opacity-40"
                              >
                                {enc.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                {stationRecipes.map((rec) => {
                  const tpl = ITEM_TEMPLATES[rec.outputTemplateId];
                  const skillLvl =
                    character.skills[rec.requiredSkillId]?.level ?? 0;
                  const hasSkill = skillLvl >= rec.minSkillLevel;
                  const hasMats = rec.ingredients.every(
                    (ing) => countTemplate(ing.templateId) >= ing.quantity
                  );
                  const canCraft =
                    hasSkill && hasMats && stamina >= rec.staminaCost;

                  return (
                    <button
                      key={rec.id}
                      type="button"
                      disabled={!canCraft}
                      onClick={() =>
                        onUpdateSlot((s) =>
                          incrementRacialQuestCrafts(craftRecipe(s, rec))
                        )
                      }
                      className="flex w-full items-center gap-2.5 border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-2 text-left text-xs hover:border-[#A67C37] disabled:opacity-45"
                    >
                      {tpl && (
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#7A5C29] bg-[#211812]">
                          <ItemIconCanvas
                            item={{ ...tpl, id: `craft-${rec.id}`, quantity: 1 }}
                            size={24}
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex justify-between font-semibold text-[#1E1B18]">
                          <span>{tpl?.name ?? rec.outputTemplateId}</span>
                          <span className="font-mono text-[11px] text-[#5C5346]">
                            Req Lv.{rec.minSkillLevel} &middot; -{rec.staminaCost}{' '}
                            STA
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-[#5C5346]">
                          {rec.ingredients
                            .map(
                              (ing) =>
                                `${ITEM_TEMPLATES[ing.templateId]?.name ?? ing.templateId} (${countTemplate(ing.templateId)}/${ing.quantity})`
                            )
                            .join(' + ')}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {entity.kind === 'anvil' && repairableItems.length > 0 && (
                <div className="border-t border-[#C8BFA8] pt-2.5">
                  <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                    Repair Damaged Gear
                  </h4>
                  <div className="space-y-1.5">
                    {repairableItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={stamina < 8}
                        onClick={() =>
                          onUpdateSlot((s) =>
                            incrementRacialQuestCrafts(repairGearItem(s, item.id))
                          )
                        }
                        className="flex w-full items-center justify-between border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-1.5 text-xs hover:border-[#3A5A40]"
                      >
                        <span>{item.name}</span>
                        <span className="font-mono text-[11px]">
                          {item.durability}/{item.maxDurability} → Repair
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
                </>
              )}
            </div>
          )}

          {entity.kind === 'market' && (
            <div className="space-y-4">
              {isClosedHours && (
                <div className="border border-[#A67C37] bg-[#A67C37]/15 p-2.5 text-xs text-[#1E1B18]">
                  <strong>Evening / Night Hours ({String(worldState.hour).padStart(2, '0')}:00):</strong>{' '}
                  Merchants have left for the Tavern or bed. Return between 07:00
                  and 19:00 (Shadowport stays open 24/7).
                </div>
              )}
              {raceMarkupPct > 0 && (
                <div className="border border-[#8B2635] bg-[#8B2635]/10 p-2 text-xs text-[#8B2635]">
                  <strong>Lawful Prejudice (+{raceMarkupPct}% prices):</strong>{' '}
                  Merchants here distrust your race. Wear a face-concealing hood or helm to disguise yourself!
                </div>
              )}
              {disguised && raceMarkupPct === 0 && (character.race === 'goblin' || character.race === 'skeleton' || character.race === 'archdemon' || character.race === 'vampire') && (
                <div className="border border-[#3A5A40] bg-[#3A5A40]/10 p-2 text-xs text-[#3A5A40]">
                  <strong>Disguise Active:</strong> Your headgear conceals your features from lawful merchants.
                </div>
              )}
              {crimeResult && (
                <div className="border border-[#8B2635] bg-[#EAE2D3] p-2 text-xs font-semibold text-[#1E1B18]">
                  {crimeResult}
                </div>
              )}
              {currentCityId === 'shadowport' &&
                ((character.reputation.wantedHeat ?? 0) > 0 ||
                  character.reputation.outlawStatus ||
                  character.reputation.infamy > 0) && (
                  <div className="flex items-center justify-between border border-[#A67C37] bg-[#1E1B18] p-2.5 text-xs text-[#F4EFE6]">
                    <span>
                      Broker Service: Erase Wanted &amp; Outlaw Bounty (80g)
                    </span>
                    <button
                      type="button"
                      disabled={inventory.gold < 80}
                      onClick={() => {
                        sfxEngine.playCoin();
                        onUpdateSlot((s) => clearOutlawBounty(s, 80));
                        setCrimeResult('Shadowport Broker forged clean papers for you (-80g).');
                      }}
                      className="border border-[#A67C37] bg-[#A67C37] px-2.5 py-1 text-[11px] font-semibold text-[#1E1B18] disabled:opacity-45"
                    >
                      Clear Bounty (80g)
                    </button>
                  </div>
                )}
              <div className="flex items-center justify-between border-b border-[#C8BFA8] pb-2 text-xs">
                <span className="text-[#5C5346]">
                  Discount:{' '}
                  <strong className="font-mono text-[#3A5A40]">
                    {shopDiscountPct}%
                  </strong>{' '}
                  &middot; Supply-Demand Active
                </span>
                <span className="font-mono font-bold text-[#1E1B18]">
                  Purse: {formatGold(inventory.gold)}
                </span>
              </div>

              <div>
                <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                  Local Market Stock ({SETTLEMENTS[currentCityId]?.name ?? currentCityId})
                </h4>
                <div className="max-h-[200px] space-y-1.5 overflow-y-auto pr-1">
                  {Object.values(cityMarket.listings).map((listing) => {
                    const tpl = ITEM_TEMPLATES[listing.itemId];
                    if (!tpl) return null;
                    const price = discounted(listing.currentPrice);
                    const tooHeavy =
                      currentWeight + tpl.weight > inventory.maxWeight;
                    return (
                      <div
                        key={listing.itemId}
                        className="flex w-full items-center gap-2 border border-[#C8BFA8] bg-[#EAE2D3] px-2.5 py-1.5 text-xs"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#7A5C29] bg-[#211812]">
                          <ItemIconCanvas
                            item={{ ...tpl, id: `shop-${listing.itemId}`, quantity: 1 }}
                            size={24}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between font-semibold">
                            <span>
                              {listing.name}{' '}
                              <span className="font-mono text-[10px] text-[#5C5346]">
                                (Stock: {listing.stock})
                              </span>
                            </span>
                            <span className="font-mono">{price}g</span>
                          </div>
                          <div className="truncate text-[11px] text-[#5C5346]">
                            {tpl.description}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={
                            listing.stock <= 0 ||
                            inventory.gold < price ||
                            tooHeavy
                          }
                          onClick={() =>
                            onUpdateSlot((s) =>
                              buyFromCityMarket(
                                s,
                                currentCityId,
                                listing.itemId,
                                shopDiscountPct
                              )
                            )
                          }
                          className="shrink-0 border border-[#3A5A40] bg-[#3A5A40] px-2 py-1 text-[10px] font-semibold text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-40"
                        >
                          Buy
                        </button>
                        <button
                          type="button"
                          disabled={listing.stock <= 0 || tooHeavy}
                          onClick={() => {
                            let msg = '';
                            onUpdateSlot((s) => {
                              const res = stealFromMerchant(
                                s,
                                currentCityId,
                                listing.itemId
                              );
                              msg = res.message;
                              if (res.success) sfxEngine.playCoin();
                              return res.slot;
                            });
                            setCrimeResult(msg);
                          }}
                          title="Attempt to pilfer (DEX + Stealth)"
                          className="shrink-0 border border-[#8B2635] bg-[#1E1B18] px-2 py-1 text-[10px] font-semibold text-[#F4EFE6] hover:bg-[#8B2635] disabled:opacity-40"
                        >
                          Steal
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#C8BFA8] pt-3">
                <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                  Sell Goods (Lowers Local Price)
                </h4>
                {sellableItems.length === 0 ? (
                  <p className="text-xs italic text-[#5C5346]">
                    No trade goods or monster loot to sell.
                  </p>
                ) : (
                  <div className="max-h-[150px] space-y-1.5 overflow-y-auto pr-1">
                    {sellableItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between border border-[#C8BFA8] bg-[#EAE2D3]/60 px-3 py-1.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold">{item.name}</span>{' '}
                          <span className="font-mono text-[#5C5346]">
                            x{item.quantity}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (item.heirloomFrom) {
                              const ok = window.confirm(
                                `Heirloom "${item.name}" [Heirloom — Gen. ${item.heirloomFrom.generation}] will be sold permanently. Are you sure you want to sell it?`
                              );
                              if (!ok) return;
                            }
                            onUpdateSlot((s) =>
                              sellToCityMarket(s, currentCityId, item.id)
                            );
                          }}
                          className="border border-[#3A5A40] bg-[#3A5A40] px-2.5 py-1 font-mono text-[11px] text-[#F4EFE6] hover:bg-[#2F4A34]"
                        >
                          Sell 1
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {entity.kind === 'npc' && (
            <>
              <p className="border-l-2 border-[#A67C37] bg-[#EAE2D3]/55 py-2 pr-3 pl-3 italic text-[#1E1B18]">
                &ldquo;Caravans depart from the north gate to Ironhold,
                Sylvanreach, and Shadowport. Buy low where goods are plentiful,
                and sell high where they&apos;re scarce.&rdquo;
              </p>
              <button
                type="button"
                onClick={() =>
                  runAndClose({
                    xpDelta: 2,
                    category: 'travel',
                    chronicleText:
                      'Spoke with Watchman Bram at the Ashford gatehouse.',
                  })
                }
                className="w-full border border-[#1E1B18] bg-[#1E1B18] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:border-[#8B2635] hover:bg-[#8B2635]"
              >
                Thank the Watchman
              </button>
              <button
                type="button"
                onClick={async () => {
                  const chance = Math.min(
                    85,
                    22 +
                      character.stats.agi * 2 +
                      character.stats.dex * 1.5 +
                      (character.skills.stealth?.level ?? 0) * 4
                  );
                  if (Math.random() * 100 < chance) {
                    const stolen = 8 + Math.floor(Math.random() * 15);
                    sfxEngine.playCoin();
                    await runAndClose({
                      goldDelta: stolen,
                      xpDelta: 12,
                      skillGrant: { id: 'stealth', name: 'Stealth', xp: 14 },
                      category: 'labor',
                      chronicleText: `Pickpocketed ${stolen}g from Watchman Bram without being seen!`,
                    });
                  } else {
                    await onUpdateSlot((s) => ({
                      ...s,
                      character: {
                        ...s.character,
                        reputation: {
                          ...s.character.reputation,
                          infamy: s.character.reputation.infamy + 12,
                        },
                      },
                      chronicles: [
                        {
                          id: `chronicle-${s.slotId}-pickfail-${Date.now()}`,
                          day: s.worldState.day,
                          hour: s.worldState.hour,
                          locationId: s.worldState.currentLocationId,
                          category: 'milestone' as const,
                          text: 'Caught pickpocketing Watchman Bram! Infamy +12 — Town Guards are hostile!',
                        },
                        ...s.chronicles,
                      ].slice(0, 100),
                    }));
                    onClose();
                  }
                }}
                className="w-full border border-[#8B2635] bg-transparent px-4 py-1.5 text-xs font-semibold text-[#8B2635] hover:bg-[#8B2635] hover:text-[#F4EFE6]"
              >
                Pickpocket (Stealth Check)
              </button>
            </>
          )}

          {entity.kind === 'scholar' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#C8BFA8] pb-2 text-xs">
                <span className="text-[#5C5346]">
                  Haggling Discount:{' '}
                  <strong className="font-mono text-[#3A5A40]">
                    {shopDiscountPct}%
                  </strong>
                </span>
                <span className="font-mono font-bold text-[#1E1B18]">
                  Purse: {formatGold(inventory.gold)}
                </span>
              </div>
              <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                {BOOK_STOCK.map(({ key, basePrice }) => {
                  const tpl = ITEM_TEMPLATES[key];
                  const price = discounted(basePrice);
                  const known = Boolean(
                    tpl.teachesSkillId && character.skills[tpl.teachesSkillId]
                  );
                  const tooHeavy =
                    currentWeight + tpl.weight > inventory.maxWeight;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={inventory.gold < price || tooHeavy}
                      onClick={() =>
                        onApplyOutcome({
                          goldDelta: -price,
                          category: 'market',
                          chronicleText: `Bought "${tpl.name}" from Scholar Veren for ${price}g.`,
                          addItem: { ...tpl, quantity: 1 },
                        })
                      }
                      className="w-full border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-2 text-left text-xs hover:border-[#A67C37] disabled:opacity-45"
                    >
                      <div className="flex justify-between font-semibold">
                        <span>
                          {tpl.name}{' '}
                          {known && (
                            <span className="ml-1 font-mono text-[10px] text-[#3A5A40]">
                              (Known)
                            </span>
                          )}
                        </span>
                        <span className="font-mono">{price}g</span>
                      </div>
                      <div className="text-[11px] text-[#5C5346]">
                        {tpl.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {entity.kind === 'trainer_captain' && (
            <div className="space-y-3">
              {captainQuest.completed ? (
                <p className="border-l-2 border-[#3A5A40] bg-[#EAE2D3]/60 p-3 text-xs text-[#1E1B18]">
                  &ldquo;You&apos;ve proven your mettle, soldier. Keep your
                  blade sharp out in the marches.&rdquo; (Training Complete)
                </p>
              ) : captainQuest.stage === 0 ? (
                <>
                  <p className="text-xs text-[#5C5346]">
                    &ldquo;Slay 3 monsters in the Sewers (or bring 2 Matted Rat
                    Pelts), and I&apos;ll teach you [Swordsmanship] or [Heavy
                    Smash].&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpdateSlot((s) => ({
                        ...s,
                        character: {
                          ...s.character,
                          trainingQuests: {
                            ...(s.character.trainingQuests ?? {}),
                            captain_combat: { stage: 1, completed: false },
                          },
                        },
                      }));
                      onClose();
                    }}
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34]"
                  >
                    Accept Training Quest
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs text-[#5C5346]">
                    Progress: Monsters Slain ({character.monsterKills ?? 0}/3)
                    or Rat Pelts ({countTemplate('rat_pelt')}/2)
                  </p>
                  <button
                    type="button"
                    disabled={
                      (character.monsterKills ?? 0) < 3 &&
                      countTemplate('rat_pelt') < 2
                    }
                    onClick={async () => {
                      await onUpdateSlot((s) => {
                        let next =
                          countTemplate('rat_pelt') >= 2
                            ? (consumeTemplateItems(s, 'rat_pelt', 2) ?? s)
                            : s;
                        const skillToLearn = next.character.skills.swordsmanship
                          ? 'heavy_smash'
                          : 'swordsmanship';
                        next = grantSkill(
                          next,
                          skillToLearn,
                          `Completed Captain Aldric's training and learned [${skillToLearn === 'swordsmanship' ? 'Swordsmanship' : 'Heavy Smash'}].`
                        );
                        return {
                          ...next,
                          character: {
                            ...next.character,
                            xp: next.character.xp + 40,
                            trainingQuests: {
                              ...(next.character.trainingQuests ?? {}),
                              captain_combat: { stage: 2, completed: true },
                            },
                          },
                        };
                      });
                      onClose();
                    }}
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
                  >
                    Complete Training (Learn Combat Skill + 40 XP)
                  </button>
                </>
              )}
            </div>
          )}

          {entity.kind === 'trainer_smith' && (
            <div className="space-y-3">
              {smithQuest.completed ? (
                <p className="border-l-2 border-[#3A5A40] bg-[#EAE2D3]/60 p-3 text-xs text-[#1E1B18]">
                  &ldquo;That iron sang true on the anvil. Put that shortsword
                  and smithing lore to good use.&rdquo; (Training Complete)
                </p>
              ) : smithQuest.stage === 0 ? (
                <>
                  <p className="text-xs text-[#5C5346]">
                    &ldquo;Bring me 3 Bog-Iron Ore and 2 Timber, and I&apos;ll
                    teach you [Blacksmithing] and gift you a Rusty
                    Shortsword.&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpdateSlot((s) => ({
                        ...s,
                        character: {
                          ...s.character,
                          trainingQuests: {
                            ...(s.character.trainingQuests ?? {}),
                            torin_smith: { stage: 1, completed: false },
                          },
                        },
                      }));
                      onClose();
                    }}
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34]"
                  >
                    Accept Forge Quest
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs text-[#5C5346]">
                    Materials: Bog-Iron Ore ({countTemplate('bog_iron_ore')}/3)
                    &middot; Timber ({countTemplate('timber')}/2)
                  </p>
                  <button
                    type="button"
                    disabled={
                      countTemplate('bog_iron_ore') < 3 ||
                      countTemplate('timber') < 2
                    }
                    onClick={async () => {
                      await onUpdateSlot((s) => {
                        let next = consumeTemplateItems(s, 'bog_iron_ore', 3);
                        if (!next) return s;
                        next = consumeTemplateItems(next, 'timber', 2);
                        if (!next) return s;
                        next = grantSkill(
                          next,
                          'blacksmithing',
                          'Forged an ingot with Master Torin, learning [Blacksmithing] and receiving a Rusty Shortsword.'
                        );
                        return {
                          ...next,
                          character: {
                            ...next.character,
                            xp: next.character.xp + 35,
                            trainingQuests: {
                              ...(next.character.trainingQuests ?? {}),
                              torin_smith: { stage: 2, completed: true },
                            },
                          },
                          inventory: {
                            ...next.inventory,
                            items: mergeInventoryItem(
                              next.inventory.items,
                              {
                                ...ITEM_TEMPLATES.rusty_shortsword,
                                quantity: 1,
                              },
                              next.slotId
                            ),
                          },
                        };
                      });
                      onClose();
                    }}
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
                  >
                    Deliver Materials (Learn Blacksmithing + Shortsword)
                  </button>
                </>
              )}
            </div>
          )}

          {entity.kind === 'job_sweep' && (
            <>
              <p className="text-[#5C5346]">
                Clear drifted ash from the cobbles.
              </p>
              <button
                type="button"
                disabled={stamina < 15}
                onClick={() => {
                  const basePay = 8 + Math.floor(Math.random() * 7);
                  const pay = basePay + (equippedTool === 'broom' ? 4 : 0);
                  void runAndClose({
                    hoursCost: 2,
                    staminaDelta: -15,
                    hungerDelta: -8,
                    goldDelta: pay,
                    xpDelta: 14,
                    renownDelta: 1,
                    laborKind: 'sweep',
                    trainStats: ['agi', 'dex'],
                    skillGrant: {
                      id: 'street_sweeping',
                      name: 'Street Sweeping',
                      xp: 12,
                    },
                    category: 'labor',
                    chronicleText: `Swept streets for 2 hours, earning ${pay}g.`,
                  });
                }}
                className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2.5 text-left text-xs text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
              >
                <div className="font-display font-semibold uppercase tracking-wider">
                  Sweep Streets ({equippedTool === 'broom' ? '12-18g' : '8-14g'},
                  +14 XP)
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                  2h &middot; -15 STA &middot; -8% Satiety
                </div>
              </button>
            </>
          )}

          {entity.kind === 'job_haul' && (
            <>
              <p className="text-[#5C5346]">
                Stack heavy ironbound crates inside the warehouse.
              </p>
              <button
                type="button"
                disabled={stamina < 25}
                onClick={() => {
                  const pay = 15 + Math.floor(Math.random() * 8);
                  void runAndClose({
                    hoursCost: 3,
                    staminaDelta: -25,
                    hungerDelta: -12,
                    goldDelta: pay,
                    xpDelta: 22,
                    laborKind: 'haul',
                    trainStats: ['str', 'vit'],
                    skillGrant: {
                      id: 'heavy_hauling',
                      name: 'Heavy Hauling',
                      xp: 15,
                    },
                    category: 'labor',
                    chronicleText: `Hauled warehouse crates for 3 hours, earning ${pay}g.`,
                  });
                }}
                className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2.5 text-left text-xs text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
              >
                <div className="font-display font-semibold uppercase tracking-wider">
                  Haul Crates (15-22g, +22 XP)
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                  3h &middot; -25 STA &middot; -12% Satiety
                </div>
              </button>
            </>
          )}

          {entity.kind === 'job_charcoal' && (
            <>
              <p className="text-[#5C5346]">
                Stack bagged charcoal beside the kilns.
              </p>
              <button
                type="button"
                disabled={stamina < 18}
                onClick={() => {
                  const pay = 10 + Math.floor(Math.random() * 6);
                  void runAndClose({
                    hoursCost: 2,
                    staminaDelta: -18,
                    hungerDelta: -10,
                    goldDelta: pay,
                    xpDelta: 16,
                    laborKind: 'haul',
                    trainStats: ['str', 'vit'],
                    category: 'labor',
                    chronicleText: `Stacked kiln charcoal sacks for 2 hours, earning ${pay}g.`,
                  });
                }}
                className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2.5 text-left text-xs text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
              >
                <div className="font-display font-semibold uppercase tracking-wider">
                  Stack Charcoal Sacks (10-15g, +16 XP)
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                  2h &middot; -18 STA &middot; -10% Satiety
                </div>
              </button>
            </>
          )}

          {entity.kind === 'tavern' && (
            <div className="space-y-2.5">
              <p className="text-[#5C5346]">
                Purse:{' '}
                <strong className="font-mono text-[#1E1B18]">
                  {inventory.gold}g
                </strong>
              </p>
              <button
                type="button"
                onClick={handleAlleyRest}
                className="w-full border border-[#C8BFA8] bg-[#EAE2D3] px-4 py-2 text-left text-xs text-[#1E1B18] hover:border-[#8B2635]"
              >
                <div className="flex justify-between font-semibold">
                  <span>Rest by Alleyway (Pickpocket Risk)</span>
                  <span className="font-mono text-[#3A5A40]">Free</span>
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#5C5346]">
                  4h &middot; +40 STA &middot; +10 HP &middot; -8% Satiety
                </div>
              </button>
              {(() => {
                const guildDisc = getGuildDiscountPct(slot);
                const bedCost = homelandActive
                  ? 0
                  : Math.max(1, Math.round(10 * (1 - guildDisc / 100)));
                return (
                  <button
                    type="button"
                    disabled={inventory.gold < bedCost}
                    onClick={() =>
                      runAndClose({
                        hoursCost: 8,
                        staminaDelta: character.vitals.maxStamina,
                        hpDelta:
                          character.race === 'golem' ? 0 : character.vitals.maxHp,
                        hungerDelta: -15,
                        goldDelta: -bedCost,
                        category: 'travel',
                        chronicleText:
                          character.race === 'golem'
                            ? 'Stood motionless in a rented alcove for 8 hours (Golems must use Monster Cores to mend HP).'
                            : homelandActive
                              ? 'Rested free of charge in a homeland hearth bed for 8 hours.'
                              : `Rented a warm tavern bed for ${bedCost}g and slept for 8 hours.`,
                      })
                    }
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-left text-xs text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
                  >
                    <div className="flex justify-between font-semibold">
                      <span>{homelandActive ? 'Rest in Homeland Bed' : 'Rent Tavern Bed'}</span>
                      <span className="font-mono">
                        {homelandActive ? 'Free (Kin)' : `${bedCost}g`}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                      8h &middot; Full Stamina{character.race === 'golem' ? '' : ' & HP'}
                    </div>
                  </button>
                );
              })()}

              {/* Hireable Tavern Companions */}
              <div className="border-t border-[#C8BFA8] pt-3">
                <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                  Hireable Mercenaries ({activeCompanions.length}/2 Active)
                </h4>
                {activeCompanions.length > 0 && (
                  <div className="mb-2 space-y-1">
                    {activeCompanions.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between border border-[#3A5A40] bg-[#3A5A40]/10 px-2.5 py-1.5 text-xs"
                      >
                        <span>
                          <strong>{c.name}</strong> ({c.dailyWage}g/day)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSlot((s) => dismissCompanion(s, c.id))
                          }
                          className="border border-[#8B2635] px-2 py-0.5 text-[10px] text-[#8B2635]"
                        >
                          Dismiss
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="space-y-1.5">
                  {HIREABLE_COMPANIONS.map((tpl) => {
                    const fee = Math.max(
                      10,
                      Math.round(tpl.hireFee * (1 - shopDiscountPct / 100))
                    );
                    const alreadyHired = activeCompanions.some(
                      (c) => c.role === tpl.role
                    );
                    const compProfile = resolveNpcProfile(tpl.name);
                    return (
                      <button
                        key={tpl.role}
                        type="button"
                        disabled={
                          alreadyHired ||
                          activeCompanions.length >= 2 ||
                          inventory.gold < fee
                        }
                        onClick={async () => {
                          sfxEngine.playCoin();
                          await onUpdateSlot((s) =>
                            hireCompanion(s, tpl, shopDiscountPct)
                          );
                        }}
                        className="flex w-full items-center gap-3 border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-2 text-left text-xs hover:border-[#A67C37] disabled:opacity-45"
                      >
                        {compProfile && (
                          <NpcPortraitCanvas profile={compProfile} size={44} />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between font-semibold text-[#1E1B18]">
                            <span>{tpl.name}</span>
                            <span className="font-mono text-[#8B2635]">
                              {alreadyHired ? 'Hired' : `${fee}g (+${tpl.dailyWage}g/day)`}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#5C5346]">
                            {tpl.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hearth Cooking */}
              <div className="border-t border-[#C8BFA8] pt-3">
                <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                  Tavern Hearth &amp; Cooking (Timed Buff Meals)
                </h4>
                <div className="space-y-1.5">
                  {COOKING_RECIPES.map((recipe) => {
                    const canCook = recipe.ingredients.every((ing) => {
                      const owned = inventory.items
                        .filter((i) => i.templateId === ing.templateId)
                        .reduce((acc, i) => acc + i.quantity, 0);
                      return owned >= ing.count;
                    });
                    return (
                      <button
                        key={recipe.id}
                        type="button"
                        disabled={!canCook}
                        onClick={() => {
                          sfxEngine.playCoin();
                          void onUpdateSlot((s) => cookMeal(s, recipe));
                        }}
                        className="w-full border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-1.5 text-left text-xs text-[#1E1B18] hover:border-[#A67C37] disabled:opacity-45"
                      >
                        <div className="flex justify-between font-semibold">
                          <span>{recipe.name}</span>
                          <span className="font-mono text-[#3A5A40]">
                            {recipe.hoursCost}h
                          </span>
                        </div>
                        <div className="text-[11px] text-[#5C5346]">
                          Needs:{' '}
                          {recipe.ingredients
                            .map(
                              (ing) =>
                                `${ing.count}x ${ITEM_TEMPLATES[ing.templateId]?.name ?? ing.templateId}`
                            )
                            .join(', ')}
                        </div>
                        <div className="font-mono text-[10px] text-[#8B2635]">
                          {recipe.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {(entity.kind === 'tree' ||
            entity.kind === 'ore' ||
            entity.kind === 'herb') && (
            <button
              type="button"
              disabled={stamina < 8}
              onClick={() => {
                const tpl =
                  entity.kind === 'tree'
                    ? ITEM_TEMPLATES.timber
                    : entity.kind === 'ore'
                      ? ITEM_TEMPLATES.bog_iron_ore
                      : ITEM_TEMPLATES.wild_herbs;
                const bonus =
                  (entity.kind === 'tree' && equippedTool === 'hatchet') ||
                  (entity.kind === 'ore' && equippedTool === 'pickaxe')
                    ? 2
                    : 1;
                void runAndClose({
                  hoursCost: 1,
                  staminaDelta: -8,
                  hungerDelta: -4,
                  xpDelta: entity.kind === 'ore' ? 10 : 7,
                  laborKind: entity.kind === 'ore' ? 'mine' : 'forage',
                  category: 'labor',
                  chronicleText: `Gathered ${bonus}x ${tpl.name} from ${entity.name}.`,
                  addItem: { ...tpl, quantity: bonus },
                });
              }}
              className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2.5 text-left text-xs text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
            >
              <div className="font-display font-semibold uppercase tracking-wider">
                Gather{' '}
                {entity.kind === 'tree'
                  ? 'Timber'
                  : entity.kind === 'ore'
                    ? 'Bog-Iron Ore'
                    : 'Wild Herbs'}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                1h &middot; -8 STA &middot; -4% Satiety (or strike with Click/J)
              </div>
            </button>
          )}

          {entity.kind === 'wilds' && (
            <button
              type="button"
              disabled={stamina < 10}
              onClick={() =>
                runAndClose({
                  hoursCost: 1,
                  staminaDelta: -10,
                  hungerDelta: -5,
                  xpDelta: 10,
                  laborKind: 'forage',
                  category: 'travel',
                  chronicleText:
                    'Scouted the path leading into the Grey Marches wilds.',
                })
              }
              className="w-full border border-[#1E1B18] bg-[#1E1B18] px-4 py-2.5 text-left text-xs text-[#F4EFE6] hover:border-[#8B2635] hover:bg-[#8B2635] disabled:opacity-45"
            >
              <div className="font-display font-semibold uppercase tracking-wider">
                Scout the Wilds Edge (+10 XP)
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#EAE2D3]">
                1h &middot; -10 STA &middot; -5% Satiety
              </div>
            </button>
          )}

          {entity.kind === 'fishing_spot' && (() => {
            const hasRod = inventory.items.some(
              (i) => i.templateId === 'fishing_rod' || i.toolKind === 'rod'
            );
            const handleReel = async () => {
              setIsFishingCasting(false);
              const distFromCenter = Math.abs(fishingCursor - 50);
              const isShadowport = currentCityId === 'shadowport';
              let fishTpl = ITEM_TEMPLATES.river_minnow;
              if (distFromCenter <= 12) {
                fishTpl = isShadowport
                  ? ITEM_TEMPLATES.abyssal_eel
                  : ITEM_TEMPLATES.silver_salmon;
              } else if (distFromCenter <= 26) {
                fishTpl = ITEM_TEMPLATES.ash_trout;
              }
              sfxEngine.playCoin();
              setFishingResult(`Caught 1x ${fishTpl.name}!`);
              await onApplyOutcome({
                hoursCost: 1,
                staminaDelta: -6,
                hungerDelta: -3,
                xpDelta: 15,
                category: 'labor',
                chronicleText: `Fished at ${entity.name} and reeled in a ${fishTpl.name}.`,
                addItem: { ...fishTpl, quantity: 1 },
              });
            };
            return (
              <div className="space-y-3">
                {!hasRod ? (
                  <p className="border border-[#8B2635]/40 bg-[#8B2635]/10 p-3 text-xs text-[#8B2635]">
                    You need an <strong>Ashwood Fishing Rod</strong> (sold by
                    General Merchants in Ashford or Shadowport) to fish here.
                  </p>
                ) : (
                  <>
                    <p className="text-xs text-[#5C5346]">
                      Cast your line and click <strong>REEL NOW</strong> when the
                      bobber crosses the golden center zone for prized catches!
                    </p>
                    <div className="relative h-7 border border-[#7A5C29] bg-[#1E1B18]">
                      <div
                        className="absolute inset-y-0 bg-[#3A5A40]/55"
                        style={{ left: '24%', width: '52%' }}
                      />
                      <div
                        className="absolute inset-y-0 bg-[#A67C37]/75"
                        style={{ left: '38%', width: '24%' }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-1.5 -translate-x-1/2 bg-[#F4EFE6] shadow-[0_0_6px_#F4EFE6]"
                        style={{ left: `${fishingCursor}%` }}
                      />
                    </div>
                    {fishingResult && (
                      <div className="border border-[#3A5A40] bg-[#3A5A40]/15 px-3 py-1.5 font-mono text-xs font-semibold text-[#3A5A40]">
                        {fishingResult}
                      </div>
                    )}
                    {!isFishingCasting ? (
                      <button
                        type="button"
                        disabled={stamina < 6}
                        onClick={() => {
                          setFishingResult(null);
                          setIsFishingCasting(true);
                        }}
                        className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
                      >
                        Cast Line (1h &middot; -6 STA)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleReel()}
                        className="w-full border border-[#8B2635] bg-[#8B2635] px-4 py-2 font-display text-xs font-bold tracking-widest text-[#F4EFE6] uppercase hover:bg-[#6E1C28]"
                      >
                        REEL NOW!
                      </button>
                    )}
                  </>
                )}
              </div>
            );
          })()}

          {entity.kind === 'dungeon_entrance' && (() => {
            const dungeonId =
              entity.id === 'dungeon_abyssal_sanctum'
                ? 'abyssal_sanctum'
                : 'forgotten_crypt';
            const meta = DUNGEON_DEFS[dungeonId];
            return (
              <div className="space-y-3">
                <p className="text-xs text-[#5C5346]">
                  <strong>{meta.name}</strong> ({meta.levelRange}) spans{' '}
                  {meta.maxFloors} trap-lined floors with spike traps, floor
                  chasms (leap with <kbd className="font-mono">Space</kbd>),
                  dart walls, locked iron gates, and a Floor-5 Guardian Boss.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void onUpdateSlot((s) => ({
                      ...s,
                      worldState: {
                        ...s.worldState,
                        currentLocationId: `dungeon_${dungeonId}_f1`,
                        dungeonState: {
                          dungeonId,
                          floor: 1,
                          leverPulled: false,
                          clearedChests: [],
                        },
                      },
                      chronicles: [
                        {
                          id: `chronicle-${s.slotId}-dng-${Date.now()}`,
                          day: s.worldState.day,
                          hour: s.worldState.hour,
                          locationId: `dungeon_${dungeonId}_f1`,
                          category: 'travel' as const,
                          text: `Descended into ${meta.name} (Floor 1).`,
                        },
                        ...s.chronicles,
                      ].slice(0, 100),
                    }));
                    onClose();
                  }}
                  className="w-full border border-[#8B2635] bg-[#8B2635] px-4 py-2.5 font-display text-xs font-bold tracking-wider text-[#F4EFE6] uppercase hover:bg-[#6E1C28]"
                >
                  Enter Floor 1
                </button>
              </div>
            );
          })()}

          {entity.kind === 'dungeon_lever' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C5346]">
                {worldState.dungeonState?.leverPulled
                  ? 'The iron lever is already thrown; the eastern vault gate stands open.'
                  : 'An ancient iron lever connected by chains to the eastern stone gate.'}
              </p>
              {!worldState.dungeonState?.leverPulled && (
                <button
                  type="button"
                  onClick={() => {
                    sfxEngine.playSwing();
                    void onUpdateSlot((s) =>
                      s.worldState.dungeonState
                        ? {
                            ...s,
                            worldState: {
                              ...s.worldState,
                              dungeonState: {
                                ...s.worldState.dungeonState,
                                leverPulled: true,
                              },
                            },
                          }
                        : s
                    );
                    onClose();
                  }}
                  className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold text-[#F4EFE6] hover:bg-[#2F4A34]"
                >
                  Pull Iron Lever (Unlock Eastern Gate)
                </button>
              )}
            </div>
          )}

          {entity.kind === 'dungeon_chest' && (
            <button
              type="button"
              onClick={() => {
                const floor = worldState.dungeonState?.floor ?? 1;
                const goldGain = 25 + floor * 22;
                const lootTpl =
                  floor >= 4
                    ? ITEM_TEMPLATES.cursed_relic
                    : ITEM_TEMPLATES.monster_core;
                sfxEngine.playCoin();
                void onUpdateSlot((s) => {
                  const d = s.worldState.dungeonState;
                  if (!d) return s;
                  return {
                    ...s,
                    worldState: {
                      ...s.worldState,
                      dungeonState: {
                        ...d,
                        clearedChests: [...(d.clearedChests ?? []), entity.id],
                      },
                    },
                    inventory: {
                      ...s.inventory,
                      gold: s.inventory.gold + goldGain,
                      items: mergeInventoryItem(
                        s.inventory.items,
                        { ...lootTpl, quantity: 1 },
                        s.slotId
                      ),
                    },
                    chronicles: [
                      {
                        id: `chronicle-${s.slotId}-chest-${Date.now()}`,
                        day: s.worldState.day,
                        hour: s.worldState.hour,
                        locationId: s.worldState.currentLocationId,
                        category: 'combat' as const,
                        text: `Plundered ${entity.name}: +${goldGain}g and 1x ${lootTpl.name}.`,
                      },
                      ...s.chronicles,
                    ].slice(0, 100),
                  };
                });
                onClose();
              }}
              className="w-full border border-[#A67C37] bg-[#A67C37] px-4 py-2.5 text-xs font-semibold text-[#F4EFE6] hover:bg-[#8E682B]"
            >
              Open Relic Chest (+Gold &amp; Core/Relic)
            </button>
          )}

          {entity.kind === 'dungeon_stairs' && (
            <button
              type="button"
              onClick={() => {
                void onUpdateSlot((s) => {
                  const d = s.worldState.dungeonState;
                  if (!d) return s;
                  const nextFloor = d.floor + 1;
                  return {
                    ...s,
                    worldState: {
                      ...s.worldState,
                      currentLocationId: `dungeon_${d.dungeonId}_f${nextFloor}`,
                      dungeonState: {
                        ...d,
                        floor: nextFloor,
                        leverPulled: false,
                      },
                    },
                  };
                });
                onClose();
              }}
              className="w-full border border-[#1E1B18] bg-[#1E1B18] px-4 py-2.5 text-xs font-semibold text-[#F4EFE6] hover:bg-[#8B2635]"
            >
              Descend to Floor {(worldState.dungeonState?.floor ?? 1) + 1}
            </button>
          )}

          {entity.kind === 'dungeon_exit' && (
            <button
              type="button"
              onClick={() => {
                void onUpdateSlot((s) => {
                  const d = s.worldState.dungeonState;
                  const meta = d
                    ? DUNGEON_DEFS[d.dungeonId]
                    : DUNGEON_DEFS.forgotten_crypt;
                  return {
                    ...s,
                    worldState: {
                      ...s.worldState,
                      currentLocationId:
                        meta?.exitZoneId ?? 'whispering_woods',
                      dungeonState: null,
                    },
                  };
                });
                onClose();
              }}
              className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2.5 text-xs font-semibold text-[#F4EFE6] hover:bg-[#2F4A34]"
            >
              Climb Out to Surface
            </button>
          )}

          {entity.kind === 'royal_quartermaster' && (() => {
            const kingdom = getKingdomSovereignty(currentCityId);
            const isNative = homelandActive;
            const rep = getEffectiveKingdomReputation(slot, currentCityId);
            const hasAccess = isNative || rep >= 35;
            if (!kingdom) return null;

            return (
              <div className="space-y-3">
                <div className="border border-[#A67C37] bg-[#EAE2D3] p-3 text-xs">
                  <div className="font-display text-sm font-bold text-[#1E1B18]">
                    {kingdom.kingdomName} &mdash; Royal Armory
                  </div>
                  <p className="mt-1 text-[#5C5346]">
                    Ruling Kin:{' '}
                    <strong className="uppercase text-[#1E1B18]">
                      {kingdom.rulingRaces.join(' / ')}
                    </strong>{' '}
                    &middot; Your Standing:{' '}
                    <strong className="font-mono text-[#3A5A40]">
                      {isNative ? 'Native Kin (Honored)' : `${rep} Rep`}
                    </strong>
                  </p>
                </div>

                {!hasAccess ? (
                  <div className="border border-[#8B2635] bg-[#8B2635]/10 p-3 text-xs text-[#8B2635]">
                    <strong>Restricted Royal Stock:</strong> Only{' '}
                    {kingdom.rulingRaces.join(' or ')} kin or outsiders with{' '}
                    <strong>Honored (35+)</strong> reputation in{' '}
                    {kingdom.kingdomName} may requisition from this armory.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {kingdom.royalStock.map((itemId) => {
                      const tpl = ITEM_TEMPLATES[itemId];
                      if (!tpl) return null;
                      const baseCost = Math.max(25, (tpl.sellPrice ?? 20) * 2);
                      const price = isNative
                        ? Math.round(baseCost * 0.75)
                        : baseCost;
                      const tooHeavy =
                        currentWeight + tpl.weight > inventory.maxWeight;
                      return (
                        <div
                          key={itemId}
                          className="flex items-center gap-2.5 border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-2 text-xs"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#7A5C29] bg-[#211812]">
                            <ItemIconCanvas
                              item={{ ...tpl, id: `royal-${itemId}`, quantity: 1 }}
                              size={24}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex justify-between font-semibold">
                              <span>{tpl.name}</span>
                              <span className="font-mono text-[#7A5C29]">
                                {price}g
                              </span>
                            </div>
                            <div className="text-[11px] text-[#5C5346]">
                              {tpl.description}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={inventory.gold < price || tooHeavy}
                            onClick={() => {
                              sfxEngine.playCoin();
                              onUpdateSlot((s) =>
                                buyFromRoyalQuartermaster(s, currentCityId, itemId)
                              );
                            }}
                            className="shrink-0 border border-[#A67C37] bg-[#1E1B18] px-3 py-1.5 text-[11px] font-semibold text-[#F4EFE6] hover:bg-[#A67C37] hover:text-[#1E1B18] disabled:opacity-40"
                          >
                            Acquire
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {entity.kind === 'town_hall' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C5346]">
                Travelers of <strong>Level 15+</strong> may permanently retire
                their character here, enshrining their portrait, stats, wealth,
                and full Chronicle in the Account Hall of Fame.
              </p>
              {character.level < 15 ? (
                <div className="border border-[#C8BFA8] bg-[#EAE2D3] p-3 text-xs italic text-[#5C5346]">
                  Requires Level 15 (Currently Level {character.level}).
                </div>
              ) : !confirmRetire ? (
                <button
                  type="button"
                  onClick={() => setConfirmRetire(true)}
                  className="w-full border border-[#A67C37] bg-[#A67C37] px-4 py-2.5 font-display text-xs font-bold tracking-wider text-[#F4EFE6] uppercase hover:bg-[#8E682B]"
                >
                  Retire &amp; Enshrine in Hall of Fame
                </button>
              ) : (
                <div className="space-y-2 border border-[#8B2635] bg-[#8B2635]/10 p-3">
                  <p className="text-xs font-semibold text-[#8B2635]">
                    This character will be permanently archived in the Vault of Legends
                    and this Ledger slot will be freed for a new descendant. Continue?
                  </p>
                  <input
                    type="text"
                    maxLength={20}
                    value={retireDynastyInput}
                    onChange={(e) => setRetireDynastyInput(e.target.value)}
                    placeholder={
                      character.dynastyName
                        ? `Dynasty: ${character.dynastyName}`
                        : 'Dynasty / Family Name (optional)...'
                    }
                    className="w-full border border-[#B8AC92] bg-[#F4EFE6] px-2.5 py-1 text-xs text-[#1E1B18]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        if (onRetire) {
                          void onRetire(retireDynastyInput.trim() || undefined);
                        }
                      }}
                      className="flex-1 bg-[#8B2635] px-3 py-1.5 text-xs font-semibold text-[#F4EFE6]"
                    >
                      Confirm Retirement
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRetire(false)}
                      className="flex-1 border border-[#C8BFA8] bg-[#F4EFE6] px-3 py-1.5 text-xs text-[#1E1B18]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {entity.kind === 'estate_door' && (() => {
            const ownedZones =
              prop.ownedEstateZones ??
              (prop.estateOwned ? ['ashford_outskirts'] : []);
            const ownedInKingdom = ownedZones.includes(currentCityId);
            const ownedAnywhere = Boolean(prop.estateOwned || prop.chestUnlocked);
            const deedPrice = getPropertyDeedPrice(slot, ESTATE_DEED_PRICE);
            return (
              <div className="space-y-3">
                <p className="text-xs text-[#5C5346]">
                  {ownedInKingdom
                    ? 'Your private residence awaits inside. Enter to manage estate upgrades, rest in your Royal Canopy Bed, swap gear loadouts, or craft at home.'
                    : `Purchase a Personal Estate Deed in this kingdom (${deedPrice}g${homelandActive ? ' · 50% Homeland Discount' : ''}) to expand your royal holdings (${ownedZones.length}/6 kingdoms owned).`}
                </p>
                {!ownedInKingdom && (
                  <button
                    type="button"
                    disabled={inventory.gold < deedPrice}
                    onClick={async () => {
                      sfxEngine.playCoin();
                      await onUpdateSlot((s) => buyEstateDeed(s));
                    }}
                    className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
                  >
                    Buy Personal Estate Deed ({deedPrice}g)
                  </button>
                )}
                {ownedAnywhere && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpdateSlot((s) => ({
                        ...s,
                        worldState: {
                          ...s.worldState,
                          currentLocationId: 'player_estate',
                        },
                        property: {
                          ...getPropertyState(s),
                          estateOwned: true,
                          estateReturnZone: {
                            zoneId: currentCityId,
                            tx: entity.tx,
                            ty: entity.ty,
                          },
                        },
                      }));
                      onClose();
                    }}
                    className="w-full border border-[#A67C37] bg-[#1E1B18] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#A67C37] hover:text-[#1E1B18]"
                  >
                    Enter Personal Estate
                  </button>
                )}
              </div>
            );
          })()}

          {entity.kind === 'estate_exit' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C5346]">
                Step back outside onto your exterior house porch.
              </p>
              <button
                type="button"
                onClick={async () => {
                  const retZone =
                    prop.estateReturnZone?.zoneId ?? 'ashford_outskirts';
                  await onUpdateSlot((s) => ({
                    ...s,
                    worldState: {
                      ...s.worldState,
                      currentLocationId: retZone,
                    },
                  }));
                  onClose();
                }}
                className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34]"
              >
                Exit to Town Porch
              </button>
            </div>
          )}

          {entity.kind === 'estate_blueprint' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#C8BFA8] pb-2 text-xs">
                <span className="text-[#5C5346]">
                  Install permanent upgrades in your Personal Estate
                </span>
                <span className="font-mono font-bold text-[#1E1B18]">
                  Purse: {formatGold(inventory.gold)}
                </span>
              </div>
              <div className="space-y-2">
                {ESTATE_UPGRADES.map((u) => {
                  const installed = Boolean(prop.estateUpgrades?.[u.id]);
                  const price = getEstateUpgradePrice(slot, u.id);
                  return (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-3 border border-[#C8BFA8] bg-[#EAE2D3] p-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-[#1E1B18]">
                          {u.name}
                        </div>
                        <div className="text-[11px] text-[#5C5346]">
                          {u.description}
                        </div>
                      </div>
                      {installed ? (
                        <span className="shrink-0 border border-[#3A5A40] bg-[#3A5A40]/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#3A5A40]">
                          Installed
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={inventory.gold < price}
                          onClick={async () => {
                            sfxEngine.playCoin();
                            await onUpdateSlot((s) => buyEstateUpgrade(s, u.id));
                          }}
                          className="shrink-0 border border-[#A67C37] bg-[#1E1B18] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#F4EFE6] hover:bg-[#A67C37] hover:text-[#1E1B18] disabled:opacity-45"
                        >
                          {price}g
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {entity.kind === 'estate_bed' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C5346]">
                Rest in your Royal Canopy Bed for free to restore{' '}
                <strong>100% HP, MP, and Stamina</strong> and gain the{' '}
                <strong>Well-Rested</strong> buff (+10% XP Gain &amp; +10% Max
                Stamina for 12h).
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    sfxEngine.playCoin();
                    await onUpdateSlot((s) => restInCanopyBed(s, 'morning'));
                    onClose();
                  }}
                  className="border border-[#3A5A40] bg-[#3A5A40] px-3 py-2 text-xs font-semibold text-[#F4EFE6] hover:bg-[#2F4A34]"
                >
                  Rest to Morning (07:00)
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    sfxEngine.playCoin();
                    await onUpdateSlot((s) => restInCanopyBed(s, 'night'));
                    onClose();
                  }}
                  className="border border-[#2C4D75] bg-[#2C4D75] px-3 py-2 text-xs font-semibold text-[#F4EFE6] hover:bg-[#223B59]"
                >
                  Rest to Night (20:00)
                </button>
              </div>
            </div>
          )}

          {entity.kind === 'estate_mannequin' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C5346]">
                Save your current 8-slot equipment setup to{' '}
                <strong>Loadout A</strong> or <strong>Loadout B</strong>, or
                one-click swap between them anytime you visit your estate.
              </p>
              {(['A', 'B'] as const).map((key) => {
                const preset = prop.loadouts?.[key];
                const count = preset
                  ? Object.values(preset).filter(Boolean).length
                  : 0;
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between border border-[#C8BFA8] bg-[#EAE2D3] p-3 text-xs"
                  >
                    <div>
                      <div className="font-display font-bold text-[#1E1B18]">
                        Loadout {key}
                      </div>
                      <div className="font-mono text-[11px] text-[#5C5346]">
                        {preset
                          ? `${count} equipped slot(s) saved`
                          : 'No preset saved yet'}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          sfxEngine.playCoin();
                          void onUpdateSlot((s) => saveLoadoutPreset(s, key));
                        }}
                        className="border border-[#A67C37] bg-[#1E1B18] px-2.5 py-1 text-[11px] font-semibold text-[#F4EFE6] hover:bg-[#A67C37] hover:text-[#1E1B18]"
                      >
                        Save Current
                      </button>
                      <button
                        type="button"
                        disabled={!preset}
                        onClick={() => {
                          sfxEngine.playCoin();
                          void onUpdateSlot((s) => equipLoadoutPreset(s, key));
                        }}
                        className="border border-[#3A5A40] bg-[#3A5A40] px-2.5 py-1 text-[11px] font-semibold text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-40"
                      >
                        Equip {key}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {entity.kind === 'estate_hearth' && (
            <div className="space-y-2.5">
              <p className="text-xs text-[#5C5346]">
                Private Estate Hearth — Cook meals to restore Satiety and gain
                timed combat buffs.
              </p>
              <div className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
                {COOKING_RECIPES.map((rec) => {
                  const canCook = rec.ingredients.every(
                    (ing) => countTemplate(ing.templateId) >= ing.count
                  );
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      disabled={!canCook}
                      onClick={() => {
                        sfxEngine.playCoin();
                        void onUpdateSlot((s) => cookMeal(s, rec));
                      }}
                      className="flex w-full items-center justify-between border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-2 text-left text-xs hover:border-[#A67C37] disabled:opacity-45"
                    >
                      <div>
                        <div className="font-semibold text-[#1E1B18]">
                          {rec.name}
                        </div>
                        <div className="text-[11px] text-[#5C5346]">
                          {rec.ingredients
                            .map(
                              (i) =>
                                `${i.count}x ${ITEM_TEMPLATES[i.templateId]?.name ?? i.templateId}`
                            )
                            .join(', ')}
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-[#3A5A40]">
                        Cook
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {entity.kind === 'arena_master' && (
            <div className="space-y-3">
              <div className="border border-[#A67C37] bg-[#EAE2D3] p-2.5 text-xs">
                <div className="font-display font-bold text-[#1E1B18]">
                  Grog-Krag War-Pit Tournament
                </div>
                <p className="mt-1 text-[#5C5346]">
                  Fight solo wave survival inside the locked stone pit (companions
                  wait outside). Defeats are <strong>non-lethal</strong> even in
                  Ironman. <strong>Ogre &amp; Goblin</strong> kin enter free!
                </p>
              </div>
              <div className="space-y-2">
                {ARENA_TIERS.map((t) => {
                  const fee = getArenaEntryFee(slot, t.tier);
                  return (
                    <div
                      key={t.tier}
                      className="flex items-center justify-between gap-3 border border-[#C8BFA8] bg-[#EAE2D3] p-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-display font-bold text-[#1E1B18]">
                          {t.name} ({t.waves} Waves)
                        </div>
                        <div className="text-[11px] text-[#5C5346]">
                          {t.description}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-[#3A5A40]">
                          Reward: {t.rewardGold}g, +{t.rewardMerit} Merit, Title &ldquo;
                          {t.rewardTitle}&rdquo;
                          {t.rewardItemId
                            ? ` + ${ITEM_TEMPLATES[t.rewardItemId]?.name ?? t.rewardItemId}`
                            : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={inventory.gold < fee}
                        onClick={() => {
                          sfxEngine.playCoin();
                          onStartArena?.(t.tier);
                        }}
                        className="shrink-0 border border-[#8B2635] bg-[#8B2635] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#F4EFE6] hover:bg-[#721E2A] disabled:opacity-45"
                      >
                        {fee === 0 ? 'Enter (Free)' : `Enter (${fee}g)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {entity.kind === 'night_broker' && (() => {
            const stock = getNightBrokerStock(worldState.day);
            const auction = ensureNightAuction(slot);
            const aucTpl = ITEM_TEMPLATES[auction.itemId];
            return (
              <div className="space-y-4">
                <div className="border border-[#4A2563] bg-[#1E1926] p-2.5 text-xs text-[#F4EFE6]">
                  <strong>Shadowport Nocturnal Exchange (21:00–04:00):</strong>{' '}
                  Rare metamorphosis catalysts, Royal Pardon Scrolls, and a nightly
                  Blind Dark Auction.
                </div>

                <div>
                  <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                    Rotating Night Stock
                  </h4>
                  <div className="max-h-[170px] space-y-1.5 overflow-y-auto pr-1">
                    {stock.map((entry) => {
                      const tpl = ITEM_TEMPLATES[entry.itemId];
                      if (!tpl) return null;
                      const tooHeavy =
                        currentWeight + tpl.weight > inventory.maxWeight;
                      return (
                        <div
                          key={entry.itemId}
                          className="flex items-center justify-between gap-2 border border-[#C8BFA8] bg-[#EAE2D3] px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <ItemIconCanvas
                              item={{ ...tpl, id: `nb-${entry.itemId}`, quantity: 1 }}
                              size={20}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-semibold">
                                {tpl.name}
                              </div>
                              <div className="truncate text-[10px] text-[#5C5346]">
                                {tpl.description}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={inventory.gold < entry.price || tooHeavy}
                            onClick={() => {
                              sfxEngine.playCoin();
                              void onUpdateSlot((s) =>
                                buyFromNightBroker(s, entry.itemId, entry.price)
                              );
                            }}
                            className="shrink-0 border border-[#4A2563] bg-[#1E1B18] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#F4EFE6] hover:bg-[#4A2563] disabled:opacity-45"
                          >
                            {entry.price}g
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Nightly 1-Item Blind Dark Auction */}
                <div className="border-t border-[#C8BFA8] pt-3">
                  <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8B2635]">
                    Nightly Dark Auction (Before 04:00)
                  </h4>
                  {aucTpl && (
                    <div className="space-y-2 border border-[#A67C37] bg-[#EAE2D3] p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ItemIconCanvas
                            item={{ ...aucTpl, id: 'auc-lot', quantity: 1 }}
                            size={24}
                          />
                          <div>
                            <div className="font-bold text-[#1E1B18]">
                              {aucTpl.name}
                            </div>
                            <div className="font-mono text-[10px] text-[#5C5346]">
                              High Bidder: {auction.highBidder} &middot;{' '}
                              {auction.currentBid}g
                            </div>
                          </div>
                        </div>
                        {auction.settled && (
                          <span className="font-mono text-[10px] font-bold uppercase text-[#3A5A40]">
                            Sold
                          </span>
                        )}
                      </div>
                      {auctionMsg && (
                        <div className="border border-[#A67C37] bg-[#F4EFE6] px-2 py-1 text-[11px] text-[#1E1B18]">
                          {auctionMsg}
                        </div>
                      )}
                      {!auction.settled && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={inventory.gold < auction.currentBid + 25}
                            onClick={() => {
                              let msg = '';
                              void onUpdateSlot((s) => {
                                const res = placeNightAuctionBid(s, 25);
                                msg = res.message;
                                return res.slot;
                              });
                              setAuctionMsg(msg);
                            }}
                            className="flex-1 border border-[#4A2563] bg-[#4A2563] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#F4EFE6] disabled:opacity-45"
                          >
                            Bid +25g ({auction.currentBid + 25}g)
                          </button>
                          {auction.playerBid && (
                            <button
                              type="button"
                              disabled={inventory.gold < auction.currentBid}
                              onClick={() => {
                                sfxEngine.playLevelUp();
                                void onUpdateSlot((s) => claimNightAuction(s));
                                setAuctionMsg(`Claimed ${aucTpl.name}!`);
                              }}
                              className="flex-1 border border-[#3A5A40] bg-[#3A5A40] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#F4EFE6]"
                            >
                              Settle &amp; Claim ({auction.currentBid}g)
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {entity.kind === 'ancient_obelisk' && (() => {
            const ob = OBELISK_BY_ID[entity.id];
            if (!ob) return null;
            const isAwakened = (character.awakenedObelisks ?? []).includes(ob.id);
            return (
              <div className="space-y-3">
                <div className="border border-[#A67C37] bg-[#EAE2D3] p-3 text-xs">
                  <div className="font-display text-sm font-bold text-[#1E1B18]">
                    {ob.loreTitle}
                  </div>
                  <p className="mt-1.5 font-fell italic text-[#3A332C]">
                    &ldquo;{ob.loreText}&rdquo;
                  </p>
                  <div className="mt-2 font-mono text-[11px] font-bold text-[#3A5A40]">
                    Permanent Blessing: {ob.bonusLabel}
                  </div>
                </div>
                {isAwakened ? (
                  <div className="border border-[#3A5A40] bg-[#3A5A40]/15 p-2.5 text-center font-mono text-xs font-bold text-[#3A5A40]">
                    Obelisk Awakened &middot; Blessing Active
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      sfxEngine.playLevelUp();
                      await onUpdateSlot((s) => awakenAncientObelisk(s, ob.id));
                    }}
                    className="w-full border border-[#A67C37] bg-[#1E1B18] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#3A5A40]"
                  >
                    Awaken Obelisk ({ob.bonusLabel})
                  </button>
                )}
              </div>
            );
          })()}

          {entity.kind === 'racial_quest_npc' && (() => {
            const quest = RACIAL_QUEST_BY_NPC_ID[entity.id];
            if (!quest) return null;
            const progress = getRacialQuestProgress(slot, quest.id);
            const isMatchingRace = character.race === quest.race;
            const stageDef = progress ? quest.stages[progress.stage] : null;
            const stageReady =
              progress && isMatchingRace
                ? isQuestStageReady(slot, quest, progress)
                : false;
            const heirloom = ITEM_TEMPLATES[quest.rewardItemId];

            return (
              <div className="space-y-3">
                <div className="flex items-center gap-3 border border-[#C8BFA8] bg-[#EAE2D3] p-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#7A5C29] bg-[#211812]">
                    <PlayerPortraitCanvas
                      race={quest.race}
                      bodyArmorTier="iron"
                      equippedTool={null}
                      hasShield={quest.race === 'human' || quest.race === 'golem'}
                      weaponEnchantment={null}
                      size={48}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-bold text-[#1E1B18]">
                      {quest.npcName}
                    </div>
                    <div className="text-xs text-[#5C5346]">
                      {quest.npcTitle} &middot;{' '}
                      <span className="uppercase">{quest.race} Bloodline</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] font-bold text-[#8B2635]">
                      {quest.questName}
                    </div>
                  </div>
                </div>

                {!isMatchingRace ? (
                  <div className="border border-[#A67C37] bg-[#EAE2D3]/70 p-3 text-xs italic text-[#5C5346]">
                    {quest.nonKinHint}
                  </div>
                ) : progress?.completed ? (
                  <div className="border border-[#3A5A40] bg-[#3A5A40]/15 p-3 text-xs font-semibold text-[#3A5A40]">
                    Bloodline Quest Completed! You bear the title &ldquo;
                    {quest.rewardTitle}&rdquo;.
                  </div>
                ) : !progress ? (
                  <>
                    <p className="text-xs text-[#1E1B18]">{quest.loreIntro}</p>
                    <div className="border border-[#C8BFA8] bg-[#EAE2D3]/60 p-2.5 text-[11px] text-[#5C5346]">
                      <div>
                        <strong>Stage 1:</strong> {quest.stages[0].description}
                      </div>
                      <div className="mt-1">
                        <strong>Rewards:</strong> {quest.rewardGold}g,{' '}
                        {quest.rewardXp} XP, +{quest.rewardRep} Kingdom Rep, Title{' '}
                        <em>{quest.rewardTitle}</em>,{' '}
                        <strong>{heirloom?.name ?? quest.rewardItemId}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sfxEngine.playCoin();
                        onUpdateSlot((s) => acceptRacialQuest(s, quest.id));
                      }}
                      className="w-full border border-[#A67C37] bg-[#1E1B18] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#A67C37] hover:text-[#1E1B18]"
                    >
                      Accept Bloodline Quest
                    </button>
                  </>
                ) : (
                  <>
                    <div className="border border-[#C8BFA8] bg-[#EAE2D3] p-3 text-xs">
                      <div className="font-semibold text-[#1E1B18]">
                        Stage {progress.stage + 1}/2: {stageDef?.title}
                      </div>
                      <p className="mt-1 text-[#5C5346]">
                        {stageDef?.description}
                      </p>
                      <div className="mt-2 space-y-1 font-mono text-[11px] text-[#1E1B18]">
                        {stageDef?.requiredKills && (
                          <div>
                            Kills: {Math.min(progress.kills, stageDef.requiredKills)}/
                            {stageDef.requiredKills}
                          </div>
                        )}
                        {stageDef?.requiredCrafts && (
                          <div>
                            Forges/Crafts:{' '}
                            {Math.min(progress.crafts, stageDef.requiredCrafts)}/
                            {stageDef.requiredCrafts}
                          </div>
                        )}
                        {stageDef?.requiredItemId && stageDef.requiredItemQty && (
                          <div>
                            {ITEM_TEMPLATES[stageDef.requiredItemId]?.name ??
                              stageDef.requiredItemId}
                            :{' '}
                            {Math.min(
                              countTemplate(stageDef.requiredItemId),
                              stageDef.requiredItemQty
                            )}
                            /{stageDef.requiredItemQty}
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!stageReady}
                      onClick={() => {
                        sfxEngine.playCoin();
                        onUpdateSlot((s) =>
                          advanceOrCompleteRacialQuest(s, quest.id)
                        );
                      }}
                      className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#2F4A34] disabled:opacity-45"
                    >
                      {progress.stage >= quest.stages.length - 1
                        ? `Claim Heirloom (${heirloom?.name ?? 'Reward'})`
                        : 'Complete Stage 1 & Continue'}
                    </button>
                  </>
                )}
              </div>
            );
          })()}

          {entity.kind === 'citizen' && (() => {
            const citizen = (KINGDOM_CITIZENS[currentCityId] ?? []).find(
              (c) => c.id === entity.id
            );
            if (!citizen) return null;
            const isKin = homelandActive || character.race === citizen.race;
            return (
              <div className="space-y-3">
                <div className="flex items-center gap-3 border border-[#C8BFA8] bg-[#EAE2D3] p-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#7A5C29] bg-[#211812]">
                    <PlayerPortraitCanvas
                      race={citizen.race}
                      bodyArmorTier={citizen.bodyArmorTier}
                      equippedTool={citizen.weaponKind ?? null}
                      hasShield={Boolean(citizen.hasShield)}
                      weaponEnchantment={null}
                      size={48}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-bold text-[#1E1B18]">
                      {citizen.name}
                    </div>
                    <div className="text-xs text-[#5C5346]">
                      {citizen.roleTitle} &middot;{' '}
                      <span className="uppercase">{citizen.race}</span>
                    </div>
                    <div className="mt-1 font-mono text-[10px] font-semibold uppercase text-[#3A5A40]">
                      {isKin ? 'Kinship Welcome' : 'Outsider Greeting'}
                    </div>
                  </div>
                </div>
                <div className="border-l-2 border-[#A67C37] bg-[#EAE2D3]/70 px-3 py-2.5 text-xs italic text-[#1E1B18]">
                  &ldquo;{isKin ? citizen.kinGreeting : citizen.outsiderGreeting}&rdquo;
                </div>
              </div>
            );
          })()}

          {entity.kind === 'companion' && (() => {
            const comp = activeCompanions.find(
              (c) => c.id === entity.id || c.name === entity.name
            );
            if (!comp) {
              return (
                <p className="text-xs italic text-[#5C5346]">
                  This companion is no longer in your party.
                </p>
              );
            }
            const bond = comp.bond ?? 10;
            const bondTier =
              bond >= 80
                ? 'Soulbound Legend (0g upkeep)'
                : bond >= 50
                  ? 'Sworn Comrade (-30% upkeep + Aura)'
                  : bond >= 25
                    ? 'Trusted Ally (+10% HP/DMG)'
                    : 'Hired Hand';
            const hpPct = character.vitals.hp / Math.max(1, character.vitals.maxHp);
            const isDarkRace =
              character.race === 'vampire' ||
              character.race === 'skeleton' ||
              character.race === 'archdemon' ||
              character.race === 'ogre' ||
              character.race === 'minotaur';

            let dialogueLine = `"Keep your wits sharp out here, ${character.name}. I have your back."`;
            if (currentCityId === 'town_jail') {
              dialogueLine =
                bond >= 50
                  ? `"They locked you up, not me. Say the word and I'll be waiting outside the sewer grate."`
                  : `"Next time, don't get caught. Guards don't share their porridge."`;
            } else if (hpPct < 0.35) {
              dialogueLine = `"You're bleeding badly! Fall back and tend your wounds—I'll hold them off!"`;
            } else if (worldState.activeEvent?.kind === 'blood_moon') {
              dialogueLine = `"That crimson moon makes my skin crawl... stay close until dawn."`;
            } else if (worldState.weather === 'ashfall') {
              dialogueLine = `"Ash in the wind again. Keep your blade oiled and your cloak tight."`;
            } else if (isDarkRace) {
              dialogueLine =
                bond >= 35
                  ? `"Monster or mortal, you've earned my shield ten times over. I ride with you to the end."`
                  : `"I'll honor our coin, though your ${character.race} visage still unsettles me..."`;
            } else if (currentCityId === 'ashford_outskirts' || currentCityId === 'ironhold' || currentCityId === 'sylvanreach') {
              dialogueLine =
                bond >= 50
                  ? `"A quiet hearth and good company. Almost makes a sellsword forget the road."`
                  : `"Ready to move out whenever you finish your errands."`;
            }

            const compProfileId =
              comp.role === 'shieldbearer'
                ? 'hire_bram'
                : comp.role === 'archer'
                  ? 'hire_lyra'
                  : comp.role === 'mage'
                    ? 'hire_sera'
                    : 'hire_thrain';
            const compProfile = resolveNpcProfile(compProfileId);

            return (
              <div className="space-y-3">
                <div className="flex items-center gap-3 border border-[#C8BFA8] bg-[#EAE2D3] p-3">
                  {compProfile && <NpcPortraitCanvas profile={compProfile} size={56} />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-[#1E1B18]">
                        {comp.name}{' '}
                        <span className="font-mono text-[10px] font-normal text-[#5C5346]">
                          ({COMPANION_GENDER_MAP[comp.role] === 'male' ? '♂ Male' : '♀ Female'})
                        </span>
                      </span>
                      <span className="font-mono text-xs font-bold text-[#8B2635]">
                        Bond {bond}/100
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-[#3A5A40]">
                      {bondTier}
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden border border-[#7A5C29] bg-[#211812]">
                      <div
                        className="h-full bg-[#A67C37] transition-all"
                        style={{ width: `${bond}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="border-l-2 border-[#A67C37] bg-[#EAE2D3]/70 px-3 py-2 text-xs italic text-[#1E1B18]">
                  {dialogueLine}
                </div>

                {character.spouseCompanionId === comp.id ? (
                  <div className="border border-[#8B2635] bg-[#8B2635]/10 px-3 py-2 text-xs font-semibold text-[#8B2635]">
                    ♥ Soulbound Spouse — Soulbound Aura active (2× Party Aura &amp; +15% Combat Power).
                  </div>
                ) : !character.spouseCompanionId ? (
                  (() => {
                    const vowCheck = canMarryCompanion(slot, comp);
                    return (
                      <div className="flex flex-wrap items-center justify-between gap-2 border border-[#B8AC92] bg-[#EAE2D3]/70 px-3 py-2 text-xs">
                        <div>
                          <div className="font-display text-[11px] font-bold uppercase text-[#1E1B18]">
                            Soulmate Vow
                          </div>
                          <div className="text-[10px] text-[#5C5346]">
                            {vowCheck.ok
                              ? 'Ready to seal eternal Soulbound Vow (consumes 1 Vow Ring).'
                              : vowCheck.reason}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!vowCheck.ok}
                          onClick={() => {
                            sfxEngine.playLevelUp();
                            void onUpdateSlot((s) => marryCompanion(s, comp.id));
                            setCompanionFeedback(
                              `♥ You and ${comp.name} exchanged Soulmate Vows! Soulbound Aura is now active.`
                            );
                          }}
                          className="wax-seal border border-[#470E16] px-3 py-1 font-display text-[10px] font-bold uppercase text-[#F4EFE6] disabled:opacity-40"
                        >
                          Propose Vow
                        </button>
                      </div>
                    );
                  })()
                ) : null}

                {companionFeedback && (
                  <div className="border border-[#3A5A40] bg-[#3A5A40]/10 px-3 py-1.5 text-xs font-semibold text-[#3A5A40]">
                    {companionFeedback}
                  </div>
                )}

                <div>
                  <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C5346]">
                    Offer a Gift (Raises Bond)
                  </h4>
                  {inventory.items.length === 0 ? (
                    <p className="text-xs italic text-[#5C5346]">
                      Your pack is empty.
                    </p>
                  ) : (
                    <div className="max-h-[160px] space-y-1 overflow-y-auto pr-1">
                      {inventory.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between border border-[#C8BFA8] bg-[#EAE2D3]/70 px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <ItemIconCanvas item={item} size={20} />
                            <span>
                              {item.name}{' '}
                              <span className="font-mono text-[10px] text-[#5C5346]">
                                x{item.quantity}
                              </span>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              let msg = '';
                              onUpdateSlot((s) => {
                                const res = giftToCompanion(s, comp.id, item.id);
                                msg = res.message;
                                if (res.bondDelta > 0) sfxEngine.playCoin();
                                return res.slot;
                              });
                              setCompanionFeedback(msg);
                            }}
                            className="border border-[#A67C37] bg-[#1E1B18] px-2.5 py-1 text-[10px] font-semibold text-[#F4EFE6] hover:bg-[#A67C37] hover:text-[#1E1B18]"
                          >
                            Gift
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {entity.kind === 'estate_spouse' && (() => {
            const spRole = character.spouseRole ?? 'shieldbearer';
            const spProfileId =
              spRole === 'shieldbearer'
                ? 'hire_bram'
                : spRole === 'archer'
                  ? 'hire_lyra'
                  : spRole === 'mage'
                    ? 'hire_sera'
                    : 'hire_thrain';
            const spProfile = resolveNpcProfile(spProfileId);
            return (
              <div className="space-y-3">
                <div className="flex items-center gap-3 border border-[#C8BFA8] bg-[#EAE2D3] p-3">
                  {spProfile && <NpcPortraitCanvas profile={spProfile} size={56} />}
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-bold text-[#1E1B18]">
                      {character.spouseName ?? entity.name}
                    </div>
                    <div className="text-[11px] font-semibold text-[#8B2635]">
                      ♥ Soulbound Spouse · Sanctuary Hearth
                    </div>
                  </div>
                </div>
                <div className="border-l-2 border-[#8B2635] bg-[#EAE2D3]/70 px-3 py-2 text-xs italic text-[#1E1B18]">
                  &ldquo;Welcome home, {character.name}. Set down your pack and catch your breath—I&rsquo;ve kept the hearth warm.&rdquo;
                </div>
                {prop.lastSpouseGardenNote && (
                  <div className="border border-[#3A5A40]/50 bg-[#3A5A40]/10 px-3 py-1.5 text-xs font-semibold text-[#3A5A40]">
                    ✦ {prop.lastSpouseGardenNote}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    sfxEngine.playLevelUp();
                    void onUpdateSlot((s) => ({
                      ...s,
                      character: {
                        ...s.character,
                        vitals: {
                          ...s.character.vitals,
                          hp: Math.min(
                            s.character.vitals.maxHp,
                            s.character.vitals.hp + Math.round(s.character.vitals.maxHp * 0.25)
                          ),
                          mp: Math.min(
                            s.character.vitals.maxMp,
                            s.character.vitals.mp + Math.round(s.character.vitals.maxMp * 0.25)
                          ),
                        },
                      },
                    }));
                    onClose();
                  }}
                  className="wax-seal w-full border border-[#470E16] px-3 py-2 font-display text-xs font-bold uppercase text-[#F4EFE6]"
                >
                  Rest Together (+25% HP &amp; MP)
                </button>
              </div>
            );
          })()}

          {entity.kind === 'spire_gate' && (() => {
            const best = slot.spireHighestFloor ?? 0;
            const maxCp = slot.spireCheckpoint ?? 0;
            const checkpoints: number[] = [];
            for (let cp = 10; cp <= maxCp; cp += 10) checkpoints.push(cp);
            return (
              <div className="space-y-3">
                <p className="text-xs text-[#5C5346]">
                  An obsidian monolith spirals endlessly into the Abyssal Horizon.
                  Defeat all foes on each floor to unlock the Ascension Staircase.
                  Every 5th floor houses a <strong>Spire Warden</strong> Boss &amp; Treasure Chest.
                  Defeat inside is <strong>non-lethal</strong> even in Ironman.
                </p>
                <div className="border border-[#A67C37] bg-[#EAE2D3] px-3 py-2 font-mono text-xs">
                  Personal Best: <strong>Floor {best}</strong> &middot; Unlocked Checkpoint:{' '}
                  <strong>{maxCp > 0 ? `Floor ${maxCp}` : 'None'}</strong>
                </div>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onStartSpire?.(1);
                      onClose();
                    }}
                    className="wax-seal w-full border border-[#470E16] px-4 py-2 font-display text-xs font-bold uppercase text-[#F4EFE6]"
                  >
                    Enter Endless Spire (Floor 1)
                  </button>
                  {checkpoints.length > 0 && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      {checkpoints.map((cp) => (
                        <button
                          key={cp}
                          type="button"
                          onClick={() => {
                            onStartSpire?.(cp);
                            onClose();
                          }}
                          className="border border-[#7A5C29] bg-[#1E1B18] px-3 py-1.5 font-mono text-xs font-semibold text-[#F7D046] hover:bg-[#2D231A]"
                        >
                          Warp to Floor {cp}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {entity.kind === 'spire_stairs' && activeSpire && (() => {
            const nextCfg = getSpireFloorConfig(activeSpire.floor + 1);
            const isBossCleared = activeSpire.cleared && activeSpire.floor % 5 === 0;
            return (
              <div className="space-y-3">
                {!activeSpire.cleared ? (
                  <p className="text-xs font-semibold text-[#8B2635]">
                    The Ascension Staircase is sealed by abyssal wards. Defeat all remaining enemies on Floor {activeSpire.floor} to unlock it!
                  </p>
                ) : (
                  <>
                    <p className="text-xs text-[#3A5A40] font-semibold">
                      Floor {activeSpire.floor} Cleared! Next: Floor {activeSpire.floor + 1} ({nextCfg.biome.name}
                      {nextCfg.affix ? ` · Affix: ${nextCfg.affix.name}` : ''}).
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        sfxEngine.playLevelUp();
                        onAscendSpire?.();
                        onClose();
                      }}
                      className="wax-seal w-full border border-[#470E16] px-4 py-2 font-display text-xs font-bold uppercase text-[#F4EFE6]"
                    >
                      Ascend to Floor {activeSpire.floor + 1}
                    </button>
                    {isBossCleared && (
                      <button
                        type="button"
                        onClick={() => {
                          onExtractSpire?.();
                          onClose();
                        }}
                        className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 font-display text-xs font-bold uppercase text-[#F4EFE6] hover:bg-[#2E4933]"
                      >
                        Extract (Leave with Rewards)
                      </button>
                    )}
                  </>
                )}
              </div>
            );
          })()}

          {entity.kind === 'spire_chest' && activeSpire && (
            <div className="space-y-3">
              <p className="text-xs text-[#5C5346]">
                The defeated Spire Warden&rsquo;s ironbound chest gleams with Abyssal gold, Guild Merit, and rare catalysts.
              </p>
              <button
                type="button"
                onClick={() => {
                  sfxEngine.playCoin();
                  void onUpdateSlot((s) => claimSpireBossChest(s, activeSpire.floor).slot);
                  onClaimSpireChest?.();
                  onClose();
                }}
                className="wax-seal w-full border border-[#470E16] px-4 py-2 font-display text-xs font-bold uppercase text-[#F4EFE6]"
              >
                Open Spire Warden Chest
              </button>
            </div>
          )}

          {entity.kind === 'spire_shrine' && activeSpire && (
            <div className="space-y-2.5">
              <p className="text-xs text-[#5C5346]">
                The Recovery Shrine hums beside the stairs. Choose one blessing before ascending:
              </p>
              <button
                type="button"
                onClick={() => {
                  sfxEngine.playLevelUp();
                  onUseSpireShrine?.('heal');
                  onClose();
                }}
                className="w-full border border-[#3A5A40] bg-[#3A5A40] px-4 py-2 font-display text-xs font-bold uppercase text-[#F4EFE6] hover:bg-[#2E4933]"
              >
                Restore 50% HP &amp; MP
              </button>
              <button
                type="button"
                onClick={() => {
                  sfxEngine.playLevelUp();
                  onUseSpireShrine?.('dmg');
                  onClose();
                }}
                className="w-full border border-[#8B2635] bg-[#8B2635] px-4 py-2 font-display text-xs font-bold uppercase text-[#F4EFE6]"
              >
                Spire Boon: +15% Damage (This Run)
              </button>
              <button
                type="button"
                onClick={() => {
                  sfxEngine.playLevelUp();
                  onUseSpireShrine?.('def');
                  onClose();
                }}
                className="w-full border border-[#7A5C29] bg-[#1E1B18] px-4 py-2 font-display text-xs font-bold uppercase text-[#F7D046]"
              >
                Spire Boon: +15% Defense (This Run)
              </button>
            </div>
          )}

          {entity.kind === 'garden_plot' && (() => {
            const plotIdx = Number(entity.id.replace('garden_plot_', '')) || 0;
            const plots = ensureGardenPlots(prop);
            const plot = plots[plotIdx];
            const spec = plot?.seedId ? GARDEN_SEED_SPECS[plot.seedId] : undefined;
            const ownedSeeds = inventory.items.filter(
              (i) => Boolean(GARDEN_SEED_SPECS[i.templateId]) && i.quantity > 0
            );
            return (
              <div className="space-y-3">
                <div className="border border-[#C8BFA8] bg-[#EAE2D3] px-3 py-2 text-xs">
                  <div className="font-display font-bold text-[#1E1B18]">
                    Plot {plotIdx + 1}:{' '}
                    {!plot?.seedId
                      ? 'Empty Tilled Soil'
                      : plot.readyToHarvest
                        ? `${spec?.label ?? plot.seedId} (Ready to Harvest!)`
                        : `${spec?.label ?? plot.seedId} (${plot.growthProgress}/${plot.daysRequired} days)`}
                  </div>
                  {plot?.seedId && !plot.readyToHarvest && (
                    <div className="mt-0.5 font-mono text-[11px] text-[#3A5A40]">
                      {plot.wateredToday
                        ? '✦ Watered Today (+2 growth on next day)'
                        : 'Dry Soil (+1 growth on next day — water for +2)'}
                    </div>
                  )}
                </div>

                {!plot?.seedId ? (
                  ownedSeeds.length === 0 ? (
                    <p className="text-xs italic text-[#5C5346]">
                      No alchemy seeds in pack. Buy seeds from General Merchants, Sylvanreach, or the Night Broker.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {ownedSeeds.map((seed) => {
                        const sSpec = GARDEN_SEED_SPECS[seed.templateId];
                        return (
                          <div
                            key={seed.id}
                            className="flex items-center justify-between gap-2 border border-[#C8BFA8] bg-[#EAE2D3]/70 px-3 py-1.5 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <ItemIconCanvas item={seed} size={20} />
                              <div>
                                <div className="font-semibold text-[#1E1B18]">
                                  {seed.name} (x{seed.quantity})
                                </div>
                                <div className="text-[10px] text-[#5C5346]">
                                  Grows in {sSpec?.daysRequired} days &rarr; {sSpec?.label}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                sfxEngine.playPageTurn();
                                void onUpdateSlot((s) =>
                                  plantSeedInGarden(s, plotIdx, seed.templateId)
                                );
                              }}
                              className="border border-[#3A5A40] bg-[#3A5A40] px-2.5 py-1 font-display text-[10px] font-bold uppercase text-[#F4EFE6]"
                            >
                              Plant
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : plot.readyToHarvest ? (
                  <button
                    type="button"
                    onClick={() => {
                      sfxEngine.playLevelUp();
                      void onUpdateSlot((s) => harvestGardenPlot(s, plotIdx).slot);
                      onClose();
                    }}
                    className="wax-seal w-full border border-[#470E16] px-4 py-2 font-display text-xs font-bold uppercase text-[#F4EFE6]"
                  >
                    Harvest {spec?.label ?? 'Herb'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={plot.wateredToday}
                    onClick={() => {
                      sfxEngine.playCoin();
                      void onUpdateSlot((s) => waterGardenPlot(s, plotIdx));
                    }}
                    className="w-full border border-[#3B6291] bg-[#3B6291] px-4 py-2 font-display text-xs font-bold uppercase text-[#F4EFE6] disabled:opacity-45"
                  >
                    {plot.wateredToday ? 'Already Watered Today' : 'Water Plot (+1 Bonus Growth)'}
                  </button>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
