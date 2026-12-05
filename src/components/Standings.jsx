import { useState, useEffect } from 'react';
import { api } from '../api';
import { Trophy, Award, Users, Calendar } from 'lucide-react';
import CarLoader from './CarLoader';
import { DriverPortrait, TeamCarRender, CountryFlag } from './F1MediaComponents';
import { resolveTeamMeta, HERO_BACKDROPS } from '../lib/f1Media';

export default function Standings({ year: propYear, setYear: propSetYear }) {
  const [localYear, setLocalYear] = useState('2024');
  const year = propYear || localYear;
  const setYear = propSetYear || setLocalYear;

  const [mode, setMode] = useState('drivers'); // 'drivers' | 'constructors'
  const [drivers, setDrivers] = useState([]);
  const [constructors, setConstructors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bgIdx, setBgIdx] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const yInt = parseInt(year, 10);
      const [drvData, conData] = await Promise.all([
        api.getStandings(yInt),
        api.getConstructorStandings(yInt),
      ]);
      if (!active) return;
      setDrivers(Array.isArray(drvData) ? drvData : []);
      setConstructors(Array.isArray(conData) ? conData : []);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [year]);

  const rows = mode === 'drivers' ? drivers : constructors;
  const topThree = rows.slice(0, 3);
  const maxPoints = rows.length > 0 ? Math.max(1, rows[0].points || 1) : 1;
  const backdrops = HERO_BACKDROPS.standings;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* F1 TV Pro Championship Hero Banner */}
      <div className="relative rounded-xl overflow-hidden border border-[#232736] bg-[#10121B] shadow-[0_14px_36px_rgba(0,0,0,0.5)]">
        {bgIdx < backdrops.length && (
          <img
            src={backdrops[bgIdx]}
            alt=""
            aria-hidden="true"
            onError={() => setBgIdx((i) => i + 1)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none select-none"
          />
        )}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, #0B0C10 0%, rgba(11,12,16,0.92) 50%, rgba(11,12,16,0.65) 100%)',
          }}
        />
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#E10600] via-[#E10600]/60 to-transparent" />

        <div className="relative z-10 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-slate-400">
              <span className="px-1.5 py-0.5 rounded bg-[#E10600]/20 text-[#FF4D47] border border-[#E10600]/40 font-bold">
                FIA WORLD CHAMPIONSHIP
              </span>
              <span>OFFICIAL CLASSIFICATION</span>
            </div>
            <h1 className="font-heading font-black italic uppercase text-2xl sm:text-3xl text-white tracking-tight mt-1 flex items-center gap-3">
              <Trophy className="w-7 h-7 text-[#E10600]" />
              {year} {mode === 'drivers' ? 'Driver Standings' : 'Constructor Standings'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Drivers vs Constructors Toggle */}
            <div className="flex items-center bg-[#0B0C10]/90 p-1 rounded-lg border border-[#262B3D]">
              <button
                type="button"
                onClick={() => setMode('drivers')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-heading font-bold uppercase tracking-wider transition-all ${
                  mode === 'drivers'
                    ? 'bg-[#E10600] text-white shadow-[0_0_14px_rgba(225,6,0,0.5)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                Drivers
              </button>
              <button
                type="button"
                onClick={() => setMode('constructors')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-heading font-bold uppercase tracking-wider transition-all ${
                  mode === 'constructors'
                    ? 'bg-[#E10600] text-white shadow-[0_0_14px_rgba(225,6,0,0.5)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Constructors
              </button>
            </div>

            {/* Season Selector */}
            <div className="flex items-center gap-2 bg-[#0B0C10]/90 border border-[#262B3D] rounded-lg px-3 py-2">
              <Calendar className="w-3.5 h-3.5 text-[#E10600]" />
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="bg-transparent text-xs font-mono font-bold text-white outline-none cursor-pointer"
              >
                <option value="2023" className="bg-[#12141D]">2023</option>
                <option value="2024" className="bg-[#12141D]">2024</option>
                <option value="2025" className="bg-[#12141D]">2025</option>
                <option value="2026" className="bg-[#12141D]">2026</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="f1-panel h-80 flex items-center justify-center">
          <CarLoader label="Loading Championship Standings..." />
        </div>
      ) : (
        <>
          {/* Top-3 F1 TV Studio Podium & Car Livery Cards (Variant 1B) */}
          {topThree.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {topThree.map((item) => {
                const teamName = mode === 'drivers' ? item.team : item.constructor;
                const meta = resolveTeamMeta(teamName);
                return (
                  <div
                    key={mode === 'drivers' ? item.driver : item.constructor}
                    className="relative rounded-xl overflow-hidden border p-5 flex flex-col justify-between min-h-[210px] transition-transform duration-200 hover:-translate-y-0.5 shadow-2xl"
                    style={{
                      background: meta.gradient,
                      borderColor: `${meta.color}66`,
                    }}
                  >
                    {/* Top Row: Podium Rank + Points */}
                    <div className="flex items-start justify-between z-10">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-black italic text-3xl text-white leading-none">
                            P{item.position}
                          </span>
                          <CountryFlag
                            country={item.nationality || teamName}
                            className="w-6 h-4"
                          />
                        </div>
                        <h3 className="font-heading font-bold uppercase text-lg text-white mt-1.5 leading-tight">
                          {mode === 'drivers' ? (item.full_name || item.driver) : item.constructor}
                        </h3>
                        <p
                          className="text-xs font-mono font-semibold uppercase tracking-wider mt-0.5"
                          style={{ color: meta.accent }}
                        >
                          {mode === 'drivers' ? meta.name : `${item.wins || 0} Race Wins`}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="font-mono font-extrabold text-2xl text-white tabular-nums block leading-none">
                          {item.points}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-slate-300">
                          PTS
                        </span>
                      </div>
                    </div>

                    {/* Studio Driver Cutout + Side-Profile F1 Car Livery Render */}
                    <div className="mt-4 pt-2 flex items-end justify-between gap-3 z-10">
                      {mode === 'drivers' && (
                        <DriverPortrait
                          code={item.driver}
                          team={teamName}
                          number={item.number}
                          year={year}
                          size="lg"
                          className="border-white/20 shadow-xl"
                        />
                      )}
                      <div className="flex-1 flex justify-end">
                        <TeamCarRender
                          team={teamName}
                          year={year}
                          className="h-16 sm:h-20 w-auto max-w-[230px] object-contain"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full Championship Classification Table */}
          <div className="f1-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0F111A] border-b border-[#232736] text-slate-400 text-[11px] font-mono uppercase tracking-wider">
                    <th className="px-5 py-3.5 w-16">Pos</th>
                    <th className="px-4 py-3.5">{mode === 'drivers' ? 'Driver' : 'Constructor'}</th>
                    {mode === 'drivers' && <th className="px-4 py-3.5 hidden sm:table-cell">Team</th>}
                    <th className="px-4 py-3.5 text-center w-24 hidden md:table-cell">Wins</th>
                    <th className="px-6 py-3.5 text-right w-48">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C2030]">
                  {rows.map((row, idx) => {
                    const teamName = mode === 'drivers' ? row.team : row.constructor;
                    const meta = resolveTeamMeta(teamName);
                    const pct = Math.max(3, Math.round(((row.points || 0) / maxPoints) * 100));

                    return (
                      <tr
                        key={idx}
                        className="hover:bg-white/[0.03] transition-colors group"
                      >
                        <td className="px-5 py-3 font-mono font-bold text-sm text-slate-300 tabular-nums">
                          {row.position}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-1 h-7 rounded-full shrink-0"
                              style={{ backgroundColor: meta.color }}
                            />
                            {mode === 'drivers' ? (
                              <DriverPortrait
                                code={row.driver}
                                team={teamName}
                                number={row.number}
                                year={year}
                                size="sm"
                              />
                            ) : (
                              <TeamCarRender
                                team={teamName}
                                year={year}
                                className="w-20 h-8 object-contain hidden sm:block"
                              />
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-white text-sm">
                                  {mode === 'drivers' ? (row.full_name || row.driver) : row.constructor}
                                </span>
                                <CountryFlag
                                  country={row.nationality || teamName}
                                  className="w-4 h-3"
                                />
                              </div>
                              {mode === 'drivers' && (
                                <span className="text-[11px] font-mono text-slate-500 sm:hidden">
                                  {meta.name}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {mode === 'drivers' && (
                          <td className="px-4 py-3 text-xs font-medium text-slate-300 hidden sm:table-cell">
                            {meta.name}
                          </td>
                        )}

                        <td className="px-4 py-3 text-center font-mono text-xs text-slate-300 hidden md:table-cell tabular-nums">
                          {row.wins ?? 0}
                        </td>

                        <td className="px-6 py-3">
                          <div className="flex items-center justify-end gap-3">
                            <div className="w-20 h-1.5 bg-[#1A1E2C] rounded-full overflow-hidden hidden sm:block">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${pct}%`, backgroundColor: meta.color }}
                              />
                            </div>
                            <span className="font-mono font-bold text-white text-sm tabular-nums min-w-[3.2rem] text-right">
                              {row.points}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-xs font-mono uppercase text-slate-500">
                        No classification data available for {year}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
