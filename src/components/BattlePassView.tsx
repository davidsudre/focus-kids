import React, { useState } from "react";
import { KidProfile } from "../types";
import {
  Crown,
  Zap,
  Lock,
  Check,
  Sparkles,
  Star,
  Gift,
} from "lucide-react";
import {
  BATTLE_PASS_TIERS,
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
  onPurchaseBattlePass: () => void;
  onClaimPassReward: (
    tierNumber: number,
    track: "free" | "premium",
    slot: BattlePassRewardSlot
  ) => Promise<MysteryChestResult | null>;
}

export default function BattlePassView({
  profile,
  xpEconomy,
  onPurchaseBattlePass,
  onClaimPassReward,
}: BattlePassViewProps) {
  const [chestModal, setChestModal] = useState<{
    title: string;
    result: MysteryChestResult;
  } | null>(null);
  const [busySlot, setBusySlot] = useState<string | null>(null);

  const seasonName = getSeasonDisplayNamePT(xpEconomy.currentMonthKey);
  const claimedSet = new Set(profile.claimedPassRewards || []);
  const maxXp = BATTLE_PASS_TIERS[BATTLE_PASS_TIERS.length - 1].requiredMonthlyXp;
  const overallPct = Math.min(100, Math.round((xpEconomy.monthlyXp / maxXp) * 100));
  const canAffordPass = profile.currentPoints >= xpEconomy.battlePassPrice;

  const handleClaim = async (
    tierNumber: number,
    track: "free" | "premium",
    slot: BattlePassRewardSlot
  ) => {
    setBusySlot(slot.slotKey);
    try {
      const chestResult = await onClaimPassReward(tierNumber, track, slot);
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
    const claimKey = `${xpEconomy.currentMonthKey}:${slot.slotKey}`;
    const isClaimed = claimedSet.has(claimKey);
    const hasXp = xpEconomy.monthlyXp >= requiredXp;
    const hasTrackAccess = track === "free" || xpEconomy.hasPremiumPassThisMonth;
    const canClaim = hasXp && hasTrackAccess && !isClaimed;
    const isBusy = busySlot === slot.slotKey;

    const themePreview =
      slot.kind === "theme"
        ? SPACE_THEMES.find((t) => t.cosmeticKey === slot.itemId)
        : undefined;

    return (
      <div
        className={`rounded-2xl p-3.5 border-2 flex flex-col justify-between gap-3 transition-all ${
          track === "premium"
            ? canClaim
              ? "border-amber-400 bg-gold-soft/65 shadow-sm"
              : "border-amber-300/60 dark:border-amber-500/35 bg-surface"
            : canClaim
            ? "border-brand bg-brand-soft/50 shadow-sm"
            : "border-line bg-surface"
        }`}
      >
        <div className="flex items-start gap-3">
          {slot.previewImage ? (
            <img
              src={slot.previewImage}
              alt={slot.title}
              referrerPolicy="no-referrer"
              className={`w-14 h-14 rounded-2xl object-cover border-2 shrink-0 ${
                track === "premium" ? "border-amber-400" : "border-brand/40"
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
                track === "premium" ? "text-gold" : "text-brand"
              }`}
            >
              {track === "premium" ? (
                <>
                  <Crown className="w-3.5 h-3.5" />
                  Trilha Premium
                </>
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
              {isBusy ? "Resgatando..." : slot.kind === "chest" ? "Abrir Baú!" : "Resgatar Grátis!"}
            </button>
          ) : !hasTrackAccess ? (
            <div className="min-h-[40px] px-3 rounded-xl bg-surface-subtle text-ink-muted text-xs font-bold flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-500" />
              {hasXp ? "Ative o Passe Premium" : `Requer Passe + ${requiredXp} XP`}
            </div>
          ) : (
            <div className="min-h-[40px] px-3 rounded-xl bg-surface-subtle text-ink-muted text-xs font-bold flex items-center justify-center gap-1.5 tabular-nums">
              <Lock className="w-3.5 h-3.5" />
              Faltam {Math.max(0, requiredXp - xpEconomy.monthlyXp)} XP no mês
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6" id="battle-pass-view">
      <MysteryChestModal
        chestTitle={chestModal?.title || "Baú Misterioso"}
        result={chestModal?.result || null}
        onClose={() => setChestModal(null)}
      />

      {/* Season Banner & Premium Activation Card */}
      <section className="game-card rounded-3xl overflow-hidden">
        <div className="space-hero-bg space-stars-overlay p-5 sm:p-7 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col gap-3 flex-1">
            <div className="flex items-center gap-2 text-amber-300 text-xs sm:text-sm font-bold">
              <Crown className="w-4 h-4" />
              <span>{seasonName}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Patamar {xpEconomy.currentPassTier}/10</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              Passe Espacial do Mês
            </h2>

            <p className="text-xs sm:text-sm text-blue-100 font-medium max-w-2xl leading-relaxed">
              Ganhe <strong className="text-amber-300">XP</strong> cumprindo suas missões e jogando o Minigame da Nave para destravar avatares, temas, rastros e baús sem gastar moedas em cada item!
            </p>

            {/* Monthly XP Bar */}
            <div className="bg-slate-950/35 border border-white/15 rounded-2xl p-3.5 max-w-xl">
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="text-blue-100 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                  XP desta temporada
                </span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {xpEconomy.monthlyXp} / {maxXp} XP
                </span>
              </div>
              <div className="h-3.5 rounded-full bg-slate-950/60 overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 via-amber-300 to-emerald-400 transition-all duration-300"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Premium Pass Activation Box */}
          <div className="lg:w-80 bg-slate-950/40 backdrop-blur-md border-2 border-amber-300/60 rounded-3xl p-5 flex flex-col gap-3.5 shrink-0">
            {xpEconomy.hasPremiumPassThisMonth ? (
              <>
                <div className="flex items-center gap-2.5 text-amber-300">
                  <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-[0_3px_0_0_#b45309] shrink-0">
                    <Crown className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-emerald-300">Ativado neste mês!</p>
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
                    <p className="text-xs font-bold text-amber-300">Acesso Especial do Mês</p>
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
              Trilha de Recompensas (10 Patamares)
            </h3>
            <p className="text-xs font-bold text-ink-muted">
              A Trilha Grátis é 100% liberada com XP. Ative o Passe Premium para coletar também a coluna dourada!
            </p>
          </div>
          {xpEconomy.unclaimedRewardsCount > 0 && (
            <span className="text-xs font-bold text-success tabular-nums">
              {xpEconomy.unclaimedRewardsCount} recompensa(s) pronta(s) para resgatar!
            </span>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {BATTLE_PASS_TIERS.map((tier) => {
            const reached = xpEconomy.monthlyXp >= tier.requiredMonthlyXp;
            return (
              <div
                key={tier.tier}
                className={`game-card rounded-3xl p-4 sm:p-5 flex flex-col gap-3.5 ${
                  reached ? "border-brand/50" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-9 h-9 rounded-xl font-display font-bold text-base flex items-center justify-center tabular-nums ${
                        reached
                          ? "bg-brand text-white shadow-[0_3px_0_0_var(--theme-brand-deep)]"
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
                        Meta: {tier.requiredMonthlyXp} XP no mês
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
                      : `${Math.min(xpEconomy.monthlyXp, tier.requiredMonthlyXp)}/${tier.requiredMonthlyXp} XP`}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {renderRewardCard(tier.tier, tier.requiredMonthlyXp, "free", tier.free)}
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
