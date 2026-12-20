import React, { useState, useEffect, useMemo } from 'react';
import { Search, ArrowUpDown } from 'lucide-react';
import { api } from '../api';
import clsx from 'clsx';
import CarLoader, { useGantryPhase } from './CarLoader';
import { DriverPortrait } from './F1MediaComponents';

export default function SectorTimesTable({ year, event, session }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [badgeFilter, setBadgeFilter] = useState('all'); // 'all' | 'top10' | 'purple' | 'green'
  const [sortBy, setSortBy] = useState('lapTime'); // 'lapTime' | 's1' | 's2' | 's3'
  const [sortAsc, setSortAsc] = useState(true);
  const [showDelta, setShowDelta] = useState(false);

  const gantryPhase = useGantryPhase(loading, data.length > 0, 460);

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

  const benchmarks = useMemo(() => {
    if (!data.length) return { s1: 0, s2: 0, s3: 0, lapTime: 0 };
    return {
      s1: Math.min(...data.map((r) => r.s1 || Infinity)),
      s2: Math.min(...data.map((r) => r.s2 || Infinity)),
      s3: Math.min(...data.map((r) => r.s3 || Infinity)),
      lapTime: Math.min(...data.map((r) => r.lapTime || Infinity)),
    };
  }, [data]);

  const visibleRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = data.map((r, idx) => ({ ...r, _rank: idx + 1 }));

    if (q) {
      rows = rows.filter((r) => String(r.driver || '').toLowerCase().includes(q));
    }
    if (badgeFilter === 'top10') {
      rows = rows.filter((r) => r._rank <= 10);
    } else if (badgeFilter === 'purple') {
      rows = rows.filter((r) => r.isS1Purple || r.isS2Purple || r.isS3Purple || r.isLapPurple);
    } else if (badgeFilter === 'green') {
      rows = rows.filter(
        (r) =>
          r.isS1Purple ||
          r.isS2Purple ||
          r.isS3Purple ||
          r.isS1Green ||
          r.isS2Green ||
          r.isS3Green
      );
    }

    rows.sort((a, b) => {
      const av = Number(a[sortBy] ?? Infinity);
      const bv = Number(b[sortBy] ?? Infinity);
      return sortAsc ? av - bv : bv - av;
    });
    return rows;
  }, [data, query, badgeFilter, sortBy, sortAsc]);

  if (gantryPhase !== 'ready') {
    return (
      <div className="f1-panel h-[440px] flex items-center justify-center">
        <CarLoader
          status={gantryPhase === 'verified' ? 'verified' : 'loading'}
          label="Loading Sector Splits..."
          verifiedLabel="Sector Splits Verified — Green Light"
        />
      </div>
    );
  }

  const formatTime = (sec, key) => {
    if (!sec) return '-';
    if (showDelta && benchmarks[key] && Number.isFinite(benchmarks[key])) {
      const diff = sec - benchmarks[key];
      if (Math.abs(diff) < 0.0005) return 'BEST';
      return `+${diff.toFixed(3)}s`;
    }
    if (sec > 60) {
      const m = Math.floor(sec / 60);
      const s = (sec % 60).toFixed(3);
      return `${m}:${s.padStart(6, '0')}`;
    }
    return sec.toFixed(3);
  };

  const toggleSort = (col) => {
    if (sortBy === col) setSortAsc((v) => !v);
    else {
      setSortBy(col);
      setSortAsc(true);
    }
  };

  return (
    <div className="f1-panel overflow-hidden flex flex-col h-[440px]">
      <div className="px-4 py-3 bg-[#151824] border-b border-[#232736] flex items-center justify-between gap-2">
        <h3 className="text-f1-heading text-base text-white flex items-center gap-2">
          <span className="w-1 h-4 bg-purple-500 rounded-full" />
          Best Sector Splits
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDelta((v) => !v)}
            className={clsx(
              'px-2 py-0.5 rounded text-[10px] font-mono uppercase border transition-colors',
              showDelta
                ? 'bg-[#00E5FF]/20 text-[#00E5FF] border-[#00E5FF]/40 font-semibold'
                : 'bg-[#0D0F17] text-slate-400 border-[#262B3D] hover:text-white'
            )}
          >
            {showDelta ? 'Showing +Delta' : 'Show +Delta'}
          </button>
          <span className="hidden sm:inline text-[10px] font-mono uppercase text-purple-400">
            Purple = Best
          </span>
        </div>
      </div>

      {/* Interactive Filter Bar */}
      <div className="px-3.5 py-2 bg-[#10131D] border-b border-[#1E2231] flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex items-center">
          <Search className="w-3 h-3 text-slate-500 absolute left-2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Driver..."
            className="bg-[#0B0C10] border border-[#262B3D] rounded-md pl-6 pr-2 py-1 text-[11px] font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-400 w-24 sm:w-28"
          />
        </div>
        <div className="flex items-center gap-1">
          {[
            { id: 'all', label: 'All' },
            { id: 'top10', label: 'Top 10' },
            { id: 'purple', label: 'Purple' },
            { id: 'green', label: 'PB' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setBadgeFilter(f.id)}
              className={clsx(
                'px-2 py-0.5 rounded text-[10px] font-mono uppercase transition-colors',
                badgeFilter === f.id
                  ? 'bg-purple-500/25 text-purple-300 border border-purple-400/50 font-semibold'
                  : 'text-slate-400 hover:text-white bg-[#0B0C10] border border-[#232736]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto overscroll-contain">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-[#0F111A] text-[10px] font-mono uppercase text-slate-400 border-b border-[#232736] z-10">
            <tr>
              <th className="px-4 py-2.5">Driver</th>
              {[
                { key: 's1', label: 'Sector 1' },
                { key: 's2', label: 'Sector 2' },
                { key: 's3', label: 'Sector 3' },
                { key: 'lapTime', label: 'Best Lap' },
              ].map((col) => (
                <th
                  key={col.key}
                  onClick={() => toggleSort(col.key)}
                  className="px-3 py-2.5 text-right cursor-pointer hover:text-white select-none"
                >
                  <span className="inline-flex items-center justify-end gap-1">
                    {col.label}
                    <ArrowUpDown
                      className={clsx(
                        'w-2.5 h-2.5',
                        sortBy === col.key ? 'text-[#00E5FF]' : 'text-slate-600'
                      )}
                    />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1C2030]">
            {visibleRows.map((row, idx) => (
              <tr key={row.driver || idx} className="hover:bg-white/[0.03] transition-colors">
                <td className="px-4 py-2 font-mono font-bold text-white flex items-center gap-2.5">
                  <DriverPortrait code={row.driver} year={year} size="xs" />
                  <span>{row.driver}</span>
                </td>
                <td className={clsx('px-3 py-2 font-mono text-right tabular-nums', row.isS1Purple ? 'text-purple-400 font-bold' : row.isS1Green ? 'text-emerald-400' : 'text-slate-300')}>
                  {formatTime(row.s1, 's1')}
                </td>
                <td className={clsx('px-3 py-2 font-mono text-right tabular-nums', row.isS2Purple ? 'text-purple-400 font-bold' : row.isS2Green ? 'text-emerald-400' : 'text-slate-300')}>
                  {formatTime(row.s2, 's2')}
                </td>
                <td className={clsx('px-3 py-2 font-mono text-right tabular-nums', row.isS3Purple ? 'text-purple-400 font-bold' : row.isS3Green ? 'text-emerald-400' : 'text-slate-300')}>
                  {formatTime(row.s3, 's3')}
                </td>
                <td className={clsx('px-3 py-2 font-mono text-right font-bold tabular-nums', row.isLapPurple ? 'text-purple-400' : 'text-white')}>
                  {formatTime(row.lapTime, 'lapTime')}
                </td>
              </tr>
            ))}
            {visibleRows.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs font-mono text-slate-500 uppercase">
                  No sector splits match filter
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
