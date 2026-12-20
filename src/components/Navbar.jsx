import { cn } from '../lib/utils';
import {
  Radio,
  Mountain,
  Gauge,
  Trophy,
  Cpu,
  PanelRightOpen,
  PanelRightClose,
  LogOut,
} from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  coPilotOpen,
  setCoPilotOpen,
  userProfile,
  onSignOut,
}) {
  const tabs = [
    { id: 'replay', label: 'Live Replay', short: 'Replay', icon: Radio },
    { id: 'circuit3d', label: '3D Circuit', short: '3D Topo', icon: Mountain },
    { id: 'telemetry', label: 'Telemetry', short: 'Telemetry', icon: Gauge },
    { id: 'standings', label: 'Standings', short: 'Standings', icon: Trophy },
    { id: 'chat', label: 'Velocity', short: 'Velocity', icon: Cpu },
  ];

  return (
    <>
      {/* Desktop Left Vertical Rail (F1 TV Pro / Pit Wall Mission Control) */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen flex-col justify-between w-[84px] shrink-0 bg-[#090A0F] border-r border-[#1E2230] z-40 select-none">
        <div className="flex flex-col items-center pt-5 gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('replay')}
            className="group flex flex-col items-center gap-1 focus:outline-none"
          >
            <div className="w-12 h-9 rounded-md bg-gradient-to-br from-[#E10600] to-[#9E0400] flex items-center justify-center shadow-[0_0_20px_rgba(225,6,0,0.35)]">
              <span className="font-heading font-black italic text-white text-lg tracking-tighter">
                F1
              </span>
            </div>
            <span className="text-[9px] font-mono font-bold tracking-[0.18em] text-slate-400 uppercase group-hover:text-white transition-colors">
              DATA HUB
            </span>
          </button>

          <div className="w-10 h-[1px] bg-[#1E2230]" />

          <nav className="w-full flex flex-col gap-1.5 px-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'relative w-full py-3 rounded-lg flex flex-col items-center gap-1.5 transition-all duration-200 group',
                    isActive
                      ? 'bg-[#E10600]/14 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-[#141722]'
                  )}
                >
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#E10600] shadow-[0_0_10px_#E10600]" />
                  )}
                  <Icon
                    className={cn(
                      'w-5 h-5 transition-colors',
                      isActive ? 'text-[#E10600]' : 'text-slate-400 group-hover:text-slate-200'
                    )}
                  />
                  <span className="text-[10px] font-medium tracking-tight leading-none">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Docked Velocity Toggle & Signed-In Account Controls */}
        <div className="pb-4 px-2 flex flex-col items-center gap-2.5">
          {activeTab !== 'chat' && (
            <button
              type="button"
              onClick={() => setCoPilotOpen((prev) => !prev)}
              title={coPilotOpen ? 'Hide Velocity Sidebar' : 'Open Velocity Sidebar'}
              className={cn(
                'w-full py-2.5 rounded-lg flex flex-col items-center gap-1 text-[10px] font-medium border transition-all',
                coPilotOpen
                  ? 'bg-[#00E5FF]/12 border-[#00E5FF]/40 text-[#00E5FF]'
                  : 'bg-[#12141D] border-[#232736] text-slate-400 hover:text-white hover:border-slate-600'
              )}
            >
              {coPilotOpen ? (
                <PanelRightClose className="w-4 h-4" />
              ) : (
                <PanelRightOpen className="w-4 h-4" />
              )}
              <span>Velocity</span>
            </button>
          )}

          {userProfile && onSignOut && (
            <div className="w-full pt-2 border-t border-[#1E2230] flex flex-col items-center gap-1.5">
              {userProfile.picture ? (
                <img
                  src={userProfile.picture}
                  alt={userProfile.name || 'User'}
                  title={`${userProfile.email}\nVelocity quota: ${userProfile.chat_remaining_today ?? '—'}/${userProfile.chat_daily_limit ?? '—'} left today`}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full border border-[#2A3044] object-cover"
                />
              ) : (
                <div
                  title={userProfile.email}
                  className="w-7 h-7 rounded-full bg-[#161926] border border-[#2A3044] flex items-center justify-center text-[11px] font-bold text-slate-200 uppercase"
                >
                  {(userProfile.email || 'U')[0]}
                </div>
              )}
              <button
                type="button"
                onClick={onSignOut}
                title={`Sign out (${userProfile.email})`}
                className="w-full py-1.5 rounded-md flex items-center justify-center gap-1 text-[9px] font-mono uppercase tracking-wider text-slate-400 hover:text-[#FF4D47] hover:bg-[#E10600]/10 transition-colors"
              >
                <LogOut className="w-3 h-3" />
                <span>Exit</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile / Tablet Top Header Bar */}
      <header className="lg:hidden sticky top-0 z-40 w-full bg-[#090A0F]/95 backdrop-blur-xl border-b border-[#1E2230] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-7 rounded bg-[#E10600] flex items-center justify-center font-heading font-black italic text-white text-sm">
            F1
          </div>
          <span className="font-heading font-bold italic uppercase text-sm tracking-wider text-white">
            Data Hub
          </span>
        </div>

        <div className="flex items-center gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all',
                  isActive
                    ? 'bg-[#E10600] text-white'
                    : 'text-slate-400 hover:text-white hover:bg-[#151824]'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tab.short}</span>
              </button>
            );
          })}
          {userProfile && onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              title={`Sign out (${userProfile.email})`}
              className="ml-1 p-1.5 rounded-md text-slate-400 hover:text-[#FF4D47] hover:bg-white/5 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>
    </>
  );
}
