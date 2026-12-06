import { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Send,
  Trash2,
  Menu,
  X,
  User,
  ChevronLeft,
  MessageSquare,
  Cpu,
  Sparkles,
} from 'lucide-react';
import { api } from '../api';
import ChatMessage from './ChatMessage';
import F1StartingLights from './F1StartingLights';
import AvatarSelectionModal from './AvatarSelectionModal';
import { DriverPortrait } from './F1MediaComponents';
import { cn } from '../lib/utils';

const STARTER_PROMPTS = [
  'Who had the longest podium streak in 2024?',
  'Compare Verstappen and Norris race pace in 2024 São Paulo GP',
  'Which driver gained the most positions in 2024 British GP?',
  'Show pit stop strategy breakdown for 2024 Monaco GP',
];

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
const AVATAR_KEY = 'f1_user_avatar';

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

function loadAvatar() {
  try {
    const raw = localStorage.getItem(AVATAR_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveAvatar(avatar) {
  localStorage.setItem(AVATAR_KEY, JSON.stringify(avatar));
}

function createThread() {
  return {
    id: crypto.randomUUID(),
    title: 'New Velocity Session',
    sessionId: null,
    messages: [
      {
        role: 'assistant',
        text: 'Velocity online. Ask about lap telemetry, tire degradation, pit strategy, or full-season championship statistics.',
      },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export default function ChatPage({ userProfile, onQuotaUpdate }) {
  const [threads, setThreads] = useState(() => {
    const saved = loadThreads();
    if (saved.length === 0) {
      return [createThread()];
    }
    return saved;
  });
  const [activeThreadId, setActiveThreadId] = useState(() => {
    const saved = loadThreads();
    return saved.length > 0 ? saved[0].id : threads[0]?.id;
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [userAvatar, setUserAvatar] = useState(() => loadAvatar());
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];
  const hasUserMessages = activeThread?.messages?.some((m) => m.role === 'user');
  const quotaRemaining = userProfile?.chat_remaining_today;
  const quotaLimit = userProfile?.chat_daily_limit;

  useEffect(() => {
    saveThreads(threads);
  }, [threads]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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

  const handleAvatarSelect = (avatar) => {
    setUserAvatar(avatar);
    saveAvatar(avatar);
  };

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
              <span className="font-heading font-bold italic uppercase text-xs tracking-wider text-slate-400">
                Velocity Sessions
              </span>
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

          {/* Driver Profile Selector */}
          <div className="p-3.5 border-t border-[#232736]">
            <button
              type="button"
              onClick={() => setAvatarModalOpen(true)}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg bg-[#12141D] hover:bg-[#191D2B] border border-[#232736] transition-colors group"
            >
              {userAvatar?.type === 'custom' && userAvatar.src ? (
                <img
                  src={userAvatar.src}
                  alt="Avatar"
                  className="w-8 h-8 rounded-lg object-cover border border-[#E10600]/70"
                />
              ) : userAvatar?.type === 'driver' && userAvatar.code ? (
                <DriverPortrait
                  code={userAvatar.code}
                  team={userAvatar.team}
                  number={userAvatar.number}
                  year={2025}
                  size="sm"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-[#191D2B] border border-[#2A3044] flex items-center justify-center">
                  <User className="w-4 h-4 text-slate-200" />
                </div>
              )}
              <div className="text-left min-w-0 flex-1">
                <span className="block text-xs text-white font-semibold truncate">
                  {userAvatar?.type === 'driver'
                    ? `#${userAvatar.number} ${userAvatar.label}`
                    : 'Driver Profile'}
                </span>
                <span className="block text-[10px] font-mono text-slate-400">
                  Customize Badge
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

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 max-w-4xl w-full mx-auto">
          {activeThread?.messages.map((msg, idx) => (
            <ChatMessage
              key={msg.id || `${activeThreadId}-${idx}`}
              message={msg}
              userAvatar={userAvatar}
              animationDelay={0}
            />
          ))}

          {!hasUserMessages && !loading && (
            <div className="pt-4">
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2.5">
                Suggested Velocity Queries
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessageText(prompt)}
                    className="flex items-center gap-2 text-left px-3.5 py-2.5 rounded-xl bg-[#12141D] hover:bg-[#171A26] border border-[#232736] hover:border-[#00E5FF]/40 text-xs text-slate-200 transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />
                    <span className="line-clamp-2">{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && !activeThread?.messages.some((m) => m.isStreaming) && <F1StartingLights />}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Dock */}
        <div className="p-4 border-t border-[#232736] bg-[#0E1018]/90 backdrop-blur-md shrink-0">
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
      </main>

      <AvatarSelectionModal
        isOpen={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        currentAvatar={userAvatar}
        onSelectAvatar={handleAvatarSelect}
      />
    </div>
  );
}
