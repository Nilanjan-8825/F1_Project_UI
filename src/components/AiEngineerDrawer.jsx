import React, { useState, useRef, useEffect } from 'react';
import { Send, X, Maximize2, Cpu, Sparkles } from 'lucide-react';
import { api } from '../api';
import ChatMessage from './ChatMessage';
import { cleanEventTitle } from '../lib/f1Media';

/**
 * Docked Velocity AI Sidebar (Variant 1C).
 * Streams intermediate reasoning steps, structured tables & remaining per-email daily quota.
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
      text: 'Velocity online. Ask about tire strategy, sector deltas, weather, or full-season streaks.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!isOpen) return null;

  const shortGp = cleanEventTitle(event);
  const quickPrompts = [
    event ? `Tire strategy & pit stops in ${year} ${shortGp}` : `Longest podium streak in ${year}`,
    event ? `Fastest lap & sector breakdown in ${year} ${shortGp}` : `Most race wins in ${year}`,
  ];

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
    <aside className="w-full sm:w-[390px] xl:w-[420px] shrink-0 bg-[#0D0F17] border-l border-[#1F2434] flex flex-col h-[calc(100vh-3.5rem)] lg:h-screen fixed lg:sticky right-0 top-14 lg:top-0 z-40 shadow-2xl">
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

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {messages.map((msg, i) => (
          <ChatMessage key={msg.id || i} message={msg} animationDelay={0} />
        ))}
        <div ref={endRef} />
      </div>

      {/* Contextual Quick Prompts */}
      <div className="px-3.5 pt-2 pb-1 flex flex-wrap gap-1.5 border-t border-[#1E2230] bg-[#0F111A]">
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            type="button"
            disabled={loading}
            onClick={() => sendPrompt(qp)}
            className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-md bg-[#161926] hover:bg-[#1E2234] text-slate-300 border border-[#262B3D] truncate max-w-full transition-colors disabled:opacity-40"
          >
            <Sparkles className="w-3 h-3 text-[#00E5FF] shrink-0" />
            <span className="truncate">{qp}</span>
          </button>
        ))}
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
