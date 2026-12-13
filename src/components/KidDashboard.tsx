import React, { useMemo, useState } from "react";
import { Mission, KidProfile, Period, ApprovalRequest, Reward } from "../types";
import {
  Sun,
  CloudSun,
  Moon,
  Star,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Smartphone,
  Lock,
  Unlock,
  Check,
  Timer,
  Flame,
  Target,
  MessageSquareHeart,
  X,
  ArrowRight,
  Rocket,
  Sparkles,
  Zap,
  Crown,
  Gamepad2,
  Snowflake,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ExplorerAvatar } from "./FeedbackSystem";
import FocusTimerModal from "./FocusTimerModal";
import {
  getExplorerRankProgress,
  getSpaceshipEvolution,
  getMascotReaction,
  getProfileTitleById,
  getSeasonDisplayNamePT,
  MASCOT_IMAGE,
  ASTROBOT_MASCOT_IMAGE,
} from "../lib/spaceCatalog";
import {
  XpEconomySummary,
  formatDurationCompact,
  getLocalDateString,
} from "../lib/analyticsEngine";

interface KidDashboardProps {
  missions: Mission[];
  rewards: Reward[];
  profile: KidProfile;
  approvals: ApprovalRequest[];
  currentStreak: number;
  xpEconomy: XpEconomySummary;
  onToggleSubtask: (missionId: string, subtaskIndex: number) => void;
  onCompleteMission: (missionId: string, focusSecondsSpent?: number) => void;
  onClaimTabletBonus?: () => void;
  onDismissFeedback?: (approvalId: string) => void;
  onNavigateToStore?: () => void;
  onNavigateToPass?: () => void;
  onNavigateToGame?: () => void;
}

const PERIOD_THEMES: Record<
  Period,
  {
    label: string;
    icon: React.ReactNode;
    cardTint: string;
    iconBox: string;
    activeTabClass: string;
  }
> = {
  manha: {
    label: "Manhã",
    icon: <Sun className="w-4 h-4" />,
    cardTint: "border-amber-300/80 dark:border-amber-500/40",
    iconBox: "bg-amber-100 dark:bg-amber-900/40 border-2 border-amber-300 dark:border-amber-500/40",
    activeTabClass: "btn-game-gold",
  },
  tarde: {
    label: "Tarde",
    icon: <CloudSun className="w-4 h-4" />,
    cardTint: "border-sky-300/80 dark:border-sky-500/40",
    iconBox: "bg-sky-100 dark:bg-sky-900/40 border-2 border-sky-300 dark:border-sky-500/40",
    activeTabClass: "btn-game-primary",
  },
  noite: {
    label: "Noite",
    icon: <Moon className="w-4 h-4" />,
    cardTint: "border-indigo-300/80 dark:border-indigo-400/40",
    iconBox: "bg-indigo-100 dark:bg-indigo-900/40 border-2 border-indigo-300 dark:border-indigo-400/40",
    activeTabClass: "bg-indigo-600 text-white shadow-[0_4px_0_0_#3730a3] active:translate-y-[3px] active:shadow-[0_1px_0_0_#3730a3]",
  },
};

export default function KidDashboard({
  missions,
  rewards,
  profile,
  approvals = [],
  currentStreak,
  xpEconomy,
  onToggleSubtask,
  onCompleteMission,
  onClaimTabletBonus,
  onDismissFeedback,
  onNavigateToStore,
  onNavigateToPass,
  onNavigateToGame,
}: KidDashboardProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<Period>(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "manha";
    if (hour < 18) return "tarde";
    return "noite";
  });
  const [expandedMissionId, setExpandedMissionId] = useState<string | null>(null);
  const [timerMission, setTimerMission] = useState<Mission | null>(null);
  const [shipImgFailed, setShipImgFailed] = useState(false);
  const [mascotImgFailed, setMascotImgFailed] = useState(false);
  const [lastCompletedTitle, setLastCompletedTitle] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState<{
    points: number;
    title: string;
    focusSeconds?: number;
  } | null>(null);

  const careerXp = Math.max(xpEconomy.totalXp, profile.totalPointsAllTime || 0);

  const rankInfo = useMemo(
    () => getExplorerRankProgress(careerXp),
    [careerXp]
  );

  const shipEvolution = useMemo(
    () => getSpaceshipEvolution(careerXp),
    [careerXp]
  );

  const activeTitle = useMemo(
    () => getProfileTitleById(profile.activeTitleId),
    [profile.activeTitleId]
  );

  const isChristmasPassActive = (profile.activePassId || "christmas_2026") === "christmas_2026";

  // Recent unread parent feedback messages
  const unreadFeedbacks = useMemo(() => {
    const readSet = new Set(profile.readFeedbackIds || []);
    return approvals
      .filter(
        (a) =>
          a.parentFeedback &&
          a.parentFeedback.trim().length > 0 &&
          !readSet.has(a.id)
      )
      .slice(0, 3);
  }, [approvals, profile.readFeedbackIds]);

  // Daily Tablet Unlock Rule (preserved 100%)
  const todayStr = getLocalDateString();
  const isCompletedToday = (m: Mission) => {
    if (!m.completed) return false;
    if (!m.completedAt) return true;
    const d = new Date(m.completedAt);
    const localDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(d.getDate()).padStart(2, "0")}`;
    return localDay === todayStr;
  };

  const todayApprovedMissions = approvals.filter(
    (a) => a.status === "approved" && a.date === todayStr
  );

  const completedTodayList = missions.filter(isCompletedToday);
  const todayEarnedPoints = Math.max(
    completedTodayList.reduce((acc, m) => acc + m.points, 0),
    todayApprovedMissions.reduce((acc, a) => acc + (a.points || 0), 0)
  );

  const isEssentialMission = (m: Mission) =>
    m.isEssential ||
    m.title.toLowerCase().includes("arrumar a cama") ||
    m.title.toLowerCase().includes("escovar os dentes") ||
    m.title.toLowerCase().includes("dever de casa") ||
    m.title.toLowerCase().includes("mochila");

  const essentialMissions = missions.filter(isEssentialMission);
  const missingEssentials = essentialMissions.filter((m) => !isCompletedToday(m));
  const allEssentialsCompleted = missingEssentials.length === 0;

  let tabletMinutes = 0;
  let tabletTierLabel = "Bloqueado";
  if (allEssentialsCompleted) {
    if (todayEarnedPoints >= 150) {
      tabletMinutes = 60;
      tabletTierLabel = "Super Meta · 60 min + 10 pts";
    } else if (todayEarnedPoints >= 130) {
      tabletMinutes = 60;
      tabletTierLabel = "Meta Máxima · 60 min";
    } else if (todayEarnedPoints >= 110) {
      tabletMinutes = 45;
      tabletTierLabel = "Meta Avançada · 45 min";
    } else if (todayEarnedPoints >= 80) {
      tabletMinutes = 30;
      tabletTierLabel = "Meta Básica · 30 min";
    }
  }

  const isTabletUnlocked = tabletMinutes > 0;
  const tabletProgressPercent = Math.min(100, Math.round((todayEarnedPoints / 150) * 100));
  const tabletBonusAlreadyClaimed = profile.tabletBonusClaimedDate === todayStr;
  const canClaimTabletBonus =
    allEssentialsCompleted &&
    todayEarnedPoints >= 150 &&
    !tabletBonusAlreadyClaimed &&
    Boolean(onClaimTabletBonus);

  // Dream Goal Reward calculation
  const dreamReward = useMemo(() => {
    if (rewards.length === 0) return null;
    if (profile.dreamGoalRewardId) {
      const found = rewards.find((r) => r.id === profile.dreamGoalRewardId);
      if (found) return found;
    }
    const sorted = [...rewards].sort((a, b) => a.cost - b.cost);
    return sorted.find((r) => r.cost > profile.currentPoints) || sorted[sorted.length - 1];
  }, [rewards, profile.dreamGoalRewardId, profile.currentPoints]);

  const dreamProgress = dreamReward
    ? Math.min(100, Math.round((profile.currentPoints / Math.max(1, dreamReward.cost)) * 100))
    : 0;
  const dreamRemaining = dreamReward
    ? Math.max(0, dreamReward.cost - profile.currentPoints)
    : 0;

  // Dynamic Mascot Reaction
  const mascotReaction = useMemo(
    () =>
      getMascotReaction({
        kidName: profile.name || "Bernardo",
        completedTodayCount: completedTodayList.length,
        totalMissionsCount: missions.length,
        isTabletUnlocked,
        unreadMessagesCount: unreadFeedbacks.length,
        currentStreak,
        justCompletedTitle: lastCompletedTitle,
      }),
    [
      profile.name,
      completedTodayList.length,
      missions.length,
      isTabletUnlocked,
      unreadFeedbacks.length,
      currentStreak,
      lastCompletedTitle,
    ]
  );

  // Missions filtered by period
  const periodMissions = missions.filter((m) => m.period === selectedPeriod);
  const completedInPeriod = periodMissions.filter(isCompletedToday).length;

  const getPeriodCounts = (p: Period) => {
    const list = missions.filter((m) => m.period === p);
    return {
      done: list.filter(isCompletedToday).length,
      total: list.length,
    };
  };

  const triggerMissionCompletion = (mission: Mission, focusSecondsSpent?: number) => {
    onCompleteMission(mission.id, focusSecondsSpent);
    setLastCompletedTitle(mission.title);
    setShowCelebration({
      points: mission.points,
      title: mission.title,
      focusSeconds: focusSecondsSpent,
    });
  };

  const activePeriodTheme = PERIOD_THEMES[selectedPeriod];

  return (
    <div className="flex flex-col gap-6" id="kid-dashboard">
      {/* Focus Timer Modal */}
      <FocusTimerModal
        mission={timerMission}
        onClose={() => setTimerMission(null)}
        onCompleteWithFocus={(missionId, focusSeconds) => {
          const found = missions.find((m) => m.id === missionId);
          if (found) {
            triggerMissionCompletion(found, focusSeconds);
          }
        }}
      />

      {/* Game Victory Celebration Modal with Mascot */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[75] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowCelebration(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md game-card rounded-3xl overflow-hidden shadow-2xl text-center"
            >
              <div className="christmas-hero-bg christmas-snow-overlay px-6 pt-7 pb-6 flex flex-col items-center gap-3 text-white">
                <img
                  src={MASCOT_IMAGE}
                  alt="Capitão Noel comemorando"
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 rounded-3xl object-cover border-4 border-amber-300 shadow-xl"
                />
                <p className="text-xs font-bold text-amber-300">
                  Ho-Ho-Ho! Missão Concluída!
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                  {showCelebration.title}
                </h3>
              </div>

              <div className="p-6 flex flex-col items-center gap-4">
                <div className="flex flex-wrap items-center justify-center gap-3 font-display text-2xl sm:text-3xl font-bold tabular-nums">
                  <span className="text-gold flex items-center gap-1.5">
                    <Star className="w-7 h-7 fill-amber-400 text-amber-500" />
                    +{showCelebration.points} moedas
                  </span>
                  <span className="text-brand flex items-center gap-1 text-xl sm:text-2xl">
                    <Zap className="w-6 h-6 fill-current" />
                    +{showCelebration.points} XP
                  </span>
                </div>

                {showCelebration.focusSeconds && showCelebration.focusSeconds > 0 ? (
                  <p className="text-xs font-bold text-brand bg-brand-soft px-3.5 py-1.5 rounded-xl tabular-nums">
                    Tempo no Cronômetro de Foco: {formatDurationCompact(showCelebration.focusSeconds)}
                  </p>
                ) : null}

                <p className="text-sm text-ink-muted font-medium leading-relaxed">
                  Enviamos sua missão para os pais aprovarem e somarem moedas reais e XP no seu Passe de Batalha!
                </p>

                <button
                  type="button"
                  onClick={() => setShowCelebration(null)}
                  className="btn-game btn-game-primary w-full min-h-[50px] rounded-2xl text-base font-display font-bold"
                >
                  Continuar Aventura!
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. VIBRANT CHRISTMAS SLEIGH COMMAND HERO (Evolving Sleigh + Santa & Elf Reactive Mascots + Arcade XP) */}
      <section className="christmas-hero-bg christmas-snow-overlay rounded-3xl p-5 sm:p-7 text-white shadow-xl border-2 border-red-900/35 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Column: Explorer Identity, Santa/Elf Speech & Key Game Stats */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <div className="ring-4 ring-amber-300/90 rounded-2xl overflow-hidden shadow-lg shrink-0">
                <ExplorerAvatar
                  activeAvatarId={profile.activeAvatarId}
                  fallbackEmoji={profile.avatar}
                  name={profile.name}
                  size="lg"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-amber-300">
                  {rankInfo.current.insignia} Nível {rankInfo.current.level} · {rankInfo.current.title}
                </p>
                <h1 className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight truncate">
                  Olá, {profile.name}!
                </h1>
                <p className="text-xs font-bold text-sky-200 mt-0.5 truncate">
                  {activeTitle.icon} {activeTitle.label}
                </p>
              </div>
            </div>

            {/* Reactive Santa & Elf Mascot Speech Box */}
            <div className="bg-slate-950/30 backdrop-blur-md border border-white/25 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3.5">
              {!mascotImgFailed ? (
                <img
                  src={
                    mascotReaction.speaker === "Capitão Noel"
                      ? MASCOT_IMAGE
                      : ASTROBOT_MASCOT_IMAGE
                  }
                  alt={mascotReaction.speaker}
                  referrerPolicy="no-referrer"
                  onError={() => setMascotImgFailed(true)}
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border-2 border-amber-300 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-red-600 border-2 border-amber-300 flex items-center justify-center text-2xl shrink-0">
                  {mascotReaction.speaker === "Capitão Noel" ? "🎅" : "🧝"}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-emerald-200 leading-none mb-0.5">
                  {mascotReaction.speaker === "Capitão Noel" ? "🎅 Capitão Noel" : "🧝 Elfo Byte"}
                </p>
                <p className="font-display font-bold text-sm sm:text-base text-amber-300 leading-snug">
                  {mascotReaction.headline}
                </p>
                <p className="text-xs sm:text-sm text-sky-50 font-medium leading-snug mt-0.5">
                  {mascotReaction.speech}
                </p>
              </div>
            </div>

            {/* Dual-Economy Game Stat Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div className="bg-slate-950/25 border border-white/15 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-blue-200">
                  Moedas Reais
                </p>
                <p className="font-display text-xl font-bold text-amber-300 mt-0.5 flex items-center gap-1.5 tabular-nums">
                  <Star className="w-4 h-4 fill-amber-300 text-amber-300 shrink-0" />
                  {profile.currentPoints}
                </p>
              </div>

              <div className="bg-slate-950/25 border border-white/15 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-blue-200">
                  {isChristmasPassActive
                    ? `Natal · Patamar ${xpEconomy.christmasPassTier}/10`
                    : `XP · Passe ${xpEconomy.currentPassTier}/10`}
                </p>
                <p className="font-display text-xl font-bold text-sky-300 mt-0.5 flex items-center gap-1 tabular-nums">
                  {isChristmasPassActive ? (
                    <Snowflake className="w-4 h-4 text-emerald-300 shrink-0" />
                  ) : (
                    <Zap className="w-4 h-4 fill-sky-300 text-sky-300 shrink-0" />
                  )}
                  {isChristmasPassActive ? xpEconomy.christmasXp : xpEconomy.monthlyXp}
                </p>
              </div>

              <div className="bg-slate-950/25 border border-white/15 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-blue-200">
                  Ofensiva
                </p>
                <p className="font-display text-xl font-bold text-white mt-0.5 flex items-center gap-1.5 tabular-nums">
                  <Flame className="w-4 h-4 text-orange-400 fill-orange-400 shrink-0" />
                  {currentStreak}d
                </p>
              </div>

              <div className="bg-slate-950/25 border border-white/15 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-blue-200">
                  Hoje
                </p>
                <p className="font-display text-xl font-bold text-emerald-300 mt-0.5 tabular-nums">
                  {completedTodayList.length}/{missions.length}
                </p>
              </div>
            </div>

            {/* Quick Launch Row: Battle Pass (Natal Galáctico / Espacial) & Spaceship Minigame */}
            {(onNavigateToPass || onNavigateToGame) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {onNavigateToPass && (
                  <button
                    type="button"
                    onClick={onNavigateToPass}
                    className={`btn-game min-h-[46px] px-4 rounded-2xl text-xs sm:text-sm font-display font-bold flex items-center justify-between gap-2 ${
                      xpEconomy.unclaimedRewardsCount > 0
                        ? "btn-game-gold"
                        : isChristmasPassActive
                        ? "bg-red-600 hover:bg-red-500 text-white shadow-[0_4px_0_0_#991b1b]"
                        : "bg-white/15 hover:bg-white/20 text-white border border-white/25 shadow-[0_4px_0_0_rgba(15,23,42,0.35)]"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {isChristmasPassActive ? (
                        <Snowflake className="w-4 h-4 shrink-0" />
                      ) : (
                        <Crown className="w-4 h-4 shrink-0" />
                      )}
                      <span className="truncate">
                        {xpEconomy.unclaimedRewardsCount > 0
                          ? `Resgatar ${xpEconomy.unclaimedRewardsCount} item(ns) no Passe!`
                          : isChristmasPassActive
                          ? `Especial: Natal Galáctico (${xpEconomy.christmasPassTier}/10)`
                          : `Passe · ${getSeasonDisplayNamePT(xpEconomy.currentMonthKey)}`}
                      </span>
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                )}

                {onNavigateToGame && (
                  <button
                    type="button"
                    onClick={onNavigateToGame}
                    className="btn-game bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-[0_4px_0_0_#047857] min-h-[46px] px-4 rounded-2xl text-xs sm:text-sm font-display font-bold flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Gamepad2 className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        Batalha de Neve ({xpEconomy.remainingMinigameXpToday} XP livres)
                      </span>
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Evolving Santa Sleigh Showcase Card */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="relative rounded-3xl overflow-hidden border-2 border-amber-300/80 shadow-2xl bg-slate-950 aspect-[4/3]"
            >
              {!shipImgFailed ? (
                <img
                  src={shipEvolution.current.image}
                  alt={shipEvolution.current.name}
                  referrerPolicy="no-referrer"
                  onError={() => setShipImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-red-950 text-amber-300 gap-2">
                  <Rocket className="w-12 h-12" />
                  <span className="font-display font-bold">{shipEvolution.current.name}</span>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent p-4">
                <p className="text-[11px] font-bold text-amber-300">
                  Trenó Atual · Estágio {shipEvolution.current.stage}/3
                </p>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-tight">
                    {shipEvolution.current.name}
                  </h2>
                  <span className="text-[11px] font-mono font-bold text-sky-200 whitespace-nowrap tabular-nums">
                    {careerXp} XP
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Arcade XP Progress Bar toward Next Rank */}
            <div className="bg-slate-950/30 border border-white/15 rounded-2xl p-3">
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="text-blue-100">
                  {rankInfo.next
                    ? `Próxima Patente: ${rankInfo.next.title}`
                    : "Patente Máxima Galáctica!"}
                </span>
                <span className="text-amber-300 font-mono tabular-nums">
                  {rankInfo.next ? `-${rankInfo.pointsToNext} XP` : "100%"}
                </span>
              </div>
              <div className="h-3.5 rounded-full bg-slate-950/60 overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-300"
                  style={{ width: `${rankInfo.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PARENT ENCOURAGEMENT MESSAGES INBOX */}
      {unreadFeedbacks.length > 0 && (
        <section className="game-card rounded-3xl p-5 flex flex-col gap-3 border-amber-300 dark:border-amber-500/40 bg-gold-soft/45">
          <div className="flex items-center gap-2 text-gold font-display font-bold text-base">
            <MessageSquareHeart className="w-5 h-5" />
            <span>Recados dos Pais para você!</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unreadFeedbacks.map((item) => (
              <div
                key={item.id}
                className="bg-surface border-2 border-line rounded-2xl p-4 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink-muted">
                    {item.resolvedBy || "Pais"} · {item.missionIcon} {item.missionTitle}
                  </p>
                  <p className="text-sm font-bold text-ink mt-1 leading-snug">
                    “{item.parentFeedback}”
                  </p>
                </div>
                {onDismissFeedback && (
                  <button
                    type="button"
                    onClick={() => onDismissFeedback(item.id)}
                    className="btn-game btn-game-neutral min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center shrink-0"
                    aria-label="Marcar recado como lido"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. TWO-COLUMN ADVENTURE GOALS: TABLET UNLOCK + DREAM GOAL */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Daily Tablet Mission Card */}
        <div className="game-card rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  isTabletUnlocked
                    ? "bg-success-soft text-success border-2 border-success/30"
                    : "bg-brand-soft text-brand border-2 border-brand/25"
                }`}
              >
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-ink-muted">
                  Meta do Tablet Hoje
                </p>
                <h2 className="font-display text-lg sm:text-xl font-bold text-ink flex items-center gap-1.5">
                  {isTabletUnlocked ? (
                    <>
                      <Unlock className="w-5 h-5 text-success shrink-0" />
                      Liberado: {tabletMinutes} min!
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 text-ink-muted shrink-0" />
                      {tabletTierLabel}
                    </>
                  )}
                </h2>
              </div>
            </div>
            <span className="font-mono text-base font-bold text-brand tabular-nums whitespace-nowrap">
              {todayEarnedPoints}/150 pts
            </span>
          </div>

          <div>
            <div className="h-4 rounded-full bg-surface-subtle border border-line overflow-hidden p-0.5">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isTabletUnlocked ? "bg-success" : "bg-brand"
                }`}
                style={{ width: `${tabletProgressPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold text-ink-muted mt-1.5 tabular-nums">
              <span>80 pts (30m)</span>
              <span>110 pts (45m)</span>
              <span>130 pts (60m)</span>
              <span className="text-gold">150 pts (+10)</span>
            </div>
          </div>

          {!allEssentialsCompleted ? (
            <p className="text-xs font-bold text-ink-muted">
              Essenciais pendentes para liberar:{" "}
              <span className="text-ink">
                {missingEssentials.map((m) => m.title).join(", ")}
              </span>
            </p>
          ) : canClaimTabletBonus ? (
            <button
              type="button"
              onClick={onClaimTabletBonus}
              className="btn-game btn-game-gold w-full min-h-[48px] rounded-2xl text-sm font-display font-bold flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              Resgatar Super Bônus (+10 estrelas)!
            </button>
          ) : tabletBonusAlreadyClaimed ? (
            <p className="text-xs font-bold text-success flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Super bônus de +10 estrelas garantido hoje!
            </p>
          ) : (
            <p className="text-xs font-bold text-ink-muted">
              Todas as missões essenciais feitas! Continue somando pontos para aumentar seu tempo.
            </p>
          )}
        </div>

        {/* Dream Goal Card */}
        <div className="game-card rounded-3xl p-5 flex flex-col justify-between gap-4">
          {dreamReward ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-gold-soft border-2 border-amber-300 dark:border-amber-500/40 flex items-center justify-center text-2xl shrink-0">
                    {dreamReward.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gold flex items-center gap-1">
                      <Target className="w-3.5 h-3.5" />
                      Meta dos Sonhos
                    </p>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-ink truncate">
                      {dreamReward.title}
                    </h2>
                  </div>
                </div>
                <span className="font-mono text-base font-bold text-gold tabular-nums whitespace-nowrap">
                  {dreamProgress}%
                </span>
              </div>

              <div>
                <div className="h-4 rounded-full bg-surface-subtle border border-line overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-300"
                    style={{ width: `${dreamProgress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-ink-muted mt-1.5 tabular-nums">
                  <span>Você tem {profile.currentPoints} pts</span>
                  <span>Meta: {dreamReward.cost} pts</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-bold text-ink-muted">
                  {dreamRemaining === 0
                    ? "Você já tem estrelas suficientes para resgatar!"
                    : `Faltam só ${dreamRemaining} estrelas para conquistar!`}
                </p>
                {onNavigateToStore && (
                  <button
                    type="button"
                    onClick={onNavigateToStore}
                    className={`btn-game min-h-[42px] px-4 rounded-2xl text-xs font-display font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      dreamRemaining === 0 ? "btn-game-gold" : "btn-game-neutral"
                    }`}
                  >
                    {dreamRemaining === 0 ? "Resgatar!" : "Ver Loja"}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-center py-6 gap-2">
              <Target className="w-8 h-8 text-ink-muted" />
              <p className="font-display font-bold text-ink">
                Escolha sua Meta dos Sonhos na Loja!
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 4. COLORFUL MISSIONS BOARD WITH 3D TABS & GAME CARDS */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">
              Missões de Hoje
            </h2>
            <p className="text-xs sm:text-sm font-bold text-ink-muted tabular-nums">
              {completedInPeriod} de {periodMissions.length} concluídas no período da{" "}
              {activePeriodTheme.label.toLowerCase()}
            </p>
          </div>

          {/* 3D Period Switcher */}
          <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
            {(["manha", "tarde", "noite"] as Period[]).map((p) => {
              const counts = getPeriodCounts(p);
              const isSelected = selectedPeriod === p;
              const pTheme = PERIOD_THEMES[p];
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSelectedPeriod(p)}
                  className={`btn-game min-h-[46px] px-3.5 sm:px-4 rounded-2xl text-xs sm:text-sm font-display font-bold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    isSelected ? pTheme.activeTabClass : "btn-game-neutral"
                  }`}
                >
                  {pTheme.icon}
                  <span>{pTheme.label}</span>
                  <span className="font-mono text-[11px] opacity-85 tabular-nums">
                    {counts.done}/{counts.total}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mission Cards Grid */}
        {periodMissions.length === 0 ? (
          <div className="game-card rounded-3xl p-8 text-center">
            <p className="font-display text-lg font-bold text-ink">
              Nenhuma missão cadastrada para este período!
            </p>
            <p className="text-sm text-ink-muted mt-1">
              Explore os outros períodos do dia para continuar somando estrelas.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {periodMissions.map((mission) => {
              const done = isCompletedToday(mission);
              const hasSubtasks = Boolean(mission.subtasks && mission.subtasks.length > 0);
              const completedSubCount = (mission.completedSubtasks || []).filter(Boolean).length;
              const isExpanded = expandedMissionId === mission.id;
              const essential = isEssentialMission(mission);

              return (
                <article
                  key={mission.id}
                  className={`game-card rounded-3xl p-5 flex flex-col justify-between gap-4 transition-transform ${
                    done
                      ? "bg-success-soft/45 border-success/40"
                      : activePeriodTheme.cardTint
                  }`}
                >
                  {/* Top Row: Big Illustrated Emoji Pedestal + Title + Star Value */}
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 ${
                        done
                          ? "bg-success text-white border-2 border-success-deep"
                          : activePeriodTheme.iconBox
                      }`}
                    >
                      {done ? <Check className="w-7 h-7 stroke-[3]" /> : mission.icon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3
                          className={`font-display text-lg font-bold leading-snug ${
                            done ? "text-success line-through" : "text-ink"
                          }`}
                        >
                          {mission.title}
                        </h3>
                        <span className="font-display text-base font-bold text-gold flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                          +{mission.points}
                        </span>
                      </div>

                      {mission.description && (
                        <p className="text-xs sm:text-sm text-ink-muted font-medium mt-1 leading-relaxed">
                          {mission.description}
                        </p>
                      )}

                      <div className="flex items-center gap-2 text-xs font-bold text-ink-muted mt-2">
                        {essential && <span className="text-brand">Missão essencial</span>}
                        {essential && (mission.focusMinutes || hasSubtasks) && (
                          <span aria-hidden="true">·</span>
                        )}
                        {mission.focusMinutes ? (
                          <span className="tabular-nums">Foco {mission.focusMinutes} min</span>
                        ) : null}
                        {mission.focusMinutes && hasSubtasks && <span aria-hidden="true">·</span>}
                        {hasSubtasks && (
                          <span className="tabular-nums">
                            {completedSubCount}/{mission.subtasks!.length} etapas
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Subtasks Drawer */}
                  {hasSubtasks && !done && (
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMissionId(isExpanded ? null : mission.id)
                        }
                        className="min-h-[38px] px-3 rounded-xl bg-surface-subtle text-xs font-bold text-ink flex items-center justify-between hover:bg-brand-soft/60 transition-colors"
                      >
                        <span>
                          Ver passo a passo ({completedSubCount}/{mission.subtasks!.length})
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="flex flex-col gap-1.5 overflow-hidden"
                          >
                            {mission.subtasks!.map((sub, idx) => {
                              const checked = Boolean(mission.completedSubtasks?.[idx]);
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => onToggleSubtask(mission.id, idx)}
                                  className={`min-h-[44px] px-3 rounded-xl border-2 text-left text-xs font-bold flex items-center gap-2.5 transition-colors ${
                                    checked
                                      ? "bg-success-soft/60 border-success/40 text-success line-through"
                                      : "bg-surface border-line text-ink hover:border-brand/50"
                                  }`}
                                >
                                  <span
                                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                                      checked
                                        ? "bg-success text-white"
                                        : "border-2 border-line bg-surface-subtle"
                                    }`}
                                  >
                                    {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                  </span>
                                  <span>{sub}</span>
                                </button>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {/* Bottom Tactile 3D Action Row */}
                  {done ? (
                    <div className="min-h-[46px] px-4 rounded-2xl bg-success-soft text-success font-display font-bold text-sm flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-5 h-5" />
                      Concluída hoje!
                    </div>
                  ) : (
                    <div className="grid grid-cols-5 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setTimerMission(mission)}
                        className="btn-game btn-game-neutral col-span-2 min-h-[48px] px-3 rounded-2xl text-xs sm:text-sm font-display font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Timer className="w-4 h-4 text-brand shrink-0" />
                        Foco
                      </button>

                      <button
                        type="button"
                        onClick={() => triggerMissionCompletion(mission)}
                        className="btn-game btn-game-success col-span-3 min-h-[48px] px-4 rounded-2xl text-sm font-display font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        Concluir!
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
