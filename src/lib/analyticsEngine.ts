import {
  ApprovalRequest,
  LedgerEntry,
  Mission,
  Period,
  PointAdjustment,
  RedemptionLog,
} from "../types";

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
    const amt = Number(adj.amount) || 0;
    if (amt >= 0) {
      positiveAdjustmentsTotal += amt;
      bonusCount++;
    } else {
      negativeAdjustmentsTotal += Math.abs(amt);
    }
    entries.push({
      id: `adj_${adj.id}`,
      timestamp: adj.timestamp,
      date: adj.date || getLocalDateStringFromISO(adj.timestamp),
      kind: amt >= 0 ? "bonus" : "adjustment",
      title: adj.reason,
      subtitle: amt >= 0 ? "Bônus especial dos pais" : "Ajuste registrado pelos pais",
      amount: amt,
      icon: adj.icon || (amt >= 0 ? "🌟" : "⚖️"),
      actor: adj.createdByName,
    });
  }

  let totalRedeemed = 0;
  for (const r of redemptions) {
    if (r.status !== "rejected") {
      const cost = Number(r.cost) || 0;
      totalRedeemed += cost;
      const isCosmetic = r.category === "cosmetic";
      entries.push({
        id: `red_${r.id}`,
        timestamp: r.timestamp,
        date: getLocalDateStringFromISO(r.timestamp),
        kind: isCosmetic ? "cosmetic" : "reward",
        title: r.rewardTitle,
        subtitle: isCosmetic
          ? "Desbloqueado no Hangar Espacial"
          : r.status === "delivered"
          ? "Prêmio entregue"
          : "Aguardando entrega dos pais",
        amount: -cost,
        icon: r.rewardIcon || (isCosmetic ? "🚀" : "🎁"),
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
    hasLedgerData: approvals.length > 0 || pointAdjustments.length > 0,
    entries,
  };
}

export interface DailyActivitySummary {
  date: string; // YYYY-MM-DD
  points: number;
  missionsCount: number;
  items: {
    id: string;
    title: string;
    icon: string;
    points: number;
    type: "mission" | "bonus";
    feedback?: string;
    focusSeconds?: number;
  }[];
}

export interface StreakAndCalendarData {
  currentStreak: number;
  bestStreak: number;
  dailyMap: Record<string, DailyActivitySummary>;
  activeDaysCount: number;
  consistency30Days: number; // percentage 0..100
}

export function computeStreakAndCalendar(
  approvals: ApprovalRequest[],
  pointAdjustments: PointAdjustment[]
): StreakAndCalendarData {
  const dailyMap: Record<string, DailyActivitySummary> = {};

  const ensureDay = (dateStr: string) => {
    if (!dailyMap[dateStr]) {
      dailyMap[dateStr] = {
        date: dateStr,
        points: 0,
        missionsCount: 0,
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
    day.points += Number(a.points) || 0;
    day.missionsCount += 1;
    day.items.push({
      id: a.id,
      title: a.missionTitle,
      icon: a.missionIcon || "✨",
      points: Number(a.points) || 0,
      type: "mission",
      feedback: a.parentFeedback,
      focusSeconds: a.focusSecondsSpent,
    });
  }

  for (const adj of pointAdjustments) {
    if (adj.amount <= 0) continue;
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

  // Calculate best streak across all active mission dates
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

  // Calculate current streak counting backward from today (or yesterday if today not yet approved)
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

  // Consistency over last 30 days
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
