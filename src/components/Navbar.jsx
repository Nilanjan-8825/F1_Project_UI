import { cn } from '../lib/utils';
import { Radio, Gauge, Trophy, Cpu, PanelRightOpen, PanelRightClose } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, coPilotOpen, setCoPilotOpen }) {
  const tabs = [
    { id: 'replay', label: 'Live Replay', short: 'Replay', icon: Radio },
    { id: 'telemetry', label: 'Telemetry', short: 'Telemetry', icon: Gauge },
    { id: 'standings', label: 'Standings', short: 'Standings', icon: Trophy },
    { id: 'chat', label: 'AI Engineer', short: 'AI Chat', icon: Cpu },
  ];

  return (
    <>
      {/* Desktop Left Vertical Rail (F1 TV Pro / Pit Wall Mission Control) */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen flex-col justify-between w-[84px] shrink-0 bg-[#090A0F] border-r border-[#1E2230] z-40 select-none">
        <div className="flex flex-col items-center pt-5 gap-6">
          {/* Official-style F1 Speed Mark */}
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

          {/* Navigation Items */}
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

        {/* Bottom Docked AI Race Engineer Toggle */}
        {activeTab !== 'chat' && (
          <div className="pb-5 px-2 flex flex-col items-center">
            <button
              type="button"
              onClick={() => setCoPilotOpen((prev) => !prev)}
              title={coPilotOpen ? 'Hide AI Race Engineer Sidebar' : 'Open AI Race Engineer Sidebar'}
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
              <span>Co-Pilot</span>
            </button>
          </div>
        )}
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
        </div>
      </header>
    </>
  );
}
