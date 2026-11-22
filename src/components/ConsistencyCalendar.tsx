import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Calendar as CalendarIcon,
  TrendingUp,
  Clock,
} from "lucide-react";
import {
  DailyActivitySummary,
  PeriodPerformanceSummary,
  StreakAndCalendarData,
  formatDurationCompact,
  formatShortDateBR,
  getLocalDateString,
  getPeriodLabelPT,
} from "../lib/analyticsEngine";

interface ConsistencyCalendarProps {
  calendarData: StreakAndCalendarData;
  periodPerf: PeriodPerformanceSummary;
  compact?: boolean;
}

const MONTH_NAMES = [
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

const WEEKDAY_HEADERS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default function ConsistencyCalendar({
  calendarData,
  periodPerf,
  compact = false,
}: ConsistencyCalendarProps) {
  const today = new Date();
  const todayStr = getLocalDateString(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const monthGrid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: { dateStr: string | null; dayNum: number | null; summary?: DailyActivitySummary }[] = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push({ dateStr: null, dayNum: null });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(viewMonth + 1).padStart(2, "0");
      const dStr = String(d).padStart(2, "0");
      const dateStr = `${viewYear}-${mStr}-${dStr}`;
      cells.push({
        dateStr,
        dayNum: d,
        summary: calendarData.dailyMap[dateStr],
      });
    }
    return cells;
  }, [viewYear, viewMonth, calendarData.dailyMap]);

  const monthTotals = useMemo(() => {
    let points = 0;
    let missions = 0;
    let activeDays = 0;
    for (const c of monthGrid) {
      if (c.summary) {
        points += c.summary.points;
        missions += c.summary.missionsCount;
        if (c.summary.missionsCount > 0) activeDays++;
      }
    }
    return { points, missions, activeDays };
  }, [monthGrid]);

  const selectedDaySummary = selectedDate ? calendarData.dailyMap[selectedDate] : undefined;

  return (
    <div className="flex flex-col gap-5">
      {/* 4-Column Performance Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-surface border border-line rounded-2xl p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-ink-muted flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-gold" />
            Ofensiva Atual
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="font-mono text-2xl font-bold text-ink tabular-nums">
              {calendarData.currentStreak}d
            </span>
            <span className="text-xs text-ink-muted tabular-nums">
              Recorde {calendarData.bestStreak}d
            </span>
          </div>
        </div>

        <div className="bg-surface border border-line rounded-2xl p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-ink-muted flex items-center gap-1.5">
            <CalendarIcon className="w-3.5 h-3.5 text-brand" />
            Consistência (30d)
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="font-mono text-2xl font-bold text-ink tabular-nums">
              {calendarData.consistency30Days}%
            </span>
            <span className="text-xs text-ink-muted tabular-nums">
              {periodPerf.averageMissionsPerActiveDay}/dia ativo
            </span>
          </div>
        </div>

        <div className="bg-surface border border-line rounded-2xl p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-ink-muted flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-success" />
            Turno Mais Forte
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-xl font-bold text-ink">
              {getPeriodLabelPT(periodPerf.bestPeriod)}
            </span>
            {periodPerf.bestPeriod && (
              <span className="text-xs text-ink-muted font-mono tabular-nums">
                {periodPerf.counts[periodPerf.bestPeriod]}x
              </span>
            )}
          </div>
        </div>

        <div className="bg-surface border border-line rounded-2xl p-4 flex flex-col gap-1">
          <span className="text-xs font-medium text-ink-muted flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-ink-muted" />
            Últimos 7 Dias
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="font-mono text-2xl font-bold text-brand tabular-nums">
              +{periodPerf.last7DaysPoints}
            </span>
            <span className="text-xs text-ink-muted tabular-nums">
              {periodPerf.last7DaysMissions} missões
            </span>
          </div>
        </div>
      </div>

      {/* Calendar + Selected Day Inspector */}
      <div className={`grid grid-cols-1 ${compact ? "lg:grid-cols-5" : "lg:grid-cols-12"} gap-4`}>
        {/* Monthly Heatmap */}
        <div
          className={`${
            compact ? "lg:col-span-3" : "lg:col-span-7"
          } bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-ink">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </h3>
              <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                {monthTotals.activeDays} dias ativos · {monthTotals.missions} missões ·{" "}
                <span className="font-mono font-semibold text-ink">+{monthTotals.points} pts</span>
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={goToPrevMonth}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-surface-subtle hover:opacity-85 text-ink flex items-center justify-center transition-colors"
                aria-label="Mês anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goToNextMonth}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-surface-subtle hover:opacity-85 text-ink flex items-center justify-center transition-colors"
                aria-label="Próximo mês"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_HEADERS.map((wd) => (
              <div key={wd} className="text-[11px] font-semibold text-ink-muted py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1.5">
            {monthGrid.map((cell, idx) => {
              if (!cell.dateStr || !cell.dayNum) {
                return <div key={`empty_${idx}`} className="aspect-square" />;
              }

              const count = cell.summary?.missionsCount || 0;
              const isSelected = selectedDate === cell.dateStr;
              const isToday = todayStr === cell.dateStr;

              let intensityClass = "bg-surface-subtle/70 text-ink-muted hover:bg-surface-subtle";
              if (count >= 8) {
                intensityClass = "bg-brand text-brand-ink font-bold";
              } else if (count >= 4) {
                intensityClass = "bg-brand/75 text-white font-semibold";
              } else if (count >= 1) {
                intensityClass = "bg-brand-soft text-brand font-semibold";
              }

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr!)}
                  className={`aspect-square min-h-[40px] rounded-xl flex flex-col items-center justify-center transition-transform active:scale-95 relative ${intensityClass} ${
                    isSelected
                      ? "ring-2 ring-ink ring-offset-2 ring-offset-surface"
                      : isToday
                      ? "ring-1 ring-brand"
                      : ""
                  }`}
                  title={`${formatShortDateBR(cell.dateStr)}: ${count} missões (${cell.summary?.points || 0} pts)`}
                >
                  <span className="text-xs font-mono tabular-nums leading-none">
                    {cell.dayNum}
                  </span>
                  {count > 0 && (
                    <span className="text-[9px] font-mono tabular-nums opacity-85 mt-0.5 leading-none">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Clean unboxed legend */}
          <div className="flex items-center justify-between text-[11px] text-ink-muted pt-2 border-t border-line">
            <span>Toque em um dia para ver os detalhes</span>
            <div className="flex items-center gap-1.5">
              <span>Menos</span>
              <span className="w-3 h-3 rounded bg-surface-subtle inline-block" />
              <span className="w-3 h-3 rounded bg-brand-soft inline-block" />
              <span className="w-3 h-3 rounded bg-brand/75 inline-block" />
              <span className="w-3 h-3 rounded bg-brand inline-block" />
              <span>Mais</span>
            </div>
          </div>
        </div>

        {/* Selected Day Details Panel */}
        <div
          className={`${
            compact ? "lg:col-span-2" : "lg:col-span-5"
          } bg-surface border border-line rounded-2xl p-5 flex flex-col gap-3`}
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div>
              <p className="text-xs font-medium text-ink-muted">Detalhes do Dia</p>
              <h4 className="text-base font-bold text-ink tabular-nums">
                {formatShortDateBR(selectedDate)}
              </h4>
            </div>
            {selectedDaySummary && (
              <div className="text-right">
                <span className="font-mono text-base font-bold text-success tabular-nums block">
                  +{selectedDaySummary.points} pts
                </span>
                <span className="text-xs text-ink-muted tabular-nums">
                  {selectedDaySummary.missionsCount} missões
                </span>
              </div>
            )}
          </div>

          {selectedDaySummary && selectedDaySummary.items.length > 0 ? (
            <div className="flex flex-col divide-y divide-line max-h-[300px] overflow-y-auto pr-1">
              {selectedDaySummary.items.map((item) => (
                <div key={item.id} className="py-2.5 flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="text-lg leading-none mt-0.5 shrink-0">{item.icon}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink leading-snug truncate">
                        {item.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted mt-0.5">
                        <span>{item.type === "bonus" ? "Bônus especial" : "Missão aprovada"}</span>
                        {item.focusSeconds ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Foco {formatDurationCompact(item.focusSeconds)}</span>
                          </>
                        ) : null}
                      </div>
                      {item.feedback && (
                        <p className="text-xs text-brand mt-1 italic">“{item.feedback}”</p>
                      )}
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-success tabular-nums shrink-0 mt-0.5">
                    +{item.points}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4">
              <p className="text-sm font-semibold text-ink">Sem missões aprovadas nesta data</p>
              <p className="text-xs text-ink-muted mt-1">
                Selecione um dia destacado no calendário para revisar a jornada completa.
              </p>
            </div>
          )}

          {/* Turno Breakdown Footer */}
          {periodPerf.focusOpportunityPeriod && (
            <div className="pt-3 mt-auto border-t border-line text-xs text-ink-muted flex items-center justify-between gap-2">
              <span>Turno com mais espaço para crescer:</span>
              <span className="font-semibold text-ink">
                {getPeriodLabelPT(periodPerf.focusOpportunityPeriod)}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
