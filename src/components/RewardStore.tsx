import React, { useMemo, useState } from "react";
import { BattlePassSeasonId, Reward, KidProfile, SpaceThemeId } from "../types";
import {
  Star,
  Gift,
  Target,
  Check,
  Lock,
  Sparkles,
  Palette,
  UserCircle2,
  Rocket,
  Crown,
  Flame,
  Award,
  Zap,
  Snowflake,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  SPACE_AVATARS,
  SPACE_THEMES,
  SPACESHIP_STAGES,
  SHIP_TRAILS,
  PROFILE_TITLES,
  getSpaceshipEvolution,
  BattlePassRewardSlot,
  MysteryChestResult,
} from "../lib/spaceCatalog";
import { XpEconomySummary } from "../lib/analyticsEngine";
import BattlePassView from "./BattlePassView";

interface RewardStoreProps {
  rewards: Reward[];
  profile: KidProfile;
  xpEconomy: XpEconomySummary;
  activePassId: BattlePassSeasonId;
  initialSection?: "pass" | "rewards" | "hangar";
  onSelectPassSeason: (seasonId: BattlePassSeasonId) => void;
  onClaimReward: (rewardId: string, cost: number) => void;
  onSetDreamGoal: (rewardId: string) => void;
  onPurchaseBattlePass: () => void;
  onClaimPassReward: (
    seasonId: BattlePassSeasonId,
    tierNumber: number,
    track: "free" | "premium",
    slot: BattlePassRewardSlot
  ) => Promise<MysteryChestResult | null>;
  onEquipAvatar: (avatarId: string) => void;
  onEquipTheme: (themeId: SpaceThemeId) => void;
  onEquipShipTrail: (trailId: string) => void;
  onEquipTitle: (titleId: string) => void;
}

const PERIODICITY_LABELS: Record<string, string> = {
  diario: "Diário",
  semanal: "Semanal",
  quinzenal: "Quinzenal",
  mensal: "Mensal",
  unico: "Único",
};

export default function RewardStore({
  rewards,
  profile,
  xpEconomy,
  activePassId,
  initialSection = "pass",
  onSelectPassSeason,
  onClaimReward,
  onSetDreamGoal,
  onPurchaseBattlePass,
  onClaimPassReward,
  onEquipAvatar,
  onEquipTheme,
  onEquipShipTrail,
  onEquipTitle,
}: RewardStoreProps) {
  const [section, setSection] = useState<"pass" | "rewards" | "hangar">(initialSection);
  const [hangarFilter, setHangarFilter] = useState<"all" | "natal" | "space">("all");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [successClaim, setSuccessClaim] = useState<{
    title: string;
    icon: string;
    cost: number;
  } | null>(null);

  const unlockedSet = useMemo(
    () =>
      new Set<string>([
        "avatar_cadet",
        "theme_lunar",
        "theme_north_pole",
        "trail_solar",
        "title_piloto",
        ...(profile.unlockedCosmetics || []),
      ]),
    [profile.unlockedCosmetics]
  );

  const activeAvatarId = profile.activeAvatarId || "avatar_cadet";
  const activeThemeId: SpaceThemeId = profile.activeThemeId || "north_pole";
  const activeShipTrailId = profile.activeShipTrailId || "trail_solar";
  const activeTitleId = profile.activeTitleId || "title_piloto";

  const shipEvolution = useMemo(
    () => getSpaceshipEvolution(xpEconomy.totalXp),
    [xpEconomy.totalXp]
  );

  const isChristmasPassActive = activePassId === "christmas_2026";

  const visibleAvatars = useMemo(
    () =>
      SPACE_AVATARS.filter((a) =>
        hangarFilter === "all"
          ? true
          : hangarFilter === "natal"
          ? a.season === "christmas_2026"
          : a.season !== "christmas_2026"
      ),
    [hangarFilter]
  );

  const visibleTrails = useMemo(
    () =>
      SHIP_TRAILS.filter((t) =>
        hangarFilter === "all"
          ? true
          : hangarFilter === "natal"
          ? t.season === "christmas_2026"
          : t.season !== "christmas_2026"
      ),
    [hangarFilter]
  );

  const visibleThemes = useMemo(
    () =>
      SPACE_THEMES.filter((t) =>
        hangarFilter === "all"
          ? true
          : hangarFilter === "natal"
          ? t.season === "christmas_2026"
          : t.season !== "christmas_2026"
      ),
    [hangarFilter]
  );

  const visibleTitles = useMemo(
    () =>
      PROFILE_TITLES.filter((t) =>
        hangarFilter === "all"
          ? true
          : hangarFilter === "natal"
          ? t.season === "christmas_2026"
          : t.season !== "christmas_2026"
      ),
    [hangarFilter]
  );

  const jumpToPassSeason = (season?: BattlePassSeasonId) => {
    if (season) {
      onSelectPassSeason(season);
    }
    setSection("pass");
  };

  const handleClaim = (reward: Reward) => {
    if (profile.currentPoints >= reward.cost) {
      onClaimReward(reward.id, reward.cost);
      setSuccessClaim({
        title: reward.title,
        icon: reward.icon,
        cost: reward.cost,
      });
    }
  };

  return (
    <div className="flex flex-col gap-6" id="reward-store-container">
      {/* Real-Life Reward Victory Modal */}
      <AnimatePresence>
        {successClaim && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[75] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSuccessClaim(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md game-card rounded-3xl p-7 text-center shadow-2xl flex flex-col items-center gap-4"
            >
              <div className="w-20 h-20 rounded-3xl bg-gold-soft border-2 border-amber-300 text-4xl flex items-center justify-center">
                {successClaim.icon}
              </div>
              <div>
                <p className="text-xs font-bold text-gold">Prêmio Real Resgatado!</p>
                <h3 className="font-display text-2xl font-bold text-ink mt-1">
                  {successClaim.title}
                </h3>
                <p className="text-sm text-ink-muted mt-1.5 font-medium">
                  Enviado para os pais entregarem ({successClaim.cost} moedas).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSuccessClaim(null)}
                className="btn-game btn-game-primary w-full min-h-[48px] rounded-2xl text-base font-display font-bold mt-1"
              >
                Demais! Continuar
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dual-Economy Header Strip */}
      <section
        className={`${
          isChristmasPassActive && section === "pass"
            ? "christmas-hero-bg christmas-snow-overlay"
            : "space-hero-bg space-stars-overlay"
        } rounded-3xl p-5 sm:p-6 text-white shadow-xl border-2 border-blue-900/30 flex flex-col lg:flex-row lg:items-center justify-between gap-5`}
      >
        <div>
          <p className="text-xs sm:text-sm font-bold text-amber-300">
            Moedas para prêmios reais · XP para evoluir seus Passes!
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            Passes de Batalha, Loja &amp; Hangar
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1 font-medium">
            Suas moedas ficam guardadas para prêmios de verdade. O Especial Natal Galáctico é presente grátis por XP!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="bg-slate-950/30 border border-white/20 rounded-2xl px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-[0_3px_0_0_#b45309]">
              <Star className="w-5 h-5 fill-current" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-blue-200">Moedas Reais</p>
              <p className="font-display text-xl font-bold text-amber-300 leading-none tabular-nums">
                {profile.currentPoints}
              </p>
            </div>
          </div>

          <div className="bg-slate-950/30 border border-white/20 rounded-2xl px-4 py-3 flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl text-slate-950 flex items-center justify-center ${
                isChristmasPassActive
                  ? "bg-emerald-400 shadow-[0_3px_0_0_#047857]"
                  : "bg-sky-400 shadow-[0_3px_0_0_#0369a1]"
              }`}
            >
              {isChristmasPassActive ? (
                <Snowflake className="w-5 h-5" />
              ) : (
                <Zap className="w-5 h-5 fill-current" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-bold text-blue-200">
                {isChristmasPassActive ? "XP Natal Galáctico" : "XP do Mês"}
              </p>
              <p className="font-display text-xl font-bold text-sky-200 leading-none tabular-nums">
                {isChristmasPassActive ? xpEconomy.christmasXp : xpEconomy.monthlyXp} XP
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3D Section Switcher */}
      <div className="grid grid-cols-3 gap-2.5 max-w-2xl">
        <button
          type="button"
          onClick={() => setSection("pass")}
          className={`btn-game min-h-[48px] px-3 sm:px-4 rounded-2xl text-xs sm:text-sm font-display font-bold flex items-center justify-center gap-1.5 whitespace-nowrap ${
            section === "pass" ? "btn-game-gold" : "btn-game-neutral"
          }`}
        >
          <Crown className="w-4 h-4 shrink-0" />
          <span>Passes</span>
          {xpEconomy.unclaimedRewardsCount > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 rounded-md bg-danger text-white text-[11px] font-mono font-bold flex items-center justify-center tabular-nums">
              {xpEconomy.unclaimedRewardsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSection("rewards")}
          className={`btn-game min-h-[48px] px-3 sm:px-4 rounded-2xl text-xs sm:text-sm font-display font-bold flex items-center justify-center gap-1.5 whitespace-nowrap ${
            section === "rewards" ? "btn-game-primary" : "btn-game-neutral"
          }`}
        >
          <Gift className="w-4 h-4 shrink-0" />
          <span>Prêmios ({rewards.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSection("hangar")}
          className={`btn-game min-h-[48px] px-3 sm:px-4 rounded-2xl text-xs sm:text-sm font-display font-bold flex items-center justify-center gap-1.5 whitespace-nowrap ${
            section === "hangar" ? "btn-game-primary" : "btn-game-neutral"
          }`}
        >
          <Rocket className="w-4 h-4 shrink-0" />
          <span>Meu Hangar</span>
        </button>
      </div>

      {/* SECTION 1: SELECTABLE BATTLE PASSES (NATAL GALÁCTICO + SPACE PASS) */}
      {section === "pass" && (
        <BattlePassView
          profile={profile}
          xpEconomy={xpEconomy}
          activePassId={activePassId}
          onSelectPassSeason={onSelectPassSeason}
          onPurchaseBattlePass={onPurchaseBattlePass}
          onClaimPassReward={onClaimPassReward}
        />
      )}

      {/* SECTION 2: REAL-LIFE FAMILY REWARDS */}
      {section === "rewards" && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rewards.map((reward) => {
            const canAfford = profile.currentPoints >= reward.cost;
            const isDreamGoal = profile.dreamGoalRewardId === reward.id;
            const progressPct = Math.min(
              100,
              Math.round((profile.currentPoints / Math.max(1, reward.cost)) * 100)
            );
            const missing = Math.max(0, reward.cost - profile.currentPoints);

            return (
              <article
                key={reward.id}
                className={`game-card rounded-3xl p-5 flex flex-col justify-between gap-4 ${
                  isDreamGoal
                    ? "border-amber-400 dark:border-amber-400/70 bg-gold-soft/35"
                    : ""
                }`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-16 h-16 rounded-2xl bg-brand-soft border-2 border-brand/20 text-4xl flex items-center justify-center shrink-0">
                      {reward.icon}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSetDreamGoal(reward.id)}
                      className={`btn-game min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 whitespace-nowrap ${
                        isDreamGoal ? "btn-game-gold" : "btn-game-neutral"
                      }`}
                    >
                      <Target className="w-3.5 h-3.5" />
                      {isDreamGoal ? "Meta Ativa" : "Favoritar"}
                    </button>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-bold text-ink leading-snug">
                      {reward.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs font-bold text-ink-muted mt-1">
                      <span className="text-gold font-mono tabular-nums">
                        {reward.cost} moedas
                      </span>
                      {reward.periodicity && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {PERIODICITY_LABELS[reward.periodicity] || reward.periodicity}
                          </span>
                        </>
                      )}
                      {reward.claimedCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            Resgatado {reward.claimedCount}x
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  {!canAfford && (
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-ink-muted mb-1 tabular-nums">
                        <span>Progresso</span>
                        <span>Faltam {missing} moedas</span>
                      </div>
                      <div className="h-3 rounded-full bg-surface-subtle border border-line overflow-hidden p-0.5">
                        <div
                          className="h-full rounded-full bg-brand transition-all duration-300"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => handleClaim(reward)}
                    className={`btn-game w-full min-h-[48px] rounded-2xl text-sm font-display font-bold flex items-center justify-center gap-2 ${
                      canAfford
                        ? "btn-game-gold"
                        : "bg-surface-subtle text-ink-muted border-2 border-line cursor-not-allowed"
                    }`}
                  >
                    {canAfford ? (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Resgatar por {reward.cost} moedas!
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        Faltam {missing} moedas
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* SECTION 3: SPACE & CHRISTMAS HANGAR */}
      {section === "hangar" && (
        <div className="flex flex-col gap-8">
          {/* Hangar Collection Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setHangarFilter("all")}
              className={`btn-game min-h-[40px] px-4 rounded-xl text-xs font-display font-bold whitespace-nowrap ${
                hangarFilter === "all" ? "btn-game-primary" : "btn-game-neutral"
              }`}
            >
              Todos os Itens
            </button>
            <button
              type="button"
              onClick={() => setHangarFilter("natal")}
              className={`btn-game min-h-[40px] px-4 rounded-xl text-xs font-display font-bold flex items-center gap-1.5 whitespace-nowrap ${
                hangarFilter === "natal"
                  ? "bg-red-600 text-white shadow-[0_3px_0_0_#991b1b]"
                  : "btn-game-neutral"
              }`}
            >
              <Snowflake className="w-3.5 h-3.5" />
              Especial de Natal
            </button>
            <button
              type="button"
              onClick={() => setHangarFilter("space")}
              className={`btn-game min-h-[40px] px-4 rounded-xl text-xs font-display font-bold flex items-center gap-1.5 whitespace-nowrap ${
                hangarFilter === "space" ? "btn-game-gold" : "btn-game-neutral"
              }`}
            >
              <Rocket className="w-3.5 h-3.5" />
              Espaço Clássico
            </button>
          </div>

          {/* 3A. 14 Illustrated Game Avatars */}
          <section className="flex flex-col gap-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCircle2 className="w-5 h-5 text-brand" />
                <h2 className="font-display text-xl font-bold text-ink">
                  Personagens e Avatares ({visibleAvatars.length})
                </h2>
              </div>
              <p className="text-xs font-bold text-ink-muted">
                Desbloqueie subindo XP nos Passes — sem gastar suas moedas de prêmios!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {visibleAvatars.map((avatar) => {
                const isUnlocked = avatar.isDefault || unlockedSet.has(avatar.id);
                const isEquipped = activeAvatarId === avatar.id;
                const isHoliday = avatar.season === "christmas_2026";
                const imgKey = `av_${avatar.id}`;

                return (
                  <article
                    key={avatar.id}
                    className={`game-card rounded-3xl overflow-hidden flex flex-col justify-between ${
                      isEquipped
                        ? "border-brand ring-2 ring-brand/30"
                        : isHoliday
                        ? "border-red-300/80 dark:border-amber-400/40"
                        : ""
                    }`}
                  >
                    <div className="relative aspect-square bg-slate-950 overflow-hidden">
                      {!failedImages[imgKey] ? (
                        <img
                          src={avatar.image}
                          alt={avatar.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [imgKey]: true }))
                          }
                          className={`w-full h-full object-cover ${
                            isUnlocked ? "" : "grayscale opacity-65"
                          }`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-6xl bg-brand-soft">
                          {avatar.fallbackEmoji}
                        </div>
                      )}
                      {!isUnlocked && (
                        <div className="absolute inset-x-0 bottom-0 bg-slate-950/85 px-3 py-2 text-center">
                          <span className="text-[11px] font-bold text-amber-300 flex items-center justify-center gap-1">
                            <Lock className="w-3 h-3 shrink-0" />
                            {avatar.unlockHint}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex flex-col gap-3 flex-1 justify-between">
                      <div>
                        {isHoliday && (
                          <p className="text-[11px] font-bold text-danger dark:text-amber-300 flex items-center gap-1 mb-0.5">
                            <Snowflake className="w-3 h-3" />
                            Especial de Natal
                          </p>
                        )}
                        <h3 className="font-display text-lg font-bold text-ink">
                          {avatar.name}
                        </h3>
                        <p className="text-xs text-ink-muted font-medium mt-0.5 leading-snug">
                          {avatar.subtitle}
                        </p>
                      </div>

                      {isEquipped ? (
                        <div className="min-h-[44px] rounded-2xl bg-success-soft text-success border-2 border-success/30 font-display text-sm font-bold flex items-center justify-center gap-1.5">
                          <Check className="w-4 h-4" />
                          Equipado
                        </div>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => onEquipAvatar(avatar.id)}
                          className="btn-game btn-game-primary w-full min-h-[44px] rounded-2xl text-sm font-display font-bold"
                        >
                          Usar Personagem
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            jumpToPassSeason(isHoliday ? "christmas_2026" : "space")
                          }
                          className="btn-game btn-game-neutral w-full min-h-[44px] rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          {isHoliday ? (
                            <Snowflake className="w-3.5 h-3.5 text-red-500" />
                          ) : (
                            <Crown className="w-3.5 h-3.5 text-amber-500" />
                          )}
                          {isHoliday ? "Ver no Passe Natal" : "Ver no Passe"}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 3B. 9 Ship Trails, Sleigh & Laser Styles for Minigame */}
          <section className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-brand" />
              <h2 className="font-display text-xl font-bold text-ink">
                Pinturas, Trenó e Rastros da Nave ({visibleTrails.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleTrails.map((trail) => {
                const isUnlocked = trail.isDefault || unlockedSet.has(trail.id);
                const isEquipped = activeShipTrailId === trail.id;
                const isHoliday = trail.season === "christmas_2026";

                return (
                  <article
                    key={trail.id}
                    className={`game-card rounded-3xl p-4 flex flex-col justify-between gap-4 ${
                      isEquipped
                        ? "border-brand ring-2 ring-brand/30"
                        : isHoliday
                        ? "border-red-300/80 dark:border-amber-400/40"
                        : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 border-2 border-line"
                        style={{
                          background: `linear-gradient(135deg, ${trail.hullPrimary}, ${trail.thrusterColors[0]})`,
                        }}
                      >
                        {trail.icon}
                      </div>
                      <div className="min-w-0">
                        {trail.hullShape === "sleigh" ? (
                          <p className="text-[11px] font-bold text-danger dark:text-amber-300">
                            🛷 Nave Trenó Especial
                          </p>
                        ) : isHoliday ? (
                          <p className="text-[11px] font-bold text-danger dark:text-amber-300">
                            ❄️ Especial de Natal
                          </p>
                        ) : null}
                        <h3 className="font-display text-base font-bold text-ink">
                          {trail.name}
                        </h3>
                        <p className="text-xs text-ink-muted font-medium mt-0.5 leading-snug">
                          {trail.subtitle}
                        </p>
                        {!isUnlocked && (
                          <p className="text-[11px] font-bold text-gold mt-1">
                            {trail.unlockHint}
                          </p>
                        )}
                      </div>
                    </div>

                    {isEquipped ? (
                      <div className="min-h-[42px] rounded-2xl bg-success-soft text-success border-2 border-success/30 font-display text-sm font-bold flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" />
                        Equipado na Nave
                      </div>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onEquipShipTrail(trail.id)}
                        className="btn-game btn-game-primary w-full min-h-[42px] rounded-2xl text-sm font-display font-bold"
                      >
                        Equipar na Nave
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          jumpToPassSeason(isHoliday ? "christmas_2026" : "space")
                        }
                        className="btn-game btn-game-neutral w-full min-h-[42px] rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        {isHoliday ? "Ver no Passe Natal" : "Desbloquear no Passe"}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {/* 3C. 10 Colorful Space & Christmas Themes */}
          <section className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-brand" />
              <h2 className="font-display text-xl font-bold text-ink">
                Temas Visuais ({visibleThemes.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {visibleThemes.map((theme) => {
                const isUnlocked = theme.isDefault || unlockedSet.has(theme.cosmeticKey);
                const isEquipped = activeThemeId === theme.id;
                const isHoliday = theme.season === "christmas_2026";

                return (
                  <article
                    key={theme.id}
                    className={`game-card rounded-3xl p-4 flex flex-col justify-between gap-4 ${
                      isEquipped
                        ? "border-brand ring-2 ring-brand/30"
                        : isHoliday
                        ? "border-red-300/80 dark:border-amber-400/40"
                        : ""
                    }`}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="h-14 rounded-2xl overflow-hidden border-2 border-line grid grid-cols-3">
                        <div style={{ backgroundColor: theme.swatches[0] }} />
                        <div style={{ backgroundColor: theme.swatches[1] }} />
                        <div style={{ backgroundColor: theme.swatches[2] }} />
                      </div>
                      <div>
                        {isHoliday && (
                          <p className="text-[11px] font-bold text-danger dark:text-amber-300 flex items-center gap-1 mb-0.5">
                            <Snowflake className="w-3 h-3" />
                            Tema de Natal
                          </p>
                        )}
                        <h3 className="font-display text-base font-bold text-ink">
                          {theme.name}
                        </h3>
                        <p className="text-xs text-ink-muted font-medium mt-0.5">
                          {theme.subtitle}
                        </p>
                        {!isUnlocked && (
                          <p className="text-[11px] font-bold text-gold mt-1">
                            {theme.unlockHint}
                          </p>
                        )}
                      </div>
                    </div>

                    {isEquipped ? (
                      <div className="min-h-[42px] rounded-2xl bg-success-soft text-success border-2 border-success/30 font-display text-sm font-bold flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" />
                        Tema Ativo
                      </div>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onEquipTheme(theme.id)}
                        className="btn-game btn-game-primary w-full min-h-[42px] rounded-2xl text-sm font-display font-bold"
                      >
                        Aplicar Tema
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          jumpToPassSeason(isHoliday ? "christmas_2026" : "space")
                        }
                        className="btn-game btn-game-neutral w-full min-h-[42px] rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        {isHoliday ? "Ver no Passe Natal" : "Ver no Passe"}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {/* 3D. 12 Exclusive Profile Titles */}
          <section className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-brand" />
              <h2 className="font-display text-xl font-bold text-ink">
                Títulos Exclusivos de Perfil ({visibleTitles.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {visibleTitles.map((t) => {
                const isUnlocked = t.isDefault || unlockedSet.has(t.id);
                const isEquipped = activeTitleId === t.id;
                const isHoliday = t.season === "christmas_2026";

                return (
                  <div
                    key={t.id}
                    className={`game-card rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                      isEquipped
                        ? "border-brand ring-2 ring-brand/30"
                        : isHoliday
                        ? "border-red-300/70 dark:border-amber-400/35"
                        : ""
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-10 h-10 rounded-xl bg-surface-subtle border border-line text-xl flex items-center justify-center shrink-0">
                        {t.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold text-ink truncate">
                          {t.label}
                        </p>
                        <p className="text-[11px] font-bold text-ink-muted truncate">
                          {isUnlocked ? "Desbloqueado" : t.unlockHint}
                        </p>
                      </div>
                    </div>

                    {isEquipped ? (
                      <span className="text-xs font-bold text-success flex items-center gap-1">
                        <Check className="w-4 h-4" />
                        Exibindo no perfil
                      </span>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onEquipTitle(t.id)}
                        className="btn-game btn-game-primary w-full min-h-[38px] rounded-xl text-xs font-display font-bold"
                      >
                        Equipar Título
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-ink-muted flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        Bloqueado
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3E. 3-Stage Evolving Christmas Sleigh Lineup */}
          <section className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2">
              <Snowflake className="w-5 h-5 text-brand" />
              <h2 className="font-display text-xl font-bold text-ink">
                Evolução do Seu Trenó de Natal
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SPACESHIP_STAGES.map((ship) => {
                const isUnlocked = xpEconomy.totalXp >= ship.minPoints;
                const isCurrent = shipEvolution.current.id === ship.id;
                const imgKey = `ship_${ship.id}`;

                return (
                  <div
                    key={ship.id}
                    className={`game-card rounded-3xl overflow-hidden flex flex-col ${
                      isCurrent
                        ? "border-amber-400 ring-2 ring-amber-400/40"
                        : isUnlocked
                        ? ""
                        : "opacity-80"
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-slate-950 overflow-hidden">
                      {!failedImages[imgKey] ? (
                        <img
                          src={ship.image}
                          alt={ship.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [imgKey]: true }))
                          }
                          className={`w-full h-full object-cover ${
                            isUnlocked ? "" : "grayscale opacity-60"
                          }`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl bg-blue-950">
                          🚀
                        </div>
                      )}
                      {!isUnlocked && (
                        <div className="absolute inset-0 bg-slate-950/50 flex items-center justify-center">
                          <div className="px-3.5 py-2 rounded-2xl bg-slate-950/85 text-white text-xs font-bold flex items-center gap-1.5 tabular-nums">
                            <Lock className="w-3.5 h-3.5 text-amber-300" />
                            Desbloqueia em {ship.minPoints} XP
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex flex-col gap-1.5 flex-1 justify-between">
                      <div>
                        <p className="text-[11px] font-bold text-brand">
                          Estágio {ship.stage} · {ship.powerStat}
                        </p>
                        <h3 className="font-display text-lg font-bold text-ink">
                          {ship.name}
                        </h3>
                        <p className="text-xs text-ink-muted font-medium mt-0.5 leading-relaxed">
                          {ship.tagline}
                        </p>
                      </div>

                      <div className="pt-2 text-xs font-bold">
                        {isCurrent ? (
                          <span className="text-gold flex items-center gap-1">
                            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                            Voando agora!
                          </span>
                        ) : isUnlocked ? (
                          <span className="text-success flex items-center gap-1">
                            <Check className="w-4 h-4" />
                            Conquistada
                          </span>
                        ) : (
                          <span className="text-ink-muted tabular-nums">
                            Faltam {Math.max(0, ship.minPoints - xpEconomy.totalXp)} XP
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
