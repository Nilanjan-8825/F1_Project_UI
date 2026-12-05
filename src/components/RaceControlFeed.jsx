import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { AlertTriangle, Flag, ShieldAlert, Radio } from 'lucide-react';
import CarLoader from './CarLoader';

export default function RaceControlFeed({ year, event, session }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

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

  if (loading) {
    return (
      <div className="f1-panel h-72 flex items-center justify-center">
        <CarLoader label="Loading FIA Race Control..." />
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
    <div className="f1-panel overflow-hidden flex flex-col h-[310px]">
      <div className="px-5 py-3.5 bg-[#151824] border-b border-[#232736] flex items-center justify-between">
        <h3 className="text-f1-heading text-base text-white flex items-center gap-2">
          <span className="w-1 h-4 bg-[#E10600] rounded-full" />
          FIA Race Control
        </h3>
        <span className="text-[11px] font-mono text-slate-400">{messages.length} Dispatches</span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {messages.length === 0 ? (
          <div className="text-slate-500 text-xs font-mono uppercase text-center mt-12">
            No race control dispatches recorded
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 bg-[#0D0F17] px-3 py-2.5 rounded-lg border border-[#1E2230]"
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
