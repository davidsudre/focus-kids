import heroKidSpaceshipImg from "../assets/images/hero_kid_spaceship_1795354813431.jpg";
import shipStage1CadetImg from "../assets/images/ship_stage1_cadet_1795354858575.jpg";
import shipStage2TurboImg from "../assets/images/ship_stage2_turbo_1795354857522.jpg";
import shipStage3GalacticImg from "../assets/images/ship_stage3_galactic_1795354859827.jpg";
import avatarKidCadetImg from "../assets/images/avatar_kid_cadet_1795354861998.jpg";
import avatarKidAstrobotImg from "../assets/images/avatar_kid_astrobot_1795354879771.jpg";
import avatarKidCaptainImg from "../assets/images/avatar_kid_captain_1795354859852.jpg";
import avatarKidAstrodinoImg from "../assets/images/avatar_kid_astrodino_1795354858709.jpg";
import { SpaceThemeId } from "../types";

export const SPACE_HERO_IMAGE = heroKidSpaceshipImg;
export const MASCOT_IMAGE = avatarKidCadetImg;
export const ASTROBOT_MASCOT_IMAGE = avatarKidAstrobotImg;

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
    name: "Foguete Cadete",
    tagline: "Ágil, corajoso e pronto para as primeiras missões no espaço!",
    minLevel: 1,
    minPoints: 0,
    image: shipStage1CadetImg,
    powerStat: "Turbo Inicial · Níveis 1–3",
  },
  {
    stage: 2,
    id: "ship_turbo",
    name: "Caça Estelar Turbo",
    tagline: "Turbinas duplas com asas velozes para atravessar planetas com anéis!",
    minLevel: 4,
    minPoints: 1600,
    image: shipStage2TurboImg,
    powerStat: "Propulsão Dupla · Níveis 4–6",
  },
  {
    stage: 3,
    id: "ship_galactic",
    name: "Nave Capitã Galáctica",
    tagline: "Nave lendária de comando com escudo estelar e três motores de plasma!",
    minLevel: 7,
    minPoints: 6500,
    image: shipStage3GalacticImg,
    powerStat: "Classe Lendária · Níveis 7–10",
  },
];

export function getSpaceshipEvolution(totalPointsAllTime: number) {
  let current = SPACESHIP_STAGES[0];
  let next: SpaceshipStage | null = SPACESHIP_STAGES[1];

  for (let i = 0; i < SPACESHIP_STAGES.length; i++) {
    if (totalPointsAllTime >= SPACESHIP_STAGES[i].minPoints) {
      current = SPACESHIP_STAGES[i];
      next = SPACESHIP_STAGES[i + 1] || null;
    }
  }

  if (!next) {
    return {
      current,
      next: null,
      progressPercent: 100,
      pointsRemaining: 0,
    };
  }

  const span = next.minPoints - current.minPoints;
  const gained = totalPointsAllTime - current.minPoints;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    current,
    next,
    progressPercent,
    pointsRemaining: Math.max(0, next.minPoints - totalPointsAllTime),
  };
}

export interface SpaceAvatarItem {
  id: string;
  name: string;
  subtitle: string;
  cost: number;
  image: string;
  fallbackEmoji: string;
  isDefault?: boolean;
}

export const SPACE_AVATARS: SpaceAvatarItem[] = [
  {
    id: "avatar_cadet",
    name: "Astro-Cadete",
    subtitle: "Explorador espacial pronto para qualquer aventura",
    cost: 0,
    image: avatarKidCadetImg,
    fallbackEmoji: "🧑‍🚀",
    isDefault: true,
  },
  {
    id: "avatar_astro_bot",
    name: "Astro-Robô",
    subtitle: "Parceiro robótico especialista em super foco",
    cost: 250,
    image: avatarKidAstrobotImg,
    fallbackEmoji: "🤖",
  },
  {
    id: "avatar_mars_pilot",
    name: "Dino Astronauta",
    subtitle: "T-Rex explorador com mochila a jato turbinada",
    cost: 400,
    image: avatarKidAstrodinoImg,
    fallbackEmoji: "🦖",
  },
  {
    id: "avatar_star_commander",
    name: "Capitão Estelar",
    subtitle: "Herói de capa vermelha e patente dourada",
    cost: 600,
    image: avatarKidCaptainImg,
    fallbackEmoji: "🌟",
  },
];

export interface SpaceThemeItem {
  id: SpaceThemeId;
  name: string;
  subtitle: string;
  cost: number;
  isDefault?: boolean;
  isDark?: boolean;
  swatches: [string, string, string]; // canvas, surface, brand
}

export const SPACE_THEMES: SpaceThemeItem[] = [
  {
    id: "lunar",
    name: "Galáxia Azul",
    subtitle: "Céu vibrante estilo aventura espacial",
    cost: 0,
    isDefault: true,
    isDark: false,
    swatches: ["#edf4ff", "#ffffff", "#2563eb"],
  },
  {
    id: "solar",
    name: "Planeta Solar",
    subtitle: "Energia quente de estrelas douradas",
    cost: 200,
    isDark: false,
    swatches: ["#fff7e8", "#ffffff", "#ea580c"],
  },
  {
    id: "mars",
    name: "Turbo Marte",
    subtitle: "Aventura vermelha com propulsores de fogo",
    cost: 350,
    isDark: false,
    swatches: ["#fdf2ee", "#ffffff", "#d9462f"],
  },
  {
    id: "nebula",
    name: "Nebulosa Noturna",
    subtitle: "Modo escuro estrelado de nave espacial",
    cost: 500,
    isDark: true,
    swatches: ["#0b142c", "#142244", "#3b82f6"],
  },
];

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

export function getExplorerRankProgress(totalPoints: number) {
  let current = EXPLORER_RANKS[0];
  let next: ExplorerRank | null = EXPLORER_RANKS[1];

  for (let i = 0; i < EXPLORER_RANKS.length; i++) {
    if (totalPoints >= EXPLORER_RANKS[i].minPoints) {
      current = EXPLORER_RANKS[i];
      next = EXPLORER_RANKS[i + 1] || null;
    }
  }

  if (!next) {
    return {
      current,
      next: null,
      progressPercent: 100,
      pointsToNext: 0,
    };
  }

  const span = next.minPoints - current.minPoints;
  const gained = totalPoints - current.minPoints;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    current,
    next,
    progressPercent,
    pointsToNext: Math.max(0, next.minPoints - totalPoints),
  };
}

export interface MascotReaction {
  mood: "celebrate" | "excited" | "encouraging" | "message";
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
      headline: "Mandou super bem!",
      speech: `Incrível, ${kidName}! "${justCompletedTitle}" foi concluída com sucesso!`,
    };
  }

  if (unreadMessagesCount > 0) {
    return {
      mood: "message",
      headline: "Recado novo dos pais!",
      speech: `Opa, ${kidName}! Chegou um recado especial para você aqui embaixo!`,
    };
  }

  if (totalMissionsCount > 0 && completedTodayCount >= totalMissionsCount) {
    return {
      mood: "celebrate",
      headline: "Todas as missões completas!",
      speech: `Você zerou o dia inteiro, ${kidName}! A nave está brilhando no espaço!`,
    };
  }

  if (isTabletUnlocked) {
    return {
      mood: "excited",
      headline: "Tablet desbloqueado!",
      speech: `Show de bola! Você atingiu a meta do dia. Que tal turbinar ainda mais seus pontos?`,
    };
  }

  if (completedTodayCount > 0) {
    return {
      mood: "excited",
      headline: "Motores aquecidos!",
      speech:
        currentStreak >= 3
          ? `Já são ${completedTodayCount} missões hoje e ${currentStreak} dias seguidos na ofensiva!`
          : `Boa, ${kidName}! Já concluiu ${completedTodayCount} de ${totalMissionsCount} missões hoje!`,
    };
  }

  return {
    mood: "encouraging",
    headline: `Pronto para decolar, ${kidName}?`,
    speech: "Escolha sua primeira missão do dia ou ligue o Cronômetro de Foco para ganhar estrelas!",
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
      description: "Acumule 1.000 pontos disponíveis na carteira",
      icon: "🪙",
      tier: "gold",
      unlocked: currentPoints >= 1000 || totalPointsAllTime >= 5000,
      progressLabel: `${currentPoints} pts agora`,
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
