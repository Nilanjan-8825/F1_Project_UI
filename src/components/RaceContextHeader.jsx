import React, { useState } from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { CountryFlag } from './F1MediaComponents';
import { cleanEventTitle, HERO_BACKDROPS } from '../lib/f1Media';

/**
 * Shared Photographic Grand Prix Context Header.
 * Displays realistic race photography with a dark obsidian vignette, crisp country flag,
 * year & Grand Prix selectors, session pills, and optional Velocity AI Co-Pilot trigger.
 */
export default function RaceContextHeader({
  mode = 'replay',
  year,
  setYear,
  event,
  setEvent,
  session,
  setSession,
  schedule = [],
  rightSlot = null,
  coPilotOpen = false,
  onOpenCoPilot = null,
}) {
  const backdrops = HERO_BACKDROPS[mode] || HERO_BACKDROPS.replay;
  const [bgIdx, setBgIdx] = useState(0);

  const selectedEvt = schedule.find(
    (e) => typeof e === 'object' && (e.OfficialEventName || e.Country) === event
  );
  const isSprintWeekend = String(selectedEvt?.EventFormat || '').toLowerCase().includes('sprint');
  const roundNum = selectedEvt?.RoundNumber;
  const locationName = selectedEvt?.Location || selectedEvt?.Country || '';
  const countryKey = selectedEvt?.Country || event || '';
  const displayTitle = cleanEventTitle(event);

  const sessionOptions = isSprintWeekend
    ? [
        { id: 'FP1', label: 'FP1' },
        { id: 'SQ', label: 'SQ' },
        { id: 'S', label: 'SPRINT' },
        { id: 'Q', label: 'QUALI' },
        { id: 'R', label: 'RACE' },
      ]
    : [
        { id: 'FP1', label: 'FP1' },
        { id: 'FP2', label: 'FP2' },
        { id: 'FP3', label: 'FP3' },
        { id: 'Q', label: 'QUALI' },
        { id: 'R', label: 'RACE' },
      ];

  return (
    <div className="relative rounded-xl overflow-hidden border border-[#232736] bg-[#10121B] shadow-[0_14px_36px_rgba(0,0,0,0.5)]">
      {/* Realistic Photographic Hero Backdrop + Multi-Stop Dark Vignette */}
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
            'linear-gradient(90deg, #0B0C10 0%, rgba(11,12,16,0.92) 48%, rgba(11,12,16,0.68) 100%)',
        }}
      />
      {/* Top 2px F1 Red Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#E10600] via-[#E10600]/60 to-transparent" />

      <div className="relative z-10 p-4 sm:p-5 flex flex-col gap-4">
        {/* Top Row: Flag + Grand Prix Title + Session Switcher Pills */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <CountryFlag country={countryKey} className="w-11 h-7 sm:w-12 sm:h-8 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-slate-400">
                <span className="px-1.5 py-0.5 rounded bg-[#E10600]/20 text-[#FF4D47] border border-[#E10600]/40 font-bold">
                  {mode === 'telemetry' ? 'PIT WALL TELEMETRY' : 'LIVE TELEMETRY'}
                </span>
                {roundNum ? <span>ROUND {String(roundNum).padStart(2, '0')}</span> : null}
                {locationName ? (
                  <span className="flex items-center gap-1 text-slate-300">
                    <MapPin className="w-3 h-3 text-[#E10600]" />
                    {locationName}
                  </span>
                ) : null}
              </div>
              <h1 className="font-heading font-black italic uppercase text-xl sm:text-2xl lg:text-[26px] text-white tracking-tight truncate mt-0.5">
                {year} {displayTitle}
              </h1>
            </div>
          </div>

          {/* Session Pills + Optional Right Telemetry Badges */}
          <div className="flex flex-wrap items-center gap-2">
            {setSession && (
              <div className="flex items-center bg-[#0B0C10]/85 p-1 rounded-lg border border-[#252A3A]">
                {sessionOptions.map((opt) => {
                  const active = session === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSession(opt.id)}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-heading font-bold tracking-wider uppercase transition-all ${
                        active
                          ? 'bg-[#E10600] text-white shadow-[0_0_14px_rgba(225,6,0,0.5)]'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
            {rightSlot}
          </div>
        </div>

        {/* Bottom Compact Filter Strip: Season + Grand Prix Dropdown */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-3 border-t border-white/10">
          <div className="flex items-center gap-2 bg-[#0B0C10]/90 border border-[#262B3D] rounded-lg px-3 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#E10600] shrink-0" />
            <span className="text-[11px] font-mono uppercase text-slate-400">Season</span>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="bg-transparent text-xs font-mono font-bold text-white outline-none cursor-pointer pr-1"
            >
              <option value="2023" className="bg-[#12141D]">2023</option>
              <option value="2024" className="bg-[#12141D]">2024</option>
              <option value="2025" className="bg-[#12141D]">2025</option>
              <option value="2026" className="bg-[#12141D]">2026</option>
            </select>
          </div>

          <div className="flex-1 flex items-center gap-2 bg-[#0B0C10]/90 border border-[#262B3D] rounded-lg px-3 py-1.5 min-w-0">
            <span className="text-[11px] font-mono uppercase text-slate-400 shrink-0">Grand Prix</span>
            <select
              value={event}
              onChange={(e) => setEvent(e.target.value)}
              className="w-full bg-transparent text-xs sm:text-sm font-semibold text-white outline-none cursor-pointer truncate"
            >
              {schedule.map((evt, idx) => {
                const eventName = typeof evt === 'object' ? (evt.OfficialEventName || evt.Country) : evt;
                const label = typeof evt === 'object' && evt.RoundNumber
                  ? `R${String(evt.RoundNumber).padStart(2, '0')} — ${cleanEventTitle(eventName)}`
                  : eventName;
                return (
                  <option key={evt.RoundNumber || idx} value={eventName} className="bg-[#12141D]">
                    {label}
                  </option>
                );
              })}
            </select>
          </div>

          {onOpenCoPilot && !coPilotOpen && (
            <button
              type="button"
              onClick={onOpenCoPilot}
              className="flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#0D131F] hover:bg-[#131C2E] border border-[#00E5FF]/35 hover:border-[#00E5FF]/70 text-white transition-all shrink-0 group shadow-[0_0_18px_rgba(0,229,255,0.08)]"
              title="Open Velocity AI Strategy & Telemetry Co-Pilot"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span className="font-heading font-bold italic uppercase text-xs tracking-wider text-white group-hover:text-[#00E5FF] transition-colors">
                Velocity
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#00E5FF]">
                AI Co-Pilot
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
