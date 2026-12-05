import React, { useState, useEffect } from 'react';
import { api } from '../api';
import clsx from 'clsx';
import CarLoader from './CarLoader';
import { DriverPortrait } from './F1MediaComponents';

export default function SectorTimesTable({ year, event, session }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      const res = await api.getSectorTimes(year, event, session);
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
        <CarLoader label="Loading Sector Splits..." />
      </div>
    );
  }

  const formatTime = (sec) => {
    if (!sec) return '-';
    if (sec > 60) {
      const m = Math.floor(sec / 60);
      const s = (sec % 60).toFixed(3);
      return `${m}:${s.padStart(6, '0')}`;
    }
    return sec.toFixed(3);
  };

  return (
    <div className="f1-panel overflow-hidden flex flex-col h-[420px]">
      <div className="px-5 py-3.5 bg-[#151824] border-b border-[#232736] flex items-center justify-between">
        <h3 className="text-f1-heading text-base text-white flex items-center gap-2">
          <span className="w-1 h-4 bg-purple-500 rounded-full" />
          Best Sector Splits
        </h3>
        <span className="text-[10px] font-mono uppercase text-purple-400">Purple = Session Best</span>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-[#0F111A] text-[10px] font-mono uppercase text-slate-400 border-b border-[#232736]">
            <tr>
              <th className="px-4 py-2.5">Driver</th>
              <th className="px-3 py-2.5 text-right">Sector 1</th>
              <th className="px-3 py-2.5 text-right">Sector 2</th>
              <th className="px-3 py-2.5 text-right">Sector 3</th>
              <th className="px-4 py-2.5 text-right">Best Lap</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1C2030]">
            {data.map((row, idx) => (
              <tr key={row.driver || idx} className="hover:bg-white/[0.03] transition-colors">
                <td className="px-4 py-2 font-mono font-bold text-white flex items-center gap-2.5">
                  <DriverPortrait code={row.driver} year={year} size="xs" />
                  <span>{row.driver}</span>
                </td>
                <td className={clsx('px-3 py-2 font-mono text-right tabular-nums', row.isS1Purple ? 'text-purple-400 font-bold' : row.isS1Green ? 'text-emerald-400' : 'text-slate-300')}>
                  {formatTime(row.s1)}
                </td>
                <td className={clsx('px-3 py-2 font-mono text-right tabular-nums', row.isS2Purple ? 'text-purple-400 font-bold' : row.isS2Green ? 'text-emerald-400' : 'text-slate-300')}>
                  {formatTime(row.s2)}
                </td>
                <td className={clsx('px-3 py-2 font-mono text-right tabular-nums', row.isS3Purple ? 'text-purple-400 font-bold' : row.isS3Green ? 'text-emerald-400' : 'text-slate-300')}>
                  {formatTime(row.s3)}
                </td>
                <td className={clsx('px-4 py-2 font-mono text-right font-bold tabular-nums', row.isLapPurple ? 'text-purple-400' : 'text-white')}>
                  {formatTime(row.lapTime)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
