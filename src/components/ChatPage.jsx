import { useState, useRef, useEffect, useMemo } from 'react';
import {
  Plus,
  Send,
  Trash2,
  Menu,
  X,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Cpu,
  Sparkles,
  Cloud,
  Star,
} from 'lucide-react';
import { api } from '../api';
import ChatMessage from './ChatMessage';
import F1StartingLights from './F1StartingLights';
import { UserAvatarBadge } from './UserProfileModal';
import { DRIVER_DIRECTORY } from '../lib/f1Media';
import { cn } from '../lib/utils';

function buildSuggestedPrompts(seasonYear, userProfile) {
  const fav = userProfile?.favorite_driver || '';
  const followed = Array.isArray(userProfile?.followed_drivers)
    ? userProfile.followed_drivers
    : [];
  const watchCodes = [...new Set([fav, ...followed].filter(Boolean))];
  const watchPrompts = [];

  if (fav) {
    const favName = DRIVER_DIRECTORY[fav]?.name || fav;
    watchPrompts.push({
      category: `My Favorite Driver (${fav})`,
      prompt: `Analyze ${favName} (${fav}) full-season podium streaks, win conversion, and points consistency in ${seasonYear}`,
    });
  }
  if (watchCodes.length > 0) {
    const listTxt = watchCodes.slice(0, 5).join(', ');
    watchPrompts.push({
      category: 'My Followed Drivers Watchlist',
      prompt: `Compare race pace, tyre degradation & qualifying execution for ${listTxt} in the ${seasonYear} Abu Dhabi Grand Prix`,
    });
  }

  return [
    ...watchPrompts,
    {
      category: 'What-If Strategy Simulator',
      prompt: `Simulate an earlier undercut pit stop vs actual strategy for the leaders in the ${seasonYear} Bahrain Grand Prix`,
    },
    {
      category: 'What-If Strategy Simulator',
      prompt: `Compare 1-stop Medium-Hard vs 2-stop Soft-Hard-Soft projected race time in the ${seasonYear} Australian Grand Prix`,
    },
    {
      category: 'Stewards & Team Radio',
      prompt: `Correlate FIA steward penalties, sudden lap-time losses, and team radio clips in the ${seasonYear} Bahrain Grand Prix`,
    },
    {
      category: 'Strategy & Degradation',
      prompt: `Evaluate team tyre strategies, stint lengths & degradation in the ${seasonYear} Monaco Grand Prix`,
    },
    {
      category: 'Pace & Sector Deltas',
      prompt: `Compare clean race pace and sector-by-sector bottlenecks in the ${seasonYear} British Grand Prix`,
    },
    {
      category: 'Qualifying & Grid Execution',
      prompt: `Analyze Q1-Q3 qualifying progression and pole margin in the ${seasonYear} Abu Dhabi Grand Prix`,
    },
    {
      category: 'Championship Intelligence',
      prompt: `Who achieved the longest podium streak and highest win conversion rate in ${seasonYear}?`,
    },
    {
      category: 'Championship Intelligence',
      prompt: `Compare constructor points scoring efficiency and DNF attrition across the ${seasonYear} season`,
    },
  ];
}

function generateThreadTitle(text) {
  if (!text) return 'New Velocity Session';
  const clean = text.replace(/[#*_`]/g, '').trim();
  return clean.length > 36 ? clean.slice(0, 36) + '…' : clean;
}

function formatTime(ts) {
  const d = new Date(ts);
  const now = new Date();
  const diff = now - d;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const THREADS_KEY = 'f1_chat_threads';

function sanitizeLegacyText(text = '') {
  return String(text)
    .replace(/🏁/g, '')
    .replace(/Pit Wall AI Race Engineer/gi, 'Velocity')
    .trim();
}

function loadThreads() {
  try {
    const raw = localStorage.getItem(THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return parsed.map((t) => ({
      ...t,
      title: String(t.title || 'New Velocity Session').replace(/Pit Wall/gi, 'Velocity'),
      messages: Array.isArray(t.messages)
        ? t.messages.map((m) => {
            const base = m.isStreaming
              ? { ...m, isStreaming: false, text: m.text || 'Stream interrupted.' }
              : m;
            return { ...base, text: sanitizeLegacyText(base.text) };
          })
        : [],
    }));
  } catch {
    return [];
  }
}

function saveThreads(threads) {
  localStorage.setItem(THREADS_KEY, JSON.stringify(threads));
}

function createThread() {
  return {
    id: crypto.randomUUID(),
    title: 'New Velocity Session',
    sessionId: null,
    messages: [
      {
        role: 'assistant',
        text: 'Velocity Strategy & Telemetry Intelligence online. Select an executive briefing below or query tyre degradation, pit windows, sector deltas, or full-season championship analytics.',
      },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export default function ChatPage({
  userProfile,
  onQuotaUpdate,
  onExecuteAction,
  initialSessionId = null,
  onOpenProfile,
}) {
  const [threads, setThreads] = useState(() => {
    const saved = loadThreads();
    if (saved.length === 0) {
      return [createThread()];
    }
    return saved;
  });
  const [activeThreadId, setActiveThreadId] = useState(() => {
    const saved = loadThreads();
    if (initialSessionId) {
      const found = saved.find((t) => t.sessionId === initialSessionId);
      if (found) return found.id;
    }
    return saved.length > 0 ? saved[0].id : threads[0]?.id;
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [promptYear, setPromptYear] = useState('2026');
  const [quickTrayOpen, setQuickTrayOpen] = useState(false);
  const messagesContainerRef = useRef(null);
  const inputRef = useRef(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];
  const hasUserMessages = activeThread?.messages?.some((m) => m.role === 'user');
  const quotaRemaining = userProfile?.chat_remaining_today;
  const quotaLimit = userProfile?.chat_daily_limit;
  const starterPrompts = useMemo(
    () => buildSuggestedPrompts(promptYear, userProfile),
    [promptYear, userProfile]
  );

  useEffect(() => {
    saveThreads(threads);
  }, [threads]);

  // Hydrate persisted sessions from Cloud Firestore / backend DB on mount & merge with local threads
  useEffect(() => {
    let active = true;
    async function syncFromCloud() {
      const remoteSessions = await api.getChatSessions(30);
      if (!active) return;
      setCloudSynced(true);
      if (!Array.isArray(remoteSessions) || remoteSessions.length === 0) return;

      setThreads((prev) => {
        const merged = [...prev];
        for (const rem of remoteSessions) {
          if (!rem.session_id || !Array.isArray(rem.messages)) continue;
          const existingIdx = merged.findIndex((t) => t.sessionId === rem.session_id);
          if (existingIdx >= 0) {
            const localMsgs = merged[existingIdx].messages || [];
            if (rem.messages.length > localMsgs.length && !localMsgs.some((m) => m.isStreaming)) {
              merged[existingIdx] = {
                ...merged[existingIdx],
                title:
                  merged[existingIdx].title === 'New Velocity Session'
                    ? rem.title
                    : merged[existingIdx].title,
                messages: rem.messages,
                updatedAt: Math.max(merged[existingIdx].updatedAt || 0, rem.updated_at || 0),
              };
            }
          } else {
            merged.push({
              id: `cloud_${rem.session_id}`,
              title: rem.title || 'Velocity Session',
              sessionId: rem.session_id,
              messages: rem.messages,
              createdAt: rem.created_at || Date.now(),
              updatedAt: rem.updated_at || Date.now(),
            });
          }
        }

        // Remove empty placeholder thread if real persisted threads exist (unless user actively clicked New Session)
        const realThreads = merged.filter((t) => t.messages?.some((m) => m.role === 'user'));
        const finalThreads =
          realThreads.length > 0 && merged.length > realThreads.length
            ? [
                ...merged.filter((t) => !t.messages?.some((m) => m.role === 'user')).slice(0, 1),
                ...realThreads.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
              ]
            : merged.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

        // Auto-focus requested session from drawer, or most recent real cloud session if currently on empty placeholder
        setActiveThreadId((currId) => {
          if (initialSessionId) {
            const target = finalThreads.find((t) => t.sessionId === initialSessionId);
            if (target) return target.id;
          }
          const curr = finalThreads.find((t) => t.id === currId);
          const currEmpty = !curr || !curr.messages?.some((m) => m.role === 'user');
          if (currEmpty && realThreads.length > 0) {
            return realThreads[0].id;
          }
          return currId;
        });

        return finalThreads;
      });
    }
    syncFromCloud();
    return () => {
      active = false;
    };
  }, [initialSessionId]);

  // Scroll ONLY the internal chat feed container — avoids window scroll jumping during SSE streaming
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth',
    });
  }, [activeThread?.messages, loading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [activeThreadId]);

  const handleNewChat = () => {
    const newThread = createThread();
    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    setInput('');
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const handleDeleteThread = (threadId, e) => {
    e.stopPropagation();
    const target = threads.find((t) => t.id === threadId);
    if (target?.sessionId) {
      api.deleteChatSession(target.sessionId);
    }
    setThreads((prev) => {
      const updated = prev.filter((t) => t.id !== threadId);
      if (updated.length === 0) {
        const fresh = createThread();
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === threadId) {
        setActiveThreadId(updated[0].id);
      }
      return updated;
    });
  };

  const handleSelectThread = (threadId) => {
    setActiveThreadId(threadId);
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const sendMessageText = async (rawText) => {
    const userMessage = rawText.trim();
    if (!userMessage || loading || !activeThread) return;

    const targetThreadId = activeThreadId;
    const currentSessionId = activeThread.sessionId;
    const streamMsgId = crypto.randomUUID();
    setInput('');

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== targetThreadId) return t;
        const isFirstUserMsg = !t.messages.some((m) => m.role === 'user');
        return {
          ...t,
          title: isFirstUserMsg ? generateThreadTitle(userMessage) : t.title,
          messages: [
            ...t.messages,
            { role: 'user', text: userMessage },
            { id: streamMsgId, role: 'assistant', text: '', isStreaming: true, steps: [] },
          ],
          updatedAt: Date.now(),
        };
      })
    );

    setLoading(true);

    await api.chatStream(userMessage, currentSessionId, (evt) => {
      if (evt.type === 'step') {
        setThreads((prev) =>
          prev.map((t) => {
            if (t.id !== targetThreadId) return t;
            return {
              ...t,
              messages: t.messages.map((m) => {
                if (m.id !== streamMsgId) return m;
                const existing = Array.isArray(m.steps) ? [...m.steps] : [];
                const idx = existing.findIndex((s) => s.id === evt.id);
                if (idx >= 0) {
                  existing[idx] = { ...existing[idx], ...evt };
                } else {
                  existing.push(evt);
                }
                return { ...m, steps: existing };
              }),
            };
          })
        );
      } else if (evt.type === 'final') {
        if (evt.quota_remaining != null && onQuotaUpdate) {
          onQuotaUpdate(evt.quota_remaining, evt.quota_limit);
        }
        setThreads((prev) =>
          prev.map((t) => {
            if (t.id !== targetThreadId) return t;
            return {
              ...t,
              sessionId: evt.session_id || t.sessionId,
              messages: t.messages.map((m) => {
                if (m.id !== streamMsgId) return m;
                return {
                  ...m,
                  text: evt.text,
                  visual_data: evt.visual_data,
                  actions: evt.actions,
                  citations: evt.citations,
                  isStreaming: false,
                };
              }),
              updatedAt: Date.now(),
            };
          })
        );
      } else if (evt.type === 'error') {
        setThreads((prev) =>
          prev.map((t) => {
            if (t.id !== targetThreadId) return t;
            return {
              ...t,
              messages: t.messages.map((m) => {
                if (m.id !== streamMsgId) return m;
                return {
                  ...m,
                  text: evt.message || 'An error occurred while processing your request.',
                  isStreaming: false,
                };
              }),
              updatedAt: Date.now(),
            };
          })
        );
      }
    });

    setLoading(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessageText(input);
  };

  const favCode = userProfile?.favorite_driver || '';
  const followedCount = Array.isArray(userProfile?.followed_drivers)
    ? userProfile.followed_drivers.length
    : 0;

  return (
    <div className="flex h-[calc(100vh-3.5rem)] lg:h-screen overflow-hidden bg-[#0B0C10]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Session History Sidebar */}
      <aside
        className={cn(
          'flex flex-col bg-[#0E1018] border-r border-[#232736] z-40 transition-all duration-300 ease-out shrink-0',
          'fixed md:relative h-full',
          sidebarOpen ? 'w-72 translate-x-0' : 'w-0 -translate-x-full md:w-0 md:-translate-x-full'
        )}
      >
        <div className="flex flex-col h-full w-72 overflow-hidden">
          <div className="p-4 border-b border-[#232736]">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-bold italic uppercase text-xs tracking-wider text-slate-400">
                  Velocity Sessions
                </span>
                {cloudSynced && (
                  <span
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-[9px] font-mono uppercase text-emerald-400"
                    title="Synced with Cloud Firestore"
                  >
                    <Cloud className="w-2.5 h-2.5" />
                    Synced
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors md:hidden"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleNewChat}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#E10600] text-white rounded-lg font-heading font-bold italic uppercase tracking-wider text-xs hover:bg-[#B00500] transition-colors shadow-lg shadow-[#E10600]/15"
            >
              <Plus className="w-4 h-4" />
              New Session
            </button>
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-hide py-2">
            {threads.map((thread) => {
              const isActive = thread.id === activeThreadId;
              return (
                <div
                  key={thread.id}
                  onClick={() => handleSelectThread(thread.id)}
                  className={cn(
                    'w-full text-left px-4 py-3 flex items-start gap-3 group transition-colors cursor-pointer',
                    isActive
                      ? 'bg-[#151826] border-l-[3px] border-l-[#E10600]'
                      : 'border-l-[3px] border-l-transparent hover:bg-white/[0.03]'
                  )}
                >
                  <MessageSquare
                    className={cn(
                      'w-4 h-4 mt-0.5 shrink-0',
                      isActive ? 'text-[#E10600]' : 'text-slate-500'
                    )}
                  />
                  <div className="flex-1 min-w-0">
                    <p
                      className={cn(
                        'text-xs truncate',
                        isActive ? 'text-white font-semibold' : 'text-slate-300'
                      )}
                    >
                      {thread.title}
                    </p>
                    <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                      {formatTime(thread.updatedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteThread(thread.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-500 hover:text-[#E10600] hover:bg-[#E10600]/10 transition-all shrink-0"
                    title="Delete session"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Cloud-Synced Driver Profile & Watchlist Card */}
          <div className="p-3.5 border-t border-[#232736]">
            <button
              type="button"
              onClick={() => onOpenProfile && onOpenProfile('profile')}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[#12141D] hover:bg-[#191D2B] border border-[#232736] hover:border-[#00E5FF]/40 transition-colors group"
            >
              <UserAvatarBadge userProfile={userProfile} size="sm" rounded="rounded-lg" />
              <div className="text-left min-w-0 flex-1">
                <span className="block text-xs text-white font-semibold truncate">
                  {userProfile?.full_name || userProfile?.name || 'Driver Profile'}
                </span>
                <span className="block text-[10px] font-mono text-slate-400 truncate">
                  {favCode
                    ? `★ ${favCode} • Following ${followedCount}`
                    : `@${userProfile?.username || 'Edit Profile & Drivers'}`}
                </span>
              </div>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Velocity AI Console */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#0B0C10] carbon-texture">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#232736] bg-[#0E1018]/90 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              {sidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="w-7 h-7 rounded-md bg-[#00E5FF]/15 border border-[#00E5FF]/40 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4 text-[#00E5FF]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-heading font-bold italic uppercase text-white tracking-wide truncate">
                Velocity — {activeThread?.title || 'New Session'}
              </h1>
              <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                Multi-Agent FastF1 &amp; Championship Telemetry AI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {quotaRemaining != null && quotaLimit != null && (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#12141D] border border-[#262B3D] text-[10px] font-mono text-[#00E5FF] tabular-nums">
                <span>QUOTA:</span>
                <span className="font-bold text-white">
                  {quotaRemaining}/{quotaLimit}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#12141D] border border-[#232736]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider font-semibold">
                Velocity Online
              </span>
            </div>
          </div>
        </div>

        {/* Messages Feed (strictly isolated scroll container) */}
        <div
          ref={messagesContainerRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 max-w-4xl w-full mx-auto"
        >
          {activeThread?.messages.map((msg, idx) => (
            <ChatMessage
              key={msg.id || `${activeThreadId}-${idx}`}
              message={msg}
              userProfile={userProfile}
              animationDelay={0}
              onExecuteAction={onExecuteAction}
            />
          ))}

          {!hasUserMessages && !loading && (
            <div className="pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#00E5FF]" />
                    <span>Executive Briefing Templates</span>
                  </p>
                  {onOpenProfile && (
                    <button
                      type="button"
                      onClick={() => onOpenProfile('drivers')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#12141D] hover:bg-[#191E2D] border border-[#262B3D] hover:border-[#00E5FF]/50 text-[10px] font-mono text-slate-300 hover:text-white transition-colors"
                    >
                      <Star className="w-3 h-3 text-[#E10600]" />
                      <span>
                        {favCode || followedCount > 0
                          ? `Watchlist: ${[favCode, ...(userProfile?.followed_drivers || [])]
                              .filter((v, i, a) => v && a.indexOf(v) === i)
                              .slice(0, 4)
                              .join(', ')}`
                          : 'Set Followed Drivers'}
                      </span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1 bg-[#12141D] border border-[#232736] rounded-lg p-1">
                  {['2026', '2025', '2024', '2023'].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setPromptYear(yr)}
                      className={cn(
                        'px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-colors',
                        promptYear === yr
                          ? 'bg-[#E10600] text-white'
                          : 'text-slate-400 hover:text-white'
                      )}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {starterPrompts.map((item) => (
                  <button
                    key={item.prompt}
                    type="button"
                    onClick={() => sendMessageText(item.prompt)}
                    className="flex flex-col items-start gap-1 text-left px-3.5 py-3 rounded-xl bg-[#12141D] hover:bg-[#171A26] border border-[#232736] hover:border-[#00E5FF]/40 transition-all group"
                  >
                    <span className="text-[9px] font-mono uppercase tracking-wider text-[#00E5FF] bg-[#00E5FF]/10 px-1.5 py-0.5 rounded border border-[#00E5FF]/25">
                      {item.category}
                    </span>
                    <span className="text-xs text-slate-200 group-hover:text-white line-clamp-2 leading-snug">
                      {item.prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && !activeThread?.messages.some((m) => m.isStreaming) && <F1StartingLights />}
        </div>

        {/* Input Dock + Mid-Session Quick Prompts Drawer */}
        <div className="border-t border-[#232736] bg-[#0E1018]/90 backdrop-blur-md shrink-0">
          {hasUserMessages && (
            <div className="max-w-4xl mx-auto px-4 pt-2">
              <button
                type="button"
                onClick={() => setQuickTrayOpen((v) => !v)}
                className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400 hover:text-white transition-colors"
              >
                <Sparkles className="w-3 h-3 text-[#00E5FF]" />
                <span>Suggested Follow-Up Queries</span>
                {quickTrayOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
              </button>
              {quickTrayOpen && (
                <div className="mt-2 pb-1 flex flex-wrap gap-1.5">
                  {starterPrompts.slice(0, 4).map((item) => (
                    <button
                      key={item.prompt}
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setQuickTrayOpen(false);
                        sendMessageText(item.prompt);
                      }}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-[#12141D] hover:bg-[#191D2B] text-slate-300 hover:text-white border border-[#262B3D] hover:border-[#00E5FF]/40 transition-colors disabled:opacity-40"
                    >
                      {item.prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="p-4">
            <form onSubmit={handleSubmit} className="flex gap-2.5 items-center max-w-4xl mx-auto">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Velocity about telemetry, strategy, sector deltas, or season streaks..."
              className="flex-1 bg-[#12141D] border border-[#262B3D] rounded-xl px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#E10600] transition-colors"
            />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="w-11 h-11 rounded-xl bg-[#E10600] hover:bg-[#B00500] text-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0 shadow-lg shadow-[#E10600]/20"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
