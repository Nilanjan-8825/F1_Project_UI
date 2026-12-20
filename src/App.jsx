import { useState, useEffect, useRef, useCallback } from 'react';
import { api } from './api';
import Navbar from './components/Navbar';
import TelemetryDashboard from './components/TelemetryDashboard';
import Standings from './components/Standings';
import ChatPage from './components/ChatPage';
import ReplayDashboard from './components/ReplayDashboard';
import AiEngineerDrawer from './components/AiEngineerDrawer';
import AuthGate from './components/AuthGate';
import UserProfileModal from './components/UserProfileModal';

function matchEventInSchedule(scheduleList, targetEvent) {
  if (!targetEvent || !Array.isArray(scheduleList) || scheduleList.length === 0) return null;
  const norm = (s) =>
    String(s || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  const targetFold = norm(targetEvent);
  if (!targetFold) return null;

  // 1. Exact or substring match
  for (const evt of scheduleList) {
    const official = typeof evt === 'object' ? evt.OfficialEventName || evt.Country : evt;
    const country = typeof evt === 'object' ? evt.Country || '' : '';
    const location = typeof evt === 'object' ? evt.Location || '' : '';
    const hay = `${norm(official)} ${norm(country)} ${norm(location)}`;
    if (norm(official) === targetFold || hay.includes(targetFold)) {
      return official;
    }
  }

  // 2. Keyword overlap (ignoring 'formula', 'grand', 'prix', years)
  const tokens = targetFold
    .split(' ')
    .filter((t) => t.length >= 4 && !['formula', 'grand', 'prix'].includes(t) && !/^20\d{2}$/.test(t));
  let bestName = null;
  let bestHits = 0;
  for (const evt of scheduleList) {
    const official = typeof evt === 'object' ? evt.OfficialEventName || evt.Country : evt;
    const country = typeof evt === 'object' ? evt.Country || '' : '';
    const location = typeof evt === 'object' ? evt.Location || '' : '';
    const hay = `${norm(official)} ${norm(country)} ${norm(location)}`;
    const hits = tokens.filter((t) => hay.includes(t)).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestName = official;
    }
  }
  return bestHits > 0 ? bestName : null;
}

function AuthenticatedWorkspace({ userProfile, onSignOut, onQuotaUpdate, onProfileUpdate }) {
  const [activeTab, setActiveTab] = useState('replay');
  const [coPilotOpen, setCoPilotOpen] = useState(false);
  const [profileModal, setProfileModal] = useState({ open: false, tab: 'profile' });

  const [year, setYear] = useState('2024');
  const [event, setEvent] = useState('');
  const [session, setSession] = useState('R');
  const [schedule, setSchedule] = useState([]);

  const [replayLap, setReplayLap] = useState(1);
  const [replayTotalLaps, setReplayTotalLaps] = useState(0);
  const [telemetryPreset, setTelemetryPreset] = useState(null);
  const [replaySeekRequest, setReplaySeekRequest] = useState(null);
  const [focusedChatSessionId, setFocusedChatSessionId] = useState(null);
  const pendingActionEventRef = useRef(null);

  const handleReplayLapChange = useCallback((currentLap, totalLaps) => {
    setReplayLap(currentLap);
    if (totalLaps > 0) setReplayTotalLaps(totalLaps);
  }, []);

  const handleYearChange = (nextYear) => {
    const normalized = String(nextYear);
    if (normalized === String(year)) return;
    // Clear stale cross-season event & schedule in the same React render batch
    // so widgets never request e.g. year=2026 with a 2024 OfficialEventName.
    setYear(normalized);
    setEvent('');
    setSchedule([]);
  };

  useEffect(() => {
    let active = true;
    async function loadSchedule() {
      const data = await api.getSchedule(year);
      if (!active || !Array.isArray(data)) return;

      const uniqueEvents = [];
      const seen = new Set();
      for (const evt of data) {
        if (typeof evt === 'object') {
          const round = Number(evt.RoundNumber ?? 1);
          const fmt = String(evt.EventFormat || '').toLowerCase();
          if (round <= 0 || fmt.includes('testing')) continue;
        }
        const name = typeof evt === 'object' ? evt.OfficialEventName || evt.Country : evt;
        if (name && !seen.has(name)) {
          seen.add(name);
          uniqueEvents.push(evt);
        }
      }

      setSchedule(uniqueEvents);
      if (uniqueEvents.length > 0) {
        const pendingTarget = pendingActionEventRef.current;
        if (pendingTarget) {
          pendingActionEventRef.current = null;
          const matched = matchEventInSchedule(uniqueEvents, pendingTarget);
          if (matched) {
            setEvent(matched);
            return;
          }
        }

        const currentStillValid = uniqueEvents.some(
          (e) => (typeof e === 'object' ? e.OfficialEventName || e.Country : e) === event
        );
        if (!currentStillValid) {
          const first =
            typeof uniqueEvents[0] === 'object'
              ? uniqueEvents[0].OfficialEventName || uniqueEvents[0].Country
              : uniqueEvents[0];
          setEvent(first);
        }
      } else {
        setEvent('');
      }
    }
    loadSchedule();
    return () => {
      active = false;
    };
  }, [year]);

  const selectedEvt = schedule.find(
    (e) => typeof e === 'object' && (e.OfficialEventName || e.Country) === event
  );
  const isSprintWeekend = String(selectedEvt?.EventFormat || '')
    .toLowerCase()
    .includes('sprint');

  useEffect(() => {
    if (!isSprintWeekend && (session === 'S' || session === 'SQ')) {
      setSession('R');
    } else if (isSprintWeekend && (session === 'FP2' || session === 'FP3')) {
      setSession('R');
    }
  }, [isSprintWeekend, session]);

  const handleExecuteAction = useCallback(
    (action) => {
      if (!action) return;
      const targetYear = String(action.year || year);
      const targetSession = String(action.session || 'R').toUpperCase();
      setSession(targetSession);

      if (targetYear !== String(year)) {
        pendingActionEventRef.current = action.event || null;
        setYear(targetYear);
        setEvent('');
        setSchedule([]);
      } else if (action.event) {
        const matched = matchEventInSchedule(schedule, action.event);
        if (matched) {
          setEvent(matched);
        }
      }

      if (action.type === 'open_telemetry') {
        setTelemetryPreset({
          id: Date.now(),
          drivers: Array.isArray(action.drivers) ? action.drivers : [],
          lap: action.lap || 'fastest',
        });
        setActiveTab('telemetry');
      } else if (action.type === 'jump_replay') {
        if (action.lap) {
          setReplaySeekRequest({
            id: Date.now(),
            lap: Number(action.lap),
          });
        }
        setActiveTab('replay');
      }
    },
    [year, schedule]
  );

  const sessionContextProps = {
    year,
    setYear: handleYearChange,
    event,
    setEvent,
    session,
    setSession,
    schedule,
  };

  const handleOpenProfile = useCallback((initialTab = 'profile') => {
    setProfileModal({ open: true, tab: initialTab });
  }, []);

  const handleOpenCoPilot = useCallback(() => {
    setCoPilotOpen(true);
  }, []);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#0B0C10] text-slate-100">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        coPilotOpen={coPilotOpen}
        setCoPilotOpen={setCoPilotOpen}
        userProfile={userProfile}
        onSignOut={onSignOut}
        onOpenProfile={handleOpenProfile}
      />

      {/* Center Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {(activeTab === 'replay' || activeTab === 'circuit3d') && (
          <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-5 lg:p-6 pb-20">
            <ReplayDashboard
              {...sessionContextProps}
              onReplayLapChange={handleReplayLapChange}
              replaySeekRequest={replaySeekRequest}
              defaultViewMode={activeTab === 'circuit3d' ? '3d' : '2d'}
              coPilotOpen={coPilotOpen}
              onOpenCoPilot={handleOpenCoPilot}
            />
          </main>
        )}

        {activeTab === 'telemetry' && (
          <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-5 lg:p-6 pb-20">
            <TelemetryDashboard
              {...sessionContextProps}
              telemetryPreset={telemetryPreset}
              coPilotOpen={coPilotOpen}
              onOpenCoPilot={handleOpenCoPilot}
            />
          </main>
        )}

        {activeTab === 'standings' && (
          <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-5 lg:p-6 pb-20">
            <Standings
              year={year}
              setYear={handleYearChange}
              coPilotOpen={coPilotOpen}
              onOpenCoPilot={handleOpenCoPilot}
            />
          </main>
        )}

        {activeTab === 'chat' && (
          <ChatPage
            userProfile={userProfile}
            onQuotaUpdate={onQuotaUpdate}
            onExecuteAction={handleExecuteAction}
            initialSessionId={focusedChatSessionId}
            onOpenProfile={handleOpenProfile}
          />
        )}

        {activeTab !== 'chat' && (
          <footer className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-4 border-t border-[#1C202E] text-[11px] text-slate-500 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <p>
              Unofficial motorsport telemetry &amp; analytics project powered by FastF1 &amp; OpenF1. F1, FORMULA
              ONE, FORMULA 1, FIA, and related marks are trademarks of Formula One Licensing B.V.
              Not affiliated with Formula 1 companies.
            </p>
            <span className="font-mono text-[10px] text-slate-500 shrink-0">
              Signed in: {userProfile?.email} • Velocity quota:{' '}
              {userProfile?.chat_remaining_today ?? '—'}/{userProfile?.chat_daily_limit ?? '—'}
            </span>
          </footer>
        )}
      </div>

      {/* Docked Right-Hand Velocity AI Sidebar */}
      {activeTab !== 'chat' && (
        <AiEngineerDrawer
          isOpen={coPilotOpen}
          onClose={() => setCoPilotOpen(false)}
          onExpandFull={(drawerSessionId) => {
            if (drawerSessionId) {
              setFocusedChatSessionId(drawerSessionId);
            }
            setCoPilotOpen(false);
            setActiveTab('chat');
          }}
          year={year}
          event={event}
          session={session}
          activeTab={activeTab === 'circuit3d' ? 'replay' : activeTab}
          replayLap={replayLap}
          replayTotalLaps={replayTotalLaps}
          userProfile={userProfile}
          onQuotaUpdate={onQuotaUpdate}
          onExecuteAction={handleExecuteAction}
          onOpenProfile={handleOpenProfile}
        />
      )}

      {/* Global Cloud-Persisted Driver Profile & Preferences Modal */}
      <UserProfileModal
        isOpen={profileModal.open}
        initialTab={profileModal.tab}
        onClose={() => setProfileModal((prev) => ({ ...prev, open: false }))}
        userProfile={userProfile}
        onProfileUpdate={onProfileUpdate}
      />
    </div>
  );
}

export default function App() {
  return <AuthGate>{(authProps) => <AuthenticatedWorkspace {...authProps} />}</AuthGate>;
}
