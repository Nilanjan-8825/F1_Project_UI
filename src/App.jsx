import { useState, useEffect } from 'react';
import { api } from './api';
import Navbar from './components/Navbar';
import TelemetryDashboard from './components/TelemetryDashboard';
import Standings from './components/Standings';
import ChatPage from './components/ChatPage';
import ChatWidget from './components/ChatWidget';
import ReplayDashboard from './components/ReplayDashboard';
import AiEngineerDrawer from './components/AiEngineerDrawer';
import AuthGate from './components/AuthGate';

function AuthenticatedWorkspace({ userProfile, onSignOut, onQuotaUpdate }) {
  const [activeTab, setActiveTab] = useState('replay');
  const [coPilotOpen, setCoPilotOpen] = useState(false);

  const [year, setYear] = useState('2024');
  const [event, setEvent] = useState('');
  const [session, setSession] = useState('R');
  const [schedule, setSchedule] = useState([]);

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

  const sessionContextProps = {
    year,
    setYear: handleYearChange,
    event,
    setEvent,
    session,
    setSession,
    schedule,
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#0B0C10] text-slate-100">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        coPilotOpen={coPilotOpen}
        setCoPilotOpen={setCoPilotOpen}
        userProfile={userProfile}
        onSignOut={onSignOut}
      />

      {/* Center Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {activeTab === 'replay' && (
          <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-5 lg:p-6 pb-20">
            <ReplayDashboard {...sessionContextProps} />
          </main>
        )}

        {activeTab === 'telemetry' && (
          <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-5 lg:p-6 pb-20">
            <TelemetryDashboard {...sessionContextProps} />
          </main>
        )}

        {activeTab === 'standings' && (
          <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-5 lg:p-6 pb-20">
            <Standings year={year} setYear={handleYearChange} />
          </main>
        )}

        {activeTab === 'chat' && (
          <ChatPage userProfile={userProfile} onQuotaUpdate={onQuotaUpdate} />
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
          onExpandFull={() => {
            setCoPilotOpen(false);
            setActiveTab('chat');
          }}
          year={year}
          event={event}
          session={session}
          userProfile={userProfile}
          onQuotaUpdate={onQuotaUpdate}
        />
      )}

      {/* Quick Velocity Launcher Pill when drawer is closed */}
      {activeTab !== 'chat' && !coPilotOpen && (
        <ChatWidget onOpenDrawer={() => setCoPilotOpen(true)} />
      )}
    </div>
  );
}

export default function App() {
  return <AuthGate>{(authProps) => <AuthenticatedWorkspace {...authProps} />}</AuthGate>;
}
