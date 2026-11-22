import React, { useMemo, useState } from "react";
import { KidProfile } from "../types";
import { Award, ReceiptText, Star, CheckCircle2, Lock, Rocket } from "lucide-react";
import {
  LedgerSummary,
  PeriodPerformanceSummary,
  StreakAndCalendarData,
  XpEconomySummary,
  formatShortDateBR,
} from "../lib/analyticsEngine";
import {
  computeAchievements,
  getExplorerRankProgress,
  getSpaceshipEvolution,
  SPACESHIP_STAGES,
  AchievementBadge,
} from "../lib/spaceCatalog";
import ConsistencyCalendar from "./ConsistencyCalendar";

interface ProgressReportProps {
  profile: KidProfile;
  ledger: LedgerSummary;
  calendarData: StreakAndCalendarData;
  periodPerf: PeriodPerformanceSummary;
  xpEconomy: XpEconomySummary;
}

type LedgerFilter = "all" | "mission" | "bonus" | "spend";

const TIER_STYLES: Record<
  AchievementBadge["tier"],
  { frame: string; label: string; badgeBg: string }
> = {
  bronze: {
    frame: "border-orange-300 dark:border-orange-500/40 bg-orange-50/70 dark:bg-orange-950/25",
    label: "Bronze",
    badgeBg: "bg-gradient-to-br from-amber-600 to-orange-500 text-white shadow-[0_3px_0_0_#9a3412]",
  },
  silver: {
    frame: "border-sky-300 dark:border-sky-400/40 bg-sky-50/70 dark:bg-sky-950/25",
    label: "Prata",
    badgeBg: "bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-[0_3px_0_0_#1e40af]",
  },
  gold: {
    frame: "border-amber-400 dark:border-amber-400/50 bg-amber-50/80 dark:bg-amber-950/25",
    label: "Ouro",
    badgeBg: "bg-gradient-to-br from-yellow-300 to-amber-500 text-slate-950 shadow-[0_3px_0_0_#b45309]",
  },
  legendary: {
    frame: "border-indigo-400 dark:border-indigo-400/50 bg-indigo-50/80 dark:bg-indigo-950/30",
    label: "Lendária",
    badgeBg: "bg-gradient-to-br from-amber-300 via-sky-400 to-blue-600 text-white shadow-[0_3px_0_0_#1e3a8a]",
  },
};

export default function ProgressReport({
  profile,
  ledger,
  calendarData,
  periodPerf,
  xpEconomy,
}: ProgressReportProps) {
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>("all");
  const [shipImgError, setShipImgError] = useState(false);

  const careerXp = Math.max(xpEconomy.totalXp, profile.totalPointsAllTime || 0);
  const bonusArcadeXp = xpEconomy.minigameXpTotal + xpEconomy.chestXpTotal;

  const rankInfo = useMemo(
    () => getExplorerRankProgress(careerXp),
    [careerXp]
  );

  const shipEvolution = useMemo(
    () => getSpaceshipEvolution(careerXp),
    [careerXp]
  );

  const achievements = useMemo(
    () =>
      computeAchievements({
        approvedMissionsCount: ledger.approvedMissionsCount,
        totalPointsAllTime: careerXp,
        currentPoints: profile.currentPoints,
        bestStreak: calendarData.bestStreak,
        focusSessionsCount: ledger.focusSessionsCount,
        bonusCount: ledger.bonusCount,
      }),
    [ledger, careerXp, profile.currentPoints, calendarData.bestStreak]
  );

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const filteredEntries = useMemo(() => {
    return ledger.entries
      .filter((entry) => {
        if (ledgerFilter === "all") return true;
        if (ledgerFilter === "mission") return entry.kind === "mission";
        if (ledgerFilter === "bonus")
          return entry.kind === "bonus" || entry.kind === "adjustment";
        if (ledgerFilter === "spend")
          return (
            entry.kind === "reward" ||
            entry.kind === "cosmetic" ||
            entry.kind === "battle_pass"
          );
        return true;
      })
      .slice(0, 60);
  }, [ledger.entries, ledgerFilter]);

  return (
    <div className="flex flex-col gap-6" id="progress-report-container">
      {/* 1. SPACESHIP EVOLUTION & CAREER HERO */}
      <section className="space-hero-bg space-stars-overlay rounded-3xl p-5 sm:p-7 text-white shadow-xl border-2 border-blue-900/30 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-400 text-slate-950 text-4xl flex items-center justify-center shadow-[0_4px_0_0_#b45309] shrink-0">
              {rankInfo.current.insignia}
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-amber-300">
                Patente Espacial · Nível {rankInfo.current.level}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {rankInfo.current.title}
              </h1>
              <p className="text-xs sm:text-sm text-blue-100 font-bold mt-0.5 tabular-nums">
                {careerXp} XP de carreira · {ledger.approvedMissionsCount} missões
                {bonusArcadeXp > 0 ? ` · +${bonusArcadeXp} XP na nave & baús` : ""}
              </p>
            </div>
          </div>

          <div className="bg-slate-950/30 border border-white/15 rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-blue-100">
                {rankInfo.next
                  ? `Próxima Patente: Nível ${rankInfo.next.level} — ${rankInfo.next.title}`
                  : "Nível Máximo Alcançado!"}
              </span>
              <span className="font-mono text-amber-300 tabular-nums">
                {rankInfo.next ? `Faltam ${rankInfo.pointsToNext} XP` : "100%"}
              </span>
            </div>
            <div className="h-4 rounded-full bg-slate-950/60 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-300"
                style={{ width: `${rankInfo.progressPercent}%` }}
              />
            </div>
          </div>

          {/* 3-Stage Ship Evolution Progress Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            {SPACESHIP_STAGES.map((stage) => {
              const unlocked = careerXp >= stage.minPoints;
              const isCurrent = shipEvolution.current.id === stage.id;
              return (
                <div
                  key={stage.id}
                  className={`rounded-2xl p-2.5 border text-center ${
                    isCurrent
                      ? "bg-amber-400/20 border-amber-300 text-white"
                      : unlocked
                      ? "bg-white/10 border-white/20 text-blue-100"
                      : "bg-slate-950/35 border-white/10 text-blue-200/60"
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wide text-amber-300">
                    Estágio {stage.stage}
                  </p>
                  <p className="font-display text-xs sm:text-sm font-bold leading-tight mt-0.5">
                    {stage.name}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Spaceship Illustration */}
        <div className="lg:col-span-5">
          <div className="relative rounded-3xl overflow-hidden border-2 border-amber-300/80 shadow-2xl bg-slate-950 aspect-[4/3]">
            {!shipImgError ? (
              <img
                src={shipEvolution.current.image}
                alt={shipEvolution.current.name}
                referrerPolicy="no-referrer"
                onError={() => setShipImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-blue-950 text-amber-300 gap-2">
                <Rocket className="w-12 h-12" />
                <span className="font-display font-bold">{shipEvolution.current.name}</span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/50 to-transparent p-4">
              <p className="text-[11px] font-bold text-amber-300">
                {shipEvolution.current.powerStat}
              </p>
              <p className="font-display text-lg font-bold text-white">
                {shipEvolution.current.name}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SHINY MEDALS & TROPHIES SHOWCASE */}
      <section className="game-card rounded-3xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-[0_3px_0_0_#b45309]">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Sala de Medalhas Brilhantes
              </h2>
              <p className="text-xs font-bold text-ink-muted tabular-nums">
                {unlockedCount} de {achievements.length} medalhas conquistadas
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {achievements.map((badge) => {
            const tierStyle = TIER_STYLES[badge.tier];
            return (
              <div
                key={badge.id}
                className={`rounded-2xl p-4 border-2 flex flex-col justify-between gap-3 transition-transform ${
                  badge.unlocked
                    ? tierStyle.frame
                    : "bg-surface-subtle/60 border-line opacity-75"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${
                      badge.unlocked
                        ? tierStyle.badgeBg
                        : "bg-surface border-2 border-line grayscale"
                    }`}
                  >
                    {badge.icon}
                  </div>
                  {badge.unlocked ? (
                    <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-ink-muted shrink-0" />
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-bold text-ink-muted">
                    Medalha {tierStyle.label}
                  </p>
                  <h3 className="font-display text-base font-bold text-ink leading-snug">
                    {badge.title}
                  </h3>
                  <p className="text-xs text-ink-muted font-medium mt-0.5 leading-snug">
                    {badge.description}
                  </p>
                </div>

                <p className="text-xs font-mono font-bold text-brand tabular-nums">
                  {badge.progressLabel}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. MONTHLY CONSISTENCY CALENDAR */}
      <ConsistencyCalendar calendarData={calendarData} periodPerf={periodPerf} />

      {/* 4. OFFICIAL POINTS LEDGER STATEMENT */}
      <section className="game-card rounded-3xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-brand-soft text-brand flex items-center justify-center">
              <ReceiptText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Extrato Oficial de Moedas
              </h2>
              <p className="text-xs font-bold text-ink-muted tabular-nums">
                Saldo atual: {ledger.currentPoints} moedas · Acumulado: {ledger.totalPointsAllTime} moedas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: "all", label: "Tudo" },
                { id: "mission", label: "Missões" },
                { id: "bonus", label: "Bônus" },
                { id: "spend", label: "Resgates" },
              ] as { id: LedgerFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLedgerFilter(tab.id)}
                className={`btn-game min-h-[38px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap ${
                  ledgerFilter === tab.id ? "btn-game-primary" : "btn-game-neutral"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="py-10 text-center text-sm font-bold text-ink-muted">
            Nenhum lançamento encontrado neste filtro.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {filteredEntries.map((entry) => {
              const isPositive = entry.amount >= 0;
              return (
                <div
                  key={entry.id}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-2xl bg-surface-subtle border border-line text-xl flex items-center justify-center shrink-0">
                      {entry.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">
                        {entry.title}
                      </p>
                      <p className="text-xs font-medium text-ink-muted truncate">
                        {formatShortDateBR(entry.date)}
                        {entry.actor ? ` · ${entry.actor}` : ""}
                        {entry.subtitle ? ` · ${entry.subtitle}` : ""}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`font-mono text-sm font-bold whitespace-nowrap tabular-nums flex items-center gap-1 ${
                      isPositive ? "text-success" : "text-danger"
                    }`}
                  >
                    {isPositive ? "+" : ""}
                    {entry.amount}
                    <Star className="w-3.5 h-3.5 fill-current" />
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
