import React, { useState } from "react";
import { ApprovalRequest, RedemptionLog } from "../types";
import {
  Check,
  X,
  Timer,
  Gift,
  MessageSquarePlus,
  CheckCheck,
  Clock,
} from "lucide-react";
import {
  QUICK_APPROVE_MESSAGES,
  QUICK_REJECT_MESSAGES,
} from "../lib/spaceCatalog";
import {
  formatDurationCompact,
  formatShortDateBR,
} from "../lib/analyticsEngine";

interface ParentApprovalsTabProps {
  approvals: ApprovalRequest[];
  redemptions: RedemptionLog[];
  onApprovePoints: (approvalId: string, feedback?: string) => void;
  onApproveAllPoints: (feedback?: string) => void;
  onRejectPoints: (approvalId: string, feedback?: string) => void;
  onUpdateRedemptionStatus: (
    redemptionId: string,
    status: "pending" | "delivered" | "rejected"
  ) => void;
}

export default function ParentApprovalsTab({
  approvals,
  redemptions,
  onApprovePoints,
  onApproveAllPoints,
  onRejectPoints,
  onUpdateRedemptionStatus,
}: ParentApprovalsTabProps) {
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [openFeedbackId, setOpenFeedbackId] = useState<string | null>(null);
  const [batchFeedback, setBatchFeedback] = useState("");
  const [showBatchFeedbackInput, setShowBatchFeedbackInput] = useState(false);

  const pendingApprovals = approvals.filter((a) => a.status === "pending");
  const totalPendingPoints = pendingApprovals.reduce(
    (sum, a) => sum + (a.points || 0),
    0
  );

  // Exclude auto-delivered cosmetics and monthly Battle Pass activations from physical delivery queue
  const familyRedemptions = redemptions.filter(
    (r) => r.category !== "cosmetic" && r.category !== "battle_pass"
  );
  const pendingRedemptions = familyRedemptions.filter((r) => r.status === "pending");
  const resolvedRedemptions = familyRedemptions
    .filter((r) => r.status !== "pending")
    .slice(0, 10);

  const setDraft = (id: string, value: string) => {
    setFeedbackDrafts((prev) => ({ ...prev, [id]: value }));
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Pending Mission Approvals */}
      <section className="bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">
              Aprovação de Missões Diárias
            </h3>
            <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
              {pendingApprovals.length === 0
                ? "Nenhuma missão pendente no momento"
                : `${pendingApprovals.length} pendente(s) · +${totalPendingPoints} pts aguardando confirmação`}
            </p>
          </div>

          {pendingApprovals.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBatchFeedbackInput((v) => !v)}
                className="min-h-[42px] px-3.5 rounded-xl bg-surface-subtle hover:bg-brand-soft hover:text-brand text-ink text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <MessageSquarePlus className="w-4 h-4" />
                Recado em lote
              </button>
              <button
                type="button"
                onClick={() => {
                  onApproveAllPoints(batchFeedback.trim() || undefined);
                  setBatchFeedback("");
                  setShowBatchFeedbackInput(false);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-success hover:opacity-90 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap tabular-nums"
              >
                <CheckCheck className="w-4 h-4" />
                Aprovar Todas (+{totalPendingPoints} pts)
              </button>
            </div>
          )}
        </div>

        {showBatchFeedbackInput && pendingApprovals.length > 0 && (
          <div className="bg-surface-subtle border border-line rounded-xl p-3.5 flex flex-col gap-2.5">
            <label className="text-xs font-semibold text-ink">
              Mensagem opcional enviada ao aprovar todas as missões:
            </label>
            <input
              type="text"
              value={batchFeedback}
              onChange={(e) => setBatchFeedback(e.target.value)}
              placeholder="Ex: Parabéns pelo dia incrível de foco, Bernardo!"
              className="w-full min-h-[42px] bg-surface px-3.5 rounded-xl text-sm text-ink border border-line focus:border-brand outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {QUICK_APPROVE_MESSAGES.map((msg) => (
                <button
                  key={msg}
                  type="button"
                  onClick={() => setBatchFeedback(msg)}
                  className="px-2.5 py-1.5 rounded-lg bg-surface border border-line text-[11px] font-medium text-ink-muted hover:text-ink hover:border-brand transition-colors"
                >
                  {msg}
                </button>
              ))}
            </div>
          </div>
        )}

        {pendingApprovals.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-semibold text-ink">Tudo em dia por aqui</p>
            <p className="text-xs text-ink-muted mt-1">
              Quando o Bernardo concluir novas missões, elas aparecerão aqui para sua aprovação e recado.
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-line">
            {pendingApprovals.map((req) => {
              const draft = feedbackDrafts[req.id] || "";
              const isFeedbackOpen = openFeedbackId === req.id;

              return (
                <div key={req.id} className="py-4 first:pt-1 last:pb-1 flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-11 h-11 rounded-xl bg-surface-subtle flex items-center justify-center text-xl shrink-0">
                        {req.missionIcon || "✨"}
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-ink leading-snug">
                          {req.missionTitle}
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted mt-0.5 tabular-nums">
                          <span className="font-mono font-bold text-gold">
                            +{req.points} pts
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatShortDateBR(req.date)}</span>
                          {req.focusSecondsSpent ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-brand font-semibold">
                                <Timer className="w-3.5 h-3.5" />
                                Focou {formatDurationCompact(req.focusSecondsSpent)}
                              </span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenFeedbackId(isFeedbackOpen ? null : req.id)
                        }
                        className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                          isFeedbackOpen || draft.trim()
                            ? "bg-brand-soft text-brand"
                            : "bg-surface-subtle text-ink-muted hover:text-ink"
                        }`}
                        title="Adicionar recado de incentivo ou orientação"
                      >
                        <MessageSquarePlus className="w-4 h-4" />
                        {draft.trim() ? "Recado pronto" : "Recado"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onApprovePoints(req.id, draft.trim() || undefined);
                          setDraft(req.id, "");
                          if (isFeedbackOpen) setOpenFeedbackId(null);
                        }}
                        className="min-h-[42px] px-4 rounded-xl bg-success hover:opacity-90 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Check className="w-4 h-4" />
                        Aprovar
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onRejectPoints(req.id, draft.trim() || undefined);
                          setDraft(req.id, "");
                          if (isFeedbackOpen) setOpenFeedbackId(null);
                        }}
                        className="min-h-[42px] px-3.5 rounded-xl bg-danger-soft hover:bg-danger hover:text-white text-danger text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <X className="w-4 h-4" />
                        Revisar
                      </button>
                    </div>
                  </div>

                  {isFeedbackOpen && (
                    <div className="bg-surface-subtle border border-line rounded-xl p-3.5 flex flex-col gap-2.5 sm:ml-14">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(req.id, e.target.value)}
                        placeholder="Escreva um recado curto para o Bernardo ver no painel dele..."
                        className="w-full min-h-[42px] bg-surface px-3.5 rounded-xl text-sm text-ink border border-line focus:border-brand outline-none"
                      />
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[11px] font-semibold text-ink-muted">
                          Sugestões rápidas de incentivo:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {QUICK_APPROVE_MESSAGES.map((msg) => (
                            <button
                              key={msg}
                              type="button"
                              onClick={() => setDraft(req.id, msg)}
                              className="px-2.5 py-1.5 rounded-lg bg-surface border border-line text-[11px] font-medium text-ink hover:border-success transition-colors"
                            >
                              {msg}
                            </button>
                          ))}
                        </div>
                        <span className="text-[11px] font-semibold text-ink-muted mt-1">
                          Sugestões gentis para revisão:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {QUICK_REJECT_MESSAGES.map((msg) => (
                            <button
                              key={msg}
                              type="button"
                              onClick={() => setDraft(req.id, msg)}
                              className="px-2.5 py-1.5 rounded-lg bg-surface border border-line text-[11px] font-medium text-ink hover:border-danger transition-colors"
                            >
                              {msg}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Family Rewards Redemption Delivery Queue */}
      <section className="bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div className="flex items-center gap-2.5">
            <Gift className="w-5 h-5 text-gold" />
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Resgates de Prêmios da Família
              </h3>
              <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                {pendingRedemptions.length} aguardando entrega (Passe de Batalha e itens do Hangar são liberados automaticamente)
              </p>
            </div>
          </div>
        </div>

        {pendingRedemptions.length === 0 ? (
          <p className="text-sm text-ink-muted py-4 text-center">
            Nenhum prêmio físico/familiar pendente de entrega.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-line">
            {pendingRedemptions.map((r) => (
              <div
                key={r.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-xl bg-gold-soft flex items-center justify-center text-xl shrink-0">
                    {r.rewardIcon || "🎁"}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-ink truncate">
                      {r.rewardTitle}
                    </h4>
                    <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                      <span className="font-mono font-semibold text-gold">
                        -{r.cost} pts
                      </span>{" "}
                      · {new Date(r.timestamp).toLocaleDateString("pt-BR")} · Aguardando entrega
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateRedemptionStatus(r.id, "delivered")}
                    className="min-h-[42px] px-4 rounded-xl bg-success hover:opacity-90 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Check className="w-4 h-4" />
                    Marcar Entregue
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateRedemptionStatus(r.id, "rejected")}
                    className="min-h-[42px] px-3.5 rounded-xl bg-danger-soft hover:bg-danger hover:text-white text-danger text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <X className="w-4 h-4" />
                    Recusar e Estornar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {resolvedRedemptions.length > 0 && (
          <div className="pt-3 border-t border-line flex flex-col gap-2">
            <h4 className="text-xs font-semibold text-ink-muted flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Resgates recentes já resolvidos
            </h4>
            <div className="flex flex-col divide-y divide-line">
              {resolvedRedemptions.map((r) => (
                <div
                  key={r.id}
                  className="py-2 flex items-center justify-between text-xs gap-2"
                >
                  <span className="text-ink font-medium truncate">
                    {r.rewardIcon} {r.rewardTitle}
                  </span>
                  <span
                    className={`font-semibold shrink-0 tabular-nums ${
                      r.status === "delivered" ? "text-success" : "text-danger"
                    }`}
                  >
                    {r.status === "delivered" ? "Entregue" : "Estornado"} · {r.cost} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
