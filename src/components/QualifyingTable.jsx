import React, { useState, useEffect } from 'react';
import { api } from '../api';
import clsx from 'clsx';
import CarLoader from './CarLoader';
import { DriverPortrait } from './F1MediaComponents';

export default function QualifyingTable({ year, event }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      const res = await api.getQualifying(year, event);
      if (active) {
        setData(Array.isArray(res) ? res : []);
        setLoading(false);
      }
    };
    if (year && event) loadData();
    return () => {
      active = false;
    };
  }, [year, event]);

  if (loading) {
    return (
      <div className="f1-panel h-80 flex items-center justify-center">
        <CarLoader label="Loading Qualifying Classification..." />
      </div>
    );
  }

  return (
    <div className="f1-panel overflow-hidden flex flex-col h-[420px]">
      <div className="px-5 py-3.5 bg-[#151824] border-b border-[#232736] flex items-center justify-between">
        <h3 className="text-f1-heading text-base text-white flex items-center gap-2">
          <span className="w-1 h-4 bg-[#E10600] rounded-full" />
          Qualifying Classification
        </h3>
        <span className="text-[10px] font-mono uppercase text-slate-400">Q1 • Q2 • Q3</span>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-[#0F111A] text-[10px] font-mono uppercase text-slate-400 border-b border-[#232736]">
            <tr>
              <th className="px-3.5 py-2.5 w-12">Pos</th>
              <th className="px-3 py-2.5">Driver</th>
              <th className="px-3 py-2.5 text-right">Q1</th>
              <th className="px-3 py-2.5 text-right">Q2</th>
              <th className="px-4 py-2.5 text-right">Q3</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1C2030]">
            {data.map((row, idx) => (
              <tr
                key={row.driver || idx}
                className={clsx(
                  'hover:bg-white/[0.03] transition-colors',
                  row.position > 15 ? 'bg-red-950/10' : row.position > 10 ? 'bg-amber-950/10' : ''
                )}
              >
                <td className="px-3.5 py-2 font-mono font-bold text-slate-400 tabular-nums">
                  {row.position ?? idx + 1}
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-[3px] h-5 rounded-full shrink-0"
                      style={{ backgroundColor: row.teamColor || '#E10600' }}
                    />
                    <DriverPortrait
                      code={row.driver}
                      headshotUrl={row.headshot_url}
                      team={row.team}
                      number={row.number}
                      year={year}
                      size="xs"
                    />
                    <span className="font-mono font-bold text-white">{row.driver}</span>
                  </div>
                </td>
                <td className="px-3 py-2 font-mono text-right text-slate-300 tabular-nums">{row.q1 || '-'}</td>
                <td className="px-3 py-2 font-mono text-right text-slate-300 tabular-nums">{row.q2 || '-'}</td>
                <td className="px-4 py-2 font-mono text-right font-bold text-white tabular-nums">{row.q3 || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
