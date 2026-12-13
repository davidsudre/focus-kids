import {
  ApprovalRequest,
  KidProfile,
  LedgerEntry,
  Mission,
  Period,
  PointAdjustment,
  RedemptionLog,
  XpEvent,
} from "../types";
import {
  BATTLE_PASS_TIERS,
  CHRISTMAS_2026_PASS_TIERS,
  DEFAULT_BATTLE_PASS_PRICE,
  DEFAULT_DAILY_MINIGAME_XP_CAP,
  getCurrentMonthKey,
} from "./spaceCatalog";

export function getLocalDateString(dateObj: Date = new Date()): string {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalDateStringFromISO(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return "";
    return getLocalDateString(d);
  } catch {
    return "";
  }
}

export function formatShortDateBR(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

export function formatDurationCompact(seconds?: number): string {
  if (!seconds || seconds <= 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins} min`;
  return `${mins}m ${secs}s`;
}

export interface LedgerSummary {
  currentPoints: number;
  totalPointsAllTime: number;
  approvedMissionsCount: number;
  approvedMissionPoints: number;
  positiveAdjustmentsTotal: number;
  negativeAdjustmentsTotal: number;
  netAdjustmentsTotal: number;
  totalRedeemed: number;
  focusSessionsCount: number;
  totalFocusMinutes: number;
  bonusCount: number;
  hasLedgerData: boolean;
  entries: LedgerEntry[];
}

export function computeLedgerSummary(
  approvals: ApprovalRequest[],
  pointAdjustments: PointAdjustment[],
  redemptions: RedemptionLog[]
): LedgerSummary {
  let approvedMissionPoints = 0;
  let approvedMissionsCount = 0;
  let focusSessionsCount = 0;
  let totalFocusSeconds = 0;

  const entries: LedgerEntry[] = [];

  for (const a of approvals) {
    if (a.status === "approved") {
      const pts = Number(a.points) || 0;
      approvedMissionPoints += pts;
      approvedMissionsCount++;
      if (a.focusSecondsSpent && a.focusSecondsSpent >= 30) {
        focusSessionsCount++;
        totalFocusSeconds += a.focusSecondsSpent;
      }
      const focusNote = a.focusSecondsSpent
        ? `Foco: ${formatDurationCompact(a.focusSecondsSpent)}`
        : undefined;
      const subtitleParts = [
        a.parentFeedback ? `"${a.parentFeedback}"` : undefined,
        focusNote,
      ].filter(Boolean);

      entries.push({
        id: `app_${a.id}`,
        timestamp: a.resolvedAt || a.timestamp,
        date: a.date || getLocalDateStringFromISO(a.timestamp),
        kind: "mission",
        title: a.missionTitle,
        subtitle: subtitleParts.join(" · ") || undefined,
        amount: pts,
        icon: a.missionIcon || "✨",
        actor: a.resolvedBy || "Pais",
      });
    }
  }

  let positiveAdjustmentsTotal = 0;
  let negativeAdjustmentsTotal = 0;
  let bonusCount = 0;

  for (const adj of pointAdjustments) {
    const amount = Number(adj.amount) || 0;
    if (amount >= 0) {
      positiveAdjustmentsTotal += amount;
      bonusCount++;
    } else {
      negativeAdjustmentsTotal += Math.abs(amount);
    }
    entries.push({
      id: `adj_${adj.id}`,
      timestamp: adj.timestamp,
      date: adj.date || getLocalDateStringFromISO(adj.timestamp),
      kind: amount >= 0 ? "bonus" : "adjustment",
      title: adj.reason,
      subtitle: amount >= 0 ? "Bônus especial" : "Ajuste registrado",
      amount,
      icon: adj.icon || (amount >= 0 ? "🌟" : "⚖️"),
      actor: adj.createdByName || "Pais",
    });
  }

  let totalRedeemed = 0;
  for (const r of redemptions) {
    if (r.status !== "rejected") {
      const cost = Number(r.cost) || 0;
      totalRedeemed += cost;
      const kind: LedgerEntry["kind"] =
        r.category === "battle_pass"
          ? "battle_pass"
          : r.category === "cosmetic"
          ? "cosmetic"
          : "reward";
      const subtitle =
        r.category === "battle_pass"
          ? "Passe de Batalha Mensal"
          : r.category === "cosmetic"
          ? "Hangar Espacial"
          : r.status === "delivered"
          ? "Prêmio entregue"
          : "Aguardando entrega";

      entries.push({
        id: `red_${r.id}`,
        timestamp: r.timestamp,
        date: getLocalDateStringFromISO(r.timestamp),
        kind,
        title: r.rewardTitle,
        subtitle,
        amount: -cost,
        icon: r.rewardIcon || "🎁",
        actor: r.kidName || "Bernardo",
      });
    }
  }

  entries.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const netAdjustmentsTotal = positiveAdjustmentsTotal - negativeAdjustmentsTotal;
  const totalPointsAllTime = approvedMissionPoints + positiveAdjustmentsTotal;
  const currentPoints = Math.max(
    0,
    approvedMissionPoints + netAdjustmentsTotal - totalRedeemed
  );

  return {
    currentPoints,
    totalPointsAllTime,
    approvedMissionsCount,
    approvedMissionPoints,
    positiveAdjustmentsTotal,
    negativeAdjustmentsTotal,
    netAdjustmentsTotal,
    totalRedeemed,
    focusSessionsCount,
    totalFocusMinutes: Math.round(totalFocusSeconds / 60),
    bonusCount,
    hasLedgerData:
      approvals.length > 0 || pointAdjustments.length > 0 || redemptions.length > 0,
    entries,
  };
}

// --- Dual Economy: Career XP, Monthly Battle Pass XP & Daily Minigame Cap ---
export interface XpEconomySummary {
  currentMonthKey: string;
  totalXp: number; // Career XP (missions + positive bonuses + minigame + chests)
  monthlyXp: number; // Current calendar month XP (drives Monthly Space Pass)
  christmasXp: number; // Independent XP earned since Natal Galáctico launch
  christmasPassTier: number;
  christmasNextTierXp: number | null;
  christmasUnclaimedCount: number;
  spaceUnclaimedCount: number;
  minigameXpTotal: number;
  chestXpTotal: number;
  todayMinigameXp: number;
  dailyMinigameXpCap: number;
  remainingMinigameXpToday: number;
  battlePassPrice: number;
  hasPremiumPassThisMonth: boolean;
  currentPassTier: number;
  nextPassTierXp: number | null;
  unclaimedRewardsCount: number;
}

export function computeXpEconomy(
  approvals: ApprovalRequest[],
  pointAdjustments: PointAdjustment[],
  xpEvents: XpEvent[],
  profile: KidProfile
): XpEconomySummary {
  const todayStr = getLocalDateString();
  const currentMonthKey = getCurrentMonthKey();
  const xmasStartIso = profile.christmas2026StartAt || null;

  const isAfterXmasStart = (isoTimestamp?: string) => {
    if (!xmasStartIso || !isoTimestamp) return false;
    return isoTimestamp >= xmasStartIso;
  };

  let lifetimeTaskXp = 0;
  let monthlyTaskXp = 0;
  let christmasTaskXp = 0;

  for (const a of approvals) {
    if (a.status !== "approved") continue;
    const pts = Number(a.points) || 0;
    lifetimeTaskXp += pts;
    const dateStr = a.date || getLocalDateStringFromISO(a.timestamp);
    if (dateStr.startsWith(currentMonthKey)) {
      monthlyTaskXp += pts;
    }
    const effectiveTs = a.resolvedAt || a.timestamp;
    if (isAfterXmasStart(effectiveTs)) {
      christmasTaskXp += pts;
    }
  }

  for (const adj of pointAdjustments) {
    const amount = Number(adj.amount) || 0;
    if (amount <= 0) continue;
    lifetimeTaskXp += amount;
    const dateStr = adj.date || getLocalDateStringFromISO(adj.timestamp);
    if (dateStr.startsWith(currentMonthKey)) {
      monthlyTaskXp += amount;
    }
    if (isAfterXmasStart(adj.timestamp)) {
      christmasTaskXp += amount;
    }
  }

  let minigameXpTotal = 0;
  let chestXpTotal = 0;
  let monthlyEventXp = 0;
  let christmasEventXp = 0;
  let todayMinigameXp = 0;

  for (const ev of xpEvents) {
    const amt = Math.max(0, Number(ev.amount) || 0);
    if (ev.source === "minigame") {
      minigameXpTotal += amt;
      if (ev.date === todayStr) {
        todayMinigameXp += amt;
      }
    } else if (ev.source === "chest") {
      chestXpTotal += amt;
    }
    const evMonth = ev.monthKey || (ev.date ? ev.date.slice(0, 7) : "");
    if (evMonth === currentMonthKey) {
      monthlyEventXp += amt;
    }
    if (
      ev.seasonId === "christmas_2026" ||
      ev.arenaMode === "christmas" ||
      isAfterXmasStart(ev.timestamp)
    ) {
      christmasEventXp += amt;
    }
  }

  const totalXp = lifetimeTaskXp + minigameXpTotal + chestXpTotal;
  const monthlyXp = monthlyTaskXp + monthlyEventXp;
  const christmasXp = christmasTaskXp + christmasEventXp;

  const dailyMinigameXpCap =
    typeof profile.dailyMinigameXpCap === "number" && profile.dailyMinigameXpCap >= 10
      ? profile.dailyMinigameXpCap
      : DEFAULT_DAILY_MINIGAME_XP_CAP;
  const remainingMinigameXpToday = Math.max(0, dailyMinigameXpCap - todayMinigameXp);

  const battlePassPrice =
    typeof profile.battlePassPrice === "number" && profile.battlePassPrice >= 0
      ? profile.battlePassPrice
      : DEFAULT_BATTLE_PASS_PRICE;

  const hasPremiumPassThisMonth = Boolean(
    profile.premiumPassMonths?.includes(currentMonthKey)
  );

  // Monthly Space Pass progress
  let currentPassTier = 0;
  let nextPassTierXp: number | null = BATTLE_PASS_TIERS[0].requiredMonthlyXp;
  for (let i = 0; i < BATTLE_PASS_TIERS.length; i++) {
    if (monthlyXp >= BATTLE_PASS_TIERS[i].requiredMonthlyXp) {
      currentPassTier = BATTLE_PASS_TIERS[i].tier;
      nextPassTierXp = BATTLE_PASS_TIERS[i + 1]?.requiredMonthlyXp ?? null;
    }
  }

  // Independent Natal Galáctico Pass progress (Free Premium Gift!)
  let christmasPassTier = 0;
  let christmasNextTierXp: number | null =
    CHRISTMAS_2026_PASS_TIERS[0].requiredMonthlyXp;
  for (let i = 0; i < CHRISTMAS_2026_PASS_TIERS.length; i++) {
    if (christmasXp >= CHRISTMAS_2026_PASS_TIERS[i].requiredMonthlyXp) {
      christmasPassTier = CHRISTMAS_2026_PASS_TIERS[i].tier;
      christmasNextTierXp =
        CHRISTMAS_2026_PASS_TIERS[i + 1]?.requiredMonthlyXp ?? null;
    }
  }

  const claimedSet = new Set(profile.claimedPassRewards || []);
  let spaceUnclaimedCount = 0;
  for (const t of BATTLE_PASS_TIERS) {
    if (monthlyXp >= t.requiredMonthlyXp) {
      const freeKey = `${currentMonthKey}:${t.free.slotKey}`;
      if (!claimedSet.has(freeKey)) spaceUnclaimedCount++;
      if (hasPremiumPassThisMonth) {
        const premKey = `${currentMonthKey}:${t.premium.slotKey}`;
        if (!claimedSet.has(premKey)) spaceUnclaimedCount++;
      }
    }
  }

  let christmasUnclaimedCount = 0;
  for (const t of CHRISTMAS_2026_PASS_TIERS) {
    if (christmasXp >= t.requiredMonthlyXp) {
      const freeKey = `christmas_2026:${t.free.slotKey}`;
      const premKey = `christmas_2026:${t.premium.slotKey}`;
      if (!claimedSet.has(freeKey)) christmasUnclaimedCount++;
      if (!claimedSet.has(premKey)) christmasUnclaimedCount++;
    }
  }

  return {
    currentMonthKey,
    totalXp,
    monthlyXp,
    christmasXp,
    christmasPassTier,
    christmasNextTierXp,
    christmasUnclaimedCount,
    spaceUnclaimedCount,
    minigameXpTotal,
    chestXpTotal,
    todayMinigameXp,
    dailyMinigameXpCap,
    remainingMinigameXpToday,
    battlePassPrice,
    hasPremiumPassThisMonth,
    currentPassTier,
    nextPassTierXp,
    unclaimedRewardsCount: spaceUnclaimedCount + christmasUnclaimedCount,
  };
}

export interface DayActivitySummary {
  date: string;
  missionsCount: number;
  points: number;
  focusSeconds: number;
  items: {
    id: string;
    title: string;
    icon: string;
    points: number;
    type: "mission" | "bonus";
    focusSeconds?: number;
    feedback?: string;
  }[];
}

export type DailyActivitySummary = DayActivitySummary;

export interface StreakAndCalendarData {
  currentStreak: number;
  bestStreak: number;
  dailyMap: Record<string, DayActivitySummary>;
  activeDaysCount: number;
  consistency30Days: number;
}

export function computeStreakAndCalendar(
  approvals: ApprovalRequest[],
  pointAdjustments: PointAdjustment[]
): StreakAndCalendarData {
  const dailyMap: Record<string, DayActivitySummary> = {};

  const ensureDay = (dateStr: string): DayActivitySummary => {
    if (!dailyMap[dateStr]) {
      dailyMap[dateStr] = {
        date: dateStr,
        missionsCount: 0,
        points: 0,
        focusSeconds: 0,
        items: [],
      };
    }
    return dailyMap[dateStr];
  };

  for (const a of approvals) {
    if (a.status !== "approved") continue;
    const dateStr = a.date || getLocalDateStringFromISO(a.timestamp);
    if (!dateStr) continue;
    const day = ensureDay(dateStr);
    day.missionsCount += 1;
    day.points += Number(a.points) || 0;
    day.focusSeconds += Number(a.focusSecondsSpent) || 0;
    day.items.push({
      id: a.id,
      title: a.missionTitle,
      icon: a.missionIcon || "✨",
      points: Number(a.points) || 0,
      type: "mission",
      focusSeconds: a.focusSecondsSpent,
      feedback: a.parentFeedback,
    });
  }

  for (const adj of pointAdjustments) {
    const dateStr = adj.date || getLocalDateStringFromISO(adj.timestamp);
    if (!dateStr) continue;
    const day = ensureDay(dateStr);
    day.points += Number(adj.amount) || 0;
    day.items.push({
      id: adj.id,
      title: adj.reason,
      icon: adj.icon || "🌟",
      points: Number(adj.amount) || 0,
      type: "bonus",
    });
  }

  const activeMissionDates = Object.values(dailyMap)
    .filter((d) => d.missionsCount > 0)
    .map((d) => d.date)
    .sort();

  let bestStreak = 0;
  let running = 0;
  let prevDateObj: Date | null = null;

  for (const dateStr of activeMissionDates) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const currObj = new Date(y, m - 1, d);
    if (prevDateObj) {
      const diffDays = Math.round(
        (currObj.getTime() - prevDateObj.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays === 1) {
        running += 1;
      } else {
        running = 1;
      }
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prevDateObj = currObj;
  }

  const activeSet = new Set(activeMissionDates);
  const cursor = new Date();
  let currentStreak = 0;

  if (!activeSet.has(getLocalDateString(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (activeSet.has(getLocalDateString(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  let activeInLast30 = 0;
  const check = new Date();
  for (let i = 0; i < 30; i++) {
    if (activeSet.has(getLocalDateString(check))) {
      activeInLast30++;
    }
    check.setDate(check.getDate() - 1);
  }
  const consistency30Days = Math.round((activeInLast30 / 30) * 100);

  return {
    currentStreak,
    bestStreak,
    dailyMap,
    activeDaysCount: activeMissionDates.length,
    consistency30Days,
  };
}

export interface PeriodPerformanceSummary {
  counts: Record<Period, number>;
  bestPeriod: Period | null;
  focusOpportunityPeriod: Period | null;
  averageMissionsPerActiveDay: number;
  last7DaysPoints: number;
  last7DaysMissions: number;
}

export function computePeriodPerformance(
  approvals: ApprovalRequest[],
  missions: Mission[],
  activeDaysCount: number
): PeriodPerformanceSummary {
  const missionPeriodById = new Map<string, Period>();
  const missionPeriodByTitle = new Map<string, Period>();

  for (const m of missions) {
    missionPeriodById.set(m.id, m.period);
    missionPeriodByTitle.set(m.title.trim().toLowerCase(), m.period);
  }

  const counts: Record<Period, number> = {
    manha: 0,
    tarde: 0,
    noite: 0,
  };

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const cutoffStr = getLocalDateString(sevenDaysAgo);

  let approvedTotal = 0;
  let last7DaysPoints = 0;
  let last7DaysMissions = 0;

  for (const a of approvals) {
    if (a.status !== "approved") continue;
    approvedTotal++;
    const period =
      missionPeriodById.get(a.missionId) ||
      missionPeriodByTitle.get((a.missionTitle || "").trim().toLowerCase());
    if (period) {
      counts[period] += 1;
    }
    const dateStr = a.date || getLocalDateStringFromISO(a.timestamp);
    if (dateStr >= cutoffStr) {
      last7DaysPoints += Number(a.points) || 0;
      last7DaysMissions += 1;
    }
  }

  const periods: Period[] = ["manha", "tarde", "noite"];
  const hasAny = periods.some((p) => counts[p] > 0);

  let bestPeriod: Period | null = null;
  let focusOpportunityPeriod: Period | null = null;

  if (hasAny) {
    const sortedDesc = [...periods].sort((a, b) => counts[b] - counts[a]);
    bestPeriod = sortedDesc[0];
    focusOpportunityPeriod = sortedDesc[sortedDesc.length - 1];
  }

  return {
    counts,
    bestPeriod,
    focusOpportunityPeriod,
    averageMissionsPerActiveDay:
      activeDaysCount > 0 ? Number((approvedTotal / activeDaysCount).toFixed(1)) : 0,
    last7DaysPoints,
    last7DaysMissions,
  };
}

export function getPeriodLabelPT(period: Period | null): string {
  if (period === "manha") return "Manhã";
  if (period === "tarde") return "Tarde";
  if (period === "noite") return "Noite";
  return "Sem dados";
}
