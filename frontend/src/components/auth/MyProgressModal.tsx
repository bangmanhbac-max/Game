import React, { useEffect, useState } from 'react';
import {
  X,
  Trophy,
  Gamepad2,
  Target,
  Brain,
  Cloud,
  HardDrive,
  RefreshCw,
  Clock,
  Flame,
  Sparkles,
} from 'lucide-react';
import { UserStatsSummary } from '../../types/auth';
import { LearningPackage } from '../../types/learning_content';
import { fetchMyGameStats, checkBackendHealth } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

interface MyProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  decks: LearningPackage[];
  onOpenAuthModal: () => void;
}

const MODE_LABELS: Record<string, { name: string; badge: string }> = {
  'chicken-shooter': { name: 'Stark Galaxy Typist', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  'magic-touch': { name: 'Mystic Rune Slicer', badge: 'bg-pink-500/15 text-pink-300 border-pink-500/30' },
  'quiz-arena': { name: 'Speed Quiz Arena', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  'granny-forest': { name: 'Scarlet Forest 3D', badge: 'bg-red-500/15 text-red-300 border-red-500/30' },
  'flashcard': { name: 'Flashcards 3D', badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
};

export const MyProgressModal: React.FC<MyProgressModalProps> = ({
  isOpen,
  onClose,
  decks,
  onOpenAuthModal,
}) => {
  const { isAuthenticated, user } = useAuth();
  const [stats, setStats] = useState<UserStatsSummary | null>(null);
  const [source, setSource] = useState<'cloud' | 'local'>('local');
  const [backendDialect, setBackendDialect] = useState<string | undefined>(undefined);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(false);

  const loadProgress = async () => {
    setIsLoading(true);
    try {
      const [statsRes, healthRes] = await Promise.all([
        fetchMyGameStats(),
        checkBackendHealth(),
      ]);
      setStats(statsRes.stats);
      setSource(statsRes.source);
      setBackendOnline(healthRes.online);
      setBackendDialect(healthRes.dialect);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadProgress();
    }
  }, [isOpen, isAuthenticated]);

  if (!isOpen) return null;

  const resolveDeckTitle = (packageId: string) => {
    const found = decks.find((d) => d.package_id === packageId);
    return found ? found.title : packageId;
  };

  const formatTimestamp = (iso: string) => {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl bg-[#0F172A] border border-cyan-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-cyan-950/50 max-h-[90vh] flex flex-col overflow-hidden">
        <div className="absolute top-0 right-1/4 -mt-16 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-400/40 text-cyan-300 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Sparkles className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <h2 className="font-game text-lg sm:text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400">
                MY LEARNING PROGRESS & HISTORY
              </h2>
              <p className="text-xs text-gray-400">
                {user ? `Hero Profile: ${user.full_name || user.username}` : 'Guest Session (Sign in to sync across devices)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadProgress}
              title="Refresh Stats"
              className="p-2 rounded-xl bg-gray-800/40 hover:bg-gray-800 text-gray-400 hover:text-white transition cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white p-2 rounded-xl bg-gray-800/40 hover:bg-gray-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sync Status Banner */}
        <div className="my-3 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#161F30] border border-gray-800 text-xs shrink-0">
          {source === 'cloud' ? (
            <div className="flex items-center gap-2 text-emerald-300 font-semibold">
              <Cloud className="w-4 h-4 text-emerald-400" />
              <span>
                Cloud Synced ({backendDialect ? backendDialect.toUpperCase() : 'Backend DB'}) — Progress saved across devices
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-amber-300 font-semibold">
              <HardDrive className="w-4 h-4 text-amber-400" />
              <span>
                {backendOnline
                  ? 'Local Browser Mode — Sign in with a Cloud account to sync history online'
                  : 'Local Browser Mode — Progress saved on this device'}
              </span>
            </div>
          )}

          {!isAuthenticated && (
            <button
              onClick={() => {
                onClose();
                onOpenAuthModal();
              }}
              className="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-[11px] transition cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 shrink-0">
          <div className="bg-[#161F30]/90 border border-gray-800 rounded-2xl p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-1">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Total Score</span>
            </div>
            <p className="font-game text-lg font-black text-amber-300">
              {(stats?.total_score ?? 0).toLocaleString()}
            </p>
          </div>

          <div className="bg-[#161F30]/90 border border-gray-800 rounded-2xl p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-1">
              <Gamepad2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Battles Played</span>
            </div>
            <p className="font-game text-lg font-black text-white">
              {stats?.total_games ?? 0}
            </p>
          </div>

          <div className="bg-[#161F30]/90 border border-gray-800 rounded-2xl p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-1">
              <Target className="w-3.5 h-3.5 text-emerald-400" />
              <span>Avg Accuracy</span>
            </div>
            <p className="font-game text-lg font-black text-emerald-400">
              {stats?.avg_accuracy ?? 0}%
            </p>
          </div>

          <div className="bg-[#161F30]/90 border border-gray-800 rounded-2xl p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-1">
              <Brain className="w-3.5 h-3.5 text-purple-400" />
              <span>Words Mastered</span>
            </div>
            <p className="font-game text-lg font-black text-purple-300">
              {stats?.mastered_words_count ?? 0}
            </p>
          </div>
        </div>

        {/* Recent History List */}
        <div className="flex items-center justify-between text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 px-1 shrink-0">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            Recent Battles
          </span>
          <span>Best: {(stats?.best_score ?? 0).toLocaleString()} PTS</span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
          {(!stats || stats.recent_sessions.length === 0) && !isLoading && (
            <div className="text-center py-10 text-gray-500 text-xs sm:text-sm bg-[#161F30]/40 rounded-2xl border border-gray-800/70">
              No completed matches yet. Play any arena or review Flashcards to start tracking your progress!
            </div>
          )}

          {stats?.recent_sessions.map((session) => {
            const modeMeta = MODE_LABELS[session.game_mode] || {
              name: session.game_mode,
              badge: 'bg-gray-500/15 text-gray-300 border-gray-700',
            };
            return (
              <div
                key={session.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-[#161F30]/80 border border-gray-800 hover:border-cyan-500/30 transition"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${modeMeta.badge}`}>
                      {modeMeta.name}
                    </span>
                    <span className="text-xs font-semibold text-white truncate max-w-[260px]">
                      {resolveDeckTitle(session.package_id)}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-2">
                    <span>{formatTimestamp(session.played_at)}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-0.5 text-pink-300">
                      <Flame className="w-3 h-3" /> Max x{session.max_streak}
                    </span>
                  </p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <span className="font-game font-black text-sm text-amber-300 block">
                    {session.score.toLocaleString()} PTS
                  </span>
                  <span className="text-[10px] text-emerald-400 font-semibold">
                    {session.accuracy}% Accuracy • {session.words_defeated} Words
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
