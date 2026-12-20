import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Send, X, Maximize2, Cpu, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../api';
import ChatMessage from './ChatMessage';
import { cleanEventTitle } from '../lib/f1Media';

const PROMPT_CATEGORIES = ['All', 'Strategy', 'Pace', 'Quali', 'Season'];

/**
 * Docked Velocity AI Sidebar (Variant 1C).
 * Streams intermediate reasoning steps, executive briefings, interactive tables & daily quota.
 */
export default function AiEngineerDrawer({
  isOpen,
  onClose,
  onExpandFull,
  year,
  event,
  userProfile,
  onQuotaUpdate,
}) {
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Velocity Strategy & Telemetry Intelligence online. Select a suggested briefing below or ask about tyre degradation, pit windows, sector bottlenecks, or championship trends.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(true);
  const [promptCategory, setPromptCategory] = useState('All');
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
  const suggestedPrompts = useMemo(() => {
    const targetGp = event ? `${year} ${shortGp}` : `${year} Bahrain Grand Prix`;
    return [
      {
        category: 'Strategy',
        label: `Tyre strategies & stint degradation across teams in ${targetGp}`,
      },
      {
        category: 'Strategy',
        label: `Evaluate pit stop windows, undercuts & compound pace in ${targetGp}`,
      },
      {
        category: 'Pace',
        label: `Compare clean race pace & sector-by-sector deficits in ${targetGp}`,
      },
      {
        category: 'Quali',
        label: `Qualifying Q1-Q3 progression, pole margin & knockouts in ${targetGp}`,
      },
      {
        category: 'Pace',
        label: `How did track temperature & weather evolution impact ${targetGp}?`,
      },
      {
        category: 'Season',
        label: `Compare win conversion rates & longest podium streaks in ${year}`,
      },
    ];
  }, [year, event, shortGp]);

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

    await api.chatStream(q, sessionId, (evt) => {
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
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamMsgId
              ? {
                  ...m,
                  text: evt.text,
                  visual_data: evt.visual_data,
                  citations: evt.citations,
                  isStreaming: false,
                }
              : m
          )
        );
      } else if (evt.type === 'error') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamMsgId
              ? { ...m, text: evt.message || 'Communication error.', isStreaming: false }
              : m
          )
        );
      }
    });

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
          <button
            type="button"
            onClick={onExpandFull}
            title="Open Full Velocity Workspace"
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

      {/* Messages (strictly isolated scroll container) */}
      <div
        ref={messagesContainerRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-4"
      >
        {messages.map((msg, i) => (
          <ChatMessage
            key={msg.id || i}
            message={msg}
            animationDelay={0}
            onSelectPrompt={(q) => sendPrompt(q)}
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
