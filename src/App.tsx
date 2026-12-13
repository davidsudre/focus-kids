import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  Mission,
  Reward,
  DailyStats,
  KidProfile,
  UserSession,
  ManagedUser,
  ActivityLog,
  RedemptionLog,
  ApprovalRequest,
  PointAdjustment,
  SpaceThemeId,
  XpEvent,
  BattlePassSeasonId,
} from "./types";
import {
  DEFAULT_MISSIONS,
  DEFAULT_REWARDS,
  DEFAULT_PROFILE,
  DEFAULT_USERS,
} from "./initialData";
import KidDashboard from "./components/KidDashboard";
import RewardStore from "./components/RewardStore";
import ProgressReport from "./components/ProgressReport";
import ParentPanel from "./components/ParentPanel";
import SpaceshipMinigame from "./components/SpaceshipMinigame";
import LoginScreen from "./components/LoginScreen";
import {
  ChristmasLightsGarland,
  HolidaySnowfallOverlay,
} from "./components/HolidayAtmosphere";
import {
  ToastStack,
  ConfirmDialog,
  ExplorerAvatar,
  ToastMessage,
  ToastType,
  ConfirmDialogConfig,
} from "./components/FeedbackSystem";
import {
  Compass,
  ShoppingBag,
  BarChart3,
  ShieldCheck,
  LogOut,
  Star,
  Gamepad2,
  Zap,
  Snowflake,
} from "lucide-react";
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  getDocFromServer,
} from "firebase/firestore";
import { db } from "./firebase";
import {
  playClickSound,
  playSubtaskPopSound,
  playMissionSuccessSound,
  playPointsApprovedSound,
  playRewardClaimedSound,
  playChestOpenSound,
  playChristmasJingleChime,
} from "./lib/sounds";
import {
  computeLedgerSummary,
  computeStreakAndCalendar,
  computePeriodPerformance,
  computeXpEconomy,
  getLocalDateString,
  getLocalDateStringFromISO,
  formatShortDateBR,
} from "./lib/analyticsEngine";
import {
  BATTLE_PASS_SEASONS,
  BattlePassRewardSlot,
  DARK_THEME_IDS,
  MysteryChestResult,
  getCurrentMonthKey,
  getProfileTitleById,
  getSeasonDisplayNamePT,
  getShipTrailById,
  rollMysteryChestReward,
} from "./lib/spaceCatalog";

type AppTab = "hoje" | "recompensas" | "jogar" | "progresso" | "pais";

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("hoje");
  const [storeInitialSection, setStoreInitialSection] = useState<
    "pass" | "rewards" | "hangar"
  >("pass");

  const [session, setSession] = useState<UserSession | null>(() => {
    try {
      const saved = localStorage.getItem("focus_kids_session");
      return saved ? (JSON.parse(saved) as UserSession) : null;
    } catch {
      return null;
    }
  });

  const getCachedProfile = (): KidProfile => {
    try {
      const cached = localStorage.getItem("focus_kids_profile_cache");
      if (cached) {
        const parsed = JSON.parse(cached) as KidProfile;
        if (parsed && typeof parsed.currentPoints === "number" && parsed.currentPoints > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PROFILE;
  };

  // Core App States
  const [users, setUsers] = useState<ManagedUser[]>(DEFAULT_USERS);
  const [missions, setMissions] = useState<Mission[]>(DEFAULT_MISSIONS);
  const [rewards, setRewards] = useState<Reward[]>(DEFAULT_REWARDS);
  const [profile, setProfile] = useState<KidProfile>(getCachedProfile);
  const [history, setHistory] = useState<DailyStats[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [redemptions, setRedemptions] = useState<RedemptionLog[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [pointAdjustments, setPointAdjustments] = useState<PointAdjustment[]>([]);
  const [xpEvents, setXpEvents] = useState<XpEvent[]>([]);

  // Hydration readiness flags (prevent premature ledger sync or reset before server state arrives)
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [missionsLoaded, setMissionsLoaded] = useState(false);
  const [approvalsLoaded, setApprovalsLoaded] = useState(false);
  const [redemptionsLoaded, setRedemptionsLoaded] = useState(false);
  const [adjustmentsLoaded, setAdjustmentsLoaded] = useState(false);

  // Deduplication lock for daily auto-reset & one-time Natal Galáctico / Holiday Theme stamps
  const resetLockRef = useRef<string | null>(null);
  const christmasInitRef = useRef(false);
  const holidayThemeInitRef = useRef(false);

  // Modern Toast & Confirmation Dialog states (zero window.alert / window.confirm)
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmConfig, setConfirmConfig] = useState<ConfirmDialogConfig | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (type: ToastType, title: string, description?: string) => {
      const id = `toast_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const handleRequestConfirm = useCallback((config: ConfirmDialogConfig) => {
    setConfirmConfig(config);
  }, []);

  const isParent = session?.role === "pai" || session?.role === "mae";

  // 1. Real-time Firestore subscriptions + connection check
  useEffect(() => {
    // Non-blocking server connectivity check
    getDocFromServer(doc(db, "profiles", "bernardo")).catch((err) => {
      console.warn("Firestore initial server check warning:", err?.message || err);
    });

    const unsubUsers = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        if (snapshot.empty) {
          DEFAULT_USERS.forEach((u) => {
            setDoc(doc(db, "users", u.id), u).catch((err) =>
              console.error("Error seeding default user:", err)
            );
          });
        } else {
          const list: ManagedUser[] = [];
          snapshot.forEach((d) => list.push(d.data() as ManagedUser));
          setUsers(list);
        }
      },
      (error) => console.error("Users subscription error:", error)
    );

    const unsubMissions = onSnapshot(
      collection(db, "missions"),
      (snapshot) => {
        if (snapshot.empty) {
          DEFAULT_MISSIONS.forEach((m) => {
            setDoc(doc(db, "missions", m.id), m).catch((err) =>
              console.error("Error seeding default mission:", err)
            );
          });
        } else {
          const list: Mission[] = [];
          snapshot.forEach((d) => list.push(d.data() as Mission));
          list.sort((a, b) => a.id.localeCompare(b.id));
          setMissions(list);
        }
        setMissionsLoaded(true);
      },
      (error) => console.error("Missions subscription error:", error)
    );

    const unsubRewards = onSnapshot(
      collection(db, "rewards"),
      (snapshot) => {
        if (snapshot.empty) {
          DEFAULT_REWARDS.forEach((r) => {
            setDoc(doc(db, "rewards", r.id), r).catch((err) =>
              console.error("Error seeding default reward:", err)
            );
          });
        } else {
          const list: Reward[] = [];
          snapshot.forEach((d) => list.push(d.data() as Reward));
          list.sort((a, b) => a.id.localeCompare(b.id));
          setRewards(list);
        }
      },
      (error) => console.error("Rewards subscription error:", error)
    );

    const unsubProfile = onSnapshot(
      doc(db, "profiles", "bernardo"),
      (docSnap) => {
        if (!docSnap.exists()) {
          Promise.all([
            getDocs(collection(db, "approvals")),
            getDocs(collection(db, "pointAdjustments")),
            getDocs(collection(db, "redemptions")),
          ])
            .then(([appSnap, adjSnap, redSnap]) => {
              const apps: ApprovalRequest[] = [];
              const adjs: PointAdjustment[] = [];
              const reds: RedemptionLog[] = [];
              appSnap.forEach((d) => apps.push(d.data() as ApprovalRequest));
              adjSnap.forEach((d) => adjs.push(d.data() as PointAdjustment));
              redSnap.forEach((d) => reds.push(d.data() as RedemptionLog));

              const summary = computeLedgerSummary(apps, adjs, reds);
              const cal = computeStreakAndCalendar(apps, adjs);

              const profileToSet: KidProfile = {
                ...DEFAULT_PROFILE,
                currentPoints: summary.hasLedgerData
                  ? summary.currentPoints
                  : DEFAULT_PROFILE.currentPoints,
                totalPointsAllTime: summary.hasLedgerData
                  ? summary.totalPointsAllTime
                  : DEFAULT_PROFILE.totalPointsAllTime,
                streak: cal.currentStreak,
              };
              setDoc(doc(db, "profiles", "bernardo"), profileToSet, { merge: true }).catch(
                (err) => console.error("Error seeding profile:", err)
              );
            })
            .catch(() => {
              setDoc(doc(db, "profiles", "bernardo"), DEFAULT_PROFILE, { merge: true }).catch(
                (err) => console.error("Error seeding profile:", err)
              );
            });
        } else {
          const profileData = docSnap.data() as KidProfile;
          setProfile(profileData);
          try {
            localStorage.setItem("focus_kids_profile_cache", JSON.stringify(profileData));
          } catch {
            // ignore storage errors
          }
        }
        setProfileLoaded(true);
      },
      (error) => console.error("Profile subscription error:", error)
    );

    const unsubHistory = onSnapshot(
      collection(db, "history"),
      (snapshot) => {
        const list: DailyStats[] = [];
        snapshot.forEach((d) => list.push(d.data() as DailyStats));
        list.sort((a, b) => b.date.localeCompare(a.date));
        setHistory(list);
      },
      (error) => console.error("History subscription error:", error)
    );

    const unsubLogs = onSnapshot(
      collection(db, "activityLogs"),
      (snapshot) => {
        if (snapshot.empty) {
          const initialLog: ActivityLog = {
            id: "act_init",
            timestamp: new Date().toISOString(),
            userId: "u_david",
            userName: "Pai (David)",
            userAvatar: "👨‍💼",
            type: "points_added",
            title: "Focus Kids sincronizado com sucesso.",
            points: 0,
            icon: "🚀",
          };
          setDoc(doc(db, "activityLogs", "act_init"), initialLog).catch((err) =>
            console.error("Error seeding initial log:", err)
          );
        } else {
          const list: ActivityLog[] = [];
          snapshot.forEach((d) => list.push(d.data() as ActivityLog));
          list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
          setActivityLogs(list.slice(0, 60));
        }
      },
      (error) => console.error("Activity logs subscription error:", error)
    );

    const unsubRedemptions = onSnapshot(
      collection(db, "redemptions"),
      (snapshot) => {
        const list: RedemptionLog[] = [];
        snapshot.forEach((d) => list.push(d.data() as RedemptionLog));
        list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        setRedemptions(list);
        setRedemptionsLoaded(true);
      },
      (error) => console.error("Redemptions subscription error:", error)
    );

    const unsubApprovals = onSnapshot(
      collection(db, "approvals"),
      (snapshot) => {
        const list: ApprovalRequest[] = [];
        snapshot.forEach((d) => list.push(d.data() as ApprovalRequest));
        list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        setApprovals(list);
        setApprovalsLoaded(true);
      },
      (error) => console.error("Approvals subscription error:", error)
    );

    const unsubAdjustments = onSnapshot(
      collection(db, "pointAdjustments"),
      (snapshot) => {
        const list: PointAdjustment[] = [];
        snapshot.forEach((d) => list.push(d.data() as PointAdjustment));
        list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        setPointAdjustments(list);
        setAdjustmentsLoaded(true);
      },
      (error) => console.error("Point adjustments subscription error:", error)
    );

    const unsubXpEvents = onSnapshot(
      collection(db, "xpEvents"),
      (snapshot) => {
        const list: XpEvent[] = [];
        snapshot.forEach((d) => list.push(d.data() as XpEvent));
        list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        setXpEvents(list);
      },
      (error) => console.error("XP events subscription error:", error)
    );

    return () => {
      unsubUsers();
      unsubMissions();
      unsubRewards();
      unsubProfile();
      unsubHistory();
      unsubLogs();
      unsubRedemptions();
      unsubApprovals();
      unsubAdjustments();
      unsubXpEvents();
    };
  }, []);

  // Persist user session locally
  useEffect(() => {
    try {
      if (session) {
        localStorage.setItem("focus_kids_session", JSON.stringify(session));
      } else {
        localStorage.removeItem("focus_kids_session");
      }
    } catch {
      // ignore
    }
  }, [session]);

  const ledgerReady = approvalsLoaded && redemptionsLoaded && adjustmentsLoaded;

  // 2. Unified Ledger, Streak Calendar, and Period Performance Calculations
  const ledger = useMemo(
    () => computeLedgerSummary(approvals, pointAdjustments, redemptions),
    [approvals, pointAdjustments, redemptions]
  );

  const calendarData = useMemo(
    () => computeStreakAndCalendar(approvals, pointAdjustments),
    [approvals, pointAdjustments]
  );

  const periodPerf = useMemo(
    () => computePeriodPerformance(approvals, missions, calendarData.activeDaysCount),
    [approvals, missions, calendarData.activeDaysCount]
  );

  // Effective profile always reflects immutable ledger + real computed streak
  const effectiveProfile: KidProfile = useMemo(() => {
    if (!ledgerReady || !ledger.hasLedgerData) {
      return profile;
    }
    return {
      ...profile,
      currentPoints: ledger.currentPoints,
      totalPointsAllTime: ledger.totalPointsAllTime,
      streak: calendarData.currentStreak,
    };
  }, [profile, ledgerReady, ledger, calendarData.currentStreak]);

  // Dual Economy: Career XP + Monthly Battle Pass XP + Daily Minigame Cap
  const xpEconomy = useMemo(
    () => computeXpEconomy(approvals, pointAdjustments, xpEvents, effectiveProfile),
    [approvals, pointAdjustments, xpEvents, effectiveProfile]
  );

  // 3. Synchronize active Space / Christmas Theme (10 themes: 6 light + 4 dark) with DOM tokens
  useEffect(() => {
    const themeId: SpaceThemeId = effectiveProfile.activeThemeId || "north_pole";
    document.documentElement.dataset.theme = themeId;
    document.documentElement.classList.toggle("dark", DARK_THEME_IDS.includes(themeId));
  }, [effectiveProfile.activeThemeId]);

  // 3B. Stamp independent Natal Galáctico start timestamp once so Christmas XP starts cleanly from 0
  useEffect(() => {
    if (!profileLoaded || christmasInitRef.current) return;
    if (!profile.christmas2026StartAt) {
      christmasInitRef.current = true;
      updateDoc(doc(db, "profiles", "bernardo"), {
        christmas2026StartAt: new Date().toISOString(),
        activePassId: profile.activePassId || "christmas_2026",
      }).catch((err) => console.error("Error initializing Christmas Pass baseline:", err));
    }
  }, [profileLoaded, profile.christmas2026StartAt, profile.activePassId]);

  // 3C. One-time festive holiday theme default (unlocks Polo Norte Nevado without touching coins or future theme switches)
  useEffect(() => {
    if (!profileLoaded || holidayThemeInitRef.current) return;
    if (!profile.holidayThemeApplied) {
      holidayThemeInitRef.current = true;
      const mergedCosmetics = Array.from(
        new Set([
          "avatar_cadet",
          "theme_lunar",
          "theme_north_pole",
          "trail_solar",
          "title_piloto",
          ...(profile.unlockedCosmetics || []),
        ])
      );
      updateDoc(doc(db, "profiles", "bernardo"), {
        activeThemeId: "north_pole",
        holidayThemeApplied: true,
        unlockedCosmetics: mergedCosmetics,
      }).catch((err) => console.error("Error applying holiday default theme:", err));
    }
  }, [profileLoaded, profile.holidayThemeApplied, profile.unlockedCosmetics]);

  // 4. Auto-sync Firestore profile doc whenever ledger truth differs (self-healing points + real streak)
  useEffect(() => {
    if (!profileLoaded || !ledgerReady || !ledger.hasLedgerData) return;

    const needsSync =
      profile.currentPoints !== effectiveProfile.currentPoints ||
      profile.totalPointsAllTime !== effectiveProfile.totalPointsAllTime ||
      profile.streak !== effectiveProfile.streak;

    if (needsSync) {
      updateDoc(doc(db, "profiles", "bernardo"), {
        currentPoints: effectiveProfile.currentPoints,
        totalPointsAllTime: effectiveProfile.totalPointsAllTime,
        streak: effectiveProfile.streak,
      }).catch((err) => console.error("Error syncing profile with ledger:", err));

      try {
        localStorage.setItem("focus_kids_profile_cache", JSON.stringify(effectiveProfile));
      } catch {
        // ignore
      }
    }
  }, [
    profileLoaded,
    ledgerReady,
    ledger.hasLedgerData,
    profile.currentPoints,
    profile.totalPointsAllTime,
    profile.streak,
    effectiveProfile,
  ]);

  // Helper to log durable activities
  const logActivity = useCallback(
    async (
      type: ActivityLog["type"],
      title: string,
      points?: number,
      icon?: string
    ) => {
      const activeUser = users.find((u) => u.username === session?.username) || {
        id: "system",
        name: session?.name || "Sistema",
        avatar: session?.avatar || "🚀",
      };

      const newLog: ActivityLog = {
        id: `act_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        timestamp: new Date().toISOString(),
        userId: activeUser.id,
        userName: activeUser.name,
        userAvatar: activeUser.avatar,
        type,
        title,
        points: points || 0,
        icon: icon || "✨",
      };
      try {
        await setDoc(doc(db, "activityLogs", newLog.id), newLog);
      } catch (e) {
        console.error("Log activity error:", e);
      }
    },
    [users, session]
  );

  // 5. Deduplicated Daily Auto-Reset of Missions
  useEffect(() => {
    if (!profileLoaded || !missionsLoaded || missions.length === 0) return;

    const todayStr = getLocalDateString();
    if (resetLockRef.current === todayStr) return;

    const profileLastReset = profile.lastResetDate;
    const staleCompletedMissions = missions.filter((m) => {
      if (!m.completed) return false;
      if (!m.completedAt) return true;
      return getLocalDateStringFromISO(m.completedAt) !== todayStr;
    });

    const hasStaleCompleted = staleCompletedMissions.length > 0;
    const isDifferentDay = Boolean(profileLastReset && profileLastReset !== todayStr);

    if (isDifferentDay || hasStaleCompleted) {
      resetLockRef.current = todayStr;

      const performSafeDailyReset = async () => {
        try {
          // Verify latest server state before mutating so concurrent tabs never log duplicate resets
          const freshSnap = await getDoc(doc(db, "profiles", "bernardo"));
          const freshLastReset = freshSnap.exists()
            ? (freshSnap.data() as KidProfile).lastResetDate
            : undefined;

          if (freshLastReset === todayStr && !hasStaleCompleted) {
            return;
          }

          const resetPromises = missions.map((m) =>
            updateDoc(doc(db, "missions", m.id), {
              completed: false,
              completedAt: null,
              completedSubtasks:
                m.subtasks && m.subtasks.length > 0 ? m.subtasks.map(() => false) : [],
            })
          );
          await Promise.all(resetPromises);

          await updateDoc(doc(db, "profiles", "bernardo"), {
            lastResetDate: todayStr,
          });

          if (freshLastReset !== todayStr) {
            await logActivity(
              "points_added",
              `Novo dia (${formatShortDateBR(todayStr)}): missões diárias de ${profile.name || "Bernardo"} reiniciadas automaticamente.`,
              0,
              "🔄"
            );
          }
        } catch (err) {
          console.error("Error running daily auto-reset:", err);
          resetLockRef.current = null;
        }
      };

      performSafeDailyReset();
    } else if (!profileLastReset) {
      resetLockRef.current = todayStr;
      updateDoc(doc(db, "profiles", "bernardo"), {
        lastResetDate: todayStr,
      }).catch((err) => console.error("Error setting initial reset date:", err));
    }
  }, [profileLoaded, missionsLoaded, profile.lastResetDate, profile.name, missions, logActivity]);

  // Unified Firestore Ledger Recalculation Helper
  const syncAndRecalculatePoints = async () => {
    const [approvalSnap, adjustmentSnap, redemptionsSnap] = await Promise.all([
      getDocs(collection(db, "approvals")),
      getDocs(collection(db, "pointAdjustments")),
      getDocs(collection(db, "redemptions")),
    ]);

    const apps: ApprovalRequest[] = [];
    const adjs: PointAdjustment[] = [];
    const reds: RedemptionLog[] = [];

    approvalSnap.forEach((d) => apps.push(d.data() as ApprovalRequest));
    adjustmentSnap.forEach((d) => adjs.push(d.data() as PointAdjustment));
    redemptionsSnap.forEach((d) => reds.push(d.data() as RedemptionLog));

    const summary = computeLedgerSummary(apps, adjs, reds);
    const cal = computeStreakAndCalendar(apps, adjs);

    await updateDoc(doc(db, "profiles", "bernardo"), {
      currentPoints: summary.currentPoints,
      totalPointsAllTime: summary.totalPointsAllTime,
      streak: cal.currentStreak,
    });

    const updated: KidProfile = {
      ...effectiveProfile,
      currentPoints: summary.currentPoints,
      totalPointsAllTime: summary.totalPointsAllTime,
      streak: cal.currentStreak,
    };
    setProfile(updated);
    try {
      localStorage.setItem("focus_kids_profile_cache", JSON.stringify(updated));
    } catch {
      // ignore
    }

    return {
      summary,
      streak: cal.currentStreak,
    };
  };

  // --- Handlers ---

  const handleAddUser = async (newUser: Omit<ManagedUser, "id">) => {
    const id = `u_${Date.now()}`;
    const user: ManagedUser = {
      ...newUser,
      id,
      linkedUserIds: newUser.linkedUserIds || [],
    };
    try {
      await setDoc(doc(db, "users", id), user);
      await logActivity("user_added", `Cadastrou o usuário "${newUser.name}"`, 0, newUser.avatar);
      addToast("success", "Usuário cadastrado", `${newUser.name} já pode acessar o Focus Kids.`);
    } catch (e) {
      console.error("Add user error:", e);
      addToast("error", "Erro ao cadastrar usuário", "Verifique sua conexão e tente novamente.");
    }
  };

  const handleUpdateUser = async (updatedUser: ManagedUser) => {
    try {
      await setDoc(doc(db, "users", updatedUser.id), updatedUser);
      if (session && session.username === updatedUser.username) {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                role: updatedUser.role,
                name: updatedUser.name,
                avatar: updatedUser.avatar,
                username: updatedUser.username,
              }
            : null
        );
      }
      addToast("success", "Usuário atualizado", `Dados de ${updatedUser.name} salvos.`);
    } catch (e) {
      console.error("Update user error:", e);
      addToast("error", "Erro ao atualizar usuário", "Tente novamente em instantes.");
    }
  };

  const handleDeleteUser = async (userId: string) => {
    const targetUser = users.find((u) => u.id === userId);
    try {
      await deleteDoc(doc(db, "users", userId));
      if (targetUser) {
        await logActivity("user_added", `Removeu o usuário "${targetUser.name}"`, 0, targetUser.avatar);
      }
      addToast("info", "Usuário removido", targetUser ? `${targetUser.name} foi excluído.` : undefined);
    } catch (e) {
      console.error("Delete user error:", e);
      addToast("error", "Erro ao remover usuário", "Não foi possível completar a exclusão.");
    }
  };

  const handleToggleSubtask = async (missionId: string, subtaskIndex: number) => {
    const mission = missions.find((m) => m.id === missionId);
    if (!mission) return;

    const updatedSubtasks = [...(mission.completedSubtasks || [])];
    updatedSubtasks[subtaskIndex] = !updatedSubtasks[subtaskIndex];
    const subtaskTitle = mission.subtasks?.[subtaskIndex] || "";

    if (updatedSubtasks[subtaskIndex]) {
      playSubtaskPopSound();
      logActivity(
        "mission_subtask",
        `Concluiu a etapa "${subtaskTitle}" da missão "${mission.title}"`,
        0,
        mission.icon
      );
    } else {
      playClickSound();
    }

    try {
      await updateDoc(doc(db, "missions", missionId), {
        completedSubtasks: updatedSubtasks,
      });
    } catch (e) {
      console.error("Toggle subtask error:", e);
    }
  };

  const handleCompleteMission = async (missionId: string, focusSecondsSpent?: number) => {
    const mission = missions.find((m) => m.id === missionId);
    if (!mission || mission.completed) return;

    const newApproval: ApprovalRequest = {
      id: `app_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      date: getLocalDateString(),
      missionId: mission.id,
      missionTitle: mission.title,
      missionIcon: mission.icon,
      points: mission.points,
      status: "pending",
      ...(focusSecondsSpent && focusSecondsSpent > 0 ? { focusSecondsSpent } : {}),
    };

    try {
      await setDoc(doc(db, "approvals", newApproval.id), newApproval);
      await updateDoc(doc(db, "missions", missionId), {
        completed: true,
        completedAt: new Date().toISOString(),
        completedSubtasks: mission.subtasks ? mission.subtasks.map(() => true) : [],
      });
      await logActivity(
        "mission_completed",
        `Completou a missão "${mission.title}" (aguardando aprovação)`,
        0,
        mission.icon
      );
      playMissionSuccessSound();
    } catch (e) {
      console.error("Complete mission error:", e);
      addToast("error", "Erro ao concluir missão", "Verifique sua conexão e tente novamente.");
    }
  };

  const handleApprovePoints = async (approvalId: string, feedback?: string) => {
    const req = approvals.find((a) => a.id === approvalId);
    if (!req || req.status !== "pending") return;

    const trimmedFeedback = feedback?.trim();
    const resolvedBy = session?.name || "Pais";

    try {
      await updateDoc(doc(db, "approvals", approvalId), {
        status: "approved",
        resolvedAt: new Date().toISOString(),
        resolvedBy,
        ...(trimmedFeedback ? { parentFeedback: trimmedFeedback } : {}),
      });

      const dateStr = req.date || getLocalDateString();
      const historyItem = history.find((h) => h.date === dateStr);
      if (historyItem) {
        await updateDoc(doc(db, "history", dateStr), {
          pointsEarned: (historyItem.pointsEarned || 0) + req.points,
          completedMissions: (historyItem.completedMissions || 0) + 1,
        });
      } else {
        await setDoc(doc(db, "history", dateStr), {
          date: dateStr,
          pointsEarned: req.points,
          completedMissions: 1,
        });
      }

      await syncAndRecalculatePoints();
      await logActivity(
        "points_added",
        `Aprovou +${req.points} pts para "${req.missionTitle}" (${formatShortDateBR(dateStr)})${trimmedFeedback ? ` — Recado: "${trimmedFeedback}"` : ""}`,
        req.points,
        req.missionIcon
      );
      playPointsApprovedSound();
      addToast(
        "success",
        `+${req.points} pontos aprovados`,
        trimmedFeedback
          ? `Missão "${req.missionTitle}" aprovada com recado de incentivo.`
          : `Missão "${req.missionTitle}" adicionada ao saldo.`
      );
    } catch (e) {
      console.error("Error approving points:", e);
      addToast("error", "Erro ao aprovar missão", "Não foi possível salvar a aprovação.");
    }
  };

  const handleApproveAllPoints = async (feedback?: string) => {
    const pendingList = approvals.filter((a) => a.status === "pending");
    if (pendingList.length === 0) return;

    const trimmedFeedback = feedback?.trim();
    const resolvedBy = session?.name || "Pais";
    const resolvedAt = new Date().toISOString();

    try {
      // Aggregate history increments by date to avoid stale-state overwrite in loop
      const dateTotals = new Map<string, { points: number; count: number }>();

      await Promise.all(
        pendingList.map((req, idx) => {
          const dateStr = req.date || getLocalDateString();
          const prev = dateTotals.get(dateStr) || { points: 0, count: 0 };
          dateTotals.set(dateStr, {
            points: prev.points + req.points,
            count: prev.count + 1,
          });

          // Attach batch feedback to the most recent mission so Bernardo sees one crisp note instead of duplicates
          const attachNote = Boolean(trimmedFeedback && idx === 0);
          return updateDoc(doc(db, "approvals", req.id), {
            status: "approved",
            resolvedAt,
            resolvedBy,
            ...(attachNote ? { parentFeedback: trimmedFeedback } : {}),
          });
        })
      );

      for (const [dateStr, delta] of dateTotals.entries()) {
        const historyItem = history.find((h) => h.date === dateStr);
        if (historyItem) {
          await updateDoc(doc(db, "history", dateStr), {
            pointsEarned: (historyItem.pointsEarned || 0) + delta.points,
            completedMissions: (historyItem.completedMissions || 0) + delta.count,
          });
        } else {
          await setDoc(doc(db, "history", dateStr), {
            date: dateStr,
            pointsEarned: delta.points,
            completedMissions: delta.count,
          });
        }
      }

      const { summary } = await syncAndRecalculatePoints();
      const totalPointsNow = pendingList.reduce((sum, a) => sum + a.points, 0);

      await logActivity(
        "points_added",
        `Aprovou todas as ${pendingList.length} missões pendentes (+${totalPointsNow} pts). Saldo atualizado: ${summary.currentPoints} pts.`,
        totalPointsNow,
        "🌟"
      );
      playPointsApprovedSound();
      addToast(
        "celebration",
        `${pendingList.length} missões aprovadas (+${totalPointsNow} pts)`,
        `Saldo oficial atualizado para ${summary.currentPoints} pts.`
      );
    } catch (e) {
      console.error("Error approving all points:", e);
      addToast("error", "Erro na aprovação em lote", "Verifique sua conexão e tente novamente.");
    }
  };

  const handleRejectPoints = async (approvalId: string, feedback?: string) => {
    const req = approvals.find((a) => a.id === approvalId);
    if (!req || req.status !== "pending") return;

    const trimmedFeedback = feedback?.trim();
    const resolvedBy = session?.name || "Pais";

    try {
      await updateDoc(doc(db, "approvals", approvalId), {
        status: "rejected",
        resolvedAt: new Date().toISOString(),
        resolvedBy,
        ...(trimmedFeedback ? { parentFeedback: trimmedFeedback } : {}),
      });

      const targetMission = missions.find((m) => m.id === req.missionId);
      if (targetMission) {
        await updateDoc(doc(db, "missions", req.missionId), {
          completed: false,
          completedAt: null,
          completedSubtasks: targetMission.subtasks
            ? targetMission.subtasks.map(() => false)
            : [],
        });
      }

      await logActivity(
        "points_added",
        `Solicitou revisão da missão "${req.missionTitle}" (${formatShortDateBR(req.date)})${trimmedFeedback ? ` — Recado: "${trimmedFeedback}"` : ""}`,
        0,
        req.missionIcon
      );
      addToast(
        "info",
        "Missão reaberta para revisão",
        trimmedFeedback
          ? "Recado enviado ao painel do explorador."
          : `"${req.missionTitle}" voltou para a lista do dia.`
      );
    } catch (e) {
      console.error("Error rejecting points:", e);
      addToast("error", "Erro ao recusar missão", "Tente novamente em instantes.");
    }
  };

  const handleAddPointAdjustment = async (payload: {
    amount: number;
    reason: string;
    icon: string;
  }) => {
    if (!isParent) {
      addToast("error", "Acesso restrito", "Apenas pais/responsáveis podem lançar ajustes.");
      return;
    }

    const newAdj: PointAdjustment = {
      id: `adj_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      date: getLocalDateString(),
      amount: payload.amount,
      reason: payload.reason,
      createdByName: session?.name || "Pais",
      createdByRole: session?.role === "mae" ? "mae" : "pai",
      icon: payload.icon || (payload.amount > 0 ? "🌟" : "⚖️"),
    };

    try {
      await setDoc(doc(db, "pointAdjustments", newAdj.id), newAdj);
      await syncAndRecalculatePoints();
      await logActivity(
        "point_adjustment",
        `${payload.amount > 0 ? "Bônus" : "Ajuste"} (${payload.amount > 0 ? "+" : ""}${payload.amount} pts): ${payload.reason}`,
        payload.amount,
        newAdj.icon
      );
      if (payload.amount > 0) {
        playPointsApprovedSound();
      } else {
        playClickSound();
      }
      addToast(
        payload.amount > 0 ? "celebration" : "info",
        payload.amount > 0
          ? `Bônus de +${payload.amount} pts registrado`
          : `Ajuste de ${payload.amount} pts registrado`,
        payload.reason
      );
    } catch (e) {
      console.error("Add point adjustment error:", e);
      addToast("error", "Erro ao registrar lançamento", "Verifique sua conexão e tente novamente.");
    }
  };

  const handleClaimTabletBonus = async () => {
    const todayStr = getLocalDateString();
    if (effectiveProfile.tabletBonusClaimedDate === todayStr) return;

    const bonusAdj: PointAdjustment = {
      id: `adj_tablet_${todayStr}_${Date.now()}`,
      timestamp: new Date().toISOString(),
      date: todayStr,
      amount: 10,
      reason: "Super meta diária do Tablet (+10 pts)",
      createdByName: "Sistema",
      createdByRole: "pai",
      icon: "📱",
    };

    try {
      await setDoc(doc(db, "pointAdjustments", bonusAdj.id), bonusAdj);
      await updateDoc(doc(db, "profiles", "bernardo"), {
        tabletBonusClaimedDate: todayStr,
      });
      await syncAndRecalculatePoints();
      await logActivity(
        "point_adjustment",
        "Resgatou o bônus de +10 pts da Super Meta do Tablet Diário.",
        10,
        "📱"
      );
      playPointsApprovedSound();
      addToast("celebration", "+10 pontos de bônus!", "Super meta do Tablet registrada no extrato.");
    } catch (e) {
      console.error("Claim tablet bonus error:", e);
      addToast("error", "Erro ao resgatar bônus", "Tente novamente em instantes.");
    }
  };

  const handleClaimReward = async (rewardId: string, cost: number) => {
    if (effectiveProfile.currentPoints < cost) {
      addToast("error", "Saldo insuficiente", "Complete mais missões para resgatar este prêmio.");
      return;
    }

    const reward = rewards.find((r) => r.id === rewardId);
    if (!reward) return;

    try {
      const newRedemption: RedemptionLog = {
        id: `red_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        timestamp: new Date().toISOString(),
        rewardId,
        rewardTitle: reward.title,
        rewardIcon: reward.icon,
        cost,
        kidName: effectiveProfile.name,
        status: "pending",
        category: "reward",
      };
      await setDoc(doc(db, "redemptions", newRedemption.id), newRedemption);
      await updateDoc(doc(db, "rewards", rewardId), {
        claimedCount: (reward.claimedCount || 0) + 1,
      });
      await syncAndRecalculatePoints();
      await logActivity("reward_claimed", `Resgatou o prêmio "${reward.title}"`, -cost, reward.icon);
      playRewardClaimedSound();
      addToast(
        "celebration",
        "Prêmio resgatado!",
        `"${reward.title}" foi enviado para a fila de entrega dos pais.`
      );
    } catch (e) {
      console.error("Claim reward error:", e);
      addToast("error", "Erro ao resgatar prêmio", "Verifique sua conexão e tente novamente.");
    }
  };

  const handleSetDreamGoal = async (rewardId: string) => {
    const nextGoalId = effectiveProfile.dreamGoalRewardId === rewardId ? "" : rewardId;
    const reward = rewards.find((r) => r.id === rewardId);
    try {
      await updateDoc(doc(db, "profiles", "bernardo"), {
        dreamGoalRewardId: nextGoalId,
      });
      playClickSound();
      addToast(
        "info",
        nextGoalId ? "Meta dos Sonhos definida" : "Meta dos Sonhos removida",
        nextGoalId && reward
          ? `"${reward.title}" agora aparece na sua central de missões.`
          : "Você pode escolher outra recompensa favorita quando quiser."
      );
    } catch (e) {
      console.error("Set dream goal error:", e);
    }
  };

  const handlePurchaseBattlePass = () => {
    const currentMonthKey = xpEconomy.currentMonthKey;
    const seasonLabel = getSeasonDisplayNamePT(currentMonthKey);
    const price = xpEconomy.battlePassPrice;

    if (xpEconomy.hasPremiumPassThisMonth) {
      addToast("info", "Passe Premium já ativo!", `Você já desbloqueou o Passe de ${seasonLabel}.`);
      return;
    }

    if (effectiveProfile.currentPoints < price) {
      addToast(
        "error",
        "Moedas insuficientes",
        `Faltam ${price - effectiveProfile.currentPoints} moedas para ativar o Passe Premium de ${seasonLabel}.`
      );
      return;
    }

    handleRequestConfirm({
      title: `Ativar Passe Premium de ${seasonLabel}?`,
      description: `Investimento único de ${price} moedas neste mês. Você libera instantaneamente todos os itens Premium (Avatares, Temas, Rastros da Nave, Títulos e Baús Misteriosos) conforme acumula XP!`,
      confirmLabel: `Ativar por ${price} moedas`,
      onConfirm: async () => {
        try {
          const redemption: RedemptionLog = {
            id: `bp_${currentMonthKey}_${Date.now()}`,
            timestamp: new Date().toISOString(),
            rewardId: `battle_pass_${currentMonthKey}`,
            rewardTitle: `Passe de Batalha Premium (${seasonLabel})`,
            rewardIcon: "👑",
            cost: price,
            kidName: effectiveProfile.name,
            status: "delivered",
            deliveredAt: new Date().toISOString(),
            category: "battle_pass",
            itemId: currentMonthKey,
          };
          await setDoc(doc(db, "redemptions", redemption.id), redemption);

          const updatedMonths = Array.from(
            new Set([...(effectiveProfile.premiumPassMonths || []), currentMonthKey])
          );
          await updateDoc(doc(db, "profiles", "bernardo"), {
            premiumPassMonths: updatedMonths,
          });

          await syncAndRecalculatePoints();
          await logActivity(
            "battle_pass_purchased",
            `Ativou o Passe de Batalha Premium de ${seasonLabel}`,
            -price,
            "👑"
          );
          playRewardClaimedSound();
          addToast(
            "celebration",
            "Passe Premium Ativado!",
            `A trilha dourada de ${seasonLabel} está liberada. Resgate seus prêmios!`
          );
        } catch (e) {
          console.error("Purchase battle pass error:", e);
          addToast("error", "Erro ao ativar o Passe", "Verifique sua conexão e tente novamente.");
        }
      },
    });
  };

  const activePassId: BattlePassSeasonId =
    effectiveProfile.activePassId || "christmas_2026";

  const handleSelectPassSeason = async (seasonId: BattlePassSeasonId) => {
    playClickSound();
    try {
      await updateDoc(doc(db, "profiles", "bernardo"), {
        activePassId: seasonId,
      });
    } catch (e) {
      console.error("Select pass season error:", e);
    }
  };

  const handleClaimPassReward = async (
    seasonId: BattlePassSeasonId,
    tierNumber: number,
    track: "free" | "premium",
    slot: BattlePassRewardSlot
  ): Promise<MysteryChestResult | null> => {
    const seasonMeta = BATTLE_PASS_SEASONS[seasonId];
    const tierObj = seasonMeta.tiers.find((t) => t.tier === tierNumber);
    if (!tierObj) return null;

    const isChristmas = seasonId === "christmas_2026";
    const seasonXp = isChristmas ? xpEconomy.christmasXp : xpEconomy.monthlyXp;

    if (seasonXp < tierObj.requiredMonthlyXp) {
      addToast(
        "info",
        "XP insuficiente",
        `Alcance ${tierObj.requiredMonthlyXp} XP nesta temporada para liberar o Patamar ${tierNumber}.`
      );
      return null;
    }

    if (
      track === "premium" &&
      !seasonMeta.isFreePremiumGift &&
      !xpEconomy.hasPremiumPassThisMonth
    ) {
      addToast("info", "Trilha Premium", "Ative o Passe Premium deste mês para resgatar este item.");
      return null;
    }

    const currentMonthKey = xpEconomy.currentMonthKey;
    const claimPrefix = isChristmas ? "christmas_2026" : currentMonthKey;
    const claimKey = `${claimPrefix}:${slot.slotKey}`;
    const existingClaims = effectiveProfile.claimedPassRewards || [];
    if (existingClaims.includes(claimKey)) {
      return null;
    }

    const unlockedSet = new Set<string>([
      "avatar_cadet",
      "theme_lunar",
      "trail_solar",
      "title_piloto",
      ...(effectiveProfile.unlockedCosmetics || []),
    ]);

    try {
      const nextClaims = [...existingClaims, claimKey];

      if (slot.kind === "chest") {
        const result = rollMysteryChestReward(
          Array.from(unlockedSet),
          slot.chestMinXp ?? 40,
          slot.chestMaxXp ?? 90,
          isChristmas
        );
        if (result.unlockedItem) {
          unlockedSet.add(result.unlockedItem.id);
        }

        const chestEvent: XpEvent = {
          id: `xp_chest_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          timestamp: new Date().toISOString(),
          date: getLocalDateString(),
          monthKey: currentMonthKey,
          source: "chest",
          amount: result.xpBonus,
          label: `${slot.title} (${seasonMeta.shortLabel} · Patamar ${tierNumber})`,
          icon: "🎁",
          seasonId,
        };
        await setDoc(doc(db, "xpEvents", chestEvent.id), chestEvent);
        await updateDoc(doc(db, "profiles", "bernardo"), {
          claimedPassRewards: nextClaims,
          unlockedCosmetics: Array.from(unlockedSet),
        });
        await logActivity(
          "battle_pass_claimed",
          `Abriu ${slot.title} em ${seasonMeta.shortLabel} (+${result.xpBonus} XP${result.unlockedItem ? ` + ${result.unlockedItem.label}` : ""})`,
          0,
          "🎁"
        );
        if (isChristmas) playChristmasJingleChime();
        else playChestOpenSound();
        return result;
      }

      if (slot.itemId) {
        unlockedSet.add(slot.itemId);
      }

      await updateDoc(doc(db, "profiles", "bernardo"), {
        claimedPassRewards: nextClaims,
        unlockedCosmetics: Array.from(unlockedSet),
      });
      await logActivity(
        "battle_pass_claimed",
        `Resgatou em ${seasonMeta.shortLabel} (Patamar ${tierNumber}): ${slot.title}`,
        0,
        slot.icon
      );
      if (isChristmas) playChristmasJingleChime();
      else playPointsApprovedSound();
      addToast(
        "celebration",
        isChristmas ? "Presente de Natal resgatado!" : "Item resgatado no Passe!",
        `${slot.title} já foi enviado para o seu Hangar.`
      );
      return null;
    } catch (e) {
      console.error("Claim pass reward error:", e);
      addToast("error", "Erro ao resgatar item", "Verifique sua conexão e tente novamente.");
      return null;
    }
  };

  const handleCompleteMinigameRun = async (payload: {
    score: number;
    meteorsDestroyed: number;
    starsCollected: number;
    chestsCaught: number;
    bossesDefeated?: number;
    rawXpEarned: number;
    arenaMode: "christmas" | "classic";
  }): Promise<{ awardedXp: number; newRecord: boolean }> => {
    const awardedXp = Math.max(
      0,
      Math.min(Math.round(payload.rawXpEarned), xpEconomy.remainingMinigameXpToday)
    );
    const prevRecord = effectiveProfile.minigameHighScore || 0;
    const newRecord = payload.score > prevRecord;
    const currentMonthKey = getCurrentMonthKey();
    const isHolidayRun = payload.arenaMode === "christmas";
    const bossesDefeated = payload.bossesDefeated || 0;
    const runTitle = isHolidayRun ? "Batalha de Neve do Noel" : "Corrida de Meteoros";
    const runIcon = isHolidayRun ? "🎄" : "🚀";
    const bossTag =
      bossesDefeated > 0
        ? ` · ${bossesDefeated} chefão${bossesDefeated > 1 ? "s" : ""} derrotado${bossesDefeated > 1 ? "s" : ""}`
        : "";

    try {
      if (awardedXp > 0) {
        const xpEv: XpEvent = {
          id: `xp_game_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          timestamp: new Date().toISOString(),
          date: getLocalDateString(),
          monthKey: currentMonthKey,
          source: "minigame",
          amount: awardedXp,
          label: `${runTitle} (${payload.score} pts${bossTag})`,
          icon: runIcon,
          arenaMode: payload.arenaMode,
          ...(isHolidayRun ? { seasonId: "christmas_2026" as const } : {}),
          ...(bossesDefeated > 0 ? { bossesDefeated } : {}),
        };
        await setDoc(doc(db, "xpEvents", xpEv.id), xpEv);
      }

      if (newRecord) {
        await updateDoc(doc(db, "profiles", "bernardo"), {
          minigameHighScore: payload.score,
        });
      }

      if (awardedXp > 0 || newRecord || bossesDefeated > 0) {
        await logActivity(
          "minigame_played",
          `Jogou ${runTitle}: ${payload.score} pts${bossTag}${awardedXp > 0 ? ` (+${awardedXp} XP)` : ""}${newRecord ? " · Novo Recorde!" : ""}`,
          0,
          runIcon
        );
      }

      if (newRecord && awardedXp > 0) {
        addToast(
          "celebration",
          `Novo Recorde: ${payload.score} pts!`,
          `Você ganhou +${awardedXp} XP${bossTag} para o seu Passe!`
        );
      } else if (awardedXp > 0) {
        addToast(
          "success",
          `+${awardedXp} XP conquistados!`,
          isHolidayRun
            ? `Seu Passe Natal Galáctico e nível do Trenó subiram${bossTag}!`
            : "Seu Passe de Batalha e nível espacial subiram!"
        );
      }
    } catch (e) {
      console.error("Complete minigame run error:", e);
    }

    return { awardedXp, newRecord };
  };

  const handleOpenMinigameChest = async (
    arenaMode: "christmas" | "classic"
  ): Promise<MysteryChestResult> => {
    const isHolidayChest = arenaMode === "christmas";
    const unlockedSet = new Set<string>([
      "avatar_cadet",
      "theme_lunar",
      "trail_solar",
      "title_piloto",
      ...(effectiveProfile.unlockedCosmetics || []),
    ]);

    const result = rollMysteryChestReward(
      Array.from(unlockedSet),
      30,
      75,
      isHolidayChest
    );
    const currentMonthKey = getCurrentMonthKey();

    try {
      if (result.unlockedItem) {
        unlockedSet.add(result.unlockedItem.id);
        await updateDoc(doc(db, "profiles", "bernardo"), {
          unlockedCosmetics: Array.from(unlockedSet),
        });
      }

      const chestEvent: XpEvent = {
        id: `xp_game_chest_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        timestamp: new Date().toISOString(),
        date: getLocalDateString(),
        monthKey: currentMonthKey,
        source: "chest",
        amount: result.xpBonus,
        label: isHolidayChest
          ? "Presente de Natal do Minigame"
          : "Baú Espacial do Minigame",
        icon: "🎁",
        arenaMode,
        ...(isHolidayChest ? { seasonId: "christmas_2026" as const } : {}),
      };
      await setDoc(doc(db, "xpEvents", chestEvent.id), chestEvent);
      await logActivity(
        "battle_pass_claimed",
        `Abriu ${isHolidayChest ? "Presente de Natal" : "Baú Espacial"} do Minigame (+${result.xpBonus} XP${result.unlockedItem ? ` + ${result.unlockedItem.label}` : ""})`,
        0,
        "🎁"
      );
      if (isHolidayChest) playChristmasJingleChime();
      else playChestOpenSound();
    } catch (e) {
      console.error("Open minigame chest error:", e);
    }

    return result;
  };

  const handleEquipAvatar = async (avatarId: string) => {
    try {
      await updateDoc(doc(db, "profiles", "bernardo"), {
        activeAvatarId: avatarId,
      });
      playClickSound();
      addToast("info", "Avatar equipado", "Seu novo personagem espacial já está ativo.");
    } catch (e) {
      console.error("Equip avatar error:", e);
    }
  };

  const handleEquipTheme = async (themeId: SpaceThemeId) => {
    try {
      await updateDoc(doc(db, "profiles", "bernardo"), {
        activeThemeId: themeId,
      });
      playClickSound();
      addToast("info", "Tema espacial aplicado", "O visual do painel foi atualizado.");
    } catch (e) {
      console.error("Equip theme error:", e);
    }
  };

  const handleEquipShipTrail = async (trailId: string) => {
    const trail = getShipTrailById(trailId);
    try {
      await updateDoc(doc(db, "profiles", "bernardo"), {
        activeShipTrailId: trailId,
      });
      playClickSound();
      addToast("info", "Pintura & Rastro equipados", `${trail.name} já está pronto no minigame da nave!`);
    } catch (e) {
      console.error("Equip ship trail error:", e);
    }
  };

  const handleEquipTitle = async (titleId: string) => {
    const titleObj = getProfileTitleById(titleId);
    try {
      await updateDoc(doc(db, "profiles", "bernardo"), {
        activeTitleId: titleId,
      });
      playClickSound();
      addToast("info", "Título equipado", `"${titleObj.label}" agora aparece no seu perfil!`);
    } catch (e) {
      console.error("Equip title error:", e);
    }
  };

  const handleDismissFeedback = async (approvalId: string) => {
    const existing = effectiveProfile.readFeedbackIds || [];
    if (existing.includes(approvalId)) return;
    const updated = [...existing, approvalId].slice(-120);
    try {
      await updateDoc(doc(db, "profiles", "bernardo"), {
        readFeedbackIds: updated,
      });
      playClickSound();
    } catch (e) {
      console.error("Dismiss feedback error:", e);
    }
  };

  // Missions CRUD
  const handleAddMission = async (
    newMission: Omit<Mission, "id" | "completed" | "completedSubtasks">
  ) => {
    const id = `m_${Date.now()}`;
    const mission: Mission = {
      ...newMission,
      id,
      completed: false,
      completedSubtasks: newMission.subtasks?.map(() => false) || [],
      createdBy: session?.role === "mae" ? "mae" : session?.role === "pai" ? "pai" : "default",
    };
    try {
      await setDoc(doc(db, "missions", id), mission);
      await logActivity(
        "mission_added",
        `Cadastrou nova missão: "${newMission.title}"`,
        newMission.points,
        newMission.icon
      );
      addToast("success", "Missão criada", `"${newMission.title}" adicionada à rotina.`);
    } catch (e) {
      console.error("Add mission error:", e);
      addToast("error", "Erro ao criar missão", "Tente novamente em instantes.");
    }
  };

  const handleUpdateMission = async (updatedMission: Mission) => {
    try {
      await setDoc(doc(db, "missions", updatedMission.id), updatedMission);
      await logActivity(
        "mission_added",
        `Atualizou a missão: "${updatedMission.title}"`,
        updatedMission.points,
        updatedMission.icon
      );
      addToast("success", "Missão atualizada", `Alterações em "${updatedMission.title}" salvas.`);
    } catch (e) {
      console.error("Update mission error:", e);
      addToast("error", "Erro ao atualizar missão", "Tente novamente em instantes.");
    }
  };

  const handleDeleteMission = async (missionId: string) => {
    const targetMission = missions.find((m) => m.id === missionId);
    try {
      await deleteDoc(doc(db, "missions", missionId));
      if (targetMission) {
        await logActivity(
          "mission_added",
          `Removeu a missão: "${targetMission.title}"`,
          0,
          targetMission.icon
        );
      }
      addToast("info", "Missão removida", targetMission ? `"${targetMission.title}" foi excluída.` : undefined);
    } catch (e) {
      console.error("Delete mission error:", e);
      addToast("error", "Erro ao excluir missão", "Tente novamente em instantes.");
    }
  };

  // Rewards CRUD
  const handleAddReward = async (newReward: Omit<Reward, "id" | "claimedCount">) => {
    const id = `r_${Date.now()}`;
    const reward: Reward = {
      ...newReward,
      id,
      claimedCount: 0,
      createdBy: session?.role === "mae" ? "mae" : session?.role === "pai" ? "pai" : "default",
    };
    try {
      await setDoc(doc(db, "rewards", id), reward);
      await logActivity(
        "reward_added",
        `Cadastrou novo prêmio: "${newReward.title}"`,
        -newReward.cost,
        newReward.icon
      );
      addToast("success", "Prêmio criado", `"${newReward.title}" já está disponível na loja.`);
    } catch (e) {
      console.error("Add reward error:", e);
      addToast("error", "Erro ao criar prêmio", "Tente novamente em instantes.");
    }
  };

  const handleUpdateReward = async (updatedReward: Reward) => {
    try {
      await setDoc(doc(db, "rewards", updatedReward.id), updatedReward);
      await logActivity(
        "reward_added",
        `Atualizou o prêmio: "${updatedReward.title}"`,
        -updatedReward.cost,
        updatedReward.icon
      );
      addToast("success", "Prêmio atualizado", `"${updatedReward.title}" salvo na loja.`);
    } catch (e) {
      console.error("Update reward error:", e);
      addToast("error", "Erro ao atualizar prêmio", "Tente novamente em instantes.");
    }
  };

  const handleDeleteReward = async (rewardId: string) => {
    const targetReward = rewards.find((r) => r.id === rewardId);
    try {
      await deleteDoc(doc(db, "rewards", rewardId));
      if (targetReward) {
        await logActivity(
          "reward_added",
          `Removeu o prêmio: "${targetReward.title}"`,
          0,
          targetReward.icon
        );
      }
      addToast("info", "Prêmio removido", targetReward ? `"${targetReward.title}" foi excluído.` : undefined);
    } catch (e) {
      console.error("Delete reward error:", e);
      addToast("error", "Erro ao excluir prêmio", "Tente novamente em instantes.");
    }
  };

  const handleResetMissions = async () => {
    if (!isParent) {
      addToast("error", "Acesso restrito", "Apenas pais/responsáveis podem reiniciar o dia.");
      return;
    }
    try {
      await Promise.all(
        missions.map((m) =>
          updateDoc(doc(db, "missions", m.id), {
            completed: false,
            completedAt: null,
            completedSubtasks:
              m.subtasks && m.subtasks.length > 0 ? m.subtasks.map(() => false) : [],
          })
        )
      );
      await updateDoc(doc(db, "profiles", "bernardo"), {
        lastResetDate: getLocalDateString(),
      });
      await logActivity("points_added", "Reiniciou manualmente o progresso das missões do dia.", 0, "🔄");
      addToast("success", "Missões reiniciadas", "O checklist diário foi zerado sem alterar o saldo.");
    } catch (e) {
      console.error("Error resetting missions:", e);
      addToast("error", "Erro ao reiniciar missões", "Tente novamente em instantes.");
    }
  };

  const handleRestoreDefaultMissions = async () => {
    if (!isParent) {
      addToast("error", "Acesso restrito", "Apenas pais/responsáveis podem restaurar o padrão.");
      return;
    }
    try {
      const missionsSnap = await getDocs(collection(db, "missions"));
      await Promise.all(missionsSnap.docs.map((d) => deleteDoc(doc(db, "missions", d.id))));
      await Promise.all(DEFAULT_MISSIONS.map((m) => setDoc(doc(db, "missions", m.id), m)));
      await logActivity("points_added", "Restaurou as missões diárias para o padrão inicial.", 0, "🔄");
      addToast("success", "Padrão restaurado", "As missões originais foram recarregadas.");
    } catch (e) {
      console.error("Error restoring default missions:", e);
      addToast("error", "Erro ao restaurar missões", "Tente novamente em instantes.");
    }
  };

  const handleUpdateKidProfile = async (updates: Partial<KidProfile>) => {
    if (!isParent) {
      addToast("error", "Acesso restrito", "Apenas pais/responsáveis podem editar o perfil.");
      return;
    }
    try {
      const cleanUpdates: Partial<KidProfile> = { ...updates };
      // Never allow profile settings form to silently zero out ledger-derived points
      delete cleanUpdates.currentPoints;
      delete cleanUpdates.totalPointsAllTime;

      await updateDoc(doc(db, "profiles", "bernardo"), cleanUpdates);
      await logActivity(
        "points_added",
        `Atualizou os dados do perfil de ${updates.name || effectiveProfile.name}`,
        0,
        updates.avatar || "🧑‍🚀"
      );
      addToast("success", "Perfil atualizado", "As preferências foram salvas.");
    } catch (e) {
      console.error("Error updating kid profile:", e);
      addToast("error", "Erro ao atualizar perfil", "Tente novamente em instantes.");
    }
  };

  const handleRecalculatePointsFromHistory = async () => {
    if (!isParent) {
      addToast("error", "Acesso restrito", "Apenas pais/responsáveis podem sincronizar o extrato.");
      return;
    }
    try {
      const { summary, streak } = await syncAndRecalculatePoints();
      await logActivity(
        "points_added",
        `Recalculou o extrato oficial (${summary.approvedMissionsCount} missões, ${summary.netAdjustmentsTotal >= 0 ? "+" : ""}${summary.netAdjustmentsTotal} pts ajustes, ${summary.totalRedeemed} pts resgatados) → Saldo: ${summary.currentPoints} pts.`,
        0,
        "🔄"
      );
      addToast(
        "success",
        "Extrato sincronizado com sucesso",
        `${summary.approvedMissionsCount} missões · Saldo: ${summary.currentPoints} pts · Ofensiva: ${streak} dias.`
      );
    } catch (e) {
      console.error("Erro ao recalcular pontos:", e);
      addToast("error", "Erro ao sincronizar extrato", "Verifique sua conexão e tente novamente.");
    }
  };

  const handleUpdateRedemptionStatus = async (
    redemptionId: string,
    status: "pending" | "delivered" | "rejected"
  ) => {
    try {
      await updateDoc(doc(db, "redemptions", redemptionId), {
        status,
        deliveredAt: status === "delivered" ? new Date().toISOString() : null,
        resolvedAt: status === "rejected" ? new Date().toISOString() : null,
      });

      const r = redemptions.find((x) => x.id === redemptionId);
      if (r) {
        if (status === "rejected") {
          const reward = rewards.find((x) => x.id === r.rewardId);
          if (reward) {
            await updateDoc(doc(db, "rewards", r.rewardId), {
              claimedCount: Math.max(0, (reward.claimedCount || 0) - 1),
            });
          }
        }
        await syncAndRecalculatePoints();

        const statusText =
          status === "delivered"
            ? "entregue"
            : status === "rejected"
            ? "cancelado com devolução dos pontos"
            : "pendente";

        await logActivity(
          "redemption_status",
          `Marcou o prêmio "${r.rewardTitle}" como ${statusText}`,
          status === "rejected" ? r.cost : 0,
          r.rewardIcon
        );
        addToast(
          status === "delivered" ? "success" : "info",
          status === "delivered"
            ? "Prêmio marcado como entregue"
            : "Resgate cancelado e pontos devolvidos",
          r.rewardTitle
        );
      }
    } catch (e) {
      console.error("Update redemption status error:", e);
      addToast("error", "Erro ao atualizar entrega", "Tente novamente em instantes.");
    }
  };

  const handleClearLogs = async () => {
    if (!isParent) return;
    try {
      // Only clear activity feed logs — NEVER delete redemptions, which belong to the permanent ledger!
      await Promise.all(
        activityLogs.map((log) => deleteDoc(doc(db, "activityLogs", log.id)))
      );
      addToast("info", "Feed de atividades limpo", "O extrato oficial de pontos permanece intacto.");
    } catch (e) {
      console.error("Clear logs error:", e);
      addToast("error", "Erro ao limpar registros", "Tente novamente em instantes.");
    }
  };

  const handleTabClick = (tab: AppTab) => {
    playClickSound();
    if (tab === "pais" && !isParent) {
      setActiveTab("hoje");
    } else {
      setActiveTab(tab);
    }
  };

  const handleSignOut = () => {
    playClickSound();
    setSession(null);
    setActiveTab("hoje");
  };

  // Pending counts for Parent nav indicator
  const pendingApprovalsCount = useMemo(
    () => approvals.filter((a) => a.status === "pending").length,
    [approvals]
  );
  const pendingPhysicalRedemptionsCount = useMemo(
    () =>
      redemptions.filter(
        (r) =>
          r.status === "pending" &&
          r.category !== "cosmetic" &&
          r.category !== "battle_pass"
      ).length,
    [redemptions]
  );
  const totalParentBadgeCount =
    pendingApprovalsCount + pendingPhysicalRedemptionsCount;

  // Unauthenticated view: Full-bleed Christmas North Pole Login
  if (!session) {
    return (
      <div className="min-h-screen bg-canvas text-ink relative" id="app-root">
        <HolidaySnowfallOverlay />
        <div className="fixed top-0 inset-x-0 z-30 pointer-events-none">
          <ChristmasLightsGarland />
        </div>
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
        <LoginScreen
          users={users}
          onLogin={(userSession) => {
            setSession(userSession);
            setActiveTab(userSession.role === "kid" ? "hoje" : "pais");
          }}
        />
      </div>
    );
  }

  const navItems: {
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    badge?: number;
    parentOnly?: boolean;
  }[] = [
    {
      id: "hoje",
      label: "Missões",
      mobileLabel: "Missões",
      icon: <Compass className="w-5 h-5" />,
    },
    {
      id: "recompensas",
      label: "Passe & Loja",
      mobileLabel: "Passe",
      icon: <ShoppingBag className="w-5 h-5" />,
      badge: xpEconomy.unclaimedRewardsCount,
    },
    {
      id: "jogar",
      label: "Jogar",
      mobileLabel: "Jogar",
      icon: <Gamepad2 className="w-5 h-5" />,
    },
    {
      id: "progresso",
      label: "Progresso",
      mobileLabel: "Progresso",
      icon: <BarChart3 className="w-5 h-5" />,
    },
    ...(isParent
      ? [
          {
            id: "pais" as AppTab,
            label: "Painel dos Pais",
            mobileLabel: "Pais",
            icon: <ShieldCheck className="w-5 h-5" />,
            badge: totalParentBadgeCount,
            parentOnly: true,
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col relative" id="app-root">
      <HolidaySnowfallOverlay />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      <ConfirmDialog config={confirmConfig} onClose={() => setConfirmConfig(null)} />

      {/* Top Navigation Bar (Desktop 3-zone + Compact Mobile Header + Pinned Fairy Lights) */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b-2 border-line relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleTabClick(isParent && activeTab === "pais" ? "pais" : "hoje")}
            className="flex items-center gap-2.5 text-left shrink-0"
          >
            <div className="w-10 h-10 rounded-2xl bg-red-600 text-amber-300 flex items-center justify-center shadow-[0_3px_0_0_#991b1b] border border-amber-300/60 shrink-0">
              <Snowflake className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-ink whitespace-nowrap">
              Focus Kids
            </span>
          </button>

          {/* Zone 2: Desktop Primary Navigation */}
          <nav
            className="hidden md:flex items-center gap-2"
            aria-label="Navegação principal"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabClick(item.id)}
                  className={`btn-game min-h-[42px] px-4 rounded-2xl text-sm font-display font-bold flex items-center gap-2 whitespace-nowrap ${
                    isActive
                      ? "btn-game-primary"
                      : "text-ink-muted hover:text-ink hover:bg-surface-subtle"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-lg bg-danger text-white text-[11px] font-mono font-bold flex items-center justify-center tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Dual-Economy Balance Summary & Account Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setStoreInitialSection("rewards");
                handleTabClick("recompensas");
              }}
              className="btn-game btn-game-gold min-h-[40px] px-3 rounded-2xl font-display text-sm font-bold flex items-center gap-1.5 tabular-nums whitespace-nowrap"
              title="Moedas Reais para prêmios da família"
            >
              <Star className="w-4 h-4 fill-current shrink-0" />
              <span>{effectiveProfile.currentPoints}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStoreInitialSection("pass");
                handleTabClick("recompensas");
              }}
              className={`btn-game min-h-[40px] px-3 rounded-2xl font-display text-sm font-bold hidden sm:flex items-center gap-1 tabular-nums whitespace-nowrap ${
                activePassId === "christmas_2026"
                  ? "bg-red-600 hover:bg-red-500 text-white shadow-[0_3px_0_0_#991b1b]"
                  : "btn-game-primary"
              }`}
              title={
                activePassId === "christmas_2026"
                  ? "XP do Passe Especial Natal Galáctico"
                  : "XP do Passe Espacial do Mês"
              }
            >
              {activePassId === "christmas_2026" ? (
                <Snowflake className="w-4 h-4 shrink-0" />
              ) : (
                <Zap className="w-4 h-4 fill-current shrink-0" />
              )}
              <span>
                {activePassId === "christmas_2026"
                  ? `${xpEconomy.christmasXp} XP`
                  : `${xpEconomy.monthlyXp} XP`}
              </span>
            </button>

            <div className="hidden lg:flex items-center gap-2 pl-2 border-l-2 border-line">
              {session.role === "kid" ? (
                <ExplorerAvatar
                  activeAvatarId={effectiveProfile.activeAvatarId}
                  fallbackEmoji={effectiveProfile.avatar}
                  name={effectiveProfile.name}
                  size="sm"
                />
              ) : (
                <span className="w-9 h-9 rounded-xl bg-surface-subtle border-2 border-line flex items-center justify-center text-base">
                  {session.avatar}
                </span>
              )}
              <span className="text-xs font-bold text-ink max-w-[100px] truncate">
                {session.name}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="btn-game btn-game-neutral min-h-[40px] px-3 rounded-2xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              aria-label="Sair da conta"
              title="Sair"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
        {/* Hanging Christmas Fairy Lights pinned cleanly below header edge (zero layout shift!) */}
        <div className="absolute inset-x-0 top-full pointer-events-none">
          <ChristmasLightsGarland />
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 md:pb-10">
        {activeTab === "hoje" && (
          <KidDashboard
            missions={missions}
            rewards={rewards}
            profile={effectiveProfile}
            approvals={approvals}
            currentStreak={calendarData.currentStreak}
            xpEconomy={xpEconomy}
            onToggleSubtask={handleToggleSubtask}
            onCompleteMission={handleCompleteMission}
            onClaimTabletBonus={handleClaimTabletBonus}
            onDismissFeedback={handleDismissFeedback}
            onNavigateToStore={() => {
              setStoreInitialSection("rewards");
              handleTabClick("recompensas");
            }}
            onNavigateToPass={() => {
              setStoreInitialSection("pass");
              handleTabClick("recompensas");
            }}
            onNavigateToGame={() => handleTabClick("jogar")}
          />
        )}

        {activeTab === "recompensas" && (
          <RewardStore
            rewards={rewards}
            profile={effectiveProfile}
            xpEconomy={xpEconomy}
            activePassId={activePassId}
            initialSection={storeInitialSection}
            onSelectPassSeason={handleSelectPassSeason}
            onClaimReward={handleClaimReward}
            onSetDreamGoal={handleSetDreamGoal}
            onPurchaseBattlePass={handlePurchaseBattlePass}
            onClaimPassReward={handleClaimPassReward}
            onEquipAvatar={handleEquipAvatar}
            onEquipTheme={handleEquipTheme}
            onEquipShipTrail={handleEquipShipTrail}
            onEquipTitle={handleEquipTitle}
          />
        )}

        {activeTab === "jogar" && (
          <SpaceshipMinigame
            profile={effectiveProfile}
            xpEconomy={xpEconomy}
            onCompleteMinigameRun={handleCompleteMinigameRun}
            onOpenMinigameChest={handleOpenMinigameChest}
            onGoToHangar={() => {
              setStoreInitialSection("hangar");
              handleTabClick("recompensas");
            }}
          />
        )}

        {activeTab === "progresso" && (
          <ProgressReport
            profile={effectiveProfile}
            ledger={ledger}
            calendarData={calendarData}
            periodPerf={periodPerf}
            xpEconomy={xpEconomy}
          />
        )}

        {activeTab === "pais" && isParent && (
          <ParentPanel
            missions={missions}
            rewards={rewards}
            profile={effectiveProfile}
            users={users}
            session={session}
            activityLogs={activityLogs}
            redemptions={redemptions}
            approvals={approvals}
            pointAdjustments={pointAdjustments}
            ledger={ledger}
            calendarData={calendarData}
            periodPerf={periodPerf}
            xpEconomy={xpEconomy}
            onAddMission={handleAddMission}
            onUpdateMission={handleUpdateMission}
            onDeleteMission={handleDeleteMission}
            onAddReward={handleAddReward}
            onUpdateReward={handleUpdateReward}
            onDeleteReward={handleDeleteReward}
            onResetMissions={handleResetMissions}
            onRestoreDefaultMissions={handleRestoreDefaultMissions}
            onUpdateKidProfile={handleUpdateKidProfile}
            onAddUser={handleAddUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
            onUpdateRedemptionStatus={handleUpdateRedemptionStatus}
            onClearLogs={handleClearLogs}
            onApprovePoints={handleApprovePoints}
            onApproveAllPoints={handleApproveAllPoints}
            onRejectPoints={handleRejectPoints}
            onAddPointAdjustment={handleAddPointAdjustment}
            onRecalculatePointsFromHistory={handleRecalculatePointsFromHistory}
            onRequestConfirm={handleRequestConfirm}
            onNotify={addToast}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface/95 backdrop-blur-md border-t-2 border-line px-1.5 py-1.5"
        aria-label="Navegação móvel"
      >
        <div
          className={`max-w-md mx-auto grid gap-1 ${
            navItems.length === 5 ? "grid-cols-5" : "grid-cols-4"
          }`}
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabClick(item.id)}
                className={`relative min-h-[50px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive
                    ? "bg-brand text-white shadow-[0_3px_0_0_var(--theme-brand-deep)]"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-md bg-danger text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] font-display font-bold whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
