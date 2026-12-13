import React, { useState } from "react";
import { BattlePassSeasonId, KidProfile } from "../types";
import {
  Crown,
  Zap,
  Lock,
  Check,
  Sparkles,
  Star,
  Gift,
  Snowflake,
  Rocket,
} from "lucide-react";
import {
  BATTLE_PASS_SEASONS,
  BattlePassRewardSlot,
  getSeasonDisplayNamePT,
  MysteryChestResult,
  SPACE_THEMES,
} from "../lib/spaceCatalog";
import { XpEconomySummary } from "../lib/analyticsEngine";
import MysteryChestModal from "./MysteryChestModal";

interface BattlePassViewProps {
  profile: KidProfile;
  xpEconomy: XpEconomySummary;
  activePassId: BattlePassSeasonId;
  onSelectPassSeason: (seasonId: BattlePassSeasonId) => void;
  onPurchaseBattlePass: () => void;
  onClaimPassReward: (
    seasonId: BattlePassSeasonId,
    tierNumber: number,
    track: "free" | "premium",
    slot: BattlePassRewardSlot
  ) => Promise<MysteryChestResult | null>;
}

export default function BattlePassView({
  profile,
  xpEconomy,
  activePassId,
  onSelectPassSeason,
  onPurchaseBattlePass,
  onClaimPassReward,
}: BattlePassViewProps) {
  const [chestModal, setChestModal] = useState<{
    title: string;
    result: MysteryChestResult;
  } | null>(null);
  const [busySlot, setBusySlot] = useState<string | null>(null);

  const isChristmas = activePassId === "christmas_2026";
  const seasonMeta = BATTLE_PASS_SEASONS[activePassId];
  const tiers = seasonMeta.tiers;
  const seasonXp = isChristmas ? xpEconomy.christmasXp : xpEconomy.monthlyXp;
  const currentTier = isChristmas
    ? xpEconomy.christmasPassTier
    : xpEconomy.currentPassTier;
  const seasonUnclaimedCount = isChristmas
    ? xpEconomy.christmasUnclaimedCount
    : xpEconomy.spaceUnclaimedCount;
  const claimPrefix = isChristmas ? "christmas_2026" : xpEconomy.currentMonthKey;

  const monthSeasonName = getSeasonDisplayNamePT(xpEconomy.currentMonthKey);
  const claimedSet = new Set(profile.claimedPassRewards || []);
  const maxXp = tiers[tiers.length - 1].requiredMonthlyXp;
  const overallPct = Math.min(100, Math.round((seasonXp / maxXp) * 100));
  const canAffordPass = profile.currentPoints >= xpEconomy.battlePassPrice;

  const handleClaim = async (
    tierNumber: number,
    track: "free" | "premium",
    slot: BattlePassRewardSlot
  ) => {
    setBusySlot(slot.slotKey);
    try {
      const chestResult = await onClaimPassReward(
        activePassId,
        tierNumber,
        track,
        slot
      );
      if (chestResult) {
        setChestModal({ title: slot.title, result: chestResult });
      }
    } finally {
      setBusySlot(null);
    }
  };

  const renderRewardCard = (
    tierNumber: number,
    requiredXp: number,
    track: "free" | "premium",
    slot: BattlePassRewardSlot
  ) => {
    const claimKey = `${claimPrefix}:${slot.slotKey}`;
    const isClaimed = claimedSet.has(claimKey);
    const hasXp = seasonXp >= requiredXp;
    const hasTrackAccess =
      track === "free" ||
      seasonMeta.isFreePremiumGift ||
      xpEconomy.hasPremiumPassThisMonth;
    const canClaim = hasXp && hasTrackAccess && !isClaimed;
    const isBusy = busySlot === slot.slotKey;

    const themePreview =
      slot.kind === "theme"
        ? SPACE_THEMES.find((t) => t.cosmeticKey === slot.itemId)
        : undefined;

    const premiumCardBorder = isChristmas
      ? canClaim
        ? "border-red-500 dark:border-amber-400 bg-gold-soft/65 shadow-sm"
        : "border-red-300/70 dark:border-amber-500/35 bg-surface"
      : canClaim
      ? "border-amber-400 bg-gold-soft/65 shadow-sm"
      : "border-amber-300/60 dark:border-amber-500/35 bg-surface";

    const freeCardBorder = canClaim
      ? "border-brand bg-brand-soft/50 shadow-sm"
      : "border-line bg-surface";

    return (
      <div
        className={`rounded-2xl p-3.5 border-2 flex flex-col justify-between gap-3 transition-all ${
          track === "premium" ? premiumCardBorder : freeCardBorder
        }`}
      >
        <div className="flex items-start gap-3">
          {slot.previewImage ? (
            <img
              src={slot.previewImage}
              alt={slot.title}
              referrerPolicy="no-referrer"
              className={`w-14 h-14 rounded-2xl object-cover border-2 shrink-0 ${
                track === "premium"
                  ? isChristmas
                    ? "border-red-500 dark:border-amber-400"
                    : "border-amber-400"
                  : "border-brand/40"
              }`}
            />
          ) : themePreview ? (
            <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-line grid grid-cols-3 shrink-0">
              <div style={{ backgroundColor: themePreview.swatches[0] }} />
              <div style={{ backgroundColor: themePreview.swatches[1] }} />
              <div style={{ backgroundColor: themePreview.swatches[2] }} />
            </div>
          ) : (
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 border-2 ${
                track === "premium"
                  ? "bg-gold-soft border-amber-300 dark:border-amber-500/40"
                  : "bg-brand-soft border-brand/25"
              }`}
            >
              {slot.icon}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p
              className={`text-[11px] font-bold flex items-center gap-1 ${
                track === "premium"
                  ? isChristmas
                    ? "text-danger dark:text-amber-300"
                    : "text-gold"
                  : "text-brand"
              }`}
            >
              {track === "premium" ? (
                isChristmas ? (
                  <>
                    <Gift className="w-3.5 h-3.5" />
                    Trilha Natal (Grátis!)
                  </>
                ) : (
                  <>
                    <Crown className="w-3.5 h-3.5" />
                    Trilha Premium
                  </>
                )
              ) : (
                "Trilha Grátis"
              )}
            </p>
            <h4 className="font-display text-sm sm:text-base font-bold text-ink leading-snug mt-0.5">
              {slot.title}
            </h4>
            <p className="text-xs text-ink-muted font-medium leading-snug mt-0.5">
              {slot.subtitle}
            </p>
          </div>
        </div>

        <div>
          {isClaimed ? (
            <div className="min-h-[40px] px-3 rounded-xl bg-success-soft text-success text-xs font-bold flex items-center justify-center gap-1.5">
              <Check className="w-4 h-4" />
              Resgatado no Hangar
            </div>
          ) : canClaim ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleClaim(tierNumber, track, slot)}
              className={`btn-game w-full min-h-[44px] rounded-xl font-display text-sm font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                track === "premium" ? "btn-game-gold" : "btn-game-success"
              }`}
            >
              {slot.kind === "chest" ? (
                <Gift className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {isBusy
                ? "Resgatando..."
                : slot.kind === "chest"
                ? isChristmas
                  ? "Abrir Presente!"
                  : "Abrir Baú!"
                : "Resgatar Grátis!"}
            </button>
          ) : !hasTrackAccess ? (
            <div className="min-h-[40px] px-3 rounded-xl bg-surface-subtle text-ink-muted text-xs font-bold flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-500" />
              {hasXp ? "Ative o Passe Premium" : `Requer Passe + ${requiredXp} XP`}
            </div>
          ) : (
            <div className="min-h-[40px] px-3 rounded-xl bg-surface-subtle text-ink-muted text-xs font-bold flex items-center justify-center gap-1.5 tabular-nums">
              <Lock className="w-3.5 h-3.5" />
              Faltam {Math.max(0, requiredXp - seasonXp)} XP nesta temporada
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-5" id="battle-pass-view">
      <MysteryChestModal
        chestTitle={chestModal?.title || "Presente Misterioso"}
        result={chestModal?.result || null}
        onClose={() => setChestModal(null)}
      />

      {/* Selectable Season Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onSelectPassSeason("christmas_2026")}
          className={`btn-game min-h-[54px] px-4 py-3 rounded-2xl font-display text-sm sm:text-base font-bold flex items-center justify-between gap-2 text-left ${
            isChristmas
              ? "bg-red-600 hover:bg-red-500 text-white shadow-[0_4px_0_0_#991b1b] active:translate-y-[3px] active:shadow-[0_1px_0_0_#991b1b]"
              : "btn-game-neutral"
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Snowflake className="w-5 h-5 shrink-0" />
            <span className="truncate">Especial: Natal Galáctico</span>
          </span>
          <span className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono opacity-90 tabular-nums">
              {xpEconomy.christmasPassTier}/10
            </span>
            {xpEconomy.christmasUnclaimedCount > 0 && (
              <span className="min-w-[22px] h-5 px-1.5 rounded-md bg-amber-400 text-slate-950 text-[11px] font-mono font-bold flex items-center justify-center tabular-nums">
                {xpEconomy.christmasUnclaimedCount}
              </span>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectPassSeason("space")}
          className={`btn-game min-h-[54px] px-4 py-3 rounded-2xl font-display text-sm sm:text-base font-bold flex items-center justify-between gap-2 text-left ${
            !isChristmas ? "btn-game-primary" : "btn-game-neutral"
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Rocket className="w-5 h-5 shrink-0" />
            <span className="truncate">Passe Espacial do Mês</span>
          </span>
          <span className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono opacity-90 tabular-nums">
              {xpEconomy.currentPassTier}/10
            </span>
            {xpEconomy.spaceUnclaimedCount > 0 && (
              <span className="min-w-[22px] h-5 px-1.5 rounded-md bg-amber-400 text-slate-950 text-[11px] font-mono font-bold flex items-center justify-center tabular-nums">
                {xpEconomy.spaceUnclaimedCount}
              </span>
            )}
          </span>
        </button>
      </div>

      {/* Season Banner & Status Box */}
      <section className="game-card rounded-3xl overflow-hidden">
        <div
          className={`${
            isChristmas
              ? "christmas-hero-bg christmas-snow-overlay"
              : "space-hero-bg space-stars-overlay"
          } p-5 sm:p-7 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6`}
        >
          <div className="flex flex-col gap-3 flex-1">
            <div className="flex items-center gap-2 text-amber-300 text-xs sm:text-sm font-bold">
              {isChristmas ? (
                <Snowflake className="w-4 h-4" />
              ) : (
                <Crown className="w-4 h-4" />
              )}
              <span>
                {isChristmas ? "Temporada Especial de Natal" : monthSeasonName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Patamar {currentTier}/10</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              {seasonMeta.title}
            </h2>

            <p className="text-xs sm:text-sm text-blue-50/95 font-medium max-w-2xl leading-relaxed">
              {isChristmas ? (
                <>
                  Nova jornada do zero! Ganhe <strong className="text-amber-300">XP</strong> em novas missões aprovadas, bônus dos pais e no <strong className="text-emerald-300">Modo Natal do Minigame</strong> para liberar 6 heróis natalinos, 2 temas de Natal e o Trenó Espacial do Noel!
                </>
              ) : (
                <>
                  Ganhe <strong className="text-amber-300">XP</strong> cumprindo suas missões e jogando o Minigame da Nave para destravar avatares, temas, rastros e baús sem gastar moedas em cada item!
                </>
              )}
            </p>

            {/* Season XP Progress Bar */}
            <div className="bg-slate-950/35 border border-white/15 rounded-2xl p-3.5 max-w-xl">
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="text-blue-100 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                  {isChristmas ? "XP do Natal Galáctico" : "XP desta temporada"}
                </span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {seasonXp} / {maxXp} XP
                </span>
              </div>
              <div className="h-3.5 rounded-full bg-slate-950/60 overflow-hidden p-0.5">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isChristmas
                      ? "bg-gradient-to-r from-emerald-400 via-amber-300 to-red-400"
                      : "bg-gradient-to-r from-sky-400 via-amber-300 to-emerald-400"
                  }`}
                  style={{ width: `${overallPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right Box: Free Christmas Gift OR Monthly Premium Purchase */}
          <div className="lg:w-80 bg-slate-950/40 backdrop-blur-md border-2 border-amber-300/60 rounded-3xl p-5 flex flex-col gap-3.5 shrink-0">
            {isChristmas ? (
              <>
                <div className="flex items-center gap-2.5">
                  <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-[0_3px_0_0_#b45309] shrink-0">
                    <Gift className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-emerald-300">
                      Presente de Natal Liberado!
                    </p>
                    <h3 className="font-display text-lg font-bold text-white">
                      Trilha Premium Grátis
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-blue-50 font-medium leading-relaxed">
                  Neste especial de Natal você não gasta nenhuma moeda! As duas colunas de prêmios (20 recompensas no total) abrem automaticamente conforme você acumula XP!
                </p>
                <div className="min-h-[42px] px-3 rounded-2xl bg-emerald-500/25 border border-emerald-300/50 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5">
                  <Check className="w-4 h-4" />
                  0 moedas · Ativo para {profile.name}
                </div>
              </>
            ) : xpEconomy.hasPremiumPassThisMonth ? (
              <>
                <div className="flex items-center gap-2.5 text-amber-300">
                  <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-[0_3px_0_0_#b45309] shrink-0">
                    <Crown className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-emerald-300">
                      Ativado neste mês!
                    </p>
                    <h3 className="font-display text-lg font-bold text-white">
                      Passe Premium Ativo
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-blue-100 font-medium leading-relaxed">
                  Todos os 10 patamares da Trilha Premium estão liberados conforme você sobe seu XP nesta temporada!
                </p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2.5">
                  <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-[0_3px_0_0_#b45309] shrink-0">
                    <Crown className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-amber-300">
                      Acesso Especial do Mês
                    </p>
                    <h3 className="font-display text-lg font-bold text-white">
                      Passe Premium
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-blue-100 font-medium leading-relaxed">
                  Desbloqueie avatares épicos, temas noturnos, rastro arco-íris e todos os 10 prêmios dourados desta temporada por um valor único!
                </p>
                <button
                  type="button"
                  disabled={!canAffordPass}
                  onClick={onPurchaseBattlePass}
                  className={`btn-game w-full min-h-[48px] rounded-2xl font-display text-sm font-bold flex items-center justify-center gap-2 ${
                    canAffordPass
                      ? "btn-game-gold"
                      : "bg-white/15 text-blue-200 border border-white/20 cursor-not-allowed"
                  }`}
                >
                  <Star className="w-4 h-4 fill-current" />
                  {canAffordPass
                    ? `Ativar por ${xpEconomy.battlePassPrice} moedas`
                    : `Precisa de ${xpEconomy.battlePassPrice} moedas`}
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 10-Tier Dual-Track Ladder */}
      <section className="flex flex-col gap-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold text-ink">
              {isChristmas
                ? "Trilha de Natal Galáctico (10 Patamares)"
                : "Trilha de Recompensas (10 Patamares)"}
            </h3>
            <p className="text-xs font-bold text-ink-muted">
              {isChristmas
                ? "As duas colunas são 100% grátis por XP! Jogue o Modo Natal na nave ou conclua missões para subir de patamar."
                : "A Trilha Grátis é 100% liberada com XP. Ative o Passe Premium para coletar também a coluna dourada!"}
            </p>
          </div>
          {seasonUnclaimedCount > 0 && (
            <span className="text-xs font-bold text-success tabular-nums">
              {seasonUnclaimedCount} recompensa(s) pronta(s) para resgatar!
            </span>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {tiers.map((tier) => {
            const reached = seasonXp >= tier.requiredMonthlyXp;
            return (
              <div
                key={tier.tier}
                className={`game-card rounded-3xl p-4 sm:p-5 flex flex-col gap-3.5 ${
                  reached
                    ? isChristmas
                      ? "border-emerald-500/60"
                      : "border-brand/50"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-9 h-9 rounded-xl font-display font-bold text-base flex items-center justify-center tabular-nums ${
                        reached
                          ? isChristmas
                            ? "bg-red-600 text-white shadow-[0_3px_0_0_#991b1b]"
                            : "bg-brand text-white shadow-[0_3px_0_0_var(--theme-brand-deep)]"
                          : "bg-surface-subtle text-ink-muted border-2 border-line"
                      }`}
                    >
                      {tier.tier}
                    </span>
                    <div>
                      <p className="font-display text-base font-bold text-ink leading-none">
                        Patamar {tier.tier}
                      </p>
                      <p className="text-xs font-mono font-bold text-ink-muted mt-0.5 tabular-nums">
                        Meta: {tier.requiredMonthlyXp} XP
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-bold tabular-nums ${
                      reached ? "text-success" : "text-ink-muted"
                    }`}
                  >
                    {reached
                      ? "Patamar alcançado"
                      : `${Math.min(seasonXp, tier.requiredMonthlyXp)}/${tier.requiredMonthlyXp} XP`}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {renderRewardCard(
                    tier.tier,
                    tier.requiredMonthlyXp,
                    "free",
                    tier.free
                  )}
                  {renderRewardCard(
                    tier.tier,
                    tier.requiredMonthlyXp,
                    "premium",
                    tier.premium
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
