import React, { useMemo, useState } from "react";
import { Reward, KidProfile, SpaceThemeId } from "../types";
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
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  SPACE_AVATARS,
  SPACE_THEMES,
  SPACESHIP_STAGES,
  getSpaceshipEvolution,
  SpaceAvatarItem,
  SpaceThemeItem,
} from "../lib/spaceCatalog";

interface RewardStoreProps {
  rewards: Reward[];
  profile: KidProfile;
  onClaimReward: (rewardId: string, cost: number) => void;
  onSetDreamGoal: (rewardId: string) => void;
  onUnlockCosmetic: (item: {
    id: string;
    title: string;
    cost: number;
    icon: string;
    kind: "avatar" | "theme";
    themeId?: SpaceThemeId;
  }) => void;
  onEquipAvatar: (avatarId: string) => void;
  onEquipTheme: (themeId: SpaceThemeId) => void;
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
  onClaimReward,
  onSetDreamGoal,
  onUnlockCosmetic,
  onEquipAvatar,
  onEquipTheme,
}: RewardStoreProps) {
  const [section, setSection] = useState<"rewards" | "hangar">("rewards");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [successClaim, setSuccessClaim] = useState<{
    title: string;
    icon: string;
    cost: number;
    isCosmetic?: boolean;
  } | null>(null);

  const unlockedSet = new Set<string>([
    "avatar_cadet",
    "theme_lunar",
    ...(profile.unlockedCosmetics || []),
  ]);

  const activeAvatarId = profile.activeAvatarId || "avatar_cadet";
  const activeThemeId: SpaceThemeId = profile.activeThemeId || "lunar";

  const shipEvolution = useMemo(
    () => getSpaceshipEvolution(profile.totalPointsAllTime || 0),
    [profile.totalPointsAllTime]
  );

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

  const handleAvatarAction = (avatar: SpaceAvatarItem) => {
    const isUnlocked = avatar.isDefault || unlockedSet.has(avatar.id);
    if (isUnlocked) {
      onEquipAvatar(avatar.id);
      return;
    }
    if (profile.currentPoints >= avatar.cost) {
      onUnlockCosmetic({
        id: avatar.id,
        title: `Avatar: ${avatar.name}`,
        cost: avatar.cost,
        icon: avatar.fallbackEmoji,
        kind: "avatar",
      });
      setSuccessClaim({
        title: `Avatar ${avatar.name}`,
        icon: avatar.fallbackEmoji,
        cost: avatar.cost,
        isCosmetic: true,
      });
    }
  };

  const handleThemeAction = (theme: SpaceThemeItem) => {
    const cosmeticKey = `theme_${theme.id}`;
    const isUnlocked = theme.isDefault || unlockedSet.has(cosmeticKey);
    if (isUnlocked) {
      onEquipTheme(theme.id);
      return;
    }
    if (profile.currentPoints >= theme.cost) {
      onUnlockCosmetic({
        id: cosmeticKey,
        title: `Tema: ${theme.name}`,
        cost: theme.cost,
        icon: theme.isDark ? "🌌" : "🪐",
        kind: "theme",
        themeId: theme.id,
      });
      setSuccessClaim({
        title: `Tema ${theme.name}`,
        icon: theme.isDark ? "🌌" : "🪐",
        cost: theme.cost,
        isCosmetic: true,
      });
    }
  };

  return (
    <div className="flex flex-col gap-6" id="reward-store-container">
      {/* Victory Modal */}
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
                <p className="text-xs font-bold text-gold">
                  {successClaim.isCosmetic
                    ? "Desbloqueado no Hangar!"
                    : "Prêmio Resgatado!"}
                </p>
                <h3 className="font-display text-2xl font-bold text-ink mt-1">
                  {successClaim.title}
                </h3>
                <p className="text-sm text-ink-muted mt-1.5 font-medium">
                  {successClaim.isCosmetic
                    ? `Equipado automaticamente por ${successClaim.cost} estrelas!`
                    : `Enviado para os pais entregarem (${successClaim.cost} estrelas).`}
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

      {/* Vibrant Shop & Hangar Hero Header */}
      <section className="space-hero-bg space-stars-overlay rounded-3xl p-5 sm:p-7 text-white shadow-xl border-2 border-blue-900/30 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <p className="text-xs sm:text-sm font-bold text-amber-300">
            Troque suas estrelas por conquistas
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            Loja de Prêmios & Hangar
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1 font-medium">
            Resgate prêmios da família, marque sua Meta dos Sonhos ou equipe avatares incríveis.
          </p>
        </div>

        <div className="bg-slate-950/30 border border-white/20 rounded-2xl px-5 py-3.5 flex items-center gap-3 shrink-0 self-start md:self-auto">
          <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-[0_3px_0_0_#b45309]">
            <Star className="w-6 h-6 fill-current" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-blue-200">Seu Saldo</p>
            <p className="font-display text-2xl font-bold text-amber-300 leading-none tabular-nums">
              {profile.currentPoints} pts
            </p>
          </div>
        </div>
      </section>

      {/* 3D Section Switcher */}
      <div className="grid grid-cols-2 gap-3 max-w-md">
        <button
          type="button"
          onClick={() => setSection("rewards")}
          className={`btn-game min-h-[48px] px-4 rounded-2xl text-sm font-display font-bold flex items-center justify-center gap-2 whitespace-nowrap ${
            section === "rewards" ? "btn-game-primary" : "btn-game-neutral"
          }`}
        >
          <Gift className="w-5 h-5" />
          Prêmios ({rewards.length})
        </button>
        <button
          type="button"
          onClick={() => setSection("hangar")}
          className={`btn-game min-h-[48px] px-4 rounded-2xl text-sm font-display font-bold flex items-center justify-center gap-2 whitespace-nowrap ${
            section === "hangar" ? "btn-game-gold" : "btn-game-neutral"
          }`}
        >
          <Rocket className="w-5 h-5" />
          Hangar Espacial
        </button>
      </div>

      {/* SECTION 1: FAMILY REWARDS */}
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
                      title="Definir como Meta dos Sonhos na tela inicial"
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
                        {reward.cost} estrelas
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
                        <span>Faltam {missing} pts</span>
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
                        Resgatar por {reward.cost} pts!
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        Faltam {missing} estrelas
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* SECTION 2: SPACE HANGAR (EVOLVING SHIPS + CARTOON AVATARS + THEMES) */}
      {section === "hangar" && (
        <div className="flex flex-col gap-8">
          {/* 2A. Evolving Spaceship Lineup */}
          <section className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2">
              <Rocket className="w-5 h-5 text-brand" />
              <h2 className="font-display text-xl font-bold text-ink">
                Evolução da Sua Nave Espacial
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-ink-muted font-medium -mt-2">
              Sua nave evolui automaticamente de graça conforme você acumula pontos nas missões!
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SPACESHIP_STAGES.map((ship) => {
                const isUnlocked = (profile.totalPointsAllTime || 0) >= ship.minPoints;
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
                            Faltam {Math.max(0, ship.minPoints - (profile.totalPointsAllTime || 0))} XP
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2B. Cartoon Game Avatars */}
          <section className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2">
              <UserCircle2 className="w-5 h-5 text-brand" />
              <h2 className="font-display text-xl font-bold text-ink">
                Personagens e Avatares
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SPACE_AVATARS.map((avatar) => {
                const isUnlocked = avatar.isDefault || unlockedSet.has(avatar.id);
                const isEquipped = activeAvatarId === avatar.id;
                const canAfford = profile.currentPoints >= avatar.cost;
                const imgKey = `av_${avatar.id}`;

                return (
                  <article
                    key={avatar.id}
                    className={`game-card rounded-3xl overflow-hidden flex flex-col justify-between ${
                      isEquipped ? "border-brand ring-2 ring-brand/30" : ""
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
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-6xl bg-brand-soft">
                          {avatar.fallbackEmoji}
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex flex-col gap-3 flex-1 justify-between">
                      <div>
                        <h3 className="font-display text-lg font-bold text-ink">
                          {avatar.name}
                        </h3>
                        <p className="text-xs text-ink-muted font-medium mt-0.5 leading-snug">
                          {avatar.subtitle}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={!isUnlocked && !canAfford}
                        onClick={() => handleAvatarAction(avatar)}
                        className={`btn-game w-full min-h-[46px] rounded-2xl text-sm font-display font-bold flex items-center justify-center gap-1.5 ${
                          isEquipped
                            ? "bg-success-soft text-success border-2 border-success/30 cursor-default"
                            : isUnlocked
                            ? "btn-game-primary"
                            : canAfford
                            ? "btn-game-gold"
                            : "bg-surface-subtle text-ink-muted border-2 border-line cursor-not-allowed"
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="w-4 h-4" />
                            Equipado
                          </>
                        ) : isUnlocked ? (
                          "Usar Personagem"
                        ) : (
                          <>
                            <Star className="w-4 h-4 fill-current" />
                            Desbloquear ({avatar.cost})
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 2C. Space Themes */}
          <section className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-brand" />
              <h2 className="font-display text-xl font-bold text-ink">
                Cores da Nave e Temas Espaciais
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SPACE_THEMES.map((theme) => {
                const cosmeticKey = `theme_${theme.id}`;
                const isUnlocked = theme.isDefault || unlockedSet.has(cosmeticKey);
                const isEquipped = activeThemeId === theme.id;
                const canAfford = profile.currentPoints >= theme.cost;

                return (
                  <article
                    key={theme.id}
                    className={`game-card rounded-3xl p-4 flex flex-col justify-between gap-4 ${
                      isEquipped ? "border-brand ring-2 ring-brand/30" : ""
                    }`}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="h-16 rounded-2xl overflow-hidden border-2 border-line grid grid-cols-3">
                        <div style={{ backgroundColor: theme.swatches[0] }} />
                        <div style={{ backgroundColor: theme.swatches[1] }} />
                        <div style={{ backgroundColor: theme.swatches[2] }} />
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-bold text-ink">
                          {theme.name}
                        </h3>
                        <p className="text-xs text-ink-muted font-medium mt-0.5">
                          {theme.subtitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!isUnlocked && !canAfford}
                      onClick={() => handleThemeAction(theme)}
                      className={`btn-game w-full min-h-[46px] rounded-2xl text-sm font-display font-bold flex items-center justify-center gap-1.5 ${
                        isEquipped
                          ? "bg-success-soft text-success border-2 border-success/30 cursor-default"
                          : isUnlocked
                          ? "btn-game-primary"
                          : canAfford
                          ? "btn-game-gold"
                          : "bg-surface-subtle text-ink-muted border-2 border-line cursor-not-allowed"
                      }`}
                    >
                      {isEquipped ? (
                        <>
                          <Check className="w-4 h-4" />
                          Tema Ativo
                        </>
                      ) : isUnlocked ? (
                        "Aplicar Tema"
                      ) : (
                        <>
                          <Star className="w-4 h-4 fill-current" />
                          Desbloquear ({theme.cost})
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
