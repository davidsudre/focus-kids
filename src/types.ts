export type Period = 'manha' | 'tarde' | 'noite';

export type SpaceThemeId = 'lunar' | 'solar' | 'mars' | 'nebula';

export interface UserSession {
  role: 'pai' | 'mae' | 'kid';
  name: string;
  avatar: string;
  username: string;
  partnerName?: string;
}

export interface ManagedUser {
  id: string;
  username: string;
  email?: string;
  password?: string;
  name: string;
  role: 'pai' | 'mae' | 'kid';
  avatar: string;
  linkedUserIds?: string[];
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  period: Period;
  points: number;
  icon: string;
  completed: boolean;
  completedAt?: string | null;
  subtasks?: string[];
  completedSubtasks?: boolean[];
  createdBy?: 'pai' | 'mae' | 'default';
  isEssential?: boolean;
  focusMinutes?: number; // Optional suggested Focus Timer duration in minutes
}

export interface Reward {
  id: string;
  title: string;
  cost: number;
  icon: string;
  claimedCount: number;
  createdBy?: 'pai' | 'mae' | 'default';
  periodicity?: 'diario' | 'semanal' | 'mensal' | 'quinzenal' | 'unico';
}

export interface DailyStats {
  date: string;
  pointsEarned: number;
  completedMissions: number;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userAvatar: string;
  type:
    | 'mission_subtask'
    | 'mission_completed'
    | 'reward_claimed'
    | 'points_added'
    | 'user_added'
    | 'mission_added'
    | 'reward_added'
    | 'redemption_status'
    | 'point_adjustment'
    | 'cosmetic_unlocked';
  title: string;
  points?: number;
  icon?: string;
}

export interface RedemptionLog {
  id: string;
  timestamp: string;
  rewardId: string;
  rewardTitle: string;
  rewardIcon: string;
  cost: number;
  kidName: string;
  status: 'pending' | 'delivered' | 'rejected';
  deliveredAt?: string | null;
  resolvedAt?: string | null;
  category?: 'reward' | 'cosmetic';
  itemId?: string;
}

export interface ApprovalRequest {
  id: string;
  timestamp: string;
  date: string; // YYYY-MM-DD
  missionId: string;
  missionTitle: string;
  missionIcon: string;
  points: number;
  status: 'pending' | 'approved' | 'rejected';
  resolvedAt?: string;
  focusSecondsSpent?: number;
  parentFeedback?: string;
  resolvedBy?: string;
}

export interface PointAdjustment {
  id: string;
  timestamp: string;
  date: string; // YYYY-MM-DD
  amount: number; // Positive for bonus, negative for deduction/adjustment
  reason: string;
  createdByName: string;
  createdByRole: 'pai' | 'mae';
  icon: string;
}

export interface KidProfile {
  name: string;
  currentPoints: number;
  streak: number;
  totalPointsAllTime: number;
  avatar: string;
  tabletBonusClaimedDate?: string;
  lastResetDate?: string;
  dreamGoalRewardId?: string;
  activeThemeId?: SpaceThemeId;
  activeAvatarId?: string;
  unlockedCosmetics?: string[];
  readFeedbackIds?: string[];
}

export interface LedgerEntry {
  id: string;
  timestamp: string;
  date: string;
  kind: 'mission' | 'bonus' | 'adjustment' | 'reward' | 'cosmetic';
  title: string;
  subtitle?: string;
  amount: number; // signed (+ or -)
  icon: string;
  actor?: string;
}

export interface AppSettings {
  autoResetDaily: boolean;
  kidName: string;
  pinCode: string;
}
