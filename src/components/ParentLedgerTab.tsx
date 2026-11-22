import React, { useMemo, useState } from "react";
import { ActivityLog, PointAdjustment } from "../types";
import { PlusCircle, MinusCircle, ReceiptText, Trash2, Sparkles } from "lucide-react";
import { LedgerSummary, formatShortDateBR } from "../lib/analyticsEngine";
import { BONUS_PRESET_ICONS } from "../lib/spaceCatalog";

interface ParentLedgerTabProps {
  ledger: LedgerSummary;
  pointAdjustments: PointAdjustment[];
  activityLogs: ActivityLog[];
  onAddPointAdjustment: (payload: {
    amount: number;
    reason: string;
    icon: string;
  }) => void;
  onClearLogs?: () => void;
}

export default function ParentLedgerTab({
  ledger,
  activityLogs,
  onAddPointAdjustment,
  onClearLogs,
}: ParentLedgerTabProps) {
  const [kind, setKind] = useState<"bonus" | "deduction">("bonus");
  const [amountInput, setAmountInput] = useState<string>("25");
  const [reason, setReason] = useState<string>("");
  const [icon, setIcon] = useState<string>("🌟");
  const [ledgerFilter, setLedgerFilter] = useState<"all" | "mission" | "bonus" | "spend">("all");
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.abs(Math.round(Number(amountInput)));
    if (!numeric || numeric <= 0) {
      setFormError("Informe um valor maior que zero.");
      return;
    }
    if (!reason.trim()) {
      setFormError("Escreva o motivo para ficar registrado no extrato.");
      return;
    }
    setFormError(null);
    onAddPointAdjustment({
      amount: kind === "bonus" ? numeric : -numeric,
      reason: reason.trim(),
      icon,
    });
    setReason("");
    setAmountInput("25");
  };

  const filteredEntries = useMemo(() => {
    return ledger.entries
      .filter((entry) => {
        if (ledgerFilter === "all") return true;
        if (ledgerFilter === "mission") return entry.kind === "mission";
        if (ledgerFilter === "bonus")
          return entry.kind === "bonus" || entry.kind === "adjustment";
        if (ledgerFilter === "spend")
          return entry.kind === "reward" || entry.kind === "cosmetic";
        return true;
      })
      .slice(0, 80);
  }, [ledger.entries, ledgerFilter]);

  return (
    <div className="flex flex-col gap-6">
      {/* Launch Bonus / Adjustment Form */}
      <section className="bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
          <div>
            <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-gold" />
              Lançar Bônus Extra ou Ajuste no Extrato
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Registrado diretamente no livro-razão permanente — nunca conflita com o recálculo automático de pontos.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-surface-subtle rounded-xl max-w-sm">
            <button
              type="button"
              onClick={() => {
                setKind("bonus");
                setIcon("🌟");
              }}
              className={`min-h-[42px] px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                kind === "bonus"
                  ? "bg-surface text-success shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              Bônus Extra (+)
            </button>
            <button
              type="button"
              onClick={() => {
                setKind("deduction");
                setIcon("⚖️");
              }}
              className={`min-h-[42px] px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                kind === "deduction"
                  ? "bg-surface text-danger shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <MinusCircle className="w-4 h-4" />
              Ajuste / Desconto (-)
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-3 flex flex-col gap-1">
              <label className="text-xs font-semibold text-ink-muted">
                Quantidade de Pontos
              </label>
              <input
                type="number"
                min={1}
                max={2000}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm font-mono font-bold text-ink border border-line focus:border-brand focus:bg-surface outline-none tabular-nums"
                required
              />
            </div>

            <div className="md:col-span-9 flex flex-col gap-1">
              <label className="text-xs font-semibold text-ink-muted">
                Motivo do lançamento
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  kind === "bonus"
                    ? "Ex: Ajudou a organizar a sala sem precisar pedir"
                    : "Ex: Ajuste combinado por tempo extra de tela"
                }
                className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm text-ink border border-line focus:border-brand focus:bg-surface outline-none"
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-medium text-ink-muted mr-1">Ícone:</span>
              {BONUS_PRESET_ICONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setIcon(emoji)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg border transition-colors ${
                    icon === emoji
                      ? "bg-brand-soft border-brand"
                      : "bg-surface-subtle border-transparent hover:border-line"
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className={`min-h-[44px] px-5 rounded-xl text-xs font-semibold text-white transition-colors whitespace-nowrap ${
                kind === "bonus"
                  ? "bg-success hover:opacity-90"
                  : "bg-danger hover:opacity-90"
              }`}
            >
              {kind === "bonus"
                ? `Creditar +${Math.abs(Number(amountInput) || 0)} pts`
                : `Registrar Ajuste -${Math.abs(Number(amountInput) || 0)} pts`}
            </button>
          </div>

          {formError && (
            <p className="text-xs font-semibold text-danger">{formError}</p>
          )}
        </form>
      </section>

      {/* Unified Immutable Ledger Statement */}
      <section className="bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <ReceiptText className="w-5 h-5 text-brand" />
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Extrato Oficial de Pontos
              </h3>
              <p className="text-xs text-ink-muted tabular-nums">
                Saldo verificado:{" "}
                <strong className="font-mono text-ink">{ledger.currentPoints} pts</strong> ·
                Missões: <span className="font-mono">+{ledger.approvedMissionPoints}</span> ·
                Bônus/Ajustes:{" "}
                <span className="font-mono">
                  {ledger.netAdjustmentsTotal >= 0
                    ? `+${ledger.netAdjustmentsTotal}`
                    : ledger.netAdjustmentsTotal}
                </span>{" "}
                · Resgates: <span className="font-mono">-{ledger.totalRedeemed}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-surface-subtle rounded-xl self-start sm:self-auto">
            {(
              [
                { id: "all", label: "Tudo" },
                { id: "mission", label: "Missões" },
                { id: "bonus", label: "Bônus" },
                { id: "spend", label: "Resgates" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLedgerFilter(tab.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  ledgerFilter === tab.id
                    ? "bg-surface text-ink shadow-sm"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col divide-y divide-line max-h-[380px] overflow-y-auto pr-1">
          {filteredEntries.map((entry) => {
            const isPositive = entry.amount >= 0;
            return (
              <div
                key={entry.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-surface-subtle flex items-center justify-center text-lg shrink-0">
                    {entry.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">
                      {entry.title}
                    </p>
                    <p className="text-xs text-ink-muted mt-0.5 truncate">
                      {formatShortDateBR(entry.date)}
                      {entry.actor ? ` · ${entry.actor}` : ""}
                      {entry.subtitle ? ` · ${entry.subtitle}` : ""}
                    </p>
                  </div>
                </div>
                <span
                  className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                    isPositive ? "text-success" : "text-danger"
                  }`}
                >
                  {isPositive ? `+${entry.amount}` : entry.amount} pts
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Activity Audit Logs */}
      <section className="bg-surface border border-line rounded-2xl p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div>
            <h3 className="font-display text-base font-bold text-ink">
              Registro de Atividades Recentes
            </h3>
            <p className="text-xs text-ink-muted">
              Auditoria cronológica de ações na conta da família.
            </p>
          </div>
          {onClearLogs && activityLogs.length > 0 && (
            <button
              type="button"
              onClick={onClearLogs}
              className="min-h-[38px] px-3 rounded-xl bg-surface-subtle hover:bg-danger-soft hover:text-danger text-ink-muted text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpar Logs
            </button>
          )}
        </div>

        <div className="flex flex-col divide-y divide-line max-h-[260px] overflow-y-auto pr-1">
          {activityLogs.slice(0, 30).map((log) => (
            <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="font-medium text-ink leading-snug">{log.title}</p>
                <p className="text-ink-muted mt-0.5">
                  {log.userName} · {new Date(log.timestamp).toLocaleString("pt-BR")}
                </p>
              </div>
              {log.points ? (
                <span
                  className={`font-mono font-bold tabular-nums shrink-0 ${
                    log.points > 0 ? "text-success" : "text-danger"
                  }`}
                >
                  {log.points > 0 ? `+${log.points}` : log.points} pts
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
