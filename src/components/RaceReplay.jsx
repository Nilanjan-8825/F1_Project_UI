import React, { useState, useEffect, useRef, createContext, Suspense } from 'react';
import { Play, Pause, FastForward, Rewind, RotateCcw, Loader2, Radio, AlertCircle, Mountain, Map as MapIcon } from 'lucide-react';
import { DriverPortrait } from './F1MediaComponents';
import CarLoader, { useGantryPhase } from './CarLoader';
import { getReplayWebSocketUrl } from '../api';
import { getFirebaseIdToken, isFirebaseAuthConfigured } from '../lib/firebaseAuth';

const Circuit3DTopographic = React.lazy(() => import('./Circuit3DTopographic'));

export const RaceReplayContext = createContext();

const SPEED_OPTIONS = [0.5, 1, 2, 5, 10, 20];

const getTireColor = (compound) => {
  switch (compound?.toLowerCase()) {
    case 'soft': return '#EF4444';
    case 'medium': return '#EAB308';
    case 'hard': return '#F3F4F6';
    case 'intermediate': return '#22C55E';
    case 'wet': return '#3B82F6';
    default: return '#9CA3AF';
  }
};

const getTrackStatusStyle = (code, isGreenFlashing) => {
  if (isGreenFlashing) {
    return 'bg-emerald-500/30 text-emerald-200 border-emerald-400 shadow-[0_0_14px_rgba(34,197,94,0.45)]';
  }
  switch (code) {
    case 'SC':
    case 'VSC':
      return 'bg-amber-500/25 text-amber-300 border-amber-400/60 shadow-[0_0_12px_rgba(245,158,11,0.35)]';
    case 'YELLOW':
    case 'DOUBLE_YELLOW':
      return 'bg-yellow-500/25 text-yellow-200 border-yellow-400/60 shadow-[0_0_12px_rgba(250,204,21,0.35)]';
    case 'RED':
      return 'bg-red-600/30 text-red-200 border-red-500/70 animate-pulse shadow-[0_0_14px_rgba(239,68,68,0.45)]';
    default:
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40';
  }
};

const TrackMap = ({ trackData, positions, clock, trackStatus, greenFlashPhase, speed }) => {
  if (!trackData) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        Track data unavailable
      </div>
    );
  }

  let pathString = trackData.path;
  const pts = trackData.track || trackData.track_points;
  if (!pathString && Array.isArray(pts) && pts.length > 0) {
    pathString = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ') + ' Z';
  }

  const startPt = trackData.start_finish || (Array.isArray(pts) && pts[0]) || null;
  const corners = Array.isArray(trackData.corners) ? trackData.corners : [];
  const sectorPaths = trackData.sector_paths || {};
  const turnPaths = trackData.turn_paths || {};

  const statusCode = trackStatus?.code || 'GREEN';
  const statusScope = trackStatus?.scope || 'none';
  const activeSectors = Array.isArray(trackStatus?.sectors) ? trackStatus.sectors : [];
  const doubleSectors = new Set(Array.isArray(trackStatus?.double_sectors) ? trackStatus.double_sectors : []);
  const activeTurns = Array.isArray(trackStatus?.turns) ? trackStatus.turns : [];
  const activeTurnSet = new Set(activeTurns);

  const isFullCaution = statusScope === 'full' && statusCode !== 'GREEN';
  const fullTrackColor =
    statusCode === 'RED'
      ? '#EF4444'
      : statusCode === 'SC' || statusCode === 'VSC'
      ? '#F59E0B'
      : '#FACC15';

  const isGreenVisible = greenFlashPhase === 'solid' || greenFlashPhase === 'fading';
  const greenOpacity = greenFlashPhase === 'solid' ? 0.95 : 0;
  const greenTransition =
    greenFlashPhase === 'solid' ? 'opacity 120ms ease-out' : 'opacity 900ms ease-out';

  // Smooth linear interpolation tuned to current playback speed
  const dotTransitionMs = speed >= 15 ? 160 : speed >= 8 ? 210 : 260;

  // Render leaders last so P1/P2 appear on top when lapping backmarkers
  const orderedForDraw = [...positions].reverse();

  const badgeLabel =
    greenFlashPhase === 'solid'
      ? 'Green Flag'
      : trackStatus?.label || statusCode;

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-gray-950 overflow-hidden">
      {/* Top HUD Overlay: Circuit + Clock + Track Status */}
      <div className="absolute top-3 left-4 right-4 flex items-center justify-between pointer-events-none z-10">
        <div className="flex items-center gap-3 bg-gray-900/85 backdrop-blur px-3 py-1.5 rounded-lg border border-gray-800">
          <Radio className="w-4 h-4 text-red-500 animate-pulse" />
          <span className="text-sm font-bold text-white tracking-wide">
            {trackData.circuit_name || 'Circuit'}
          </span>
          {clock && (
            <span className="text-xs font-mono text-gray-400 border-l border-gray-700 pl-3">
              {clock}
            </span>
          )}
        </div>

        {trackStatus && (
          <div
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border transition-all duration-300 ${getTrackStatusStyle(
              statusCode,
              greenFlashPhase === 'solid'
            )}`}
          >
            {badgeLabel}
          </div>
        )}
      </div>

      <svg viewBox="0 0 1000 1000" className="w-full h-full p-4 select-none">
        {/* Base Track Border & Normal Asphalt */}
        {pathString && (
          <>
            <path
              d={pathString}
              fill="none"
              stroke="#1F2937"
              strokeWidth="26"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathString}
              fill="none"
              stroke="#374151"
              strokeWidth="16"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Full-Track Caution Highlight (Full Yellow / Safety Car / VSC / Red Flag) */}
        {pathString && isFullCaution && (
          <g>
            <path
              d={pathString}
              fill="none"
              stroke={fullTrackColor}
              strokeWidth="32"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.28"
            />
            <path
              d={pathString}
              fill="none"
              stroke={fullTrackColor}
              strokeWidth="17"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.92"
            />
          </g>
        )}

        {/* Localized Marshal Sector Yellow / Double Yellow Highlights */}
        {!isFullCaution &&
          activeSectors.map((secNum) => {
            const segPath = sectorPaths[String(secNum)];
            if (!segPath) return null;
            const isDbl = doubleSectors.has(secNum);
            const segColor = isDbl ? '#F59E0B' : '#FACC15';
            return (
              <g key={`yellow-sec-${secNum}`}>
                <path
                  d={segPath}
                  fill="none"
                  stroke={segColor}
                  strokeWidth="32"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.35"
                />
                <path
                  d={segPath}
                  fill="none"
                  stroke={segColor}
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

        {/* Localized Turn Yellow Highlights */}
        {!isFullCaution &&
          activeTurns.map((turnNum) => {
            const tPath = turnPaths[String(turnNum)];
            if (!tPath) return null;
            return (
              <g key={`yellow-turn-${turnNum}`}>
                <path
                  d={tPath}
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="32"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.35"
                />
                <path
                  d={tPath}
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

        {/* 1-Second Green Flag Full-Track Flash + Smooth Fade-Out */}
        {pathString && isGreenVisible && (
          <g style={{ opacity: greenOpacity, transition: greenTransition }}>
            <path
              d={pathString}
              fill="none"
              stroke="#22C55E"
              strokeWidth="32"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.32"
            />
            <path
              d={pathString}
              fill="none"
              stroke="#22C55E"
              strokeWidth="17"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Start / Finish Marker */}
        {startPt && (
          <g transform={`translate(${startPt.x}, ${startPt.y})`}>
            <circle r="11" fill="#FFFFFF" stroke="#EF4444" strokeWidth="3" />
          </g>
        )}

        {/* Corner Numbers (highlighted if turn is under yellow) */}
        {corners.map((c, idx) => {
          const isTurnYellow = !isFullCaution && activeTurnSet.has(c.number);
          return (
            <g key={`corner-${idx}`}>
              {isTurnYellow && (
                <circle cx={c.x} cy={c.y} r="11" fill="rgba(250, 204, 21, 0.22)" stroke="#FACC15" strokeWidth="1.5" />
              )}
              <text
                x={c.x}
                y={c.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={isTurnYellow ? '#FEF08A' : '#6B7280'}
                fontSize={isTurnYellow ? '12.5' : '11'}
                fontWeight={isTurnYellow ? '800' : '600'}
              >
                {c.number}{c.letter || ''}
              </text>
            </g>
          );
        })}

        {/* Driver Dots & Synchronized SVG Labels */}
        {orderedForDraw.map((pos) => {
          const isOut = pos.status === 'OUT';
          const isLeader = pos.position === 1;
          return (
            <g
              key={pos.driver}
              style={{
                transform: `translate(${pos.x}px, ${pos.y}px)`,
                transition: `transform ${dotTransitionMs}ms linear`,
                opacity: isOut ? 0.3 : 1,
              }}
            >
              {isLeader && !isOut && (
                <circle r="15" fill="none" stroke={pos.color || '#EF4444'} strokeWidth="2" opacity="0.6" />
              )}
              <circle
                r={isLeader ? '10' : '8.5'}
                fill={pos.color || '#EF4444'}
                stroke="#0B0F19"
                strokeWidth="2.5"
              />
              <g transform="translate(12, -10)">
                <rect
                  x="-2"
                  y="-9"
                  width="34"
                  height="15"
                  rx="3"
                  fill="rgba(11, 15, 25, 0.82)"
                />
                <text
                  x="15"
                  y="1.5"
                  textAnchor="middle"
                  fill="#F9FAFB"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  {pos.driver}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const TimingTower = ({ positions, year, selectedDriver, onSelectDriver }) => {
  const sortedPositions = [...positions].sort((a, b) => (a.position || 99) - (b.position || 99));

  return (
    <div className="w-72 sm:w-80 bg-[#0E1018] border-l border-[#232736] flex flex-col h-full shrink-0">
      <div className="px-3.5 py-2.5 bg-[#141724] font-heading font-bold italic text-white uppercase text-xs tracking-wider border-b border-[#232736] flex items-center justify-between">
        <span>Live Timing</span>
        <div className="flex items-center gap-3 text-[10px] font-mono not-italic text-slate-400">
          <span>GAP</span>
          <span>TYRE</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-[#1C2030]">
        {sortedPositions.map((pos, idx) => {
          const isOut = pos.status === 'OUT';
          const isPit = pos.status === 'PIT';
          const isSelected = selectedDriver === pos.driver;
          return (
            <div
              key={pos.driver}
              onClick={() => onSelectDriver && onSelectDriver(pos.driver)}
              className={`flex items-center justify-between px-3 py-1.5 cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-[#00E5FF]/12 border-l-2 border-l-[#00E5FF]'
                  : 'hover:bg-white/[0.04]'
              } ${isOut ? 'opacity-40' : ''}`}
              title="Click to focus driver in 3D Topographic Chase Cam"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-slate-400 w-5 text-right text-xs font-mono font-bold tabular-nums shrink-0">
                  {pos.position || idx + 1}
                </span>
                <DriverPortrait
                  code={pos.driver}
                  headshotUrl={pos.headshot_url}
                  team={pos.team}
                  number={pos.number}
                  year={year}
                  size="sm"
                  className="rounded-md"
                />
                <div
                  className="w-[3px] h-5 rounded-full shrink-0"
                  style={{ backgroundColor: pos.color || '#E10600' }}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-white font-mono font-bold text-xs tracking-tight">
                      {pos.driver}
                    </span>
                    {isPit && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono font-bold">
                        PIT
                      </span>
                    )}
                  </div>
                  {pos.team && (
                    <div className="text-[10px] text-slate-500 truncate max-w-[92px] leading-tight">
                      {pos.team}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xs font-mono tabular-nums text-slate-200">
                  {pos.gap || 'LEADER'}
                </span>
                <span
                  className="text-[10px] w-5 h-5 flex items-center justify-center rounded-full uppercase font-mono font-extrabold shrink-0 ring-2 ring-black/60"
                  style={{
                    backgroundColor: 'transparent',
                    border: `2px solid ${getTireColor(pos.compound)}`,
                    color: getTireColor(pos.compound),
                  }}
                  title={`${pos.compound || 'Tire'}${pos.tyre_life ? ` (${pos.tyre_life} laps)` : ''}`}
                >
                  {pos.compound?.[0] || '-'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const RaceReplay = ({
  year,
  event,
  session,
  onLapChange,
  seekRequest,
  initialViewMode = '2d',
}) => {
  const [viewMode, setViewMode] = useState(initialViewMode); // '2d' | '3d'
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    setViewMode(initialViewMode);
  }, [initialViewMode]);
  const [speed, setSpeed] = useState(5);
  const [lap, setLap] = useState(1);
  const [maxLaps, setMaxLaps] = useState(1);
  const [clock, setClock] = useState('00:00');
  const [trackStatus, setTrackStatus] = useState({
    code: 'GREEN',
    label: 'Track Clear',
    scope: 'none',
    sectors: [],
    turns: [],
    green_seq: 0,
  });
  const [greenFlashPhase, setGreenFlashPhase] = useState('idle'); // 'idle' | 'solid' | 'fading'

  const [trackData, setTrackData] = useState(null);
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('Connecting to replay stream...');
  const [loadingSteps, setLoadingSteps] = useState([]);
  const [error, setError] = useState(null);
  const [reconnectTick, setReconnectTick] = useState(0);
  const replayGantryPhase = useGantryPhase(loading, !error && positions.length > 0, 520);

  const wsRef = useRef(null);
  const wsAuthedRef = useRef(false);
  const pendingCmdsRef = useRef([]);
  const pendingSeekLapRef = useRef(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  const prevStatusCodeRef = useRef(null);
  const prevGreenSeqRef = useRef(null);
  const suppressFlashUntilRef = useRef(0);
  const flashHoldTimerRef = useRef(null);
  const flashCleanupTimerRef = useRef(null);

  const clearGreenFlashTimers = () => {
    if (flashHoldTimerRef.current) {
      clearTimeout(flashHoldTimerRef.current);
      flashHoldTimerRef.current = null;
    }
    if (flashCleanupTimerRef.current) {
      clearTimeout(flashCleanupTimerRef.current);
      flashCleanupTimerRef.current = null;
    }
  };

  const triggerGreenFlash = () => {
    clearGreenFlashTimers();
    setGreenFlashPhase('solid');
    // Hold solid green for 1 full second, then smoothly fade out to normal asphalt
    flashHoldTimerRef.current = setTimeout(() => {
      setGreenFlashPhase('fading');
      flashCleanupTimerRef.current = setTimeout(() => {
        setGreenFlashPhase('idle');
      }, 950);
    }, 1000);
  };

  const sendCommand = (payload) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && wsAuthedRef.current) {
      ws.send(JSON.stringify(payload));
    } else if (
      ws &&
      (ws.readyState === WebSocket.CONNECTING ||
        (ws.readyState === WebSocket.OPEN && !wsAuthedRef.current))
    ) {
      pendingCmdsRef.current.push(payload);
    }
  };

  useEffect(() => {
    return () => clearGreenFlashTimers();
  }, []);

  useEffect(() => {
    if (onLapChange) {
      onLapChange(Math.max(1, Math.floor(lap)), maxLaps);
    }
  }, [lap, maxLaps, onLapChange]);

  useEffect(() => {
    if (!seekRequest?.id || !seekRequest?.lap) return;
    const target = Math.max(1, Number(seekRequest.lap));
    if (!loading && wsAuthedRef.current) {
      const clamped = maxLaps > 1 ? Math.min(maxLaps, target) : target;
      suppressFlashUntilRef.current = Date.now() + 800;
      setLap(clamped);
      sendCommand({ action: 'seek_lap', lap: clamped });
      pendingSeekLapRef.current = null;
    } else {
      pendingSeekLapRef.current = target;
    }
  }, [seekRequest?.id]);

  useEffect(() => {
    if (!year || !event || !session) return;

    let active = true;
    clearGreenFlashTimers();
    setGreenFlashPhase('idle');
    prevStatusCodeRef.current = null;
    prevGreenSeqRef.current = null;
    pendingCmdsRef.current = [];
    wsAuthedRef.current = false;

    setLoading(true);
    setError(null);
    setStatusMessage(`Loading ${year} ${event} (${session})...`);
    setLoadingSteps([]);
    setPositions([]);
    setLap(1);
    setIsPlaying(true);

    const wsUrl = getReplayWebSocketUrl({
      year: String(year),
      event: String(event),
      session: String(session),
      speed: String(speedRef.current),
      autoplay: 'true',
    });

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = async () => {
      if (!active) return;
      if (isFirebaseAuthConfigured) {
        const token = await getFirebaseIdToken(false);
        if (!active || ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify({ action: 'auth', token: token || '' }));
      }
      wsAuthedRef.current = true;
      ws.send(JSON.stringify({ action: 'speed', speed: speedRef.current }));
      while (pendingCmdsRef.current.length > 0) {
        const cmd = pendingCmdsRef.current.shift();
        ws.send(JSON.stringify(cmd));
      }
    };

    ws.onmessage = (msgEvent) => {
      if (!active) return;
      try {
        const data = JSON.parse(msgEvent.data);
        if (data.type === 'status') {
          const msg = data.message || 'Loading session telemetry...';
          setStatusMessage(msg);
          if (data.step) {
            setLoadingSteps((prev) => {
              const updated = prev.map((s) => ({ ...s, done: true }));
              const existingIdx = updated.findIndex((s) => s.step === data.step);
              if (existingIdx >= 0) {
                updated[existingIdx] = { step: data.step, message: msg, done: false };
                return updated;
              }
              return [...updated, { step: data.step, message: msg, done: false }];
            });
          }
        } else if (data.type === 'metadata') {
          if (data.track_shape) setTrackData(data.track_shape);
          if (data.total_laps) setMaxLaps(data.total_laps);
        } else if (data.type === 'position_update') {
          if (Array.isArray(data.positions)) setPositions(data.positions);
          if (data.lap) setLap(data.lap);
          if (data.total_laps) setMaxLaps(data.total_laps);
          if (data.clock) setClock(data.clock);

          if (data.track_status) {
            const nextStatus = data.track_status;
            const nextCode = nextStatus.code || 'GREEN';
            const nextSeq = typeof nextStatus.green_seq === 'number' ? nextStatus.green_seq : null;

            const prevCode = prevStatusCodeRef.current;
            const prevSeq = prevGreenSeqRef.current;
            const isSuppressed = Date.now() < suppressFlashUntilRef.current;

            if (!isSuppressed && nextCode === 'GREEN') {
              const clearedFromCaution = prevCode !== null && prevCode !== 'GREEN';
              const seqIncremented = prevSeq !== null && nextSeq !== null && nextSeq > prevSeq;
              if (clearedFromCaution || seqIncremented) {
                triggerGreenFlash();
              }
            } else if (nextCode !== 'GREEN') {
              // Cancel any lingering green fade immediately if a new caution comes out
              clearGreenFlashTimers();
              setGreenFlashPhase('idle');
            }

            prevStatusCodeRef.current = nextCode;
            if (nextSeq !== null) prevGreenSeqRef.current = nextSeq;
            setTrackStatus(nextStatus);
          }

          if (typeof data.playing === 'boolean') setIsPlaying(data.playing);
          setLoading(false);
          if (pendingSeekLapRef.current != null) {
            const seekTarget = Math.max(
              1,
              Math.min(data.total_laps || maxLaps || 99, Number(pendingSeekLapRef.current))
            );
            pendingSeekLapRef.current = null;
            suppressFlashUntilRef.current = Date.now() + 800;
            setLap(seekTarget);
            sendCommand({ action: 'seek_lap', lap: seekTarget });
          }
        } else if (data.type === 'lap_update') {
          if (data.lap) setLap(data.lap);
          if (data.total_laps) setMaxLaps(data.total_laps);
        } else if (data.type === 'end_of_session') {
          setIsPlaying(false);
        } else if (data.type === 'error') {
          setError(data.message || 'Failed to stream race replay.');
          setLoading(false);
        }
      } catch (err) {
        console.error('Error parsing replay WebSocket message:', err);
      }
    };

    ws.onerror = () => {
      if (!active) return;
      setError('Unable to connect to replay WebSocket stream (ws://localhost:8000).');
      setLoading(false);
    };

    return () => {
      active = false;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    };
  }, [year, event, session, reconnectTick]);

  const togglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    sendCommand({ action: next ? 'play' : 'pause' });
  };

  const handleRestart = () => {
    suppressFlashUntilRef.current = Date.now() + 800;
    clearGreenFlashTimers();
    setGreenFlashPhase('idle');
    prevStatusCodeRef.current = null;
    prevGreenSeqRef.current = null;
    setLap(1);
    setIsPlaying(true);
    sendCommand({ action: 'restart' });
  };

  const handleSelectSpeed = (newSpeed) => {
    setSpeed(newSpeed);
    speedRef.current = newSpeed;
    sendCommand({ action: 'speed', speed: newSpeed });
  };

  const handleScrubLap = (targetLap) => {
    const clamped = Math.max(1, Math.min(maxLaps, Number(targetLap)));
    suppressFlashUntilRef.current = Date.now() + 800;
    prevStatusCodeRef.current = null;
    prevGreenSeqRef.current = null;
    setLap(clamped);
    sendCommand({ action: 'seek_lap', lap: clamped });
  };

  const handleStepLap = (delta) => {
    handleScrubLap(Math.floor(lap) + delta);
  };

  return (
    <RaceReplayContext.Provider value={{ isPlaying, setIsPlaying, speed, setSpeed: handleSelectSpeed, lap, setLap }}>
      <div className="flex flex-col h-[74vh] bg-black border border-[#232736] rounded-xl overflow-hidden shadow-2xl">
        {/* Top Stage View Switcher: 2D Telemetry Map vs 3D Topographic & Elevation Circuit */}
        <div className="px-4 py-2 bg-[#11141E] border-b border-[#232736] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 bg-[#090B10] p-1 rounded-lg border border-[#232736]">
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-heading font-bold italic uppercase tracking-wider transition-all ${
                viewMode === '2d'
                  ? 'bg-[#E10600] text-white shadow-[0_0_12px_rgba(225,6,0,0.45)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>2D Telemetry Map</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-heading font-bold italic uppercase tracking-wider transition-all ${
                viewMode === '3d'
                  ? 'bg-[#00E5FF]/20 text-[#00E5FF] border border-[#00E5FF]/50 shadow-[0_0_14px_rgba(0,229,255,0.2)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Mountain className="w-3.5 h-3.5" />
              <span>3D Topographic &amp; Elevation</span>
            </button>
          </div>

          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            {viewMode === '3d'
              ? 'Drag to Rotate • Scroll to Zoom • Click Driver in Timing Tower for Chase Cam'
              : 'FIA Sector Telemetry & Live Track Status'}
          </span>
        </div>

        {/* Main Content Area */}
        <div className="flex flex-1 overflow-hidden relative">
          {replayGantryPhase !== 'ready' ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-gray-300 px-6">
              <div>
                <CarLoader
                  status={replayGantryPhase === 'verified' ? 'verified' : 'loading'}
                  label={statusMessage}
                  verifiedLabel="Replay Telemetry Verified — Lights Out!"
                />
              </div>
              {loadingSteps.length > 0 && (
                <div className="bg-gray-900/90 border border-gray-800 rounded-xl px-4 py-3 w-full max-w-md space-y-2">
                  {loadingSteps.map((st) => {
                    const stepDone = st.done || replayGantryPhase === 'verified';
                    return (
                      <div key={st.step} className="flex items-center gap-2.5 text-xs">
                        {stepDone ? (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_rgba(34,197,94,0.8)]" />
                        ) : (
                          <Loader2 className="w-3.5 h-3.5 text-red-500 animate-spin shrink-0" />
                        )}
                        <span className={stepDone ? 'text-emerald-300/90' : 'text-gray-100 font-medium'}>
                          {st.message}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : error ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 text-center">
              <AlertCircle className="w-10 h-10 text-red-500" />
              <div className="text-gray-200 font-semibold">{error}</div>
              <button
                type="button"
                onClick={() => setReconnectTick((t) => t + 1)}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Retry Stream
              </button>
            </div>
          ) : (
            <>
              <div className="flex-1 relative min-w-0">
                {viewMode === '3d' ? (
                  <Suspense
                    fallback={
                      <div className="h-full w-full flex items-center justify-center bg-[#0B0C10]">
                        <CarLoader label="Loading 3D Topographic WebGL Engine..." />
                      </div>
                    }
                  >
                    <Circuit3DTopographic
                      trackData={trackData}
                      positions={positions}
                      clock={clock}
                      trackStatus={trackStatus}
                      greenFlashPhase={greenFlashPhase}
                      speed={speed}
                      isPlaying={isPlaying}
                      selectedDriver={selectedDriver}
                      onSelectDriver={setSelectedDriver}
                    />
                  </Suspense>
                ) : (
                  <TrackMap
                    trackData={trackData}
                    positions={positions}
                    clock={clock}
                    trackStatus={trackStatus}
                    greenFlashPhase={greenFlashPhase}
                    speed={speed}
                  />
                )}
              </div>
              <TimingTower
                positions={positions}
                year={year}
                selectedDriver={selectedDriver}
                onSelectDriver={setSelectedDriver}
              />
            </>
          )}
        </div>

        {/* Playback Controls Bar */}
        <div className="min-h-[4rem] py-2 bg-gray-900 border-t border-gray-800 flex flex-wrap items-center px-4 sm:px-6 gap-3 sm:gap-5">
          {/* Transport Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="p-2 text-gray-400 hover:text-white transition-colors"
              onClick={handleRestart}
              title="Restart Replay"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              className="p-2 text-gray-400 hover:text-white transition-colors disabled:opacity-40"
              onClick={() => handleStepLap(-1)}
              disabled={lap <= 1}
              title="Previous Lap"
            >
              <Rewind className="w-5 h-5" />
            </button>
            <button
              type="button"
              className="p-3 bg-red-600 hover:bg-red-500 rounded-full text-white transition-colors shadow-[0_0_15px_rgba(220,38,38,0.5)]"
              onClick={togglePlay}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>
            <button
              type="button"
              className="p-2 text-gray-400 hover:text-white transition-colors disabled:opacity-40"
              onClick={() => handleStepLap(1)}
              disabled={lap >= maxLaps}
              title="Next Lap"
            >
              <FastForward className="w-5 h-5" />
            </button>
          </div>

          {/* Clickable Speed Selector Pills */}
          <div className="flex items-center bg-gray-800/90 p-1 rounded-lg border border-gray-700/60 select-none">
            {SPEED_OPTIONS.map((opt) => {
              const active = speed === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelectSpeed(opt)}
                  className={`px-2 py-1 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-gray-700/60'
                  }`}
                  title={`Set playback speed to ${opt}x`}
                >
                  {opt}x
                </button>
              );
            })}
          </div>

          {/* Lap Scrubber */}
          <div className="flex-1 min-w-[180px] flex items-center gap-3 sm:gap-4">
            <span className="text-gray-300 text-xs sm:text-sm font-mono w-20 text-right select-none">
              Lap {Math.floor(lap)}
            </span>
            <input
              type="range"
              min="1"
              max={Math.max(1, maxLaps)}
              value={Math.min(maxLaps, Math.max(1, lap))}
              onChange={(e) => handleScrubLap(Number(e.target.value))}
              className="flex-1 h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-red-500"
            />
            <span className="text-gray-400 text-xs sm:text-sm font-mono w-12 select-none">
              / {maxLaps}
            </span>
          </div>
        </div>
      </div>
    </RaceReplayContext.Provider>
  );
};

export default RaceReplay;
