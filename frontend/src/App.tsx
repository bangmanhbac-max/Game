import React, { useState, useEffect } from 'react';
import { Navbar, ActiveTab } from './components/Navbar';
import { ApiKeyModal } from './components/ApiKeyModal';
import { AuthModal } from './components/auth/AuthModal';
import { LeaderboardModal } from './components/auth/LeaderboardModal';
import { MyProgressModal } from './components/auth/MyProgressModal';
import { AuthProvider } from './context/AuthContext';
import { VietnamStarCursor } from './components/effects/VietnamStarCursor';
import { DolphinCompanion } from './components/effects/DolphinCompanion';
import { DashboardView } from './views/DashboardView';
import { UploadStudioView } from './views/UploadStudioView';
import { ChickenShooterView } from './views/ChickenShooterView';
import { MagicTouchView } from './views/MagicTouchView';
import { QuizArenaView } from './views/QuizArenaView';
import { GrannyEscapeGame } from './components/games/GrannyEscapeGame';
import { FlashcardArena } from './components/games/FlashcardArena';
import { AtmosphereController } from './components/atmosphere/AtmosphereController';
import { AICopilotChatWidget } from './components/chat/AICopilotChatWidget';
import { SpotlightTour } from './components/effects/SpotlightTour';
import { DocumentsManagerModal } from './components/documents/DocumentsManagerModal';
import { WorldCommunityModal } from './components/community/WorldCommunityModal';
import { ContactModal } from './components/contact/ContactModal';
import { WebDatabaseAdminModal } from './components/admin/WebDatabaseAdminModal';
import { LearningPackage } from './types/learning_content';
import { fetchDecks, saveCustomDeck, deleteCustomDeck, recordGameSession } from './lib/api';
import { soundManager } from './games/common/SoundSynthesizer';
import { ALL_CURRICULUM_DECKS } from './lib/curriculumData';

const DEFAULT_CHINESE_DECK: LearningPackage = {
  package_id: 'default-chinese-hsk1',
  title: 'Conversational Mandarin HSK 1 Core',
  source_filename: 'tieng_trung_hsk1.pdf',
  created_at: new Date().toISOString(),
  vocabulary_deck: {
    id: 'deck-zh-default',
    title: 'Mandarin Vocabulary HSK 1',
    description: 'Essential communication words: Greetings, Gratitude, Friends, Study',
    target_language: 'zh-CN',
    items: [
      { id: 'zh-1', target_text: '你好', phonetic: 'nǐ hǎo', type_target: 'nihao', meaning: 'Hello', difficulty: 1, stroke_gesture: 'horizontal', characters: ['你', '好'] },
      { id: 'zh-2', target_text: '谢谢', phonetic: 'xièxie', type_target: 'xiexie', meaning: 'Thank you', difficulty: 1, stroke_gesture: 'vertical', characters: ['谢', '谢'] },
      { id: 'zh-3', target_text: '再见', phonetic: 'zàijiàn', type_target: 'zaijian', meaning: 'Goodbye', difficulty: 1, stroke_gesture: 'slash', characters: ['再', '见'] },
      { id: 'zh-4', target_text: '老师', phonetic: 'lǎoshī', type_target: 'laoshi', meaning: 'Teacher', difficulty: 2, stroke_gesture: 'caret', characters: ['老', '师'] },
      { id: 'zh-5', target_text: '朋友', phonetic: 'péngyou', type_target: 'pengyou', meaning: 'Friend', difficulty: 2, stroke_gesture: 'lightning', characters: ['朋', '友'] },
      { id: 'zh-6', target_text: '学习', phonetic: 'xuéxí', type_target: 'xuexi', meaning: 'Study / Learn', difficulty: 2, stroke_gesture: 'circle', characters: ['学', '习'] },
      { id: 'zh-7', target_text: '开心', phonetic: 'kāixīn', type_target: 'kaixin', meaning: 'Happy', difficulty: 1, stroke_gesture: 'v_shape', characters: ['开', '心'] },
      { id: 'zh-8', target_text: '苹果', phonetic: 'píngguǒ', type_target: 'pingguo', meaning: 'Apple', difficulty: 2, stroke_gesture: 'backslash', characters: ['苹', '果'] },
    ],
  },
  quiz_deck: {
    id: 'quiz-zh-default',
    title: 'Mandarin HSK 1 Speed Quiz Arena',
    description: 'Reflex challenge on vocabulary meanings and pinyin',
    items: [
      {
        id: 'q1',
        question: "What does '你好' (nǐ hǎo) mean?",
        options: ['A. Goodbye', 'B. Hello', 'C. Thank you', 'D. You are welcome'],
        correct_index: 1,
        explanation: "'你好' (nǐ hǎo) means 'Hello' in Mandarin.",
        points: 100,
      },
      {
        id: 'q2',
        question: "Which word means 'Thank you'?",
        options: ['A. 谢谢 (xièxie)', 'B. 再见 (zàijiàn)', 'C. 老师 (lǎoshī)', 'D. 学习 (xuéxí)'],
        correct_index: 0,
        explanation: "'谢谢' (xièxie) translates to 'Thank you'.",
        points: 100,
      },
      {
        id: 'q3',
        question: "What does '苹果' (píngguǒ) mean?",
        options: ['A. Watermelon', 'B. Apple', 'C. Banana', 'D. Mango'],
        correct_index: 1,
        explanation: "'苹果' (píngguǒ) translates to 'Apple'.",
        points: 100,
      },
    ],
  },
};

const INITIAL_DEFAULT_DECKS: LearningPackage[] = [
  DEFAULT_CHINESE_DECK,
  ...ALL_CURRICULUM_DECKS,
];

const ACTIVE_DECK_STORAGE_KEY = 'eduplay_active_deck_id';
const MUTED_STORAGE_KEY = 'eduplay_is_muted';
const DOLPHIN_STORAGE_KEY = 'eduplay_dolphin_active';

const AppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [decks, setDecks] = useState<LearningPackage[]>(INITIAL_DEFAULT_DECKS);
  const [activeDeck, setActiveDeck] = useState<LearningPackage>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_DECK_STORAGE_KEY);
      if (savedId) {
        const found = INITIAL_DEFAULT_DECKS.find((d) => d.package_id === savedId);
        if (found) return found;
      }
    } catch {}
    return DEFAULT_CHINESE_DECK;
  });
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isProgressOpen, setIsProgressOpen] = useState(false);
  const [isDocumentsOpen, setIsDocumentsOpen] = useState(false);
  const [isCommunityOpen, setIsCommunityOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isDbAdminOpen, setIsDbAdminOpen] = useState(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    try {
      const muted = localStorage.getItem(MUTED_STORAGE_KEY) === 'true';
      soundManager.setMuted(muted);
      return muted;
    } catch {
      return false;
    }
  });
  const [isDolphinActive, setIsDolphinActive] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DOLPHIN_STORAGE_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [isTourOpen, setIsTourOpen] = useState(false);

  useEffect(() => {
    const hasSeenTour = localStorage.getItem('eduplay_tour_completed');
    if (!hasSeenTour) {
      const timer = setTimeout(() => {
        setIsTourOpen(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    fetchDecks()
      .then((serverDecks) => {
        if (serverDecks && serverDecks.length > 0) {
          const merged = [...serverDecks];
          for (const cur of INITIAL_DEFAULT_DECKS) {
            if (!merged.some(d => d.package_id === cur.package_id)) {
              merged.push(cur);
            }
          }
          setDecks(merged);

          let preferred: LearningPackage | undefined;
          try {
            const savedId = localStorage.getItem(ACTIVE_DECK_STORAGE_KEY);
            if (savedId) {
              preferred = merged.find((d) => d.package_id === savedId);
            }
          } catch {}
          setActiveDeck(preferred || serverDecks[0]);
        }
      })
      .catch(() => {
        // Fallback local deck
      });
  }, []);

  const handleToggleSound = () => {
    const muted = soundManager.toggleMute();
    setIsMuted(muted);
    try {
      localStorage.setItem(MUTED_STORAGE_KEY, String(muted));
    } catch {}
  };

  const handleToggleDolphin = () => {
    setIsDolphinActive((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(DOLPHIN_STORAGE_KEY, String(next));
      } catch {}
      return next;
    });
  };

  const handleSavePackage = (pkg: LearningPackage) => {
    setDecks((prev) => {
      const idx = prev.findIndex((d) => d.package_id === pkg.package_id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = pkg;
        return next;
      }
      return [pkg, ...prev];
    });
    setActiveDeck(pkg);
    try {
      localStorage.setItem(ACTIVE_DECK_STORAGE_KEY, pkg.package_id);
    } catch {}
    saveCustomDeck(pkg).catch(() => {});
  };

  const handleDeleteDeck = (packageId: string) => {
    deleteCustomDeck(packageId).catch(() => {});
    const remaining = decks.filter((d) => d.package_id !== packageId);

    try {
      const saved: LearningPackage[] = JSON.parse(localStorage.getItem('eduplay_saved_decks') || '[]');
      const filtered = saved.filter((d) => d.package_id !== packageId);
      localStorage.setItem('eduplay_saved_decks', JSON.stringify(filtered));
    } catch {}

    if (remaining.length === 0) {
      setDecks([DEFAULT_CHINESE_DECK]);
      setActiveDeck(DEFAULT_CHINESE_DECK);
      try {
        localStorage.setItem(ACTIVE_DECK_STORAGE_KEY, DEFAULT_CHINESE_DECK.package_id);
      } catch {}
    } else {
      setDecks(remaining);
      if (activeDeck.package_id === packageId) {
        setActiveDeck(remaining[0]);
        try {
          localStorage.setItem(ACTIVE_DECK_STORAGE_KEY, remaining[0].package_id);
        } catch {}
      }
    }
  };

  const handleSelectDeck = (deck: LearningPackage) => {
    setActiveDeck(deck);
    try {
      localStorage.setItem(ACTIVE_DECK_STORAGE_KEY, deck.package_id);
    } catch {}
  };

  return (
    <div className="min-h-[100dvh] bg-[#0B0F19] text-white flex flex-col antialiased selection:bg-cyan-500 selection:text-black overflow-x-hidden">
      {/* 4K Weather Atmosphere Controller (Cosmic Storm, Rain, Quantum) */}
      <AtmosphereController />

      {/* Vietnam Golden Star Cursor */}
      <VietnamStarCursor enabled={isDolphinActive} />

      {/* Dolphin Screen Companion */}
      <DolphinCompanion enabled={isDolphinActive} />

      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
        onOpenProgress={() => setIsProgressOpen(true)}
        onOpenDocuments={() => setIsDocumentsOpen(true)}
        onOpenCommunity={() => setIsCommunityOpen(true)}
        onOpenContact={() => setIsContactOpen(true)}
        onOpenDbAdmin={() => setIsDbAdminOpen(true)}
        isMuted={isMuted}
        onToggleSound={handleToggleSound}
        isDolphinActive={isDolphinActive}
        onToggleDolphin={handleToggleDolphin}
        onStartTour={() => {
          setActiveTab('dashboard');
          setIsTourOpen(true);
        }}
      />

      {/* Main Container with Full Wide-Screen & 4K Scaling */}
      <main className="flex-1 w-full max-w-[98%] 2xl:max-w-[1950px] 3xl:max-w-[2400px] mx-auto px-2.5 sm:px-4 lg:px-6 py-4 sm:py-6 relative z-10">
        {activeTab === 'dashboard' && (
          <DashboardView
            decks={decks}
            activeDeck={activeDeck}
            onSelectDeck={handleSelectDeck}
            onNavigateTab={setActiveTab}
            onDeleteDeck={handleDeleteDeck}
            onAddDeck={handleSavePackage}
          />
        )}

        {activeTab === 'upload' && (
          <UploadStudioView
            currentPackage={activeDeck}
            onSavePackage={handleSavePackage}
            onLaunchGame={setActiveTab}
            onBackToDashboard={() => setActiveTab('dashboard')}
          />
        )}

        {activeTab === 'chicken-shooter' && (
          <ChickenShooterView
            packageData={activeDeck}
            onBackToDashboard={() => setActiveTab('dashboard')}
          />
        )}

        {activeTab === 'magic-touch' && (
          <MagicTouchView
            packageData={activeDeck}
            onBackToDashboard={() => setActiveTab('dashboard')}
          />
        )}

        {activeTab === 'quiz-arena' && (
          <QuizArenaView
            packageData={activeDeck}
            onBackToDashboard={() => setActiveTab('dashboard')}
          />
        )}

        {activeTab === 'granny-forest' && (
          <GrannyEscapeGame
            packageData={activeDeck}
            onBackToDashboard={() => setActiveTab('dashboard')}
            onRecordScore={(score, accuracy, wordsDefeated) => {
              recordGameSession({
                package_id: activeDeck.package_id,
                game_mode: 'granny-forest',
                score,
                streak: wordsDefeated,
                max_streak: wordsDefeated,
                accuracy,
                words_defeated: wordsDefeated,
              });
            }}
          />
        )}

        {activeTab === 'flashcard' && (
          <FlashcardArena
            packageData={activeDeck}
            onBackToDashboard={() => setActiveTab('dashboard')}
            onRecordScore={(score, accuracy, wordsDefeated) => {
              recordGameSession({
                package_id: activeDeck.package_id,
                game_mode: 'flashcard',
                score,
                streak: wordsDefeated,
                max_streak: wordsDefeated,
                accuracy,
                words_defeated: wordsDefeated,
              });
            }}
          />
        )}
      </main>

      {/* AI Copilot Floating Assistant Widget */}
      <AICopilotChatWidget />

      {/* Footer */}
      <footer className="border-t border-gray-900 bg-[#070A12] py-5 sm:py-6 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] text-center text-xs 3xl:text-sm text-gray-500 relative z-10">
        <p>EduPlay AI Platform • Next-Gen Gamified AI Learning Universe • 🛡️ Avengers 4K Edition & Full Database Integration</p>
      </footer>

      {/* API Key Modal */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
      />

      {/* Authentication Modal (Login / Register / OAuth) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      {/* Leaderboard Modal */}
      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
        onOpenProgress={() => setIsProgressOpen(true)}
      />

      {/* Personal Progress & Match History Modal */}
      <MyProgressModal
        isOpen={isProgressOpen}
        onClose={() => setIsProgressOpen(false)}
        decks={decks}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      {/* Documents & Decks Manager Modal */}
      <DocumentsManagerModal
        isOpen={isDocumentsOpen}
        onClose={() => setIsDocumentsOpen(false)}
        onSelectDeck={(deck: LearningPackage) => {
          handleSavePackage(deck);
          setActiveTab('dashboard');
        }}
      />

      {/* World Community & Friends Modal */}
      <WorldCommunityModal
        isOpen={isCommunityOpen}
        onClose={() => setIsCommunityOpen(false)}
      />

      {/* Contact Inquiry Modal */}
      <ContactModal
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
      />

      {/* Web Database Admin Modal */}
      <WebDatabaseAdminModal
        isOpen={isDbAdminOpen}
        onClose={() => setIsDbAdminOpen(false)}
      />

      {/* Cinematic Game-Style Spotlight Feature Tour */}
      <SpotlightTour
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        onNavigateTab={setActiveTab}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
