import heroChristmasSleighImg from "../assets/images/hero_christmas_sleigh_1797172741763.jpg";
import sleighStage1CadetImg from "../assets/images/sleigh_stage1_cadet_1797172741827.jpg";
import sleighStage2TurboImg from "../assets/images/sleigh_stage2_turbo_1797172746755.jpg";
import sleighStage3LegendImg from "../assets/images/sleigh_stage3_legend_1797172744113.jpg";
import avatarKidCadetImg from "../assets/images/avatar_kid_cadet_1795354861998.jpg";
import avatarKidAstrobotImg from "../assets/images/avatar_kid_astrobot_1795354879771.jpg";
import avatarKidCaptainImg from "../assets/images/avatar_kid_captain_1795354859852.jpg";
import avatarKidAstrodinoImg from "../assets/images/avatar_kid_astrodino_1795354858709.jpg";
import avatarKidSpacecatImg from "../assets/images/avatar_kid_spacecat_1795371673329.jpg";
import avatarKidGalaxyninjaImg from "../assets/images/avatar_kid_galaxyninja_1795371685114.jpg";
import avatarKidAliengamerImg from "../assets/images/avatar_kid_aliengamer_1795371670049.jpg";
import avatarKidCosmicknightImg from "../assets/images/avatar_kid_cosmicknight_1795371688012.jpg";
import avatarXmasSantaImg from "../assets/images/avatar_xmas_santa_1797168246572.jpg";
import avatarXmasReindeerImg from "../assets/images/avatar_xmas_reindeer_1797168245508.jpg";
import avatarXmasElfImg from "../assets/images/avatar_xmas_elf_1797168250062.jpg";
import avatarXmasSnowmanImg from "../assets/images/avatar_xmas_snowman_1797168249820.jpg";
import avatarXmasPenguinImg from "../assets/images/avatar_xmas_penguin_1797168248282.jpg";
import avatarXmasGingerbreadImg from "../assets/images/avatar_xmas_gingerbread_1797168249991.jpg";
import { BattlePassSeasonId, SpaceThemeId } from "../types";

export const CHRISTMAS_HERO_IMAGE = heroChristmasSleighImg;
export const SPACE_HERO_IMAGE = heroChristmasSleighImg;
export const MASCOT_IMAGE = avatarXmasSantaImg;
export const ASTROBOT_MASCOT_IMAGE = avatarXmasElfImg;

export const DEFAULT_BATTLE_PASS_PRICE = 300;
export const DEFAULT_DAILY_MINIGAME_XP_CAP = 150;

// --- Date / Season Helpers ---
export function getCurrentMonthKey(dateObj: Date = new Date()): string {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

const MONTH_NAMES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export function getSeasonDisplayNamePT(monthKey: string = getCurrentMonthKey()): string {
  const [year, monthStr] = monthKey.split("-");
  const idx = Math.max(0, Math.min(11, Number(monthStr) - 1));
  return `Temporada de ${MONTH_NAMES_PT[idx]} ${year}`;
}

// --- 3-Stage Evolving Christmas Sleighs ---
export interface SpaceshipStage {
  stage: number;
  id: string;
  name: string;
  tagline: string;
  minLevel: number;
  minPoints: number;
  image: string;
  powerStat: string;
}

export const SPACESHIP_STAGES: SpaceshipStage[] = [
  {
    stage: 1,
    id: "ship_cadet",
    name: "Trenó Cadete da Neve",
    tagline: "Ágil, quentinho e pronto para as primeiras entregas no Polo Norte!",
    minLevel: 1,
    minPoints: 0,
    image: sleighStage1CadetImg,
    powerStat: "Turbo de Gelo · Níveis 1–3",
  },
  {
    stage: 2,
    id: "ship_turbo",
    name: "Trenó Turbo das Renas",
    tagline: "Turbinas duplas com asas douradas e energia mágica das renas!",
    minLevel: 4,
    minPoints: 1600,
    image: sleighStage2TurboImg,
    powerStat: "Propulsão das Renas · Níveis 4–6",
  },
  {
    stage: 3,
    id: "ship_galactic",
    name: "Trenó Lendário do Noel",
    tagline: "Trenó supremo de comando com escudo de aurora e três propulsores de Natal!",
    minLevel: 7,
    minPoints: 6500,
    image: sleighStage3LegendImg,
    powerStat: "Classe Natalina Lendária · Níveis 7–10",
  },
];

export function getSpaceshipEvolution(totalXp: number) {
  let current = SPACESHIP_STAGES[0];
  let next: SpaceshipStage | null = SPACESHIP_STAGES[1];

  for (let i = 0; i < SPACESHIP_STAGES.length; i++) {
    if (totalXp >= SPACESHIP_STAGES[i].minPoints) {
      current = SPACESHIP_STAGES[i];
      next = SPACESHIP_STAGES[i + 1] || null;
    }
  }

  if (!next) {
    return { current, next: null, progressPercent: 100, pointsRemaining: 0 };
  }

  const span = next.minPoints - current.minPoints;
  const gained = totalXp - current.minPoints;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    current,
    next,
    progressPercent,
    pointsRemaining: Math.max(0, next.minPoints - totalXp),
  };
}

// --- 14 Illustrated Nintendo/Brawl Stars Avatars (8 Space + 6 Natal Galáctico) ---
export interface SpaceAvatarItem {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  fallbackEmoji: string;
  isDefault?: boolean;
  unlockHint: string;
  rarity: "inicial" | "gratis" | "premium" | "natal";
  season?: BattlePassSeasonId;
}

export const SPACE_AVATARS: SpaceAvatarItem[] = [
  {
    id: "avatar_cadet",
    name: "Astro-Cadete",
    subtitle: "Explorador espacial pronto para qualquer aventura",
    image: avatarKidCadetImg,
    fallbackEmoji: "🧑‍🚀",
    isDefault: true,
    unlockHint: "Grátis desde o início",
    rarity: "inicial",
  },
  {
    id: "avatar_astro_bot",
    name: "Astro-Robô",
    subtitle: "Parceiro robótico especialista em super foco",
    image: avatarKidAstrobotImg,
    fallbackEmoji: "🤖",
    unlockHint: "Passe Grátis · Patamar 2",
    rarity: "gratis",
  },
  {
    id: "avatar_space_cat",
    name: "Gato Astronauta",
    subtitle: "Felino veloz com reflexos de outra galáxia",
    image: avatarKidSpacecatImg,
    fallbackEmoji: "🐱",
    unlockHint: "Passe Grátis · Patamar 6",
    rarity: "gratis",
  },
  {
    id: "avatar_alien_gamer",
    name: "Alien Gamer",
    subtitle: "Campeão intergaláctico dos controles espaciais",
    image: avatarKidAliengamerImg,
    fallbackEmoji: "👾",
    unlockHint: "Passe Grátis · Patamar 9",
    rarity: "gratis",
  },
  {
    id: "avatar_mars_pilot",
    name: "Dino Astronauta",
    subtitle: "T-Rex explorador com mochila a jato turbinada",
    image: avatarKidAstrodinoImg,
    fallbackEmoji: "🦖",
    unlockHint: "Passe Premium · Patamar 1",
    rarity: "premium",
  },
  {
    id: "avatar_galaxy_ninja",
    name: "Ninja Galáctico",
    subtitle: "Agilidade relâmpago com visor neon estelar",
    image: avatarKidGalaxyninjaImg,
    fallbackEmoji: "🥷",
    unlockHint: "Passe Premium · Patamar 4",
    rarity: "premium",
  },
  {
    id: "avatar_star_commander",
    name: "Capitão Estelar",
    subtitle: "Herói de capa vermelha e patente dourada",
    image: avatarKidCaptainImg,
    fallbackEmoji: "🌟",
    unlockHint: "Passe Premium · Patamar 7",
    rarity: "premium",
  },
  {
    id: "avatar_cosmic_knight",
    name: "Cavaleiro Cósmico",
    subtitle: "Armadura lendária com escudo de estrela brilhante",
    image: avatarKidCosmicknightImg,
    fallbackEmoji: "🛡️",
    unlockHint: "Passe Premium · Patamar 10",
    rarity: "premium",
  },
  // --- Natal Galáctico Exclusive Characters ---
  {
    id: "avatar_xmas_penguin",
    name: "Comandante Pingo",
    subtitle: "Pinguim aviador com óculos dourados e mini-foguete",
    image: avatarXmasPenguinImg,
    fallbackEmoji: "🐧",
    unlockHint: "Passe de Natal · Patamar 1",
    rarity: "natal",
    season: "christmas_2026",
  },
  {
    id: "avatar_xmas_snowman",
    name: "Frosty Astro",
    subtitle: "Boneco de neve espacial com armadura de cristal",
    image: avatarXmasSnowmanImg,
    fallbackEmoji: "⛄",
    unlockHint: "Passe de Natal · Patamar 3",
    rarity: "natal",
    season: "christmas_2026",
  },
  {
    id: "avatar_xmas_elf",
    name: "Byte, o Elfo Inventor",
    subtitle: "Duende gamer com visor neon e chave de bengala doce",
    image: avatarXmasElfImg,
    fallbackEmoji: "🧝",
    unlockHint: "Passe de Natal · Patamar 4",
    rarity: "natal",
    season: "christmas_2026",
  },
  {
    id: "avatar_xmas_gingerbread",
    name: "Gengibre Ninja",
    subtitle: "Herói de gengibre com katana brilhante de bengala doce",
    image: avatarXmasGingerbreadImg,
    fallbackEmoji: "🍪",
    unlockHint: "Passe de Natal · Patamar 6",
    rarity: "natal",
    season: "christmas_2026",
  },
  {
    id: "avatar_xmas_reindeer",
    name: "Rudolph-X",
    subtitle: "Rena robô com chifres dourados e nariz de plasma",
    image: avatarXmasReindeerImg,
    fallbackEmoji: "🦌",
    unlockHint: "Passe de Natal · Patamar 8",
    rarity: "natal",
    season: "christmas_2026",
  },
  {
    id: "avatar_xmas_santa",
    name: "Capitão Noel Espacial",
    subtitle: "Papai Noel astronauta com propulsor a jato lendário",
    image: avatarXmasSantaImg,
    fallbackEmoji: "🎅",
    unlockHint: "Passe de Natal · Patamar 10",
    rarity: "natal",
    season: "christmas_2026",
  },
];

// --- 10 Colorful Themes (8 Space + 2 Natal Galáctico) ---
export interface SpaceThemeItem {
  id: SpaceThemeId;
  cosmeticKey: string;
  name: string;
  subtitle: string;
  isDefault?: boolean;
  isDark?: boolean;
  unlockHint: string;
  rarity: "inicial" | "gratis" | "premium" | "natal";
  season?: BattlePassSeasonId;
  swatches: [string, string, string];
}

export const SPACE_THEMES: SpaceThemeItem[] = [
  {
    id: "lunar",
    cosmeticKey: "theme_lunar",
    name: "Galáxia Azul",
    subtitle: "Céu vibrante estilo aventura espacial",
    isDefault: true,
    isDark: false,
    unlockHint: "Grátis desde o início",
    rarity: "inicial",
    swatches: ["#edf4ff", "#ffffff", "#2563eb"],
  },
  {
    id: "solar",
    cosmeticKey: "theme_solar",
    name: "Planeta Solar",
    subtitle: "Energia quente de estrelas douradas",
    isDark: false,
    unlockHint: "Passe Grátis · Patamar 4",
    rarity: "gratis",
    swatches: ["#fff7e8", "#ffffff", "#ea580c"],
  },
  {
    id: "emerald",
    cosmeticKey: "theme_emerald",
    name: "Floresta Estelar",
    subtitle: "Planeta esmeralda cheio de energia verde",
    isDark: false,
    unlockHint: "Passe Grátis · Patamar 7",
    rarity: "gratis",
    swatches: ["#ecfdf5", "#ffffff", "#059669"],
  },
  {
    id: "crystal",
    cosmeticKey: "theme_crystal",
    name: "Planeta Cristal",
    subtitle: "Brilho azul-gelo de cristais cósmicos",
    isDark: false,
    unlockHint: "Baú Misterioso ou Passe Premium · Patamar 2",
    rarity: "premium",
    swatches: ["#ecfeff", "#ffffff", "#0284c7"],
  },
  {
    id: "mars",
    cosmeticKey: "theme_mars",
    name: "Turbo Marte",
    subtitle: "Aventura vermelha com propulsores de fogo",
    isDark: false,
    unlockHint: "Passe Premium · Patamar 3",
    rarity: "premium",
    swatches: ["#fdf2ee", "#ffffff", "#d9462f"],
  },
  {
    id: "nebula",
    cosmeticKey: "theme_nebula",
    name: "Nebulosa Noturna",
    subtitle: "Modo escuro estrelado de nave espacial",
    isDark: true,
    unlockHint: "Passe Premium · Patamar 5",
    rarity: "premium",
    swatches: ["#0b142c", "#142244", "#3b82f6"],
  },
  {
    id: "supernova",
    cosmeticKey: "theme_supernova",
    name: "Supernova Neon",
    subtitle: "Modo escuro elétrico de arcade espacial",
    isDark: true,
    unlockHint: "Passe Premium · Patamar 8",
    rarity: "premium",
    swatches: ["#110d29", "#1b1640", "#6366f1"],
  },
  {
    id: "golden",
    cosmeticKey: "theme_golden",
    name: "Cometa Dourado",
    subtitle: "Edição campeã azul-marinho e ouro",
    isDark: true,
    unlockHint: "Passe Premium · Patamar 9",
    rarity: "premium",
    swatches: ["#12151f", "#1c2131", "#d97706"],
  },
  {
    id: "north_pole",
    cosmeticKey: "theme_north_pole",
    name: "Polo Norte Nevado",
    subtitle: "Brilho de neve clara com vermelho natalino e pinheiro",
    isDefault: true,
    isDark: false,
    unlockHint: "Tema de Natal grátis!",
    rarity: "natal",
    season: "christmas_2026",
    swatches: ["#f0f9ff", "#dc2626", "#059669"],
  },
  {
    id: "christmas_night",
    cosmeticKey: "theme_christmas_night",
    name: "Noite Mágica de Natal",
    subtitle: "Modo escuro de aurora boreal com luzes douradas",
    isDark: true,
    unlockHint: "Passe de Natal · Patamar 6",
    rarity: "natal",
    season: "christmas_2026",
    swatches: ["#091620", "#0f4c5c", "#fbbf24"],
  },
];

export const DARK_THEME_IDS: SpaceThemeId[] = [
  "nebula",
  "supernova",
  "golden",
  "christmas_night",
];

// --- 9 Ship Skins & Thruster Trails for the Minigame (6 Space + 3 Christmas) ---
export interface ShipTrailItem {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  isDefault?: boolean;
  unlockHint: string;
  rarity: "inicial" | "gratis" | "premium" | "natal";
  season?: BattlePassSeasonId;
  hullShape?: "rocket" | "sleigh";
  hullPrimary: string;
  hullAccent: string;
  thrusterColors: [string, string];
  laserColor: string;
  laserStyle: "single" | "twin" | "rainbow" | "star" | "hyper" | "frost" | "festive" | "candy";
}

export const SHIP_TRAILS: ShipTrailItem[] = [
  {
    id: "trail_solar",
    name: "Fogo Solar",
    subtitle: "Propulsor clássico laranja com laser azul",
    icon: "🔥",
    isDefault: true,
    unlockHint: "Grátis desde o início",
    rarity: "inicial",
    hullPrimary: "#2563eb",
    hullAccent: "#fbbf24",
    thrusterColors: ["#f97316", "#fde047"],
    laserColor: "#38bdf8",
    laserStyle: "single",
  },
  {
    id: "trail_turbo_cyan",
    name: "Raio Turbo Azul",
    subtitle: "Rastro elétrico ciano com rajadas velozes",
    icon: "⚡",
    unlockHint: "Passe Grátis · Patamar 3",
    rarity: "gratis",
    hullPrimary: "#0284c7",
    hullAccent: "#67e8f9",
    thrusterColors: ["#06b6d4", "#e0f2fe"],
    laserColor: "#22d3ee",
    laserStyle: "twin",
  },
  {
    id: "trail_emerald",
    name: "Esmeralda Cósmica",
    subtitle: "Casco verde turbo com faíscas de plasma",
    icon: "💚",
    unlockHint: "Passe Grátis · Patamar 8",
    rarity: "gratis",
    hullPrimary: "#059669",
    hullAccent: "#6ee7b7",
    thrusterColors: ["#10b981", "#bef264"],
    laserColor: "#34d399",
    laserStyle: "twin",
  },
  {
    id: "trail_rainbow",
    name: "Plasma Arco-Íris",
    subtitle: "Rastro multicolorido e lasers prismáticos",
    icon: "🌈",
    unlockHint: "Passe Premium · Patamar 3",
    rarity: "premium",
    hullPrimary: "#6366f1",
    hullAccent: "#f472b6",
    thrusterColors: ["#f43f5e", "#38bdf8"],
    laserColor: "#f472b6",
    laserStyle: "rainbow",
  },
  {
    id: "trail_gold_stars",
    name: "Estrelas Douradas",
    subtitle: "Nave dourada com tiros em forma de estrela",
    icon: "⭐",
    unlockHint: "Passe Premium · Patamar 6",
    rarity: "premium",
    hullPrimary: "#d97706",
    hullAccent: "#fef08a",
    thrusterColors: ["#f59e0b", "#fef9c3"],
    laserColor: "#fde047",
    laserStyle: "star",
  },
  {
    id: "trail_supernova",
    name: "Supernova Lendária",
    subtitle: "Pintura galáctica com rastro de energia máxima",
    icon: "☄️",
    unlockHint: "Passe Premium · Patamar 10",
    rarity: "premium",
    hullPrimary: "#4f46e5",
    hullAccent: "#fbbf24",
    thrusterColors: ["#818cf8", "#fbbf24"],
    laserColor: "#c084fc",
    laserStyle: "hyper",
  },
  // --- Natal Galáctico Festive Ship Skins & Trails ---
  {
    id: "trail_snowflake_frost",
    name: "Rastro Floco de Neve",
    subtitle: "Casco azul-gelo com lasers de cristal e nevasca",
    icon: "❄️",
    unlockHint: "Passe de Natal · Patamar 3",
    rarity: "natal",
    season: "christmas_2026",
    hullShape: "rocket",
    hullPrimary: "#0284c7",
    hullAccent: "#e0f2fe",
    thrusterColors: ["#38bdf8", "#f8fafc"],
    laserColor: "#7dd3fc",
    laserStyle: "frost",
  },
  {
    id: "trail_gift_turbo",
    name: "Turbo Presentes & Estrela",
    subtitle: "Nave natalina verde-ouro com estrelas de Belém",
    icon: "🎁",
    unlockHint: "Passe de Natal · Patamar 5",
    rarity: "natal",
    season: "christmas_2026",
    hullShape: "rocket",
    hullPrimary: "#059669",
    hullAccent: "#fbbf24",
    thrusterColors: ["#ef4444", "#fde047"],
    laserColor: "#fde047",
    laserStyle: "festive",
  },
  {
    id: "trail_santa_sleigh",
    name: "Trenó Espacial do Noel",
    subtitle: "Silhueta exclusiva de trenó turbo com lasers de bengala doce",
    icon: "🛷",
    unlockHint: "Passe de Natal · Patamar 9",
    rarity: "natal",
    season: "christmas_2026",
    hullShape: "sleigh",
    hullPrimary: "#dc2626",
    hullAccent: "#fbbf24",
    thrusterColors: ["#fbbf24", "#fef08a"],
    laserColor: "#fb7185",
    laserStyle: "candy",
  },
];

// --- 12 Exclusive Profile Titles (8 Space + 4 Christmas) ---
export interface ProfileTitleItem {
  id: string;
  label: string;
  icon: string;
  isDefault?: boolean;
  unlockHint: string;
  rarity: "inicial" | "gratis" | "premium" | "natal";
  season?: BattlePassSeasonId;
}

export const PROFILE_TITLES: ProfileTitleItem[] = [
  {
    id: "title_piloto",
    label: "Piloto Espacial",
    icon: "🚀",
    isDefault: true,
    unlockHint: "Grátis desde o início",
    rarity: "inicial",
  },
  {
    id: "title_cacador",
    label: "Caçador de Meteoros",
    icon: "☄️",
    unlockHint: "Passe Grátis · Patamar 1",
    rarity: "gratis",
  },
  {
    id: "title_foco",
    label: "Mestre do Foco",
    icon: "🎯",
    unlockHint: "Passe Grátis · Patamar 5",
    rarity: "gratis",
  },
  {
    id: "title_baus",
    label: "Rei dos Baús",
    icon: "🧰",
    unlockHint: "Baú Misterioso do Minigame",
    rarity: "gratis",
  },
  {
    id: "title_relampago",
    label: "Explorador Relâmpago",
    icon: "⚡",
    unlockHint: "Passe Premium · Patamar 2",
    rarity: "premium",
  },
  {
    id: "title_guardiao",
    label: "Guardião da Galáxia",
    icon: "🛡️",
    unlockHint: "Passe Premium · Patamar 5",
    rarity: "premium",
  },
  {
    id: "title_invicto",
    label: "Comandante Invicto",
    icon: "🏆",
    unlockHint: "Passe Premium · Patamar 8",
    rarity: "premium",
  },
  {
    id: "title_lenda",
    label: "Lenda das Estrelas",
    icon: "👑",
    unlockHint: "Passe Grátis · Patamar 10",
    rarity: "gratis",
  },
  {
    id: "title_ajudante_noel",
    label: "Ajudante do Noel",
    icon: "🎅",
    unlockHint: "Passe de Natal · Patamar 1",
    rarity: "natal",
    season: "christmas_2026",
  },
  {
    id: "title_mestre_neve",
    label: "Mestre da Neve",
    icon: "❄️",
    unlockHint: "Passe de Natal · Patamar 4",
    rarity: "natal",
    season: "christmas_2026",
  },
  {
    id: "title_piloto_treno",
    label: "Piloto do Trenó",
    icon: "🛷",
    unlockHint: "Passe de Natal · Patamar 7",
    rarity: "natal",
    season: "christmas_2026",
  },
  {
    id: "title_guardiao_natal",
    label: "Guardião do Natal",
    icon: "🎄",
    unlockHint: "Passe de Natal · Patamar 10",
    rarity: "natal",
    season: "christmas_2026",
  },
];

// --- 10-Tier Monthly Battle Pass ("Passe Espacial do Mês") ---
export type BattlePassRewardKind = "avatar" | "theme" | "ship_trail" | "title" | "chest";

export interface BattlePassRewardSlot {
  slotKey: string; // e.g. 't1_free'
  kind: BattlePassRewardKind;
  itemId: string; // references avatar/theme/trail/title id or chest type
  title: string;
  subtitle: string;
  icon: string;
  previewImage?: string;
  chestMinXp?: number;
  chestMaxXp?: number;
}

export interface BattlePassTier {
  tier: number;
  requiredMonthlyXp: number;
  free: BattlePassRewardSlot;
  premium: BattlePassRewardSlot;
}

export const BATTLE_PASS_TIERS: BattlePassTier[] = [
  {
    tier: 1,
    requiredMonthlyXp: 60,
    free: {
      slotKey: "t1_free",
      kind: "title",
      itemId: "title_cacador",
      title: "Título: Caçador de Meteoros",
      subtitle: "Exiba no seu perfil espacial",
      icon: "☄️",
    },
    premium: {
      slotKey: "t1_premium",
      kind: "avatar",
      itemId: "avatar_mars_pilot",
      title: "Avatar: Dino Astronauta",
      subtitle: "T-Rex explorador com mochila a jato",
      icon: "🦖",
      previewImage: avatarKidAstrodinoImg,
    },
  },
  {
    tier: 2,
    requiredMonthlyXp: 150,
    free: {
      slotKey: "t2_free",
      kind: "avatar",
      itemId: "avatar_astro_bot",
      title: "Avatar: Astro-Robô",
      subtitle: "Robô parceiro de super foco",
      icon: "🤖",
      previewImage: avatarKidAstrobotImg,
    },
    premium: {
      slotKey: "t2_premium",
      kind: "theme",
      itemId: "theme_crystal",
      title: "Tema: Planeta Cristal",
      subtitle: "Visual azul-gelo de cristais cósmicos",
      icon: "💎",
    },
  },
  {
    tier: 3,
    requiredMonthlyXp: 260,
    free: {
      slotKey: "t3_free",
      kind: "ship_trail",
      itemId: "trail_turbo_cyan",
      title: "Nave: Raio Turbo Azul",
      subtitle: "Laser duplo e rastro elétrico no minigame",
      icon: "⚡",
    },
    premium: {
      slotKey: "t3_premium",
      kind: "ship_trail",
      itemId: "trail_rainbow",
      title: "Nave: Plasma Arco-Íris",
      subtitle: "Rastro prismático multicolorido no minigame",
      icon: "🌈",
    },
  },
  {
    tier: 4,
    requiredMonthlyXp: 380,
    free: {
      slotKey: "t4_free",
      kind: "theme",
      itemId: "theme_solar",
      title: "Tema: Planeta Solar",
      subtitle: "Visual quente de estrelas douradas",
      icon: "☀️",
    },
    premium: {
      slotKey: "t4_premium",
      kind: "avatar",
      itemId: "avatar_galaxy_ninja",
      title: "Avatar: Ninja Galáctico",
      subtitle: "Herói espacial com visor neon",
      icon: "🥷",
      previewImage: avatarKidGalaxyninjaImg,
    },
  },
  {
    tier: 5,
    requiredMonthlyXp: 510,
    free: {
      slotKey: "t5_free",
      kind: "chest",
      itemId: "chest_xp_small",
      title: "Baú Misterioso de XP",
      subtitle: "Abra para ganhar +50 a +90 XP bônus!",
      icon: "🎁",
      chestMinXp: 50,
      chestMaxXp: 90,
    },
    premium: {
      slotKey: "t5_premium",
      kind: "theme",
      itemId: "theme_nebula",
      title: "Tema: Nebulosa Noturna",
      subtitle: "Modo escuro estrelado de nave",
      icon: "🌌",
    },
  },
  {
    tier: 6,
    requiredMonthlyXp: 650,
    free: {
      slotKey: "t6_free",
      kind: "avatar",
      itemId: "avatar_space_cat",
      title: "Avatar: Gato Astronauta",
      subtitle: "Felino veloz de outra galáxia",
      icon: "🐱",
      previewImage: avatarKidSpacecatImg,
    },
    premium: {
      slotKey: "t6_premium",
      kind: "ship_trail",
      itemId: "trail_gold_stars",
      title: "Nave: Estrelas Douradas",
      subtitle: "Nave dourada com disparos de estrela",
      icon: "⭐",
    },
  },
  {
    tier: 7,
    requiredMonthlyXp: 800,
    free: {
      slotKey: "t7_free",
      kind: "theme",
      itemId: "theme_emerald",
      title: "Tema: Floresta Estelar",
      subtitle: "Planeta esmeralda vibrante",
      icon: "🌿",
    },
    premium: {
      slotKey: "t7_premium",
      kind: "avatar",
      itemId: "avatar_star_commander",
      title: "Avatar: Capitão Estelar",
      subtitle: "Herói de capa vermelha e patente dourada",
      icon: "🌟",
      previewImage: avatarKidCaptainImg,
    },
  },
  {
    tier: 8,
    requiredMonthlyXp: 960,
    free: {
      slotKey: "t8_free",
      kind: "ship_trail",
      itemId: "trail_emerald",
      title: "Nave: Esmeralda Cósmica",
      subtitle: "Casco verde turbo com plasma",
      icon: "💚",
    },
    premium: {
      slotKey: "t8_premium",
      kind: "theme",
      itemId: "theme_supernova",
      title: "Tema: Supernova Neon",
      subtitle: "Modo escuro elétrico estilo arcade",
      icon: "✨",
    },
  },
  {
    tier: 9,
    requiredMonthlyXp: 1120,
    free: {
      slotKey: "t9_free",
      kind: "avatar",
      itemId: "avatar_alien_gamer",
      title: "Avatar: Alien Gamer",
      subtitle: "Campeão intergaláctico dos games",
      icon: "👾",
      previewImage: avatarKidAliengamerImg,
    },
    premium: {
      slotKey: "t9_premium",
      kind: "theme",
      itemId: "theme_golden",
      title: "Tema: Cometa Dourado",
      subtitle: "Edição campeã azul-marinho e ouro",
      icon: "🏆",
    },
  },
  {
    tier: 10,
    requiredMonthlyXp: 1300,
    free: {
      slotKey: "t10_free",
      kind: "title",
      itemId: "title_lenda",
      title: "Título: Lenda das Estrelas",
      subtitle: "Coroa especial de fim de temporada",
      icon: "👑",
    },
    premium: {
      slotKey: "t10_premium",
      kind: "avatar",
      itemId: "avatar_cosmic_knight",
      title: "Avatar: Cavaleiro Cósmico",
      subtitle: "Armadura lendária com escudo estelar",
      icon: "🛡️",
      previewImage: avatarKidCosmicknightImg,
    },
  },
];

// --- 10-Tier Special Christmas Battle Pass ("Especial: Natal Galáctico") ---
// Free Premium Gift! Both tracks unlock purely via independent Christmas XP (0 coins)
export const CHRISTMAS_2026_PASS_TIERS: BattlePassTier[] = [
  {
    tier: 1,
    requiredMonthlyXp: 60,
    free: {
      slotKey: "xmas_t1_free",
      kind: "title",
      itemId: "title_ajudante_noel",
      title: "Título: Ajudante do Noel",
      subtitle: "Mostre sua patente natalina no painel",
      icon: "🎅",
    },
    premium: {
      slotKey: "xmas_t1_premium",
      kind: "avatar",
      itemId: "avatar_xmas_penguin",
      title: "Avatar: Comandante Pingo",
      subtitle: "Pinguim piloto com óculos de aviador e foguete",
      icon: "🐧",
      previewImage: avatarXmasPenguinImg,
    },
  },
  {
    tier: 2,
    requiredMonthlyXp: 160,
    free: {
      slotKey: "xmas_t2_free",
      kind: "chest",
      itemId: "chest_xmas_1",
      title: "Presente Misterioso de Natal",
      subtitle: "Desembrulhe para ganhar +45 a +85 XP extras!",
      icon: "🎁",
      chestMinXp: 45,
      chestMaxXp: 85,
    },
    premium: {
      slotKey: "xmas_t2_premium",
      kind: "theme",
      itemId: "theme_north_pole",
      title: "Tema: Polo Norte Nevado",
      subtitle: "Visual claro glacial com vermelho natalino e pinheiro",
      icon: "❄️",
    },
  },
  {
    tier: 3,
    requiredMonthlyXp: 280,
    free: {
      slotKey: "xmas_t3_free",
      kind: "avatar",
      itemId: "avatar_xmas_snowman",
      title: "Avatar: Frosty Astro",
      subtitle: "Boneco de neve espacial com armadura de cristal",
      icon: "⛄",
      previewImage: avatarXmasSnowmanImg,
    },
    premium: {
      slotKey: "xmas_t3_premium",
      kind: "ship_trail",
      itemId: "trail_snowflake_frost",
      title: "Nave: Rastro Floco de Neve",
      subtitle: "Lasers de cristal de gelo e nevasca no minigame",
      icon: "❄️",
    },
  },
  {
    tier: 4,
    requiredMonthlyXp: 420,
    free: {
      slotKey: "xmas_t4_free",
      kind: "title",
      itemId: "title_mestre_neve",
      title: "Título: Mestre da Neve",
      subtitle: "Destaque gelado abaixo do seu nome",
      icon: "❄️",
    },
    premium: {
      slotKey: "xmas_t4_premium",
      kind: "avatar",
      itemId: "avatar_xmas_elf",
      title: "Avatar: Byte, o Elfo Inventor",
      subtitle: "Duende gamer com visor neon e chave de bengala",
      icon: "🧝",
      previewImage: avatarXmasElfImg,
    },
  },
  {
    tier: 5,
    requiredMonthlyXp: 580,
    free: {
      slotKey: "xmas_t5_free",
      kind: "chest",
      itemId: "chest_xmas_2",
      title: "Presente Misterioso de Natal",
      subtitle: "Ganhe +55 a +95 XP e chance de item surpresa!",
      icon: "🎁",
      chestMinXp: 55,
      chestMaxXp: 95,
    },
    premium: {
      slotKey: "xmas_t5_premium",
      kind: "ship_trail",
      itemId: "trail_gift_turbo",
      title: "Nave: Turbo Presentes & Estrela",
      subtitle: "Casco natalino verde-ouro com estrelas de Belém",
      icon: "🎁",
    },
  },
  {
    tier: 6,
    requiredMonthlyXp: 760,
    free: {
      slotKey: "xmas_t6_free",
      kind: "avatar",
      itemId: "avatar_xmas_gingerbread",
      title: "Avatar: Gengibre Ninja",
      subtitle: "Biscoito ninja com katana de bengala doce",
      icon: "🍪",
      previewImage: avatarXmasGingerbreadImg,
    },
    premium: {
      slotKey: "xmas_t6_premium",
      kind: "theme",
      itemId: "theme_christmas_night",
      title: "Tema: Noite Mágica de Natal",
      subtitle: "Modo escuro com aurora boreal e luzes douradas",
      icon: "🎄",
    },
  },
  {
    tier: 7,
    requiredMonthlyXp: 940,
    free: {
      slotKey: "xmas_t7_free",
      kind: "title",
      itemId: "title_piloto_treno",
      title: "Título: Piloto do Trenó",
      subtitle: "Patente de velocidade na noite de Natal",
      icon: "🛷",
    },
    premium: {
      slotKey: "xmas_t7_premium",
      kind: "chest",
      itemId: "chest_xmas_gold_1",
      title: "Presente Misterioso Dourado",
      subtitle: "Caixa especial com +65 a +110 XP natalinos!",
      icon: "✨",
      chestMinXp: 65,
      chestMaxXp: 110,
    },
  },
  {
    tier: 8,
    requiredMonthlyXp: 1120,
    free: {
      slotKey: "xmas_t8_free",
      kind: "avatar",
      itemId: "avatar_xmas_reindeer",
      title: "Avatar: Rudolph-X",
      subtitle: "Rena robô com chifres dourados e nariz de plasma",
      icon: "🦌",
      previewImage: avatarXmasReindeerImg,
    },
    premium: {
      slotKey: "xmas_t8_premium",
      kind: "chest",
      itemId: "chest_xmas_gold_2",
      title: "Presente Misterioso Dourado",
      subtitle: "Mais +70 a +120 XP para acelerar rumo ao Noel!",
      icon: "🌟",
      chestMinXp: 70,
      chestMaxXp: 120,
    },
  },
  {
    tier: 9,
    requiredMonthlyXp: 1300,
    free: {
      slotKey: "xmas_t9_free",
      kind: "chest",
      itemId: "chest_xmas_legend",
      title: "Presente Misterioso Lendário",
      subtitle: "Super presente de +80 a +140 XP bônus!",
      icon: "🎀",
      chestMinXp: 80,
      chestMaxXp: 140,
    },
    premium: {
      slotKey: "xmas_t9_premium",
      kind: "ship_trail",
      itemId: "trail_santa_sleigh",
      title: "Nave: Trenó Espacial do Noel",
      subtitle: "Pilote o trenó turbo vermelho e dourado no minigame!",
      icon: "🛷",
    },
  },
  {
    tier: 10,
    requiredMonthlyXp: 1500,
    free: {
      slotKey: "xmas_t10_free",
      kind: "title",
      itemId: "title_guardiao_natal",
      title: "Título: Guardião do Natal",
      subtitle: "Coroa natalina definitiva de fim de temporada",
      icon: "🎄",
    },
    premium: {
      slotKey: "xmas_t10_premium",
      kind: "avatar",
      itemId: "avatar_xmas_santa",
      title: "Avatar: Capitão Noel Espacial",
      subtitle: "Papai Noel astronauta lendário com jetpack!",
      icon: "🎅",
      previewImage: avatarXmasSantaImg,
    },
  },
];

export interface BattlePassSeasonMeta {
  id: BattlePassSeasonId;
  shortLabel: string;
  title: string;
  subtitle: string;
  icon: string;
  isFreePremiumGift: boolean;
  tiers: BattlePassTier[];
}

export const BATTLE_PASS_SEASONS: Record<BattlePassSeasonId, BattlePassSeasonMeta> = {
  christmas_2026: {
    id: "christmas_2026",
    shortLabel: "Natal Galáctico",
    title: "Especial: Natal Galáctico",
    subtitle: "Presente de Natal! Trilha Premium 100% grátis por XP com 6 personagens natalinos, 2 temas e o Trenó Espacial.",
    icon: "🎄",
    isFreePremiumGift: true,
    tiers: CHRISTMAS_2026_PASS_TIERS,
  },
  space: {
    id: "space",
    shortLabel: "Passe Espacial",
    title: "Passe Espacial do Mês",
    subtitle: "Ganhe XP cumprindo missões e jogando o Minigame da Nave para destravar avatares, temas, rastros e baús!",
    icon: "🚀",
    isFreePremiumGift: false,
    tiers: BATTLE_PASS_TIERS,
  },
};

// Mystery Chest Loot Roller (used in Battle Pass chests and Minigame caught chests!)
export interface MysteryChestResult {
  xpBonus: number;
  unlockedItem?: {
    id: string;
    label: string;
    icon: string;
    kind: "title" | "theme" | "ship_trail";
  };
}

export function rollMysteryChestReward(
  unlockedCosmetics: string[],
  minXp = 35,
  maxXp = 85,
  holidayMode = false
): MysteryChestResult {
  const owned = new Set(unlockedCosmetics);
  const bonusPool: {
    id: string;
    label: string;
    icon: string;
    kind: "title" | "theme" | "ship_trail";
  }[] = holidayMode
    ? [
        { id: "title_ajudante_noel", label: "Título: Ajudante do Noel", icon: "🎅", kind: "title" },
        { id: "title_mestre_neve", label: "Título: Mestre da Neve", icon: "❄️", kind: "title" },
        { id: "title_piloto_treno", label: "Título: Piloto do Trenó", icon: "🛷", kind: "title" },
        { id: "trail_snowflake_frost", label: "Nave: Rastro Floco de Neve", icon: "❄️", kind: "ship_trail" },
        { id: "trail_gift_turbo", label: "Nave: Turbo Presentes & Estrela", icon: "🎁", kind: "ship_trail" },
        { id: "theme_north_pole", label: "Tema: Polo Norte Nevado", icon: "❄️", kind: "theme" },
        { id: "title_baus", label: "Título: Rei dos Baús", icon: "🧰", kind: "title" },
      ]
    : [
        { id: "title_baus", label: "Título: Rei dos Baús", icon: "🧰", kind: "title" },
        { id: "title_foco", label: "Título: Mestre do Foco", icon: "🎯", kind: "title" },
        { id: "title_relampago", label: "Título: Explorador Relâmpago", icon: "⚡", kind: "title" },
        { id: "title_guardiao", label: "Título: Guardião da Galáxia", icon: "🛡️", kind: "title" },
        { id: "title_invicto", label: "Título: Comandante Invicto", icon: "🏆", kind: "title" },
        { id: "theme_mars", label: "Tema: Turbo Marte", icon: "🪐", kind: "theme" },
        { id: "trail_supernova", label: "Nave: Supernova Lendária", icon: "☄️", kind: "ship_trail" },
      ];

  const unowned = bonusPool.filter((item) => !owned.has(item.id));
  const xpBonus = Math.floor(minXp + Math.random() * (maxXp - minXp + 1));

  // 45% chance to also drop an unowned collectible bonus item from the chest!
  if (unowned.length > 0 && Math.random() < 0.45) {
    const picked = unowned[Math.floor(Math.random() * unowned.length)];
    return { xpBonus, unlockedItem: picked };
  }

  return { xpBonus };
}

// --- Explorer Ranks (Driven by Total Career XP!) ---
export interface ExplorerRank {
  level: number;
  title: string;
  minPoints: number;
  insignia: string;
}

export const EXPLORER_RANKS: ExplorerRank[] = [
  { level: 1, title: "Recruta Espacial", minPoints: 0, insignia: "🛰️" },
  { level: 2, title: "Cadete da Lua", minPoints: 300, insignia: "🌙" },
  { level: 3, title: "Navegador Orbital", minPoints: 800, insignia: "🧭" },
  { level: 4, title: "Piloto de Cometa", minPoints: 1600, insignia: "☄️" },
  { level: 5, title: "Explorador de Marte", minPoints: 2800, insignia: "🪐" },
  { level: 6, title: "Capitão da Galáxia", minPoints: 4500, insignia: "🚀" },
  { level: 7, title: "Comandante Estelar", minPoints: 6500, insignia: "⭐" },
  { level: 8, title: "Almirante do Cosmos", minPoints: 9000, insignia: "🌌" },
  { level: 9, title: "Guardião das Estrelas", minPoints: 12000, insignia: "🛡️" },
  { level: 10, title: "Lenda Intergaláctica", minPoints: 16000, insignia: "👑" },
];

export function getExplorerRankProgress(totalXp: number) {
  let current = EXPLORER_RANKS[0];
  let next: ExplorerRank | null = EXPLORER_RANKS[1];

  for (let i = 0; i < EXPLORER_RANKS.length; i++) {
    if (totalXp >= EXPLORER_RANKS[i].minPoints) {
      current = EXPLORER_RANKS[i];
      next = EXPLORER_RANKS[i + 1] || null;
    }
  }

  if (!next) {
    return { current, next: null, progressPercent: 100, pointsToNext: 0 };
  }

  const span = next.minPoints - current.minPoints;
  const gained = totalXp - current.minPoints;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    current,
    next,
    progressPercent,
    pointsToNext: Math.max(0, next.minPoints - totalXp),
  };
}

export interface MascotReaction {
  mood: "celebrate" | "excited" | "encouraging" | "message";
  speaker: "Capitão Noel" | "Elfo Byte";
  headline: string;
  speech: string;
}

export function getMascotReaction(params: {
  kidName: string;
  completedTodayCount: number;
  totalMissionsCount: number;
  isTabletUnlocked: boolean;
  unreadMessagesCount: number;
  currentStreak: number;
  justCompletedTitle?: string | null;
}): MascotReaction {
  const {
    kidName,
    completedTodayCount,
    totalMissionsCount,
    isTabletUnlocked,
    unreadMessagesCount,
    currentStreak,
    justCompletedTitle,
  } = params;

  if (justCompletedTitle) {
    return {
      mood: "celebrate",
      speaker: "Capitão Noel",
      headline: "Ho-Ho-Ho! Mandou super bem!",
      speech: `Incrível, ${kidName}! "${justCompletedTitle}" turbina o Trenó do Noel com moedas e XP!`,
    };
  }

  if (unreadMessagesCount > 0) {
    return {
      mood: "message",
      speaker: "Elfo Byte",
      headline: "Cartinha nova dos pais!",
      speech: `Ei, ${kidName}! Chegou um recado especial de Natal dos pais aqui embaixo!`,
    };
  }

  if (totalMissionsCount > 0 && completedTodayCount >= totalMissionsCount) {
    return {
      mood: "celebrate",
      speaker: "Capitão Noel",
      headline: "Todas as missões do dia completas!",
      speech: `Ho-Ho-Ho! Você zerou o dia, ${kidName}! Que tal enfrentar os chefões na Batalha de Neve?`,
    };
  }

  if (isTabletUnlocked) {
    return {
      mood: "excited",
      speaker: "Capitão Noel",
      headline: "Tablet desbloqueado no Polo Norte!",
      speech: `Espetacular, ${kidName}! Meta batida e mais XP garantido no Passe de Natal Galáctico!`,
    };
  }

  if (completedTodayCount > 0) {
    return {
      mood: "excited",
      speaker: "Elfo Byte",
      headline: "Renas e turbinas aquecidas!",
      speech:
        currentStreak >= 3
          ? `Já são ${completedTodayCount} missões hoje e ${currentStreak} dias seguidos na ofensiva natalina!`
          : `Mandando bem, ${kidName}! Já concluiu ${completedTodayCount} de ${totalMissionsCount} missões hoje!`,
    };
  }

  return {
    mood: "encouraging",
    speaker: "Elfo Byte",
    headline: `Bora decolar o Trenó, ${kidName}?`,
    speech: "Cumpra suas missões para ganhar Moedas reais e XP pro Passe de Natal e evoluir o Trenó!",
  };
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  tier: "bronze" | "silver" | "gold" | "legendary";
  unlocked: boolean;
  progressLabel: string;
}

export function computeAchievements(params: {
  approvedMissionsCount: number;
  totalPointsAllTime: number;
  currentPoints: number;
  bestStreak: number;
  focusSessionsCount: number;
  bonusCount: number;
}): AchievementBadge[] {
  const {
    approvedMissionsCount,
    totalPointsAllTime,
    currentPoints,
    bestStreak,
    focusSessionsCount,
    bonusCount,
  } = params;

  return [
    {
      id: "first_orbit",
      title: "Primeira Decolagem",
      description: "Conclua 10 missões aprovadas",
      icon: "🛰️",
      tier: "bronze",
      unlocked: approvedMissionsCount >= 10,
      progressLabel: `${Math.min(approvedMissionsCount, 10)}/10 missões`,
    },
    {
      id: "centurion",
      title: "Piloto de Elite 100",
      description: "Alcance 100 missões aprovadas",
      icon: "🏅",
      tier: "silver",
      unlocked: approvedMissionsCount >= 100,
      progressLabel: `${Math.min(approvedMissionsCount, 100)}/100 missões`,
    },
    {
      id: "star_veteran",
      title: "Herói das 300 Missões",
      description: "Alcance 300 missões aprovadas",
      icon: "🚀",
      tier: "legendary",
      unlocked: approvedMissionsCount >= 300,
      progressLabel: `${Math.min(approvedMissionsCount, 300)}/300 missões`,
    },
    {
      id: "streak_7",
      title: "Super Ofensiva 7 Dias",
      description: "Mantenha 7 dias seguidos de missões",
      icon: "🔥",
      tier: "gold",
      unlocked: bestStreak >= 7,
      progressLabel: `Recorde: ${bestStreak}/7 dias`,
    },
    {
      id: "focus_master",
      title: "Mestre do Cronômetro",
      description: "Use o cronômetro de foco em 3 missões",
      icon: "⏱️",
      tier: "silver",
      unlocked: focusSessionsCount >= 3,
      progressLabel: `${Math.min(focusSessionsCount, 3)}/3 sessões`,
    },
    {
      id: "smart_saver",
      title: "Tesouro Estelar",
      description: "Acumule 1.000 moedas disponíveis na carteira",
      icon: "🪙",
      tier: "gold",
      unlocked: currentPoints >= 1000 || totalPointsAllTime >= 5000,
      progressLabel: `${currentPoints} moedas agora`,
    },
    {
      id: "galaxy_5k",
      title: "Clube dos 5.000 Pontos",
      description: "Some 5.000 pontos no histórico total",
      icon: "⭐",
      tier: "legendary",
      unlocked: totalPointsAllTime >= 5000,
      progressLabel: `${Math.min(totalPointsAllTime, 5000)}/5000 pts`,
    },
    {
      id: "extra_shine",
      title: "Estrela Bônus dos Pais",
      description: "Receba um bônus especial dos pais",
      icon: "✨",
      tier: "gold",
      unlocked: bonusCount >= 1,
      progressLabel: bonusCount >= 1 ? `${bonusCount} recebido(s)` : "0/1 bônus",
    },
  ];
}

export const QUICK_APPROVE_MESSAGES = [
  "Mandou muito bem! Orgulho do seu foco!",
  "Capricho nota 10 hoje!",
  "Missão cumprida como um verdadeiro comandante!",
  "Parabéns pela disciplina e atenção!",
];

export const QUICK_REJECT_MESSAGES = [
  "Quase lá! Vamos revisar rapidinho juntos?",
  "Faltou um detalhe pequeno — tenta de novo que você consegue!",
  "Vamos caprichar um pouquinho mais nessa etapa?",
];

export const BONUS_PRESET_ICONS = ["🌟", "🤝", "📚", "🧹", "❤️", "🎯", "⚡", "🏆"];

export function getSpaceAvatarById(avatarId?: string): SpaceAvatarItem | undefined {
  if (!avatarId) return undefined;
  return SPACE_AVATARS.find((a) => a.id === avatarId);
}

export function getShipTrailById(trailId?: string): ShipTrailItem {
  return SHIP_TRAILS.find((t) => t.id === trailId) || SHIP_TRAILS[0];
}

export function getProfileTitleById(titleId?: string): ProfileTitleItem {
  return PROFILE_TITLES.find((t) => t.id === titleId) || PROFILE_TITLES[0];
}
