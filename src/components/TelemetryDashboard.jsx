import { useState, useEffect, useMemo, useRef } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Activity, Gauge, Plus, X, Loader2, SlidersHorizontal, Zap } from 'lucide-react';
import { api } from '../api';
import { cn } from '../lib/utils';
import CarLoader, { useGantryPhase } from './CarLoader';
import RaceContextHeader from './RaceContextHeader';
import { DriverPortrait, TeamCarRender } from './F1MediaComponents';
import { DRIVER_DIRECTORY, resolveTeamMeta } from '../lib/f1Media';

const MAX_DRIVERS = 5;
// High-contrast Pit Wall trace palette (ensures teammates never share identical line colors)
const TRACE_PALETTE = ['#E10600', '#00E5FF', '#FF8000', '#22C55E', '#A855F7'];

function TelemetryTooltip({ active, payload, label, unit }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-[#0D0F17]/95 border border-[#262B3D] rounded-lg px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-white/10 pb-1 mb-1.5">
        Distance: <span className="text-white font-semibold">{Math.round(Number(label) || 0)} m</span>
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-slate-200 font-semibold">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="text-white font-bold tabular-nums">
              {entry.value != null ? Math.round(Number(entry.value)) : '—'} {unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TelemetryDashboard({
  year: propYear,
  setYear: propSetYear,
  event: propEvent,
  setEvent: propSetEvent,
  session: propSession,
  setSession: propSetSession,
  schedule: propSchedule,
  telemetryPreset,
  coPilotOpen = false,
  onOpenCoPilot = null,
}) {
  const [localYear, setLocalYear] = useState('2024');
  const [localEvent, setLocalEvent] = useState('');
  const [localSession, setLocalSession] = useState('R');
  const [localSchedule, setLocalSchedule] = useState([]);

  const year = propYear ?? localYear;
  const setYear = propSetYear ?? setLocalYear;
  const event = propEvent ?? localEvent;
  const setEvent = propSetEvent ?? setLocalEvent;
  const session = propSession ?? localSession;
  const setSession = propSetSession ?? setLocalSession;
  const schedule = propSchedule ?? localSchedule;

  const [lap, setLap] = useState('fastest');
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [selectedDrivers, setSelectedDrivers] = useState(['']);
  const [totalLaps, setTotalLaps] = useState(0);
  const [telemetry, setTelemetry] = useState(null);
  const [loading, setLoading] = useState(false);
  const [driversLoading, setDriversLoading] = useState(false);
  const pendingPresetRef = useRef(null);
  const telGantryPhase = useGantryPhase(loading && !telemetry, Boolean(telemetry), 480);

  useEffect(() => {
    if (!telemetryPreset?.id) return;
    pendingPresetRef.current = telemetryPreset;
    if (!driversLoading && availableDrivers.length > 0) {
      const validCodes = new Set(
        availableDrivers.map((d) => (typeof d === 'object' ? d.abbreviation : d))
      );
      const matched = (telemetryPreset.drivers || [])
        .map((c) => String(c).toUpperCase())
        .filter((c) => validCodes.has(c))
        .slice(0, MAX_DRIVERS);
      if (matched.length > 0) {
        setSelectedDrivers(matched);
      }
      setLap(telemetryPreset.lap ? String(telemetryPreset.lap) : 'fastest');
      pendingPresetRef.current = null;
    }
  }, [telemetryPreset?.id]);

  // Fallback schedule loader only if rendered standalone without App props
  useEffect(() => {
    if (propSchedule !== undefined) return;
    let active = true;
    async function loadSchedule() {
      const data = await api.getSchedule(year);
      if (!active || !Array.isArray(data) || data.length === 0) return;
      const uniqueEvents = [];
      const seen = new Set();
      for (const evt of data) {
        const name = typeof evt === 'object' ? (evt.OfficialEventName || evt.Country) : evt;
        if (name && !seen.has(name)) {
          seen.add(name);
          uniqueEvents.push(evt);
        }
      }
      setLocalSchedule(uniqueEvents);
      const firstEvent =
        typeof uniqueEvents[0] === 'object'
          ? uniqueEvents[0].OfficialEventName || uniqueEvents[0].Country
          : uniqueEvents[0];
      setLocalEvent(firstEvent);
    }
    loadSchedule();
    return () => {
      active = false;
    };
  }, [year, propSchedule]);

  useEffect(() => {
    if (!year || !event || !session) return;
    let active = true;

    async function loadSessionMeta() {
      setDriversLoading(true);
      const [drivers, lapsData] = await Promise.all([
        api.getDrivers(year, event, session),
        api.getLaps(year, event, session),
      ]);
      if (!active) return;

      const list = Array.isArray(drivers) ? drivers : [];
      setAvailableDrivers(list);
      setTotalLaps(lapsData?.total_laps || 0);

      const preset = pendingPresetRef.current;
      const validCodes = new Set(
        list.map((d) => (typeof d === 'object' ? d.abbreviation : d))
      );
      const presetMatched =
        preset && Array.isArray(preset.drivers)
          ? preset.drivers
              .map((c) => String(c).toUpperCase())
              .filter((c) => validCodes.has(c))
              .slice(0, MAX_DRIVERS)
          : [];

      if (presetMatched.length > 0) {
        setSelectedDrivers(presetMatched);
        setLap(preset?.lap ? String(preset.lap) : 'fastest');
        pendingPresetRef.current = null;
      } else {
        // Default to iconic 2-driver head-to-head comparison when at least 2 drivers exist
        if (list.length >= 2) {
          const d1 = typeof list[0] === 'object' ? list[0].abbreviation : list[0];
          const d2 = typeof list[1] === 'object' ? list[1].abbreviation : list[1];
          setSelectedDrivers([d1, d2]);
        } else if (list.length === 1) {
          const d1 = typeof list[0] === 'object' ? list[0].abbreviation : list[0];
          setSelectedDrivers([d1]);
        } else {
          setSelectedDrivers(['']);
        }
        setLap(preset?.lap ? String(preset.lap) : 'fastest');
        pendingPresetRef.current = null;
      }
      setTelemetry(null);
      setDriversLoading(false);
    }
    loadSessionMeta();
    return () => {
      active = false;
    };
  }, [year, event, session]);

  useEffect(() => {
    const activeDrivers = selectedDrivers.filter((d) => d !== '');
    if (!year || !event || !session || activeDrivers.length === 0) {
      setTelemetry(null);
      return;
    }

    let ignore = false;
    async function loadTelemetry() {
      setLoading(true);
      const data = await api.getTelemetry(year, event, session, activeDrivers, lap);
      if (!ignore) {
        setTelemetry(data);
        setLoading(false);
      }
    }
    loadTelemetry();
    return () => {
      ignore = true;
    };
  }, [year, event, session, selectedDrivers, lap]);

  const addDriverSlot = () => {
    if (selectedDrivers.length < MAX_DRIVERS) {
      setSelectedDrivers((prev) => [...prev, '']);
    }
  };

  const removeDriverSlot = (index) => {
    if (selectedDrivers.length <= 1) return;
    setSelectedDrivers((prev) => prev.filter((_, i) => i !== index));
  };

  const updateDriverSlot = (index, value) => {
    setSelectedDrivers((prev) => {
      const updated = [...prev];
      updated[index] = value;
      return updated;
    });
  };

  const getDriverDetails = (abbr) => {
    const upper = String(abbr || '').toUpperCase();
    const apiObj = availableDrivers.find(
      (d) => (typeof d === 'object' ? d.abbreviation : d) === abbr
    );
    const dirMeta = DRIVER_DIRECTORY[upper] || {};
    const teamName =
      (typeof apiObj === 'object' ? apiObj.team : '') || dirMeta.team || 'Formula 1';
    const teamMeta = resolveTeamMeta(teamName);
    const rawColor = typeof apiObj === 'object' ? apiObj.team_color : '';
    const normalizedColor = rawColor
      ? rawColor.startsWith('#')
        ? rawColor
        : `#${rawColor}`
      : teamMeta.color;

    return {
      code: upper,
      fullName:
        (typeof apiObj === 'object' && (apiObj.full_name || apiObj.name)) ||
        dirMeta.name ||
        upper,
      number: (typeof apiObj === 'object' && apiObj.number) || dirMeta.number || '',
      team: teamName,
      teamColor: normalizedColor,
      teamGradient: teamMeta.gradient,
      headshotUrl: typeof apiObj === 'object' ? apiObj.headshot_url : null,
    };
  };

  const activeEntries = selectedDrivers
    .map((abbr, slotIndex) => ({
      abbr,
      slotIndex,
      traceColor: TRACE_PALETTE[slotIndex % TRACE_PALETTE.length],
    }))
    .filter((item) => item.abbr !== '');

  const activeDrivers = activeEntries.map((item) => item.abbr);
  const usedDrivers = activeDrivers;

  const chartData = useMemo(() => {
    if (!telemetry || activeDrivers.length === 0) return [];
    const firstDriver = activeDrivers.find((d) => telemetry[d]);
    if (!firstDriver) return [];
    const length = telemetry[firstDriver]?.distance?.length || 0;
    const rows = [];
    for (let i = 0; i < length; i++) {
      const point = { index: i, distance: telemetry[firstDriver].distance[i] };
      activeDrivers.forEach((driver) => {
        if (telemetry[driver]) {
          point[`${driver}_speed`] = telemetry[driver].speed?.[i];
          point[`${driver}_throttle`] = telemetry[driver].throttle?.[i];
        }
      });
      rows.push(point);
    }
    return rows;
  }, [telemetry, activeDrivers.join(',')]);

  const computeDriverMetrics = (abbr) => {
    const t = telemetry?.[abbr];
    if (!t || !Array.isArray(t.speed) || t.speed.length === 0) {
      return { topSpeed: null, avgSpeed: null, fullThrottlePct: null };
    }
    const validSpeeds = t.speed.filter((v) => typeof v === 'number' && !Number.isNaN(v));
    const topSpeed = validSpeeds.length > 0 ? Math.round(Math.max(...validSpeeds)) : null;
    const avgSpeed =
      validSpeeds.length > 0
        ? Math.round(validSpeeds.reduce((acc, v) => acc + v, 0) / validSpeeds.length)
        : null;

    const validThrottle = Array.isArray(t.throttle)
      ? t.throttle.filter((v) => typeof v === 'number' && !Number.isNaN(v))
      : [];
    const fullCount = validThrottle.filter((v) => v >= 98).length;
    const fullThrottlePct =
      validThrottle.length > 0 ? Math.round((fullCount / validThrottle.length) * 100) : null;

    return { topSpeed, avgSpeed, fullThrottlePct };
  };

  const lapOptions = [];
  for (let i = 1; i <= totalLaps; i++) {
    lapOptions.push(i);
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Shared Photographic Grand Prix Context Header */}
      <RaceContextHeader
        mode="telemetry"
        year={year}
        setYear={setYear}
        event={event}
        setEvent={setEvent}
        session={session}
        setSession={setSession}
        schedule={schedule}
        coPilotOpen={coPilotOpen}
        onOpenCoPilot={onOpenCoPilot}
        rightSlot={
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B0C10]/90 border border-[#262B3D]">
            <Zap className="w-3.5 h-3.5 text-[#00E5FF]" />
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-200">
              {lap === 'fastest' ? 'FASTEST LAP' : `LAP ${lap}`}
            </span>
          </div>
        }
      />

      {/* Head-to-Head Studio Driver Comparison Banner (Variant 1C) */}
      {activeEntries.length > 0 && (
        <div className="relative">
          <div
            className={cn(
              'grid gap-4',
              activeEntries.length === 1 && 'grid-cols-1',
              activeEntries.length === 2 && 'grid-cols-1 lg:grid-cols-2',
              activeEntries.length >= 3 && 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
            )}
          >
            {activeEntries.map(({ abbr, traceColor }) => {
              const info = getDriverDetails(abbr);
              const stats = computeDriverMetrics(abbr);

              return (
                <div
                  key={abbr}
                  className="relative rounded-xl overflow-hidden border border-[#232736] bg-[#12141D] p-4 sm:p-5 flex items-center justify-between gap-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
                  style={{ background: info.teamGradient }}
                >
                  {/* Top Trace Color Bar */}
                  <div
                    className="absolute top-0 left-0 right-0 h-[3px]"
                    style={{ backgroundColor: traceColor }}
                  />

                  <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 z-10">
                    <DriverPortrait
                      code={info.code}
                      headshotUrl={info.headshotUrl}
                      team={info.team}
                      year={year}
                      number={info.number}
                      size="lg"
                      className="border-white/15 shadow-lg"
                    />

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border"
                          style={{
                            backgroundColor: `${traceColor}20`,
                            borderColor: `${traceColor}66`,
                            color: '#FFFFFF',
                          }}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: traceColor }}
                          />
                          {info.code} TRACE
                        </span>
                        {info.number ? (
                          <span className="font-heading font-black italic text-sm text-white/75">
                            #{info.number}
                          </span>
                        ) : null}
                      </div>

                      <h3 className="font-heading font-black italic uppercase text-lg sm:text-xl text-white tracking-tight truncate">
                        {info.fullName}
                      </h3>
                      <p className="text-xs text-slate-300/90 font-medium truncate">{info.team}</p>

                      {/* Live Telemetry KPIs */}
                      <div className="flex flex-wrap items-center gap-3 mt-2.5 pt-2 border-t border-white/10">
                        <div>
                          <span className="block text-[9px] font-mono uppercase tracking-wider text-slate-400">
                            Top Speed
                          </span>
                          <span className="font-mono text-xs sm:text-sm font-bold text-white tabular-nums">
                            {stats.topSpeed != null ? `${stats.topSpeed} km/h` : '—'}
                          </span>
                        </div>
                        <div className="h-5 w-px bg-white/10" />
                        <div>
                          <span className="block text-[9px] font-mono uppercase tracking-wider text-slate-400">
                            Avg Speed
                          </span>
                          <span className="font-mono text-xs sm:text-sm font-bold text-slate-200 tabular-nums">
                            {stats.avgSpeed != null ? `${stats.avgSpeed} km/h` : '—'}
                          </span>
                        </div>
                        <div className="h-5 w-px bg-white/10" />
                        <div>
                          <span className="block text-[9px] font-mono uppercase tracking-wider text-slate-400">
                            Full Throttle
                          </span>
                          <span className="font-mono text-xs sm:text-sm font-bold text-[#00E5FF] tabular-nums">
                            {stats.fullThrottlePct != null ? `${stats.fullThrottlePct}%` : '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Studio Side-Profile Car Livery Render on Desktop */}
                  {activeEntries.length <= 2 && (
                    <div className="hidden sm:flex items-end justify-end shrink-0 pointer-events-none">
                      <TeamCarRender
                        team={info.team}
                        year={year}
                        className="w-36 xl:w-44 h-auto opacity-90"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Center VS Pill for 2-Driver Head-to-Head */}
          {activeEntries.length === 2 && (
            <div className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#0B0C10] border-2 border-[#262B3D] items-center justify-center shadow-xl">
              <span className="font-heading font-black italic text-xs text-[#E10600] tracking-wider">
                VS
              </span>
            </div>
          )}
        </div>
      )}

      {/* Telemetry Control Deck: Lap Picker & Driver Comparison Slots */}
      <div className="f1-panel p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-[#232736]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#E10600]/15 border border-[#E10600]/40 flex items-center justify-center">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#E10600]" />
            </div>
            <div>
              <h2 className="font-heading font-bold italic uppercase text-sm text-white tracking-wider leading-none">
                Pit Wall Channel Configuration
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Overlay up to {MAX_DRIVERS} drivers on synchronized distance-domain traces
              </p>
            </div>
          </div>

          {/* Lap Selector */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2 bg-[#0B0C10] border border-[#262B3D] rounded-lg px-3 py-1.5">
              <Gauge className="w-3.5 h-3.5 text-[#E10600] shrink-0" />
              <span className="text-[11px] font-mono uppercase text-slate-400">Target Lap</span>
              <select
                value={lap}
                onChange={(e) => setLap(e.target.value)}
                disabled={driversLoading}
                className="bg-transparent text-xs font-mono font-bold text-white outline-none cursor-pointer pr-1 disabled:opacity-50"
              >
                <option value="fastest" className="bg-[#12141D]">
                  Fastest Lap
                </option>
                {lapOptions.map((n) => (
                  <option key={n} value={n} className="bg-[#12141D]">
                    Lap {String(n).padStart(2, '0')}
                  </option>
                ))}
              </select>
            </div>

            {totalLaps > 0 && (
              <span className="text-[11px] font-mono text-slate-400 bg-[#0B0C10] border border-[#232736] px-2.5 py-1.5 rounded-lg tabular-nums">
                {totalLaps} LAPS
              </span>
            )}
          </div>
        </div>

        {/* Driver Comparison Slots */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {selectedDrivers.map((driver, index) => {
            const traceColor = TRACE_PALETTE[index % TRACE_PALETTE.length];
            const info = driver ? getDriverDetails(driver) : null;

            return (
              <div
                key={index}
                className="flex items-center gap-2.5 bg-[#0B0C10] border border-[#252A3A] rounded-lg px-2.5 py-2 focus-within:border-[#E10600]/60 transition-colors"
              >
                <span
                  className="w-1.5 h-7 rounded-full shrink-0"
                  style={{ backgroundColor: driver ? traceColor : '#262B3D' }}
                />

                {info && (
                  <DriverPortrait
                    code={info.code}
                    headshotUrl={info.headshotUrl}
                    team={info.team}
                    year={year}
                    number={info.number}
                    size="xs"
                  />
                )}

                <select
                  value={driver}
                  onChange={(e) => updateDriverSlot(index, e.target.value)}
                  disabled={driversLoading}
                  className="flex-1 min-w-0 bg-transparent text-xs font-medium text-slate-100 outline-none cursor-pointer truncate disabled:opacity-50"
                >
                  <option value="" className="bg-[#12141D]">
                    — Select Driver —
                  </option>
                  {availableDrivers.map((d) => {
                    const abbr = typeof d === 'object' ? d.abbreviation : d;
                    const name = typeof d === 'object' ? d.full_name || d.name || abbr : abbr;
                    const num = typeof d === 'object' && d.number ? `#${d.number} ` : '';
                    const isUsedElsewhere = usedDrivers.includes(abbr) && driver !== abbr;
                    return (
                      <option
                        key={abbr}
                        value={abbr}
                        disabled={isUsedElsewhere}
                        className="bg-[#12141D]"
                      >
                        {num}
                        {abbr} — {name}
                        {isUsedElsewhere ? ' (Active)' : ''}
                      </option>
                    );
                  })}
                </select>

                {selectedDrivers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeDriverSlot(index)}
                    className="p-1 rounded-md text-slate-500 hover:text-[#E10600] hover:bg-[#E10600]/10 transition-colors shrink-0"
                    title="Remove channel"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}

          {selectedDrivers.length < MAX_DRIVERS && (
            <button
              type="button"
              onClick={addDriverSlot}
              className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#2A3044] text-slate-400 hover:border-[#00E5FF]/60 hover:text-[#00E5FF] hover:bg-[#00E5FF]/5 transition-all text-xs font-mono uppercase tracking-wider"
            >
              <Plus className="w-3.5 h-3.5" />
              Compare Driver ({selectedDrivers.length}/{MAX_DRIVERS})
            </button>
          )}
        </div>
      </div>

      {/* Synchronized Telemetry Traces */}
      {telGantryPhase !== 'ready' ? (
        <div className="h-[400px] flex items-center justify-center f1-panel">
          <CarLoader
            status={telGantryPhase === 'verified' ? 'verified' : 'loading'}
            label="Loading Telemetry Channels"
            verifiedLabel="Telemetry Channels Verified — Green Light"
          />
        </div>
      ) : telemetry && activeEntries.length > 0 && chartData.length > 0 ? (
        <div className="space-y-5">
          {/* Speed Trace Card */}
          <div className="f1-panel overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 border-b border-[#232736] bg-[#0F111A] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Gauge className="w-4 h-4 text-[#E10600]" />
                <h3 className="font-heading font-bold italic uppercase text-base text-white tracking-wide">
                  Speed Trace
                </h3>
                <span className="text-[11px] font-mono text-slate-400 uppercase">
                  km/h vs Track Distance (m)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeEntries.map(({ abbr, traceColor }) => (
                  <span
                    key={abbr}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#161926] border border-[#262B3D] text-[11px] font-mono font-semibold text-slate-200"
                  >
                    <span
                      className="w-2.5 h-0.5 rounded-full"
                      style={{ backgroundColor: traceColor }}
                    />
                    {abbr}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-6">
              <div className="h-[310px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 16, bottom: 4, left: -6 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E2231" vertical={false} />
                    <XAxis
                      dataKey="distance"
                      stroke="#64748B"
                      tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      tickFormatter={(val) => `${Math.round(val)}m`}
                    />
                    <YAxis
                      stroke="#64748B"
                      domain={['auto', 'auto']}
                      tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    />
                    <Tooltip content={<TelemetryTooltip unit="km/h" />} />
                    {activeEntries.map(({ abbr, traceColor }) =>
                      telemetry[abbr] ? (
                        <Line
                          key={abbr}
                          type="monotone"
                          dataKey={`${abbr}_speed`}
                          name={abbr}
                          stroke={traceColor}
                          dot={false}
                          strokeWidth={2}
                          isAnimationActive={false}
                        />
                      ) : null
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Throttle Application Trace Card */}
          <div className="f1-panel overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 border-b border-[#232736] bg-[#0F111A] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Activity className="w-4 h-4 text-[#00E5FF]" />
                <h3 className="font-heading font-bold italic uppercase text-base text-white tracking-wide">
                  Throttle Application
                </h3>
                <span className="text-[11px] font-mono text-slate-400 uppercase">
                  Pedal % vs Track Distance (m)
                </span>
              </div>

              <span className="text-[11px] font-mono text-slate-400">
                {lap === 'fastest' ? 'FASTEST SESSION LAP' : `LAP ${lap}`}
              </span>
            </div>

            <div className="p-4 sm:p-6">
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 16, bottom: 4, left: -6 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E2231" vertical={false} />
                    <XAxis
                      dataKey="distance"
                      stroke="#64748B"
                      tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      tickFormatter={(val) => `${Math.round(val)}m`}
                    />
                    <YAxis
                      stroke="#64748B"
                      domain={[0, 100]}
                      tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      tickFormatter={(val) => `${val}%`}
                    />
                    <Tooltip content={<TelemetryTooltip unit="%" />} />
                    {activeEntries.map(({ abbr, traceColor }) =>
                      telemetry[abbr] ? (
                        <Line
                          key={abbr}
                          type="monotone"
                          dataKey={`${abbr}_throttle`}
                          name={abbr}
                          stroke={traceColor}
                          dot={false}
                          strokeWidth={1.85}
                          isAnimationActive={false}
                        />
                      ) : null
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {loading && activeDrivers.some((driver) => !telemetry[driver]) && (
            <div className="flex items-center justify-center p-3.5 f1-panel text-slate-300 text-xs font-mono gap-2">
              <Loader2 className="w-4 h-4 text-[#E10600] animate-spin" />
              <span>
                Synchronizing telemetry for{' '}
                {activeDrivers.filter((driver) => !telemetry[driver]).join(', ')}...
              </span>
            </div>
          )}
        </div>
      ) : activeEntries.length === 0 ? (
        <div className="h-[280px] flex flex-col items-center justify-center f1-panel text-slate-400 gap-2">
          <Gauge className="w-7 h-7 text-[#2A3044]" />
          <p className="text-sm font-medium">Select at least one driver channel above to inspect telemetry</p>
        </div>
      ) : (
        <div className="h-[280px] flex items-center justify-center f1-panel text-slate-400 text-sm">
          No telemetry trace recorded for this session selection.
        </div>
      )}
    </div>
  );
}
