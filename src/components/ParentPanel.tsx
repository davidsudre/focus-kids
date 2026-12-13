import React, { useState, useEffect } from "react";
import {
  Mission,
  Reward,
  KidProfile,
  Period,
  ManagedUser,
  UserSession,
  ActivityLog,
  RedemptionLog,
  ApprovalRequest,
  PointAdjustment,
} from "../types";
import {
  Plus,
  Edit3,
  Trash2,
  RotateCcw,
  Sparkles,
  Check,
  X,
  AlertTriangle,
  Wand2,
  Loader2,
  Users,
  Shield,
  Calendar,
  ReceiptText,
  CheckCircle2,
  Gift,
  Settings,
  Timer,
  Crown,
  Gamepad2,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ParentApprovalsTab from "./ParentApprovalsTab";
import ParentLedgerTab from "./ParentLedgerTab";
import ConsistencyCalendar from "./ConsistencyCalendar";
import {
  LedgerSummary,
  PeriodPerformanceSummary,
  StreakAndCalendarData,
  XpEconomySummary,
} from "../lib/analyticsEngine";
import { getSeasonDisplayNamePT } from "../lib/spaceCatalog";
import { ConfirmDialogConfig } from "./FeedbackSystem";

interface ParentPanelProps {
  missions: Mission[];
  rewards: Reward[];
  profile: KidProfile;
  users: ManagedUser[];
  session: UserSession;
  activityLogs: ActivityLog[];
  redemptions: RedemptionLog[];
  approvals: ApprovalRequest[];
  pointAdjustments: PointAdjustment[];
  ledger: LedgerSummary;
  calendarData: StreakAndCalendarData;
  periodPerf: PeriodPerformanceSummary;
  xpEconomy: XpEconomySummary;
  onAddMission: (mission: Omit<Mission, "id" | "completed" | "completedSubtasks">) => void;
  onUpdateMission: (mission: Mission) => void;
  onDeleteMission: (missionId: string) => void;
  onAddReward: (reward: Omit<Reward, "id" | "claimedCount">) => void;
  onUpdateReward: (reward: Reward) => void;
  onDeleteReward: (rewardId: string) => void;
  onResetMissions: () => void;
  onRestoreDefaultMissions?: () => void;
  onUpdateKidProfile: (updates: Partial<KidProfile>) => void;
  onAddUser: (user: Omit<ManagedUser, "id">) => void;
  onUpdateUser: (user: ManagedUser) => void;
  onDeleteUser: (userId: string) => void;
  onUpdateRedemptionStatus: (
    redemptionId: string,
    status: "pending" | "delivered" | "rejected"
  ) => void;
  onClearLogs?: () => void;
  onApprovePoints: (approvalId: string, feedback?: string) => void;
  onApproveAllPoints: (feedback?: string) => void;
  onRejectPoints: (approvalId: string, feedback?: string) => void;
  onAddPointAdjustment: (payload: { amount: number; reason: string; icon: string }) => void;
  onRecalculatePointsFromHistory?: () => void;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
  onNotify: (type: "success" | "error" | "info" | "celebration", title: string, description?: string) => void;
}

type ParentSubTab = "approvals" | "ledger" | "analytics" | "missions" | "rewards" | "settings";

const MISSION_EMOJIS = ["🛏️", "🪥", "✏️", "📖", "🧸", "🎒", "🥦", "🚿", "🧹", "🎹", "⚽", "🧠", "🍳", "💻"];
const REWARD_EMOJIS = ["🎮", "🍦", "🍕", "🍿", "⏰", "🚲", "🎨", "📱", "⚽", "🏖️", "🎬", "🧸"];

export default function ParentPanel({
  missions,
  rewards,
  profile,
  users,
  session,
  activityLogs,
  redemptions,
  approvals,
  pointAdjustments,
  ledger,
  calendarData,
  periodPerf,
  xpEconomy,
  onAddMission,
  onUpdateMission,
  onDeleteMission,
  onAddReward,
  onUpdateReward,
  onDeleteReward,
  onResetMissions,
  onRestoreDefaultMissions,
  onUpdateKidProfile,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onUpdateRedemptionStatus,
  onClearLogs,
  onApprovePoints,
  onApproveAllPoints,
  onRejectPoints,
  onAddPointAdjustment,
  onRecalculatePointsFromHistory,
  onRequestConfirm,
  onNotify,
}: ParentPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<ParentSubTab>("approvals");

  const isDavidRoot =
    session.username?.trim().toLowerCase() === "david" ||
    session.name?.trim().toLowerCase().includes("david");

  const pendingApprovalsCount = approvals.filter((a) => a.status === "pending").length;
  const pendingRedemptionsCount = redemptions.filter(
    (r) =>
      r.status === "pending" &&
      r.category !== "cosmetic" &&
      r.category !== "battle_pass"
  ).length;
  const totalPendingBadge = pendingApprovalsCount + pendingRedemptionsCount;

  // Mission Modal State
  const [isMissionModalOpen, setIsMissionModalOpen] = useState(false);
  const [editingMission, setEditingMission] = useState<Mission | null>(null);
  const [missionTitle, setMissionTitle] = useState("");
  const [missionDescription, setMissionDescription] = useState("");
  const [missionPeriod, setMissionPeriod] = useState<Period>("manha");
  const [missionPoints, setMissionPoints] = useState(15);
  const [missionFocusMinutes, setMissionFocusMinutes] = useState<string>("");
  const [missionIcon, setMissionIcon] = useState("✨");
  const [missionIsEssential, setMissionIsEssential] = useState(false);
  const [missionSubtasks, setMissionSubtasks] = useState<string[]>(["", "", ""]);
  const [isGeneratingWithAI, setIsGeneratingWithAI] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);

  // Reward Modal State
  const [isRewardModalOpen, setIsRewardModalOpen] = useState(false);
  const [editingReward, setEditingReward] = useState<Reward | null>(null);
  const [rewardTitle, setRewardTitle] = useState("");
  const [rewardCost, setRewardCost] = useState(50);
  const [rewardIcon, setRewardIcon] = useState("🎁");
  const [rewardPeriodicity, setRewardPeriodicity] = useState<
    "diario" | "semanal" | "mensal" | "quinzenal" | "unico"
  >("diario");

  // User Modal State (David Root)
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [userUsername, setUserUsername] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("1234");
  const [userName, setUserName] = useState("");
  const [userRole, setUserRole] = useState<"pai" | "mae" | "kid">("pai");
  const [userAvatar, setUserAvatar] = useState("👨‍💼");
  const [userFormError, setUserFormError] = useState<string | null>(null);

  // Kid Profile Settings State
  const [kidName, setKidName] = useState(profile.name);
  const [kidAvatar, setKidAvatar] = useState(profile.avatar);
  const [battlePassPriceInput, setBattlePassPriceInput] = useState(
    xpEconomy.battlePassPrice
  );
  const [dailyMinigameXpCapInput, setDailyMinigameXpCapInput] = useState(
    xpEconomy.dailyMinigameXpCap
  );

  // Password-protected reset state
  const [showResetPointsConfirm, setShowResetPointsConfirm] = useState(false);
  const [resetPasswordInput, setResetPasswordInput] = useState("");
  const [resetPasswordError, setResetPasswordError] = useState<string | null>(null);

  useEffect(() => {
    setKidName(profile.name);
    setKidAvatar(profile.avatar);
  }, [profile.name, profile.avatar]);

  useEffect(() => {
    setBattlePassPriceInput(xpEconomy.battlePassPrice);
    setDailyMinigameXpCapInput(xpEconomy.dailyMinigameXpCap);
  }, [xpEconomy.battlePassPrice, xpEconomy.dailyMinigameXpCap]);

  // Mission Modal Helpers
  const openNewMissionModal = () => {
    setEditingMission(null);
    setMissionTitle("");
    setMissionDescription("");
    setMissionPeriod("manha");
    setMissionPoints(15);
    setMissionFocusMinutes("");
    setMissionIcon("✨");
    setMissionIsEssential(false);
    setMissionSubtasks(["", "", ""]);
    setAiFeedback(null);
    setIsMissionModalOpen(true);
  };

  const openEditMissionModal = (mission: Mission) => {
    setEditingMission(mission);
    setMissionTitle(mission.title);
    setMissionDescription(mission.description || "");
    setMissionPeriod(mission.period);
    setMissionPoints(mission.points);
    setMissionFocusMinutes(mission.focusMinutes ? String(mission.focusMinutes) : "");
    setMissionIcon(mission.icon);
    setMissionIsEssential(Boolean(mission.isEssential));
    setMissionSubtasks(
      mission.subtasks && mission.subtasks.length > 0 ? [...mission.subtasks] : ["", ""]
    );
    setAiFeedback(null);
    setIsMissionModalOpen(true);
  };

  const handleGenerateWithAI = async () => {
    if (!missionTitle.trim()) {
      setAiFeedback("Digite primeiro o nome da tarefa para receber a sugestão.");
      return;
    }
    setIsGeneratingWithAI(true);
    setAiFeedback(null);
    try {
      const response = await fetch("/api/copilot/task-breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ originalTask: missionTitle.trim() }),
      });
      if (!response.ok) throw new Error("Falha ao gerar sugestão.");
      const data = await response.json();
      if (data.title) setMissionTitle(data.title);
      if (data.description) setMissionDescription(data.description);
      if (Array.isArray(data.subtasks) && data.subtasks.length > 0) {
        setMissionSubtasks(data.subtasks);
      }
      if (data.recommendedPoints) setMissionPoints(data.recommendedPoints);
      if (data.recommendedEmoji) setMissionIcon(data.recommendedEmoji);
      setAiFeedback("Micro-passos sugeridos com sucesso! Revise e salve quando estiver pronto.");
    } catch {
      setAiFeedback("Não foi possível consultar o assistente agora. Você pode preencher manualmente.");
    } finally {
      setIsGeneratingWithAI(false);
    }
  };

  const handleSaveMission = (e: React.FormEvent) => {
    e.preventDefault();
    const validSubtasks = missionSubtasks.map((s) => s.trim()).filter(Boolean);
    const parsedFocus = missionFocusMinutes.trim()
      ? Math.max(1, Math.min(120, Number(missionFocusMinutes)))
      : undefined;

    if (editingMission) {
      onUpdateMission({
        ...editingMission,
        title: missionTitle.trim(),
        description: missionDescription.trim(),
        period: missionPeriod,
        points: Number(missionPoints) || 10,
        focusMinutes: parsedFocus,
        icon: missionIcon,
        isEssential: missionIsEssential,
        subtasks: validSubtasks,
        completedSubtasks: validSubtasks.map(
          (_, idx) => editingMission.completedSubtasks?.[idx] || false
        ),
      });
    } else {
      onAddMission({
        title: missionTitle.trim(),
        description: missionDescription.trim(),
        period: missionPeriod,
        points: Number(missionPoints) || 10,
        focusMinutes: parsedFocus,
        icon: missionIcon,
        isEssential: missionIsEssential,
        subtasks: validSubtasks,
      });
    }
    setIsMissionModalOpen(false);
  };

  // Reward Modal Helpers
  const openNewRewardModal = () => {
    setEditingReward(null);
    setRewardTitle("");
    setRewardCost(50);
    setRewardIcon("🎁");
    setRewardPeriodicity("diario");
    setIsRewardModalOpen(true);
  };

  const openEditRewardModal = (reward: Reward) => {
    setEditingReward(reward);
    setRewardTitle(reward.title);
    setRewardCost(reward.cost);
    setRewardIcon(reward.icon);
    setRewardPeriodicity(reward.periodicity || "diario");
    setIsRewardModalOpen(true);
  };

  const handleSaveReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingReward) {
      onUpdateReward({
        ...editingReward,
        title: rewardTitle.trim(),
        cost: Number(rewardCost) || 10,
        icon: rewardIcon,
        periodicity: rewardPeriodicity,
      });
    } else {
      onAddReward({
        title: rewardTitle.trim(),
        cost: Number(rewardCost) || 10,
        icon: rewardIcon,
        periodicity: rewardPeriodicity,
      });
    }
    setIsRewardModalOpen(false);
  };

  // User Modal Helpers
  const openNewUserModal = () => {
    setEditingUser(null);
    setUserUsername("");
    setUserEmail("");
    setUserPassword("1234");
    setUserName("");
    setUserRole("pai");
    setUserAvatar("👨‍💼");
    setUserFormError(null);
    setIsUserModalOpen(true);
  };

  const openEditUserModal = (user: ManagedUser) => {
    setEditingUser(user);
    setUserUsername(user.username);
    setUserEmail(user.email || "");
    setUserPassword(user.password || "");
    setUserName(user.name);
    setUserRole(user.role);
    setUserAvatar(user.avatar);
    setUserFormError(null);
    setIsUserModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = userUsername.trim().toLowerCase();
    if (!cleanUsername || !userName.trim()) {
      setUserFormError("Preencha o nome e o nome de usuário.");
      return;
    }
    const duplicate = users.find(
      (u) =>
        u.username.trim().toLowerCase() === cleanUsername &&
        (!editingUser || u.id !== editingUser.id)
    );
    if (duplicate) {
      setUserFormError("Já existe um usuário com este login.");
      return;
    }

    if (editingUser) {
      onUpdateUser({
        ...editingUser,
        username: cleanUsername,
        email: userEmail.trim().toLowerCase() || undefined,
        password: userPassword.trim() || editingUser.password,
        name: userName.trim(),
        role: userRole,
        avatar: userAvatar,
      });
    } else {
      onAddUser({
        username: cleanUsername,
        email: userEmail.trim().toLowerCase() || undefined,
        password: userPassword.trim() || "1234",
        name: userName.trim(),
        role: userRole,
        avatar: userAvatar,
        linkedUserIds: [],
      });
    }
    setIsUserModalOpen(false);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateKidProfile({
      name: kidName.trim() || profile.name,
      avatar: kidAvatar,
    });
  };

  const handleSavePassAndGameSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const safePassPrice = Math.max(0, Math.min(5000, Math.round(Number(battlePassPriceInput) || 0)));
    const safeDailyCap = Math.max(10, Math.min(1000, Math.round(Number(dailyMinigameXpCapInput) || 150)));
    onUpdateKidProfile({
      battlePassPrice: safePassPrice,
      dailyMinigameXpCap: safeDailyCap,
    });
  };

  const subTabs: {
    id: ParentSubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    {
      id: "approvals",
      label: "Aprovações",
      icon: CheckCircle2,
      badge: totalPendingBadge,
    },
    { id: "ledger", label: "Bônus & Extrato", icon: ReceiptText },
    { id: "analytics", label: "Calendário", icon: Calendar },
    { id: "missions", label: "Missões", icon: Sparkles },
    { id: "rewards", label: "Prêmios", icon: Gift },
    { id: "settings", label: "Ajustes", icon: Settings },
  ];

  return (
    <div className="flex flex-col gap-6" id="parent-panel-container">
      {/* Parent Header */}
      <section className="bg-surface border border-line rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-brand">
            Painel dos Responsáveis · {session.name}
          </p>
          <h2 className="font-display text-2xl font-extrabold text-ink mt-0.5">
            Central de Comando da Família
          </h2>
          <p className="text-xs text-ink-muted mt-1 tabular-nums">
            Carteira de {profile.name}:{" "}
            <strong className="font-mono text-ink">{profile.currentPoints} moedas</strong> · XP
            Total: <span className="font-mono">{xpEconomy.totalXp} XP</span> · Espacial:{" "}
            <span className="font-mono">{xpEconomy.currentPassTier}/10</span> · Natal:{" "}
            <span className="font-mono">{xpEconomy.christmasPassTier}/10</span> · Ofensiva:{" "}
            <span className="font-mono">{calendarData.currentStreak}d</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveSubTab("ledger")}
          className="min-h-[44px] px-4 rounded-xl bg-brand hover:bg-brand-hover text-brand-ink text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Lançar Bônus Extra
        </button>
      </section>

      {/* Clean Horizontal Sub-Navigation */}
      <div className="flex items-center gap-1 p-1 bg-surface-subtle border border-line rounded-2xl overflow-x-auto hide-scrollbar">
        {subTabs.map(({ id, label, icon: Icon, badge }) => {
          const active = activeSubTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSubTab(id)}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? "bg-surface text-ink shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
              {badge && badge > 0 ? (
                <span className="font-mono text-[11px] font-bold text-brand tabular-nums">
                  ({badge})
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* TAB 1: APPROVALS & REDEMPTIONS */}
      {activeSubTab === "approvals" && (
        <ParentApprovalsTab
          approvals={approvals}
          redemptions={redemptions}
          onApprovePoints={onApprovePoints}
          onApproveAllPoints={onApproveAllPoints}
          onRejectPoints={onRejectPoints}
          onUpdateRedemptionStatus={onUpdateRedemptionStatus}
        />
      )}

      {/* TAB 2: BONUS & LEDGER */}
      {activeSubTab === "ledger" && (
        <ParentLedgerTab
          ledger={ledger}
          pointAdjustments={pointAdjustments}
          activityLogs={activityLogs}
          onAddPointAdjustment={onAddPointAdjustment}
          onClearLogs={
            onClearLogs
              ? () =>
                  onRequestConfirm({
                    title: "Limpar registro de atividades?",
                    description:
                      "Isso remove apenas as mensagens de log visual. Os pontos, missões aprovadas e o extrato oficial permanecem 100% intactos.",
                    confirmLabel: "Limpar Logs",
                    tone: "danger",
                    onConfirm: onClearLogs,
                  })
              : undefined
          }
        />
      )}

      {/* TAB 3: MONTHLY CALENDAR & ANALYTICS */}
      {activeSubTab === "analytics" && (
        <ConsistencyCalendar calendarData={calendarData} periodPerf={periodPerf} />
      )}

      {/* TAB 4: MISSIONS & AI COPILOT */}
      {activeSubTab === "missions" && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Missões Diárias ({missions.length})
              </h3>
              <p className="text-xs text-ink-muted">
                Configure micro-etapas, pontuação, flag essencial para o tablet e tempo sugerido de foco.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewMissionModal}
              className="min-h-[44px] px-4 rounded-xl bg-brand hover:bg-brand-hover text-brand-ink text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Nova Missão
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {missions.map((m) => (
              <div
                key={m.id}
                className="bg-surface border border-line rounded-2xl p-4 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-xl bg-surface-subtle flex items-center justify-center text-xl shrink-0">
                    {m.icon}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-ink leading-snug">{m.title}</h4>
                    <p className="text-xs text-ink-muted mt-1 tabular-nums">
                      {m.period === "manha"
                        ? "Manhã"
                        : m.period === "tarde"
                        ? "Tarde"
                        : "Noite"}{" "}
                      · <span className="font-mono font-semibold text-gold">+{m.points} pts</span>
                      {m.isEssential ? " · Essencial" : ""}
                      {m.focusMinutes ? ` · ${m.focusMinutes}m foco` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditMissionModal(m)}
                    className="min-w-[40px] min-h-[40px] rounded-xl text-ink-muted hover:text-brand hover:bg-brand-soft flex items-center justify-center transition-colors"
                    aria-label="Editar missão"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestConfirm({
                        title: `Excluir "${m.title}"?`,
                        description:
                          "A missão deixará de aparecer na rotina diária, mas os pontos já aprovados dela continuam salvos no histórico.",
                        confirmLabel: "Excluir Missão",
                        tone: "danger",
                        onConfirm: () => onDeleteMission(m.id),
                      })
                    }
                    className="min-w-[40px] min-h-[40px] rounded-xl text-ink-muted hover:text-danger hover:bg-danger-soft flex items-center justify-center transition-colors"
                    aria-label="Excluir missão"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 5: REWARDS */}
      {activeSubTab === "rewards" && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Prêmios da Família ({rewards.length})
              </h3>
              <p className="text-xs text-ink-muted">
                Defina os prêmios e custos em pontos que o Bernardo pode fixar como Meta dos Sonhos ou resgatar.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewRewardModal}
              className="min-h-[44px] px-4 rounded-xl bg-brand hover:bg-brand-hover text-brand-ink text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Novo Prêmio
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {rewards.map((r) => (
              <div
                key={r.id}
                className="bg-surface border border-line rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-xl bg-gold-soft flex items-center justify-center text-xl shrink-0">
                    {r.icon}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-ink truncate">{r.title}</h4>
                    <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                      <span className="font-mono font-semibold text-gold">{r.cost} pts</span>
                      {r.periodicity ? ` · ${r.periodicity}` : ""}
                      {r.claimedCount > 0 ? ` · Resgatado ${r.claimedCount}x` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditRewardModal(r)}
                    className="min-w-[40px] min-h-[40px] rounded-xl text-ink-muted hover:text-brand hover:bg-brand-soft flex items-center justify-center transition-colors"
                    aria-label="Editar prêmio"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestConfirm({
                        title: `Excluir "${r.title}"?`,
                        description: "Este prêmio será removido da loja da família.",
                        confirmLabel: "Excluir Prêmio",
                        tone: "danger",
                        onConfirm: () => onDeleteReward(r.id),
                      })
                    }
                    className="min-w-[40px] min-h-[40px] rounded-xl text-ink-muted hover:text-danger hover:bg-danger-soft flex items-center justify-center transition-colors"
                    aria-label="Excluir prêmio"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 6: SETTINGS & USERS */}
      {activeSubTab === "settings" && (
        <div className="flex flex-col gap-6">
          {/* Child Profile Form (Points Protected) */}
          <form
            onSubmit={handleSaveProfile}
            className="bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4"
          >
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Perfil do Explorador
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">
                A pontuação é protegida pelo livro-razão automático. Para ajustar saldo, use a aba Bônus & Extrato.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-muted">
                  Nome da Criança
                </label>
                <input
                  type="text"
                  value={kidName}
                  onChange={(e) => setKidName(e.target.value)}
                  className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm font-semibold text-ink border border-line focus:border-brand focus:bg-surface outline-none"
                  required
                />
              </div>

              <div className="bg-surface-subtle border border-line rounded-xl p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-ink-muted block">
                    Saldo Protegido (Livro-Razão)
                  </span>
                  <span className="font-mono text-lg font-bold text-ink tabular-nums">
                    {profile.currentPoints} pts · Total {profile.totalPointsAllTime} pts
                  </span>
                </div>
                {onRecalculatePointsFromHistory && (
                  <button
                    type="button"
                    onClick={onRecalculatePointsFromHistory}
                    className="min-h-[38px] px-3 rounded-lg bg-surface border border-line hover:border-brand text-xs font-semibold text-ink flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Sincronizar
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end pt-1">
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-brand hover:bg-brand-hover text-brand-ink text-xs font-semibold transition-colors"
              >
                Salvar Perfil
              </button>
            </div>
          </form>

          {/* Battle Pass & Minigame Economy Settings */}
          <form
            onSubmit={handleSavePassAndGameSettings}
            className="bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-line">
              <div className="flex items-center gap-2.5">
                <Crown className="w-5 h-5 text-gold shrink-0" />
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">
                    Passe de Batalha &amp; Minigame
                  </h3>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Defina o valor mensal em moedas do Passe Premium e o limite diário de XP no minigame da nave.
                  </p>
                </div>
              </div>
              <span
                className={`text-xs font-bold whitespace-nowrap ${
                  xpEconomy.hasPremiumPassThisMonth ? "text-success" : "text-ink-muted"
                }`}
              >
                {getSeasonDisplayNamePT(xpEconomy.currentMonthKey)}:{" "}
                {xpEconomy.hasPremiumPassThisMonth ? "Passe Premium Ativo" : "Trilha Gratuita"}
              </span>
            </div>

            <div className="bg-surface-subtle border border-line rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-ink">
                  🎄 Especial: Natal Galáctico (Temporada Selecionável)
                </p>
                <p className="text-ink-muted mt-0.5">
                  Presente de Natal com Trilha Premium 100% grátis por XP — não desconta moedas da carteira do {profile.name}.
                </p>
              </div>
              <span className="font-mono font-bold text-success whitespace-nowrap tabular-nums">
                {xpEconomy.christmasXp} / 1500 XP · Patamar {xpEconomy.christmasPassTier}/10
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-muted">
                  Preço do Passe Premium do Mês (moedas)
                </label>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step={10}
                  value={battlePassPriceInput}
                  onChange={(e) => setBattlePassPriceInput(Number(e.target.value))}
                  className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm font-mono font-bold text-ink border border-line focus:border-brand focus:bg-surface outline-none"
                  required
                />
                <span className="text-[11px] text-ink-muted">
                  Cobrado apenas 1 vez por mês se o {profile.name} ativar a trilha Premium.
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-muted flex items-center gap-1.5">
                  <Gamepad2 className="w-3.5 h-3.5 text-brand" />
                  Limite Diário de XP no Minigame
                </label>
                <input
                  type="number"
                  min={10}
                  max={1000}
                  step={10}
                  value={dailyMinigameXpCapInput}
                  onChange={(e) => setDailyMinigameXpCapInput(Number(e.target.value))}
                  className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm font-mono font-bold text-ink border border-line focus:border-brand focus:bg-surface outline-none"
                  required
                />
                <span className="text-[11px] text-ink-muted tabular-nums">
                  Hoje no minigame: {xpEconomy.todayMinigameXp}/{xpEconomy.dailyMinigameXpCap} XP · Recorde:{" "}
                  {profile.minigameHighScore || 0} pts
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end pt-1">
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-brand hover:bg-brand-hover text-brand-ink text-xs font-semibold transition-colors"
              >
                Salvar Regras do Passe &amp; Jogo
              </button>
            </div>
          </form>

          {/* Users Management (David Root) */}
          {isDavidRoot && (
            <section className="bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-brand" />
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink">
                      Contas da Família
                    </h3>
                    <p className="text-xs text-ink-muted">
                      Gerencie logins e senhas de pais e filhos.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openNewUserModal}
                  className="min-h-[42px] px-4 rounded-xl bg-brand hover:bg-brand-hover text-brand-ink text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" /> Novo Usuário
                </button>
              </div>

              <div className="flex flex-col divide-y divide-line">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-xl bg-surface-subtle flex items-center justify-center text-lg shrink-0">
                        {u.avatar}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink truncate">{u.name}</p>
                        <p className="text-xs text-ink-muted truncate">
                          @{u.username} ·{" "}
                          {u.role === "kid"
                            ? "Criança"
                            : u.role === "pai"
                            ? "Pai"
                            : "Mãe"}
                          {u.email ? ` · ${u.email}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditUserModal(u)}
                        className="min-w-[40px] min-h-[40px] rounded-xl text-ink-muted hover:text-brand hover:bg-brand-soft flex items-center justify-center"
                        aria-label="Editar usuário"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {u.username !== "david" && (
                        <button
                          type="button"
                          onClick={() =>
                            onRequestConfirm({
                              title: `Remover conta "${u.name}"?`,
                              description:
                                "Esta conta perderá o acesso ao portal familiar.",
                              confirmLabel: "Remover Conta",
                              tone: "danger",
                              onConfirm: () => onDeleteUser(u.id),
                            })
                          }
                          className="min-w-[40px] min-h-[40px] rounded-xl text-ink-muted hover:text-danger hover:bg-danger-soft flex items-center justify-center"
                          aria-label="Excluir usuário"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Maintenance & Danger Zone */}
          <section className="bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-danger">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-display text-lg font-bold">Manutenção da Rotina</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-surface-subtle rounded-xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-ink">Reiniciar Missões de Hoje</h4>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Desmarca todas as missões diárias para recomeçar o dia sem afetar os pontos já aprovados.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onRequestConfirm({
                      title: "Reiniciar missões de hoje?",
                      description:
                        "Todas as missões voltarão ao estado pendente para hoje. Os pontos já aprovados não serão alterados.",
                      confirmLabel: "Reiniciar Hoje",
                      onConfirm: onResetMissions,
                    })
                  }
                  className="min-h-[42px] px-4 rounded-xl bg-surface border border-line hover:border-brand text-xs font-semibold text-ink self-start"
                >
                  Reiniciar Dia
                </button>
              </div>

              {onRestoreDefaultMissions && (
                <div className="bg-surface-subtle rounded-xl p-4 flex flex-col justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-ink">Restaurar Missões Padrão</h4>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Substitui a lista de missões pelas 6 tarefas padrão de fábrica.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestConfirm({
                        title: "Restaurar missões padrão?",
                        description:
                          "As missões personalizadas serão substituídas pelo pacote inicial de 6 tarefas. Os pontos históricos permanecem salvos.",
                        confirmLabel: "Restaurar Padrão",
                        tone: "danger",
                        onConfirm: onRestoreDefaultMissions,
                      })
                    }
                    className="min-h-[42px] px-4 rounded-xl bg-surface border border-line hover:border-danger hover:text-danger text-xs font-semibold text-ink self-start"
                  >
                    Restaurar Padrão
                  </button>
                </div>
              )}
            </div>

            {/* Password-protected emergency zeroing */}
            <div className="pt-3 border-t border-line flex flex-col gap-2">
              {!showResetPointsConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowResetPointsConfirm(true)}
                  className="self-start text-xs font-semibold text-danger hover:underline flex items-center gap-1.5"
                >
                  <Shield className="w-3.5 h-3.5" />
                  Zerar saldo atual manualmente (requer senha)
                </button>
              ) : (
                <div className="bg-danger-soft/50 border border-danger/30 rounded-xl p-4 flex flex-col gap-3 max-w-md">
                  <p className="text-xs font-semibold text-danger">
                    Digite sua senha de responsável para registrar um ajuste que zera o saldo disponível atual ({profile.currentPoints} pts):
                  </p>
                  <input
                    type="password"
                    value={resetPasswordInput}
                    onChange={(e) => {
                      setResetPasswordInput(e.target.value);
                      setResetPasswordError(null);
                    }}
                    placeholder="Sua senha"
                    className="min-h-[42px] bg-surface px-3.5 rounded-xl text-sm text-ink border border-line outline-none"
                  />
                  {resetPasswordError && (
                    <span className="text-xs font-semibold text-danger">
                      {resetPasswordError}
                    </span>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const currentUserObj = users.find(
                          (u) => u.username === session.username || u.name === session.name
                        );
                        if (
                          !currentUserObj ||
                          resetPasswordInput.trim() !== currentUserObj.password
                        ) {
                          setResetPasswordError("Senha incorreta.");
                          return;
                        }
                        if (profile.currentPoints > 0) {
                          onAddPointAdjustment({
                            amount: -profile.currentPoints,
                            reason: "Fechamento/zeramento manual de saldo pelos pais",
                            icon: "🔄",
                          });
                        }
                        setShowResetPointsConfirm(false);
                        setResetPasswordInput("");
                        setResetPasswordError(null);
                        onNotify("info", "Saldo zerado com registro no extrato.");
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-danger text-white text-xs font-semibold"
                    >
                      Confirmar Zeramento
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowResetPointsConfirm(false);
                        setResetPasswordInput("");
                        setResetPasswordError(null);
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-surface text-ink text-xs font-semibold border border-line"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* MISSION MODAL */}
      <AnimatePresence>
        {isMissionModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[75] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setIsMissionModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-surface border border-line rounded-3xl p-6 shadow-2xl flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-ink">
                  {editingMission ? "Editar Missão" : "Nova Missão"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsMissionModalOpen(false)}
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-surface-subtle text-ink-muted hover:text-ink flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveMission} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-ink-muted">
                      Título da Missão
                    </label>
                    <button
                      type="button"
                      disabled={isGeneratingWithAI}
                      onClick={handleGenerateWithAI}
                      className="text-xs font-semibold text-brand hover:underline flex items-center gap-1 disabled:opacity-60"
                    >
                      {isGeneratingWithAI ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Wand2 className="w-3.5 h-3.5" />
                      )}
                      Quebrar em micro-passos com IA
                    </button>
                  </div>
                  <input
                    type="text"
                    value={missionTitle}
                    onChange={(e) => setMissionTitle(e.target.value)}
                    placeholder="Ex: Leitura de 15 minutos"
                    className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm text-ink border border-line focus:border-brand focus:bg-surface outline-none"
                    required
                  />
                  {aiFeedback && (
                    <p className="text-xs text-brand font-medium">{aiFeedback}</p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-ink-muted">
                    Descrição motivadora
                  </label>
                  <textarea
                    rows={2}
                    value={missionDescription}
                    onChange={(e) => setMissionDescription(e.target.value)}
                    placeholder="Frase curta de incentivo para a criança"
                    className="bg-surface-subtle p-3 rounded-xl text-sm text-ink border border-line focus:border-brand focus:bg-surface outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-ink-muted">Turno</label>
                    <select
                      value={missionPeriod}
                      onChange={(e) => setMissionPeriod(e.target.value as Period)}
                      className="min-h-[44px] bg-surface-subtle px-3 rounded-xl text-sm text-ink border border-line outline-none"
                    >
                      <option value="manha">Manhã</option>
                      <option value="tarde">Tarde</option>
                      <option value="noite">Noite</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-ink-muted">Pontos</label>
                    <input
                      type="number"
                      min={5}
                      max={200}
                      value={missionPoints}
                      onChange={(e) => setMissionPoints(Number(e.target.value))}
                      className="min-h-[44px] bg-surface-subtle px-3 rounded-xl text-sm font-mono font-bold text-ink border border-line outline-none"
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-ink-muted flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5" /> Foco (min)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={missionFocusMinutes}
                      onChange={(e) => setMissionFocusMinutes(e.target.value)}
                      placeholder="Opcional"
                      className="min-h-[44px] bg-surface-subtle px-3 rounded-xl text-sm font-mono text-ink border border-line outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={missionIsEssential}
                    onChange={(e) => setMissionIsEssential(e.target.checked)}
                    className="w-4 h-4 accent-brand rounded"
                  />
                  Missão essencial para desbloqueio do Tablet diário
                </label>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-ink-muted">Ícone</label>
                  <div className="flex flex-wrap gap-1.5">
                    {MISSION_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setMissionIcon(emoji)}
                        className={`w-10 h-10 rounded-xl text-lg flex items-center justify-center border transition-colors ${
                          missionIcon === emoji
                            ? "bg-brand-soft border-brand"
                            : "bg-surface-subtle border-transparent"
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-ink-muted">
                      Micro-etapas (opcional)
                    </label>
                    <button
                      type="button"
                      onClick={() => setMissionSubtasks((prev) => [...prev, ""])}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      + Adicionar etapa
                    </button>
                  </div>
                  {missionSubtasks.map((st, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        value={st}
                        onChange={(e) => {
                          const copy = [...missionSubtasks];
                          copy[idx] = e.target.value;
                          setMissionSubtasks(copy);
                        }}
                        placeholder={`Etapa ${idx + 1}`}
                        className="flex-1 min-h-[40px] bg-surface-subtle px-3 rounded-xl text-xs text-ink border border-line outline-none"
                      />
                      {missionSubtasks.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setMissionSubtasks((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="min-w-[40px] min-h-[40px] rounded-xl bg-surface-subtle text-ink-muted hover:text-danger flex items-center justify-center"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setIsMissionModalOpen(false)}
                    className="min-h-[44px] px-4 rounded-xl bg-surface-subtle text-ink text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-brand hover:bg-brand-hover text-brand-ink text-xs font-semibold"
                  >
                    Salvar Missão
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* REWARD MODAL */}
      <AnimatePresence>
        {isRewardModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[75] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setIsRewardModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-surface border border-line rounded-3xl p-6 shadow-2xl flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-ink">
                  {editingReward ? "Editar Prêmio" : "Novo Prêmio"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsRewardModalOpen(false)}
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-surface-subtle text-ink-muted hover:text-ink flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveReward} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-ink-muted">Nome do Prêmio</label>
                  <input
                    type="text"
                    value={rewardTitle}
                    onChange={(e) => setRewardTitle(e.target.value)}
                    placeholder="Ex: Passeio de bicicleta no parque"
                    className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm text-ink border border-line outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-ink-muted">Custo (pts)</label>
                    <input
                      type="number"
                      min={10}
                      max={50000}
                      value={rewardCost}
                      onChange={(e) => setRewardCost(Number(e.target.value))}
                      className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm font-mono font-bold text-ink border border-line outline-none"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-ink-muted">Frequência</label>
                    <select
                      value={rewardPeriodicity}
                      onChange={(e) => setRewardPeriodicity(e.target.value as any)}
                      className="min-h-[44px] bg-surface-subtle px-3 rounded-xl text-sm text-ink border border-line outline-none"
                    >
                      <option value="diario">Diário</option>
                      <option value="semanal">Semanal</option>
                      <option value="quinzenal">Quinzenal</option>
                      <option value="mensal">Mensal</option>
                      <option value="unico">Único</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-ink-muted">Ícone</label>
                  <div className="flex flex-wrap gap-1.5">
                    {REWARD_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setRewardIcon(emoji)}
                        className={`w-10 h-10 rounded-xl text-lg flex items-center justify-center border ${
                          rewardIcon === emoji
                            ? "bg-gold-soft border-gold"
                            : "bg-surface-subtle border-transparent"
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setIsRewardModalOpen(false)}
                    className="min-h-[44px] px-4 rounded-xl bg-surface-subtle text-ink text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-brand hover:bg-brand-hover text-brand-ink text-xs font-semibold"
                  >
                    Salvar Prêmio
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* USER MODAL (DAVID ROOT) */}
      <AnimatePresence>
        {isUserModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[75] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setIsUserModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-surface border border-line rounded-3xl p-6 shadow-2xl flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-ink">
                  {editingUser ? "Editar Usuário" : "Novo Usuário"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-surface-subtle text-ink-muted hover:text-ink flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveUser} className="flex flex-col gap-3.5">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-ink-muted">Nome</label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm text-ink border border-line outline-none"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-ink-muted">Usuário</label>
                    <input
                      type="text"
                      value={userUsername}
                      onChange={(e) => setUserUsername(e.target.value)}
                      className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm text-ink border border-line outline-none"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-ink-muted">Senha</label>
                    <input
                      type="text"
                      value={userPassword}
                      onChange={(e) => setUserPassword(e.target.value)}
                      className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm text-ink border border-line outline-none"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-ink-muted">Perfil</label>
                    <select
                      value={userRole}
                      onChange={(e) => setUserRole(e.target.value as any)}
                      className="min-h-[44px] bg-surface-subtle px-3 rounded-xl text-sm text-ink border border-line outline-none"
                    >
                      <option value="pai">Pai</option>
                      <option value="mae">Mãe</option>
                      <option value="kid">Criança</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-ink-muted">E-mail (opcional)</label>
                    <input
                      type="email"
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                      className="min-h-[44px] bg-surface-subtle px-3.5 rounded-xl text-sm text-ink border border-line outline-none"
                    />
                  </div>
                </div>
                {userFormError && (
                  <p className="text-xs font-semibold text-danger">{userFormError}</p>
                )}
                <div className="flex justify-end gap-2 pt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setIsUserModalOpen(false)}
                    className="min-h-[44px] px-4 rounded-xl bg-surface-subtle text-ink text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-brand hover:bg-brand-hover text-brand-ink text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" /> Salvar
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
