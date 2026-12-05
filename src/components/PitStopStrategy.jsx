import React, { useState, useEffect } from 'react';
import { api } from '../api';
import CarLoader from './CarLoader';
import { DriverPortrait } from './F1MediaComponents';

export default function PitStopStrategy({ year, event, session }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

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

  if (loading) {
    return (
      <div className="f1-panel h-80 flex items-center justify-center">
        <CarLoader label="Loading Stint Strategy..." />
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
    <div className="f1-panel p-5 flex flex-col h-[364px]">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-f1-heading text-base text-white flex items-center gap-2">
          <span className="w-1 h-4 bg-[#FF8000] rounded-full" />
          Tyre Stint Strategy
        </h3>
        <div className="flex items-center gap-2.5 text-[10px] font-mono uppercase text-slate-400">
          <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-[#EF4444] inline-block" />S</span>
          <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-[#EAB308] inline-block" />M</span>
          <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-[#F1F5F9] inline-block" />H</span>
          <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-[#22C55E] inline-block" />I</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 space-y-2">
        {data.length === 0 ? (
          <div className="text-slate-500 text-xs font-mono uppercase text-center mt-14">
            No stint data recorded
          </div>
        ) : (
          data.map((driverData, idx) => (
            <div key={driverData.driver || idx} className="flex items-center gap-3">
              <div className="flex items-center gap-2 w-20 shrink-0">
                <DriverPortrait code={driverData.driver} year={year} size="xs" />
                <span className="text-xs font-mono font-bold text-white">{driverData.driver}</span>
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
          ))
        )}
      </div>
    </div>
  );
}
