
export type GoalType = 'long' | 'short' | 'instant';
export type Priority = 'high' | 'medium' | 'low';
export type NiyyahType = 'Provision (Money) - Rizq' | 'Excellence - Ihsan' | 'Service - Khidmah' | 'Worship - Ibadah' | 'Self Growth - Tazkiyah';

export interface Goal {
  id: number;
  user_id: string;
  title: string;
  description?: string;
  type: GoalType;
  priority: Priority;
  niyyah?: NiyyahType;
  completed: boolean;
  target_date?: string | null;
  quadrant?: 'q1' | 'q2' | 'q3' | 'q4';
  created_at: string;
}

export interface Flashcard {
  id: number;
  user_id: string;
  front: string;
  back: string;
  category: string;
  last_reviewed: string;
  next_review: string;
  repetitions: number;
  interval: number;
  difficulty: number;
}

export interface DeepWorkSession {
  id: number;
  user_id: string;
  objective_title: string;
  duration_minutes: number;
  completed_at: string;
}

export interface JournalEntry {
  id: number;
  user_id: string;
  content: string;
  mood?: 'productive' | 'neutral' | 'drained' | 'inspired';
  created_at: string;
}

export interface Countdown {
  id: number;
  user_id: string;
  title: string;
  target_date: string;
  pinned: boolean;
  created_at: string;
}

export interface DisciplineLog {
  id: number;
  user_id: string;
  log_date: string;
  is_relapse: boolean;
  mood?: string;
  notes?: string;
  trigger?: string;
  relapse_why?: string;
  relapse_how?: string;
  created_at: string;
}

export interface DailyAudit {
  id: number;
  user_id: string;
  date: string;
  question_1: string;
  question_2: string;
  question_3: string;
  score: number;
  prayers?: string[];
  missed_prayers?: number;
  quran_ayahs?: number;
  hadith_numbers?: number;
  academic_hours?: number;
  exercise_log?: string;
  created_at: string;
}

export interface SpiritualLog {
  id: number;
  user_id: string;
  type: 'istighfar' | 'salawat';
  count: number;
  log_date: string;
}

export interface ChronoItem {
  id: number;
  title: string;
  target_date: string;
  pinned: boolean;
  source: 'goal' | 'manual';
  original: Goal | Countdown;
}

export interface MotivationalQuote {
  id: number;
  user_id: string;
  quote: string;
  author: string;
}

export interface Habit {
  id: number;
  user_id: string;
  title: string;
  icon: string;
  is_archived: boolean;
  created_at: string;
}

export interface HabitLog {
  id: number;
  user_id: string;
  habit_id: number;
  date: string;
}

export interface Dua {
  id: number;
  user_id: string;
  title: string;
  arabic?: string;
  transliteration?: string;
  translation?: string;
  context?: string;
}

export type View = 'dashboard' | 'goals' | 'matrix' | 'journal' | 'discipline' | 'audit_log' | 'games' | 'focus' | 'spiritual' | 'settings';

export interface UserStats {
  totalGoals: number;
  completedGoals: number;
  journalStreak: number;
}
