import React, { useState, useEffect, useMemo } from 'react';
import { Search, ArrowUpDown } from 'lucide-react';
import { api } from '../api';
import clsx from 'clsx';
import CarLoader, { useGantryPhase } from './CarLoader';
import { DriverPortrait } from './F1MediaComponents';

function parseLapStrToSec(str) {
  if (!str || typeof str !== 'string') return Infinity;
  const parts = str.trim().split(':');
  if (parts.length === 2) {
    const m = parseFloat(parts[0]);
    const s = parseFloat(parts[1]);
    return Number.isFinite(m) && Number.isFinite(s) ? m * 60 + s : Infinity;
  }
  const v = parseFloat(str);
  return Number.isFinite(v) ? v : Infinity;
}

export default function QualifyingTable({ year, event }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [phaseFilter, setPhaseFilter] = useState('all'); // 'all' | 'q3' | 'q2' | 'q1'
  const [teamFilter, setTeamFilter] = useState('all');
  const [sortBy, setSortBy] = useState('position'); // 'position' | 'q1' | 'q2' | 'q3'
  const [sortAsc, setSortAsc] = useState(true);

  const gantryPhase = useGantryPhase(loading, data.length > 0, 460);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      const res = await api.getQualifying(year, event);
      if (active) {
        setData(Array.isArray(res) ? res : []);
        setTeamFilter('all');
        setLoading(false);
      }
    };
    if (year && event) loadData();
    return () => {
      active = false;
    };
  }, [year, event]);

  const teams = useMemo(() => {
    const set = new Set();
    for (const r of data) {
      if (r.team) set.add(r.team);
    }
    return Array.from(set).sort();
  }, [data]);

  const visibleRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = data.map((r, idx) => ({ ...r, _pos: r.position ?? idx + 1 }));

    if (q) {
      rows = rows.filter(
        (r) =>
          String(r.driver || '').toLowerCase().includes(q) ||
          String(r.full_name || '').toLowerCase().includes(q) ||
          String(r.team || '').toLowerCase().includes(q)
      );
    }
    if (teamFilter !== 'all') {
      rows = rows.filter((r) => r.team === teamFilter);
    }
    if (phaseFilter === 'q3') {
      rows = rows.filter((r) => r._pos <= 10);
    } else if (phaseFilter === 'q2') {
      rows = rows.filter((r) => r._pos > 10 && r._pos <= 15);
    } else if (phaseFilter === 'q1') {
      rows = rows.filter((r) => r._pos > 15);
    }

    rows.sort((a, b) => {
      if (sortBy === 'position') {
        return sortAsc ? a._pos - b._pos : b._pos - a._pos;
      }
      const av = parseLapStrToSec(a[sortBy]);
      const bv = parseLapStrToSec(b[sortBy]);
      if (av === Infinity && bv === Infinity) return a._pos - b._pos;
      if (av === Infinity) return 1;
      if (bv === Infinity) return -1;
      return sortAsc ? av - bv : bv - av;
    });
    return rows;
  }, [data, query, teamFilter, phaseFilter, sortBy, sortAsc]);

  if (gantryPhase !== 'ready') {
    return (
      <div className="f1-panel h-[440px] flex items-center justify-center">
        <CarLoader
          status={gantryPhase === 'verified' ? 'verified' : 'loading'}
          label="Loading Qualifying Classification..."
          verifiedLabel="Qualifying Classification Verified — Green Light"
        />
      </div>
    );
  }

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
          <span className="w-1 h-4 bg-[#E10600] rounded-full" />
          Qualifying Classification
        </h3>
        {teams.length > 0 && (
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="bg-[#0B0C10] border border-[#262B3D] rounded-md px-2 py-0.5 text-[10px] font-mono text-slate-300 outline-none cursor-pointer max-w-[130px] truncate"
          >
            <option value="all">All Teams</option>
            {teams.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Interactive Filter Bar */}
      <div className="px-3.5 py-2 bg-[#10131D] border-b border-[#1E2231] flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex items-center">
          <Search className="w-3 h-3 text-slate-500 absolute left-2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Driver / Team..."
            className="bg-[#0B0C10] border border-[#262B3D] rounded-md pl-6 pr-2 py-1 text-[11px] font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E10600] w-28 sm:w-32"
          />
        </div>
        <div className="flex items-center gap-1">
          {[
            { id: 'all', label: 'All' },
            { id: 'q3', label: 'Q3' },
            { id: 'q2', label: 'Q2 Out' },
            { id: 'q1', label: 'Q1 Out' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPhaseFilter(f.id)}
              className={clsx(
                'px-2 py-0.5 rounded text-[10px] font-mono uppercase transition-colors',
                phaseFilter === f.id
                  ? 'bg-[#E10600] text-white font-semibold'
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
              <th
                onClick={() => toggleSort('position')}
                className="px-3.5 py-2.5 w-12 cursor-pointer hover:text-white select-none"
              >
                <span className="inline-flex items-center gap-1">
                  Pos
                  <ArrowUpDown
                    className={clsx(
                      'w-2.5 h-2.5',
                      sortBy === 'position' ? 'text-[#00E5FF]' : 'text-slate-600'
                    )}
                  />
                </span>
              </th>
              <th className="px-3 py-2.5">Driver</th>
              {['q1', 'q2', 'q3'].map((qKey) => (
                <th
                  key={qKey}
                  onClick={() => toggleSort(qKey)}
                  className="px-3 py-2.5 text-right cursor-pointer hover:text-white select-none"
                >
                  <span className="inline-flex items-center justify-end gap-1">
                    {qKey.toUpperCase()}
                    <ArrowUpDown
                      className={clsx(
                        'w-2.5 h-2.5',
                        sortBy === qKey ? 'text-[#00E5FF]' : 'text-slate-600'
                      )}
                    />
                  </span>
                </th>
              ))}
              <th className="px-3.5 py-2.5 text-right">Gap</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1C2030]">
            {visibleRows.map((row, idx) => (
              <tr
                key={row.driver || idx}
                className={clsx(
                  'hover:bg-white/[0.03] transition-colors',
                  row._pos > 15 ? 'bg-red-950/10' : row._pos > 10 ? 'bg-amber-950/10' : ''
                )}
              >
                <td className="px-3.5 py-2 font-mono font-bold text-slate-400 tabular-nums">
                  {row._pos}
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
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
                <td className="px-3 py-2 font-mono text-right font-bold text-white tabular-nums">{row.q3 || '-'}</td>
                <td className="px-3.5 py-2 font-mono text-right text-[11px] text-slate-400 tabular-nums">
                  {row._pos === 1
                    ? 'POLE'
                    : row.gap_to_pole != null
                      ? `+${Number(row.gap_to_pole).toFixed(3)}s`
                      : '-'}
                </td>
              </tr>
            ))}
            {visibleRows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs font-mono text-slate-500 uppercase">
                  No qualifying entries match filter
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
