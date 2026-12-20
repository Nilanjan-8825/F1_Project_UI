import React, { useState, useEffect } from 'react';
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
  User,
  Star,
  Camera,
  Lock,
  ChevronRight,
} from 'lucide-react';
import { UserAvatarBadge } from './UserProfileModal';
import { CountryFlag } from './F1MediaComponents';

export default function Navbar({
  activeTab,
  setActiveTab,
  coPilotOpen,
  setCoPilotOpen,
  userProfile,
  onSignOut,
  onOpenProfile,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [menuOpen]);

  const tabs = [
    { id: 'replay', label: 'Live Replay', short: 'Replay', icon: Radio },
    { id: 'circuit3d', label: '3D Circuit', short: '3D Topo', icon: Mountain },
    { id: 'telemetry', label: 'Telemetry', short: 'Telemetry', icon: Gauge },
    { id: 'standings', label: 'Standings', short: 'Standings', icon: Trophy },
    { id: 'chat', label: 'Velocity', short: 'Velocity', icon: Cpu },
  ];

  const remaining = userProfile?.chat_remaining_today ?? 0;
  const limit = Math.max(1, userProfile?.chat_daily_limit ?? 100);
  const quotaPct = Math.max(0, Math.min(100, Math.round((remaining / limit) * 100)));
  const favDriver = userProfile?.favorite_driver || '';
  const followedList = Array.isArray(userProfile?.followed_drivers)
    ? userProfile.followed_drivers
    : [];

  const openModalTab = (tabName) => {
    setMenuOpen(false);
    if (onOpenProfile) onOpenProfile(tabName);
  };

  return (
    <>
      {/* Desktop Left Vertical Rail (Pit Wall Mission Control) */}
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

        {/* Bottom Docked Velocity Toggle & Clickable Profile Trigger */}
        <div className="pb-4 px-2 flex flex-col items-center gap-2.5">
          {activeTab !== 'chat' && (
            <button
              type="button"
              onClick={() => setCoPilotOpen((prev) => !prev)}
              title={coPilotOpen ? 'Hide Velocity Sidebar' : 'Open Velocity Sidebar'}
              className={cn(
                'relative w-full py-2.5 rounded-lg flex flex-col items-center gap-1 text-[10px] font-medium border transition-all',
                coPilotOpen
                  ? 'bg-[#00E5FF]/12 border-[#00E5FF]/40 text-[#00E5FF]'
                  : 'bg-[#12141D] border-[#232736] text-slate-300 hover:text-white hover:border-[#00E5FF]/50'
              )}
            >
              {!coPilotOpen && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              )}
              {coPilotOpen ? (
                <PanelRightClose className="w-4 h-4" />
              ) : (
                <PanelRightOpen className="w-4 h-4 text-[#00E5FF]" />
              )}
              <span>Velocity</span>
            </button>
          )}

          {userProfile && (
            <div className="w-full pt-2 border-t border-[#1E2230] flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                title="Open Driver Profile & Account Menu"
                aria-expanded={menuOpen}
                className={cn(
                  'w-full py-1.5 rounded-lg flex flex-col items-center gap-1 transition-all group',
                  menuOpen
                    ? 'bg-[#181D2C] ring-1 ring-[#00E5FF]/60'
                    : 'hover:bg-[#141722]'
                )}
              >
                <UserAvatarBadge
                  userProfile={userProfile}
                  size="sm"
                  rounded="rounded-full"
                  className="group-hover:ring-2 group-hover:ring-[#00E5FF]/50 transition-all"
                />
                <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 group-hover:text-white truncate max-w-[68px]">
                  {userProfile.username
                    ? `@${userProfile.username}`
                    : 'Profile'}
                </span>
              </button>

              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  title={`Sign out (${userProfile.email})`}
                  className="w-full py-1 rounded-md flex items-center justify-center gap-1 text-[9px] font-mono uppercase tracking-wider text-slate-500 hover:text-[#FF4D47] hover:bg-[#E10600]/10 transition-colors"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Exit</span>
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Mobile / Tablet Top Header Bar */}
      <header className="lg:hidden sticky top-0 z-40 w-full bg-[#090A0F]/95 backdrop-blur-xl border-b border-[#1E2230] px-3 sm:px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-6 rounded bg-[#E10600] flex items-center justify-center font-heading font-black italic text-white text-xs">
            F1
          </div>
          <span className="font-heading font-bold italic uppercase text-xs sm:text-sm tracking-wider text-white hidden xs:inline">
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
                  'flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-semibold transition-all',
                  isActive
                    ? 'bg-[#E10600] text-white'
                    : 'text-slate-400 hover:text-white hover:bg-[#151824]'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{tab.short}</span>
              </button>
            );
          })}

          {activeTab !== 'chat' && (
            <button
              type="button"
              onClick={() => setCoPilotOpen((prev) => !prev)}
              title="Toggle Velocity AI Co-Pilot"
              className={cn(
                'ml-0.5 p-1.5 rounded-md border transition-colors',
                coPilotOpen
                  ? 'bg-[#00E5FF]/15 border-[#00E5FF]/40 text-[#00E5FF]'
                  : 'bg-[#12141D] border-[#232736] text-[#00E5FF] hover:text-white'
              )}
            >
              <PanelRightOpen className="w-4 h-4" />
            </button>
          )}

          {userProfile && (
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              title="Open Profile Menu"
              className="ml-1 p-0.5 rounded-full hover:ring-2 hover:ring-[#00E5FF]/60 transition-all"
            >
              <UserAvatarBadge userProfile={userProfile} size="xs" rounded="rounded-full" />
            </button>
          )}
        </div>
      </header>

      {/* Global Profile Menu Popover (anchored cleanly beside Desktop rail / below Mobile header) */}
      {menuOpen && userProfile && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed z-50 right-3 top-16 lg:right-auto lg:top-auto lg:left-[92px] lg:bottom-4 w-76 sm:w-80 rounded-2xl bg-[#111521] border border-[#262E45] shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden animate-fade-in">
            <div className="h-[2px] bg-gradient-to-r from-[#E10600] via-[#FF4D47] to-[#00E5FF]" />

            {/* Identity Header */}
            <div className="p-4 bg-[#151A28] border-b border-[#22293D] flex items-start gap-3">
              <UserAvatarBadge
                userProfile={userProfile}
                size="md"
                rounded="rounded-xl"
                className="mt-0.5"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="font-heading font-bold italic uppercase text-sm text-white truncate">
                    {userProfile.full_name || userProfile.name || 'F1 Strategist'}
                  </p>
                  {userProfile.country && (
                    <CountryFlag country={userProfile.country} className="w-4 h-3" />
                  )}
                </div>
                <p className="text-[11px] font-mono text-[#00E5FF] truncate">
                  @{userProfile.username || (userProfile.email || 'user').split('@')[0]}
                </p>
                <p
                  className="text-[10px] font-mono text-slate-400 truncate mt-1 flex items-center gap-1"
                  title="Verified & Immutable Email"
                >
                  <Lock className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                  <span className="truncate">{userProfile.email}</span>
                </p>
              </div>
            </div>

            {/* Saved Driver Watchlist & Quota Snapshot */}
            <div className="px-4 py-3 bg-[#0E111B] border-b border-[#1E2436] space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400 flex items-center gap-1">
                  <Star className="w-3 h-3 text-[#E10600]" />
                  Favorite Driver
                </span>
                <span className="font-mono font-bold text-white">
                  {favDriver || 'Not set'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-400 shrink-0">Following Stats</span>
                <span className="font-mono text-[#00E5FF] truncate">
                  {followedList.length > 0 ? followedList.join(', ') : 'None yet'}
                </span>
              </div>

              {userProfile.chat_remaining_today != null && (
                <div className="pt-1">
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                    <span>DAILY VELOCITY QUOTA</span>
                    <span className="text-white font-semibold">
                      {userProfile.chat_remaining_today}/{userProfile.chat_daily_limit}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#1A2030] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#00E5FF] to-emerald-400"
                      style={{ width: `${quotaPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Menu Actions */}
            <div className="p-2 space-y-1">
              <button
                type="button"
                onClick={() => openModalTab('profile')}
                className="w-full px-3 py-2 rounded-xl hover:bg-[#191F30] text-left flex items-center justify-between text-xs text-slate-200 hover:text-white transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <User className="w-3.5 h-3.5 text-[#00E5FF]" />
                  <span>Edit Profile &amp; Details</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>

              <button
                type="button"
                onClick={() => openModalTab('drivers')}
                className="w-full px-3 py-2 rounded-xl hover:bg-[#191F30] text-left flex items-center justify-between text-xs text-slate-200 hover:text-white transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Star className="w-3.5 h-3.5 text-[#E10600]" />
                  <span>Favorite &amp; Followed Drivers</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>

              <button
                type="button"
                onClick={() => openModalTab('avatar')}
                className="w-full px-3 py-2 rounded-xl hover:bg-[#191F30] text-left flex items-center justify-between text-xs text-slate-200 hover:text-white transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Camera className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Change Profile Picture</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {onSignOut && (
                <div className="pt-1 mt-1 border-t border-[#1E2436]">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-[#E10600]/12 text-left flex items-center gap-2.5 text-xs text-[#FF6B66] font-semibold transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
