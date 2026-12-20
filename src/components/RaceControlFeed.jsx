import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../api';
import { AlertTriangle, Flag, ShieldAlert, Radio, Search } from 'lucide-react';
import CarLoader, { useGantryPhase } from './CarLoader';

export default function RaceControlFeed({ year, event, session }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [query, setQuery] = useState('');

  const gantryPhase = useGantryPhase(loading, messages.length > 0, 440);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      const res = await api.getRaceControl(year, event, session);
      if (active) {
        setMessages(Array.isArray(res) ? res : []);
        setLoading(false);
      }
    };
    if (year && event && session) loadData();
    return () => {
      active = false;
    };
  }, [year, event, session]);

  const filteredMessages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => {
      const cat = String(m.category || 'Info').toLowerCase();
      if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
      if (
        q &&
        !String(m.message || '').toLowerCase().includes(q) &&
        !String(m.time || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [messages, categoryFilter, query]);

  if (gantryPhase !== 'ready') {
    return (
      <div className="f1-panel h-[320px] flex items-center justify-center">
        <CarLoader
          status={gantryPhase === 'verified' ? 'verified' : 'loading'}
          label="Loading FIA Race Control..."
          verifiedLabel="FIA Race Control Verified — Green Light"
        />
      </div>
    );
  }

  const getBadge = (category) => {
    switch (category?.toLowerCase()) {
      case 'flag':
        return <Flag className="w-3.5 h-3.5 text-yellow-400 shrink-0" />;
      case 'safety car':
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'penalty':
        return <ShieldAlert className="w-3.5 h-3.5 text-[#E10600] shrink-0" />;
      default:
        return <Radio className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />;
    }
  };

  return (
    <div className="f1-panel overflow-hidden flex flex-col h-[320px]">
      <div className="px-4 py-3 bg-[#151824] border-b border-[#232736] flex items-center justify-between gap-2">
        <h3 className="text-f1-heading text-base text-white flex items-center gap-2">
          <span className="w-1 h-4 bg-[#E10600] rounded-full" />
          FIA Race Control
        </h3>
        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
          {filteredMessages.length}/{messages.length} Dispatches
        </span>
      </div>

      {/* Category & Keyword Filter Bar */}
      <div className="px-3.5 py-2 bg-[#10131D] border-b border-[#1E2231] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
          {[
            { id: 'all', label: 'All' },
            { id: 'flag', label: 'Flags' },
            { id: 'safety car', label: 'SC/VSC' },
            { id: 'penalty', label: 'Penalties' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryFilter(c.id)}
              className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase transition-colors ${
                categoryFilter === c.id
                  ? 'bg-[#E10600] text-white font-semibold'
                  : 'bg-[#0B0C10] text-slate-400 border border-[#232736] hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="relative flex items-center">
          <Search className="w-3 h-3 text-slate-500 absolute left-2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Lap / text..."
            className="bg-[#0B0C10] border border-[#262B3D] rounded-md pl-6 pr-2 py-0.5 text-[11px] font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E10600] w-24 sm:w-28"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 space-y-2">
        {filteredMessages.length === 0 ? (
          <div className="text-slate-500 text-xs font-mono uppercase text-center mt-10">
            {messages.length === 0
              ? 'No race control dispatches recorded'
              : 'No dispatches match active filter'}
          </div>
        ) : (
          filteredMessages.map((msg, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 bg-[#0D0F17] px-3 py-2 rounded-lg border border-[#1E2230]"
            >
              <span className="text-[11px] font-mono font-bold text-slate-400 whitespace-nowrap pt-0.5 min-w-[52px]">
                {msg.time || msg.clock || '--:--'}
              </span>
              <div className="mt-0.5">{getBadge(msg.category)}</div>
              <p className="text-xs text-slate-200 font-medium uppercase tracking-wide leading-snug">
                {msg.message}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
