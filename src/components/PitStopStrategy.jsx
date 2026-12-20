import React, { useState, useEffect, useMemo } from 'react';
import { Search } from 'lucide-react';
import { api } from '../api';
import CarLoader, { useGantryPhase } from './CarLoader';
import { DriverPortrait } from './F1MediaComponents';

export default function PitStopStrategy({ year, event, session }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [compoundFilter, setCompoundFilter] = useState('all'); // 'all' | 'soft' | 'medium' | 'hard' | 'wet'
  const [stopsFilter, setStopsFilter] = useState('all'); // 'all' | '1' | '2' | '3+'

  const gantryPhase = useGantryPhase(loading, data.length > 0, 460);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      const res = await api.getPitStops(year, event, session);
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

  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((d) => {
      if (q && !String(d.driver || '').toLowerCase().includes(q)) return false;
      const stints = Array.isArray(d.stints) ? d.stints : [];
      const stopCount = Array.isArray(d.stops)
        ? d.stops.length
        : Math.max(0, stints.length - 1);

      if (compoundFilter !== 'all') {
        const hasComp = stints.some((s) => {
          const c = String(s.compound || '').toLowerCase();
          if (compoundFilter === 'wet') return c === 'intermediate' || c === 'wet';
          return c === compoundFilter;
        });
        if (!hasComp) return false;
      }

      if (stopsFilter === '1' && stopCount !== 1) return false;
      if (stopsFilter === '2' && stopCount !== 2) return false;
      if (stopsFilter === '3+' && stopCount < 3) return false;
      return true;
    });
  }, [data, query, compoundFilter, stopsFilter]);

  if (gantryPhase !== 'ready') {
    return (
      <div className="f1-panel h-[380px] flex items-center justify-center">
        <CarLoader
          status={gantryPhase === 'verified' ? 'verified' : 'loading'}
          label="Loading Stint Strategy..."
          verifiedLabel="Stint Strategy Verified — Green Light"
        />
      </div>
    );
  }

  const getCompoundColor = (compound) => {
    switch (compound?.toLowerCase()) {
      case 'soft': return '#EF4444';
      case 'medium': return '#EAB308';
      case 'hard': return '#F1F5F9';
      case 'intermediate': return '#22C55E';
      case 'wet': return '#3B82F6';
      default: return '#64748B';
    }
  };

  return (
    <div className="f1-panel p-5 flex flex-col h-[380px]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-f1-heading text-base text-white flex items-center gap-2">
          <span className="w-1 h-4 bg-[#FF8000] rounded-full" />
          Tyre Stint Strategy
        </h3>
        <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase">
          {[
            { id: 'all', label: 'All', dot: null },
            { id: 'soft', label: 'S', dot: '#EF4444' },
            { id: 'medium', label: 'M', dot: '#EAB308' },
            { id: 'hard', label: 'H', dot: '#F1F5F9' },
            { id: 'wet', label: 'I/W', dot: '#22C55E' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCompoundFilter(c.id)}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded border transition-colors ${
                compoundFilter === c.id
                  ? 'bg-[#1C2133] text-white border-[#FF8000]/60 font-bold'
                  : 'bg-[#0B0C10] text-slate-400 border-[#232736] hover:text-white'
              }`}
            >
              {c.dot && (
                <i
                  className="w-2 h-2 rounded-full inline-block"
                  style={{ backgroundColor: c.dot }}
                />
              )}
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Driver & Stop-Count Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#1E2231]">
        <div className="relative flex items-center">
          <Search className="w-3 h-3 text-slate-500 absolute left-2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Driver..."
            className="bg-[#0B0C10] border border-[#262B3D] rounded-md pl-6 pr-2 py-1 text-[11px] font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF8000] w-24 sm:w-28"
          />
        </div>
        <div className="flex items-center gap-1 text-[10px] font-mono uppercase">
          {[
            { id: 'all', label: 'All Stops' },
            { id: '1', label: '1-Stop' },
            { id: '2', label: '2-Stop' },
            { id: '3+', label: '3+' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStopsFilter(s.id)}
              className={`px-2 py-0.5 rounded border transition-colors ${
                stopsFilter === s.id
                  ? 'bg-[#FF8000]/20 text-[#FF8000] border-[#FF8000]/50 font-semibold'
                  : 'bg-[#0B0C10] text-slate-400 border-[#232736] hover:text-white'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain pr-1 space-y-2">
        {filteredData.length === 0 ? (
          <div className="text-slate-500 text-xs font-mono uppercase text-center mt-10">
            {data.length === 0 ? 'No stint data recorded' : 'No drivers match active stint filters'}
          </div>
        ) : (
          filteredData.map((driverData, idx) => {
            const stopCount = Array.isArray(driverData.stops)
              ? driverData.stops.length
              : Math.max(0, (driverData.stints?.length || 1) - 1);
            return (
              <div key={driverData.driver || idx} className="flex items-center gap-2.5">
                <div className="flex items-center gap-2 w-24 shrink-0">
                  <DriverPortrait code={driverData.driver} year={year} size="xs" />
                  <span className="text-xs font-mono font-bold text-white">{driverData.driver}</span>
                  <span className="text-[9px] font-mono text-slate-500 tabular-nums">
                    {stopCount}P
                  </span>
                </div>
                <div className="flex-1 flex h-5 bg-[#0B0C10] rounded-md overflow-hidden border border-[#1E2230]">
                  {driverData.stints?.map((stint, sIdx) => (
                    <div
                      key={sIdx}
                      title={`${stint.compound} • ${stint.duration} laps (L${stint.start_lap}–L${stint.end_lap})`}
                      className="h-full border-r border-[#0B0C10] last:border-r-0 flex items-center justify-center text-[10px] font-mono font-extrabold text-[#090A0F]"
                      style={{
                        width: `${(stint.duration / (driverData.total_laps || 70)) * 100}%`,
                        backgroundColor: getCompoundColor(stint.compound),
                      }}
                    >
                      {stint.duration >= 5 ? `${stint.compound?.[0] || ''}${stint.duration}` : ''}
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
