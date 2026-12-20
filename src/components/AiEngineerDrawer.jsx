import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Send,
  X,
  Maximize2,
  Cpu,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Radio,
  Plus,
  Star,
} from 'lucide-react';
import { api } from '../api';
import ChatMessage from './ChatMessage';
import { cleanEventTitle } from '../lib/f1Media';

const PROMPT_CATEGORIES = ['All', 'Watchlist', 'Live', 'Sim', 'Strategy', 'Radio', 'Pace'];
const THREADS_KEY = 'f1_chat_threads';

function upsertDrawerThreadToStorage(sessionId, messages) {
  if (!sessionId) return;
  try {
    const raw = localStorage.getItem(THREADS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const firstUser = messages.find((m) => m.role === 'user')?.text || 'Velocity Session';
    const cleanTitle = firstUser.replace(/[#*_`]/g, '').trim();
    const title = cleanTitle.length > 36 ? cleanTitle.slice(0, 36) + '…' : cleanTitle;
    const sanitizedMsgs = messages.map((m) => ({ ...m, isStreaming: false }));

    const idx = list.findIndex((t) => t.sessionId === sessionId);
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        title: list[idx].title === 'New Velocity Session' ? title : list[idx].title,
        messages: sanitizedMsgs,
        updatedAt: Date.now(),
      };
    } else {
      list.unshift({
        id: crypto.randomUUID(),
        title,
        sessionId,
        messages: sanitizedMsgs,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
    localStorage.setItem(THREADS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Docked Velocity AI Sidebar (Variant 1C).
 * Streams intermediate reasoning steps, executive briefings, interactive tables,
 * spoiler-safe Live Replay lap sync, What-If simulations & dashboard deep-link actions.
 */
export default function AiEngineerDrawer({
  isOpen,
  onClose,
  onExpandFull,
  year,
  event,
  session = 'R',
  activeTab = 'replay',
  replayLap = 1,
  replayTotalLaps = 0,
  userProfile,
  onQuotaUpdate,
  onExecuteAction,
  onOpenProfile,
}) {
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Velocity Strategy & Telemetry Intelligence online. Sync to the live replay lap, run a What-If pit simulation, inspect FIA steward & team radio dispatches, or export executive briefs.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(true);
  const [promptCategory, setPromptCategory] = useState('All');
  const [replaySyncEnabled, setReplaySyncEnabled] = useState(true);
  const messagesContainerRef = useRef(null);

  // Scroll ONLY the internal chat feed container — never call scrollIntoView() which scrolls the parent window!
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, loading]);

  const shortGp = cleanEventTitle(event);
  const isReplayActive = activeTab === 'replay' && Boolean(event) && replayLap >= 1;
  const watchDrivers = useMemo(() => {
    const fav = userProfile?.favorite_driver || '';
    const fol = Array.isArray(userProfile?.followed_drivers)
      ? userProfile.followed_drivers
      : [];
    return [...new Set([fav, ...fol].filter(Boolean))];
  }, [userProfile]);

  const suggestedPrompts = useMemo(() => {
    const targetGp = event ? `${year} ${shortGp}` : `${year} Bahrain Grand Prix`;
    const lapNum = Math.max(1, Number(replayLap) || 1);
    const base = [];

    if (watchDrivers.length > 0) {
      const codesTxt = watchDrivers.slice(0, 4).join(', ');
      base.push({
        category: 'Watchlist',
        label:
          isReplayActive && replaySyncEnabled
            ? `Telemetry, tyre stint & gap check for ${codesTxt} as of Lap ${lapNum} in ${targetGp}`
            : `Full pace, tyre strategy & steward update for ${codesTxt} in ${targetGp}`,
      });
    }

    base.push(
      {
        category: 'Live',
        label:
          isReplayActive && replaySyncEnabled
            ? `Race state & pit window assessment as of Lap ${lapNum} in ${targetGp}`
            : `Evaluate team tyre strategies & stint degradation in ${targetGp}`,
      },
      {
        category: 'Sim',
        label: `Simulate a 1-stop vs 2-stop undercut strategy for the leaders in ${targetGp}`,
      },
      {
        category: 'Radio',
        label: `Correlate FIA steward penalties, flags & team radio clips in ${targetGp}`,
      },
      {
        category: 'Strategy',
        label: `Which teams lost time from high stint degradation in ${targetGp}?`,
      },
      {
        category: 'Pace',
        label: `Compare clean race pace & sector-by-sector deficits in ${targetGp}`,
      }
    );
    return base;
  }, [year, event, shortGp, isReplayActive, replaySyncEnabled, replayLap, watchDrivers]);

  if (!isOpen) return null;

  const visiblePrompts =
    promptCategory === 'All'
      ? suggestedPrompts
      : suggestedPrompts.filter((p) => p.category === promptCategory);

  const quotaRemaining = userProfile?.chat_remaining_today;
  const quotaLimit = userProfile?.chat_daily_limit;

  const sendPrompt = async (questionText) => {
    const q = questionText.trim();
    if (!q || loading) return;
    setInput('');

    const streamMsgId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: 'user', text: q },
      { id: streamMsgId, role: 'assistant', text: '', isStreaming: true, steps: [] },
    ]);
    setLoading(true);

    const chatContext = {
      active_year: year ? Number(year) : undefined,
      active_event: event || undefined,
      active_session: session || 'R',
      replay_lap:
        isReplayActive && replaySyncEnabled && Number(replayLap) >= 1
          ? Math.floor(Number(replayLap))
          : undefined,
    };

    await api.chatStream(
      q,
      sessionId,
      (evt) => {
        if (evt.type === 'step') {
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id !== streamMsgId) return m;
              const steps = Array.isArray(m.steps) ? [...m.steps] : [];
              const i = steps.findIndex((s) => s.id === evt.id);
              if (i >= 0) steps[i] = { ...steps[i], ...evt };
              else steps.push(evt);
              return { ...m, steps };
            })
          );
        } else if (evt.type === 'final') {
          if (evt.session_id) setSessionId(evt.session_id);
          if (evt.quota_remaining != null && onQuotaUpdate) {
            onQuotaUpdate(evt.quota_remaining, evt.quota_limit);
          }
          setMessages((prev) => {
            const updated = prev.map((m) =>
              m.id === streamMsgId
                ? {
                    ...m,
                    text: evt.text,
                    visual_data: evt.visual_data,
                    actions: evt.actions,
                    citations: evt.citations,
                    isStreaming: false,
                  }
                : m
            );
            if (evt.session_id) {
              upsertDrawerThreadToStorage(evt.session_id, updated);
            }
            return updated;
          });
        } else if (evt.type === 'error') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === streamMsgId
                ? { ...m, text: evt.message || 'Communication error.', isStreaming: false }
                : m
            )
          );
        }
      },
      userProfile?.name || 'Guest',
      chatContext
    );

    setLoading(false);
  };

  return (
    <aside className="w-full sm:w-[390px] xl:w-[420px] shrink-0 bg-[#0D0F17] border-l border-[#1F2434] flex flex-col h-[calc(100vh-3.5rem)] lg:h-screen fixed lg:sticky right-0 top-14 lg:top-0 z-40 shadow-2xl overscroll-contain">
      {/* Header */}
      <div className="px-4 py-3.5 bg-[#121520] border-b border-[#232736] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-md bg-[#00E5FF]/15 border border-[#00E5FF]/40 flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4 text-[#00E5FF]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-heading font-bold italic uppercase text-sm text-white tracking-wide leading-none">
                Velocity
              </h3>
              {quotaRemaining != null && quotaLimit != null && (
                <span className="px-1.5 py-0.5 rounded bg-[#0B0C10] border border-[#262B3D] text-[10px] font-mono text-[#00E5FF] tabular-nums">
                  {quotaRemaining}/{quotaLimit} left
                </span>
              )}
            </div>
            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">
              F1 Telemetry &amp; Strategy AI
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onOpenProfile && (
            <button
              type="button"
              onClick={() => onOpenProfile('drivers')}
              title={
                watchDrivers.length > 0
                  ? `Following: ${watchDrivers.join(', ')} (Click to edit)`
                  : 'Configure Favorite & Followed Drivers'
              }
              className="p-1.5 rounded-md text-slate-400 hover:text-[#00E5FF] hover:bg-white/5 transition-colors"
            >
              <Star
                className={`w-4 h-4 ${
                  watchDrivers.length > 0 ? 'text-[#E10600] fill-[#E10600]/40' : ''
                }`}
              />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSessionId(null);
              setMessages([
                {
                  id: 'welcome',
                  role: 'assistant',
                  text: 'New Velocity session ready. Your previous session is saved in Velocity Sessions.',
                },
              ]);
            }}
            title="Start New Drawer Session"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onExpandFull(sessionId)}
            title="Open Full Velocity Workspace & History"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close Sidebar"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Replay Frame Awareness Bar (Spoiler-Free Sync Toggle) */}
      {isReplayActive && (
        <div className="px-3.5 py-2 bg-[#0F131E] border-b border-[#1F2537] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Radio
              className={`w-3.5 h-3.5 shrink-0 ${
                replaySyncEnabled ? 'text-emerald-400 animate-pulse' : 'text-slate-500'
              }`}
            />
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 truncate">
              Replay Sync:{' '}
              <strong className={replaySyncEnabled ? 'text-emerald-400' : 'text-slate-500'}>
                Lap {Math.floor(replayLap)}
                {replayTotalLaps > 0 ? `/${replayTotalLaps}` : ''}
              </strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setReplaySyncEnabled((v) => !v)}
            className={`px-2 py-0.5 rounded text-[9px] font-mono uppercase border transition-colors shrink-0 ${
              replaySyncEnabled
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 font-semibold'
                : 'bg-[#0B0C10] text-slate-400 border-[#262B3D] hover:text-white'
            }`}
            title="When enabled, Velocity locks telemetry analysis up to the current Live Replay lap (spoiler-free)"
          >
            {replaySyncEnabled ? 'Synced (No Spoilers)' : 'Full Race'}
          </button>
        </div>
      )}

      {/* Messages (strictly isolated scroll container) */}
      <div
        ref={messagesContainerRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-4"
      >
        {messages.map((msg, i) => (
          <ChatMessage
            key={msg.id || i}
            message={msg}
            userProfile={userProfile}
            animationDelay={0}
            onExecuteAction={onExecuteAction}
          />
        ))}
      </div>

      {/* Categorized Contextual Suggested Questions */}
      <div className="border-t border-[#1E2230] bg-[#0F111A]">
        <div className="px-3.5 py-1.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setPromptsOpen((v) => !v)}
            className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400 hover:text-white transition-colors"
          >
            <Sparkles className="w-3 h-3 text-[#00E5FF]" />
            <span>Suggested Briefings ({visiblePrompts.length})</span>
            {promptsOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          </button>

          {promptsOpen && (
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
              {PROMPT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPromptCategory(cat)}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono uppercase transition-colors ${
                    promptCategory === cat
                      ? 'bg-[#00E5FF]/20 text-[#00E5FF] border border-[#00E5FF]/40 font-semibold'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {promptsOpen && (
          <div className="px-3.5 pb-2 max-h-28 overflow-y-auto overscroll-contain flex flex-col gap-1.5">
            {visiblePrompts.map((item, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading}
                onClick={() => sendPrompt(item.label)}
                className="flex items-center justify-between gap-2 text-left text-[11px] px-2.5 py-1.5 rounded-md bg-[#161926] hover:bg-[#1E2234] text-slate-200 border border-[#262B3D] hover:border-[#00E5FF]/40 transition-colors disabled:opacity-40"
              >
                <span className="truncate">{item.label}</span>
                <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-[#0B0C10] text-slate-400 border border-[#232736] shrink-0">
                  {item.category}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="p-3 bg-[#0F111A] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Velocity..."
          className="flex-1 bg-[#161926] border border-[#262B3D] rounded-lg px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E10600]"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="w-9 h-9 rounded-lg bg-[#E10600] hover:bg-[#B00500] text-white flex items-center justify-center disabled:opacity-40 transition-colors shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
