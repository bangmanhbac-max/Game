export interface User {
  id: string;
  username: string;
  email: string;
  full_name?: string;
  avatar: string;
  role: string;
  created_at: string;
}

export interface LoginCredentials {
  username_or_email: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  full_name?: string;
  avatar?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface LeaderboardItem {
  rank: number;
  username: string;
  full_name?: string;
  avatar: string;
  score: number;
  accuracy: number;
  game_mode: string;
  played_at: string;
}

export type GameModeId = 'chicken-shooter' | 'magic-touch' | 'quiz-arena' | 'granny-forest' | 'flashcard';

export interface GameRecordData {
  package_id: string;
  game_mode: GameModeId;
  score: number;
  streak: number;
  max_streak: number;
  accuracy: number;
  words_defeated: number;
}

export interface GameSessionRecord {
  id: string;
  user_id?: string | null;
  package_id: string;
  game_mode: string;
  score: number;
  streak: number;
  max_streak: number;
  accuracy: number;
  words_defeated: number;
  played_at: string;
}

export interface UserStatsSummary {
  total_games: number;
  total_score: number;
  best_score: number;
  avg_accuracy: number;
  total_words_defeated: number;
  mastered_words_count: number;
  by_mode: Record<string, number>;
  recent_sessions: GameSessionRecord[];
}

export interface WordProgressItem {
  vocab_id: string;
  mastery_level: number;
  correct_count: number;
  wrong_count: number;
  last_reviewed_at: string;
}
