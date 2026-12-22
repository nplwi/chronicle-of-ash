export type SlotId = 1 | 2 | 3;

export type GuildRank = 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
export type ArenaTier = 'bronze' | 'iron' | 'champion';
export type PetId = 'emerald_slime' | 'baby_drake' | 'shadow_cat' | 'moon_owl';
export type CharacterGender = 'male' | 'female';

export interface NightAuctionState {
  day: number;
  itemId: string;
  currentBid: number;
  highBidder: string;
  playerBid: boolean;
  settled: boolean;
}

export type RaceId =
  | 'human'
  | 'vampire'
  | 'dwarf'
  | 'elf'
  | 'ogre'
  | 'goblin'
  | 'skeleton'
  | 'minotaur'
  | 'golem'
  | 'archdemon';

export type WeatherType = 'clear' | 'overcast' | 'rain' | 'ashfall' | 'fog';

export type StatKey = 'str' | 'agi' | 'vit' | 'int' | 'dex' | 'cha';

export type CharacterStats = Record<StatKey, number>;

export interface CharacterVitals {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  stamina: number;
  maxStamina: number;
  /** 100 = full, 0 = starving */
  hunger: number;
}

export interface CharacterSkill {
  id: string;
  name: string;
  level: number;
  xp: number;
}

export interface ReputationState {
  renown: number;
  infamy: number;
  factions: Record<string, number>;
  wantedHeat?: number;
  outlawStatus?: boolean;
}

export type LaborKind = 'sweep' | 'haul' | 'mine' | 'forage';

export interface TrainingQuestProgress {
  stage: number;
  completed: boolean;
}

export type AchievementId =
  | 'master_of_all_blood'
  | 'shadow_outlaw'
  | 'royal_architect'
  | 'merchant_prince'
  | 'pit_legend'
  | 'abyss_conqueror'
  | 'lore_seeker'
  | 'soulbound'
  | 'spire_ascendant'
  | 'abyssal_climber'
  | 'eternal_sovereign';

export interface CharacterState {
  name: string;
  race: RaceId;
  level: number;
  xp: number;
  statPoints: number;
  skillPoints: number;
  stats: CharacterStats;
  vitals: CharacterVitals;
  skills: Record<string, CharacterSkill>;
  titles: string[];
  activeTitle: string | null;
  reputation: ReputationState;
  laborCounts?: Partial<Record<LaborKind, number>>;
  trainingQuests?: Record<string, TrainingQuestProgress>;
  racialQuests?: Record<string, RacialQuestProgress>;
  awakenedObelisks?: string[];
  guildMerit?: number;
  guildRank?: GuildRank;
  unlockedPets?: PetId[];
  activePetId?: PetId | null;
  gender?: CharacterGender;
  genderAdjusted?: boolean;
  spouseCompanionId?: string | null;
  spouseName?: string | null;
  spouseRole?: CompanionRole | null;
  monsterKills?: number;
  unlockedAchievements?: AchievementId[];
  discoveredRaces?: RaceId[];
  jailEscapeCount?: number;
  pitChampionCleared?: boolean;
  abyssConquered?: boolean;
  generation?: number;
  ancestorName?: string | null;
  characterId?: string;
  parentId?: string | null;
  unrecordedAncestor?: boolean;
  dynastyName?: string | null;
  originRace?: RaceId;
  hotbar?: (string | null)[];
  skillHotbar?: (string | null)[];
  activeBuffs?: ActiveBuff[];
  capeColor?: string;
  hairColor?: string;
}

export interface ActiveBuff {
  id: string;
  name: string;
  remainingHours: number;
  staminaRegenBonus?: number;
  defenseBonus?: number;
  critPctBonus?: number;
  damageBonus?: number;
  xpMult?: number;
  maxStaminaPct?: number;
  description: string;
}

export interface RacialQuestProgress {
  questId: string;
  stage: number;
  kills: number;
  crafts: number;
  dungeonClears: number;
  completed: boolean;
}

export type EquipmentSlot =
  | 'head'
  | 'body'
  | 'hands'
  | 'legs'
  | 'feet'
  | 'mainHand'
  | 'offHand'
  | 'accessory';

export type ItemCategory =
  | 'armor'
  | 'clothing'
  | 'weapon'
  | 'tool'
  | 'consumable'
  | 'material'
  | 'book'
  | 'misc';

export type ToolKind =
  | 'hatchet'
  | 'pickaxe'
  | 'broom'
  | 'rod'
  | 'sword'
  | 'axe'
  | 'staff'
  | 'bow';

export type ItemQuality = 'Crude' | 'Standard' | 'Fine' | 'Masterwork';

export type EnchantmentKind = 'fire' | 'frost' | 'lifesteal' | 'holy';

export interface InventoryItem {
  id: string;
  templateId: string;
  name: string;
  category: ItemCategory;
  quantity: number;
  weight: number;
  equipSlot?: EquipmentSlot;
  toolKind?: ToolKind;
  attackDamage?: number;
  defense?: number;
  tier?: 1 | 2 | 3 | 4;
  bonusHp?: number;
  bonusMp?: number;
  bonusMaxWeight?: number;
  bonusStats?: Partial<Record<StatKey, number>>;
  heirloomFrom?: {
    ancestorId: string;
    ancestorName: string;
    generation: number;
    dynastyName?: string | null;
    itemKey: string;
  } | null;
  bonusSpeedPct?: number;
  bonusCritPct?: number;
  bonusMagicDmg?: number;
  isTwoHanded?: boolean;
  quality?: ItemQuality;
  enchantment?: EnchantmentKind;
  durability?: number;
  maxDurability?: number;
  stolen?: boolean;
  teachesSkillId?: string;
  studyHours?: number;
  sellPrice?: number;
  restoreHunger?: number;
  restoreHp?: number;
  restoreMp?: number;
  restoreStamina?: number;
  description: string;
}

export type EquippedSlots = Record<EquipmentSlot, string | null>;

export interface InventoryState {
  gold: number;
  maxWeight: number;
  items: InventoryItem[];
  equipped: EquippedSlots;
}

export interface MarketListing {
  itemId: string;
  name: string;
  basePrice: number;
  currentPrice: number;
  stock: number;
}

export interface CityMarketState {
  locationId: string;
  lastUpdatedDay: number;
  listings: Record<string, MarketListing>;
}

export type WorldEventKind = 'famine_ironhold' | 'bandit_raid' | 'blood_moon';

export interface WorldEventState {
  id: string;
  kind: WorldEventKind;
  title: string;
  description: string;
  startDay: number;
  endDay: number;
}

export interface DungeonState {
  dungeonId: string;
  floor: number;
  leverPulled: boolean;
  clearedChests?: string[];
}

export interface WorldState {
  day: number;
  hour: number;
  weather: WeatherType;
  currentLocationId: string;
  cityMarkets: Record<string, CityMarketState>;
  activeEvent?: WorldEventState | null;
  lastProcessedDay?: number;
  dungeonState?: DungeonState | null;
  jailState?: {
    cellLocked: boolean;
    sentenceHours: number;
    bailGold: number;
  } | null;
  nightAuction?: NightAuctionState | null;
}

export interface StallListing {
  id: string;
  item: InventoryItem;
  askingPrice: number;
  listedDay: number;
}

export type EstateUpgradeId =
  | 'canopy_bed'
  | 'armory_mannequin'
  | 'artisan_workshop'
  | 'family_vault'
  | 'alchemy_garden';

export interface GardenPlot {
  plotIndex: number;
  seedId: string | null;
  growthProgress: number;
  daysRequired: number;
  wateredToday: boolean;
  readyToHarvest: boolean;
}

export type EquipmentLoadoutPreset = Partial<
  Record<EquipmentSlot, string | null>
>;

export interface PropertyState {
  chestUnlocked: boolean;
  chestItems: InventoryItem[];
  stallOwned: boolean;
  stallListings: StallListing[];
  estateOwned?: boolean;
  ownedEstateZones?: string[];
  estateUpgrades?: Partial<Record<EstateUpgradeId, boolean>>;
  gardenPlots?: GardenPlot[];
  lastSpouseGardenNote?: string | null;
  estateReturnZone?: { zoneId: string; tx: number; ty: number } | null;
  loadouts?: {
    A?: EquipmentLoadoutPreset;
    B?: EquipmentLoadoutPreset;
  };
  vaultCapacity?: number;
}

export type CompanionRole = 'shieldbearer' | 'archer' | 'mage' | 'berserker';

export type CompanionStance = 'follow' | 'hold' | 'retreat';

export interface CompanionState {
  id: string;
  name: string;
  role: CompanionRole;
  dailyWage: number;
  damage: number;
  maxHp: number;
  hp: number;
  bond?: number;
  stance?: CompanionStance;
}

export interface BountyContract {
  id: string;
  targetName: string;
  archetypeId: string;
  zoneId: string;
  zoneName: string;
  rewardGold: number;
  rewardRenown: number;
  status: 'available' | 'active' | 'completed';
}

export type ChronicleCategory =
  | 'arrival'
  | 'travel'
  | 'labor'
  | 'combat'
  | 'market'
  | 'milestone';

export interface ChronicleEntry {
  id: string;
  day: number;
  hour: number;
  locationId: string;
  category: ChronicleCategory;
  text: string;
}

export interface SaveSlotData {
  slotId: SlotId;
  createdAt: string;
  updatedAt: string;
  ironman?: boolean;
  isFallen?: boolean;
  isRetired?: boolean;
  spireHighestFloor?: number;
  spireCheckpoint?: number;
  worldState: WorldState;
  character: CharacterState;
  inventory: InventoryState;
  chronicles: ChronicleEntry[];
  property?: PropertyState;
  companions?: CompanionState[];
  bounties?: BountyContract[];
}

export interface DiscoveredRaceRecord {
  raceId: RaceId;
  discoveredAt: string;
  firstSlotId: SlotId | null;
}

export interface DiscoveredMonsterRecord {
  archetypeId: string;
  kills: number;
  firstDiscoveredAt: string;
}

export interface ArchivedAncestorItem {
  itemKey: string;
  templateId: string;
  name: string;
  category: ItemCategory;
  equipSlot?: EquipmentSlot;
  enchantment?: EnchantmentKind | null;
}

export interface HeirloomClaim {
  claimedByCharacterId: string;
  claimedByName: string;
  slotId: SlotId;
}

export interface HallOfFameEntry {
  id: string;
  characterId?: string;
  parentId?: string | null;
  unrecordedAncestor?: boolean;
  dynastyName?: string | null;
  name: string;
  race: RaceId;
  originRace?: RaceId;
  lastRace?: RaceId;
  gender?: CharacterGender;
  spouseName?: string | null;
  appearanceTint?: { capeColor?: string; hairColor?: string };
  level: number;
  gold: number;
  dayReached: number;
  stats: CharacterStats;
  activeTitle: string | null;
  status: 'retired' | 'fallen';
  ironman: boolean;
  archivedAt: string;
  chronicles: ChronicleEntry[];
  equippedSummary: Partial<Record<EquipmentSlot, string | null>>;
  generation?: number;
  abyssConquered?: boolean;
  heirloomLoadout?: {
    slot: EquipmentSlot;
    templateId: string;
    name: string;
    enchantment?: EnchantmentKind | null;
  }[];
  archivedItems?: ArchivedAncestorItem[];
}

export interface SpireRecord {
  id: string;
  characterName: string;
  generation: number;
  race: RaceId;
  floor: number;
  dayReached: number;
  timestamp: string;
}

export interface CompendiumData {
  discoveredRaces: Partial<Record<RaceId, DiscoveredRaceRecord>>;
  discoveredMonsters?: Record<string, DiscoveredMonsterRecord>;
  hallOfFame?: HallOfFameEntry[];
  unlockedAchievements?: AchievementId[];
  heirloomClaims?: Record<string, HeirloomClaim>;
  spireBestFloor?: number;
  spireRecords?: SpireRecord[];
}
