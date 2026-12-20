import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../api';
import CarLoader, { useGantryPhase } from './CarLoader';

const COMPOUND_SERIES = [
  { key: 'soft', label: 'Soft', color: '#EF4444' },
  { key: 'medium', label: 'Medium', color: '#EAB308' },
  { key: 'hard', label: 'Hard', color: '#F8FAFC' },
  { key: 'intermediate', label: 'Inter', color: '#22C55E' },
  { key: 'wet', label: 'Wet', color: '#3B82F6' },
];

export default function TireDegradationChart({ year, event, session }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCompounds, setActiveCompounds] = useState(() =>
    COMPOUND_SERIES.map((c) => c.key)
  );

  const gantryPhase = useGantryPhase(loading, data.length > 0, 460);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      const res = await api.getTireDegradation(year, event, session);
      if (active) {
        setData(Array.isArray(res) ? res : []);
        setLoading(false);
      }
    };
    if (year && event && session) loadData();
    return () => {
      active = false;
    };
  }, [year, event, session]);

  if (gantryPhase !== 'ready') {
    return (
      <div className="f1-panel h-[380px] flex items-center justify-center">
        <CarLoader
          status={gantryPhase === 'verified' ? 'verified' : 'loading'}
          label="Modeling Tyre Degradation..."
          verifiedLabel="Tyre Degradation Verified — Green Light"
        />
      </div>
    );
  }

  const toggleCompound = (key) => {
    setActiveCompounds((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return [...prev, key];
    });
  };

  return (
    <div className="f1-panel p-5 flex flex-col h-[380px]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-f1-heading text-base text-white flex items-center gap-2">
          <span className="w-1 h-4 bg-[#E10600] rounded-full" />
          Tyre Pace &amp; Degradation Curve
        </h3>
        <span className="text-[10px] font-mono text-slate-400 uppercase">
          Median Clean Lap (s)
        </span>
      </div>

      {/* Interactive Compound Isolator Pills */}
      <div className="flex flex-wrap items-center gap-1.5 pb-2.5 mb-2 border-b border-[#1E2231]">
        <button
          type="button"
          onClick={() => setActiveCompounds(COMPOUND_SERIES.map((c) => c.key))}
          className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase border transition-colors ${
            activeCompounds.length === COMPOUND_SERIES.length
              ? 'bg-[#E10600] text-white border-[#E10600] font-semibold'
              : 'bg-[#0B0C10] text-slate-400 border-[#232736] hover:text-white'
          }`}
        >
          All
        </button>
        {COMPOUND_SERIES.map((c) => {
          const isOn = activeCompounds.includes(c.key);
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => toggleCompound(c.key)}
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono uppercase border transition-colors ${
                isOn
                  ? 'bg-[#171B29] text-white border-[#2E354D]'
                  : 'bg-[#0B0C10] text-slate-500 border-[#1E2231] opacity-55 hover:opacity-100'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: c.color }}
              />
              {c.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 16, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E2230" vertical={false} />
            <XAxis dataKey="lap" stroke="#64748B" tick={{ fill: '#64748B', fontSize: 11 }} />
            <YAxis stroke="#64748B" tick={{ fill: '#64748B', fontSize: 11 }} domain={['auto', 'auto']} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0E1018',
                border: '1px solid #232736',
                borderRadius: '8px',
                fontSize: '12px',
              }}
            />
            {COMPOUND_SERIES.filter((c) => activeCompounds.includes(c.key)).map((c) => (
              <Line
                key={c.key}
                connectNulls
                type="monotone"
                dataKey={c.key}
                stroke={c.color}
                strokeWidth={2}
                dot={false}
                name={c.label}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
