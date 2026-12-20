import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Lock,
  ShieldCheck,
  User,
  AtSign,
  Calendar,
  Globe,
  Star,
  Bell,
  Camera,
  Upload,
  Check,
  Search,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api';
import { DriverPortrait, CountryFlag } from './F1MediaComponents';
import { DRIVER_DIRECTORY, resolveTeamMeta } from '../lib/f1Media';
import { cn } from '../lib/utils';

const COUNTRY_OPTIONS = [
  'India',
  'United Kingdom',
  'United States',
  'Netherlands',
  'Monaco',
  'Italy',
  'Spain',
  'Australia',
  'Japan',
  'Germany',
  'France',
  'Brazil',
  'Canada',
  'Mexico',
  'Singapore',
  'United Arab Emirates',
  'Bahrain',
  'Saudi Arabia',
  'Qatar',
  'Austria',
  'Belgium',
  'Hungary',
  'Azerbaijan',
  'China',
  'New Zealand',
  'Finland',
  'Denmark',
  'Thailand',
  'Argentina',
  'Switzerland',
  'Sweden',
  'Norway',
  'Ireland',
  'Portugal',
  'Poland',
  'South Africa',
  'South Korea',
  'Malaysia',
  'Indonesia',
  'Philippines',
  'Turkey',
  'Colombia',
];

const INITIALS_COLORS = [
  { label: 'Velocity Blue', hex: '#0284C7' },
  { label: 'F1 Red', hex: '#E10600' },
  { label: 'Telemetry Cyan', hex: '#00B8D4' },
  { label: 'McLaren Papaya', hex: '#FF8000' },
  { label: 'Aston Emerald', hex: '#16A34A' },
  { label: 'Championship Gold', hex: '#D97706' },
];

const ALL_DRIVERS = Object.entries(DRIVER_DIRECTORY).map(([code, meta]) => ({
  code,
  ...meta,
}));

/**
 * Compress & center-crop any uploaded image file to a <=128x128 JPEG data URL (<15 KB)
 * so it easily fits within API body limits and persists reliably in Cloud Firestore.
 */
function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid PNG, JPEG, or WebP image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
      img.onload = () => {
        const targetDim = 128;
        const canvas = document.createElement('canvas');
        canvas.width = targetDim;
        canvas.height = targetDim;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser canvas context unavailable.'));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - side) / 2);
        const sy = Math.max(0, (img.height - side) / 2);
        ctx.fillStyle = '#0E1018';
        ctx.fillRect(0, 0, targetDim, targetDim);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, targetDim, targetDim);

        let dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        if (dataUrl.length > 40000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.62);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Shared persistent User Avatar Badge rendered identically across Navbar, Profile Popover,
 * ChatPage, AiEngineerDrawer, and ChatMessage bubbles.
 */
export function UserAvatarBadge({
  userProfile,
  avatarOverride = null,
  size = 'sm',
  rounded = 'rounded-full',
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatar = avatarOverride || userProfile?.avatar || null;
  const googlePic = userProfile?.picture || '';

  useEffect(() => {
    setImgFailed(false);
  }, [avatar?.type, avatar?.src, avatar?.code, googlePic]);

  const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
  };
  const dimClass = sizeClasses[size] || sizeClasses.sm;

  if (avatar?.type === 'custom' && avatar.src && !imgFailed) {
    return (
      <img
        src={avatar.src}
        alt={userProfile?.full_name || 'User avatar'}
        onError={() => setImgFailed(true)}
        className={cn(
          'object-cover border border-[#00E5FF]/50 shadow-sm shrink-0',
          dimClass,
          rounded,
          className
        )}
      />
    );
  }

  if (avatar?.type === 'driver' && avatar.code) {
    const drvMeta = DRIVER_DIRECTORY[avatar.code] || {};
    return (
      <DriverPortrait
        code={avatar.code}
        team={avatar.team || drvMeta.team}
        number={avatar.number ?? drvMeta.number}
        year={2025}
        size={size === 'lg' ? 'md' : size}
        className={cn(dimClass, rounded, 'border-[#E10600]/60', className)}
      />
    );
  }

  if (avatar?.type === 'google' && googlePic && !imgFailed) {
    return (
      <img
        src={googlePic}
        alt={userProfile?.full_name || 'User'}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={cn(
          'object-cover border border-[#2A3044] shrink-0',
          dimClass,
          rounded,
          className
        )}
      />
    );
  }

  const displaySource =
    userProfile?.full_name || userProfile?.name || userProfile?.username || userProfile?.email || 'U';
  const initial = String(displaySource).trim().charAt(0).toUpperCase() || 'U';
  const bgHex = avatar?.color || '#0284C7';

  return (
    <div
      className={cn(
        'flex items-center justify-center font-bold text-white uppercase select-none shrink-0 border border-white/20 shadow-sm',
        dimClass,
        rounded,
        className
      )}
      style={{ backgroundColor: bgHex }}
    >
      {initial}
    </div>
  );
}

export default function UserProfileModal({
  isOpen,
  onClose,
  userProfile,
  onProfileUpdate,
  initialTab = 'profile',
}) {
  const [activeSection, setActiveSection] = useState(initialTab);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [country, setCountry] = useState('');
  const [favoriteDriver, setFavoriteDriver] = useState('');
  const [followedDrivers, setFollowedDrivers] = useState([]);
  const [avatarDraft, setAvatarDraft] = useState({ type: 'initials', color: '#0284C7' });

  const [driverQuery, setDriverQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedToast, setSavedToast] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveSection(initialTab || 'profile');
    setErrorMsg('');
    setSavedToast(false);

    const emailPrefix = String(userProfile?.email || 'driver')
      .split('@')[0]
      .replace(/[^A-Za-z0-9_.-]/g, '')
      .slice(0, 24);

    setFullName(userProfile?.full_name || userProfile?.name || emailPrefix || 'F1 Fan');
    setUsername(userProfile?.username || emailPrefix || 'f1_driver');
    setDateOfBirth(userProfile?.date_of_birth || '');
    setCountry(userProfile?.country || '');
    setFavoriteDriver(userProfile?.favorite_driver || '');
    setFollowedDrivers(
      Array.isArray(userProfile?.followed_drivers) ? userProfile.followed_drivers : []
    );
    setAvatarDraft(
      userProfile?.avatar ||
        (userProfile?.picture
          ? { type: 'google' }
          : { type: 'initials', color: '#0284C7' })
    );
  }, [isOpen, initialTab, userProfile]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredDrivers = useMemo(() => {
    const q = driverQuery.trim().toLowerCase();
    if (!q) return ALL_DRIVERS;
    return ALL_DRIVERS.filter(
      (d) =>
        d.code.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.team.toLowerCase().includes(q) ||
        String(d.number).includes(q)
    );
  }, [driverQuery]);

  if (!isOpen) return null;

  const todayIso = new Date().toISOString().slice(0, 10);

  const toggleFollowedDriver = (code) => {
    setErrorMsg('');
    setFollowedDrivers((prev) => {
      if (prev.includes(code)) {
        return prev.filter((c) => c !== code);
      }
      if (prev.length >= 12) {
        setErrorMsg('You can follow up to 12 drivers on your watchlist.');
        return prev;
      }
      return [...prev, code];
    });
  };

  const handleSelectFavorite = (code) => {
    setErrorMsg('');
    const nextFav = favoriteDriver === code ? '' : code;
    setFavoriteDriver(nextFav);
    // Automatically include favorite driver in followed stats/news watchlist if not already full
    if (nextFav && !followedDrivers.includes(nextFav) && followedDrivers.length < 12) {
      setFollowedDrivers((prev) => [...prev, nextFav]);
    }
  };

  const handleCustomPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    try {
      const compressedDataUrl = await compressImageFile(file);
      setAvatarDraft({
        type: 'custom',
        src: compressedDataUrl,
        label: 'Custom Photo',
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Could not process the uploaded image.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedToast(false);

    const trimmedName = fullName.trim();
    const trimmedUser = username.trim().replace(/^@+/, '');
    if (!trimmedName) {
      setErrorMsg('Please enter your name.');
      setActiveSection('profile');
      return;
    }
    if (!/^[A-Za-z0-9_.-]{2,32}$/.test(trimmedUser)) {
      setErrorMsg("Username must be 2–32 characters (letters, numbers, '_', '.', or '-').");
      setActiveSection('profile');
      return;
    }

    setSaving(true);
    const res = await api.updateProfile({
      full_name: trimmedName,
      username: trimmedUser,
      date_of_birth: dateOfBirth || '',
      country: country || '',
      favorite_driver: favoriteDriver || '',
      followed_drivers: followedDrivers,
      avatar: avatarDraft,
    });
    setSaving(false);

    if (!res.ok) {
      setErrorMsg(res.detail || 'Failed to save profile.');
      return;
    }

    try {
      localStorage.setItem('f1_user_avatar', JSON.stringify(res.profile?.avatar || avatarDraft));
    } catch {
      // Ignore localStorage quota errors
    }

    if (onProfileUpdate && res.profile) {
      onProfileUpdate(res.profile);
    }
    setSavedToast(true);
    setTimeout(() => {
      onClose();
    }, 650);
  };

  const previewProfile = {
    ...userProfile,
    full_name: fullName,
    username,
    country,
    favorite_driver: favoriteDriver,
    followed_drivers: followedDrivers,
    avatar: avatarDraft,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#10131C] border border-[#252B3D] shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Line */}
        <div className="h-[3px] bg-gradient-to-r from-[#E10600] via-[#FF4D47] to-[#00E5FF] shrink-0" />

        {/* Header + Live Profile Identity Preview */}
        <div className="px-5 py-4 bg-[#141824] border-b border-[#23283A] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveSection('avatar')}
              className="relative group shrink-0"
              title="Change Profile Picture"
            >
              <UserAvatarBadge
                userProfile={previewProfile}
                avatarOverride={avatarDraft}
                size="lg"
                rounded="rounded-xl"
              />
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#10131C] border border-[#2E364F] flex items-center justify-center text-[#00E5FF] group-hover:bg-[#00E5FF] group-hover:text-[#0B0C10] transition-colors">
                <Camera className="w-3 h-3" />
              </span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-heading font-black italic uppercase text-lg text-white tracking-wide truncate">
                  {fullName.trim() || 'Driver Profile'}
                </h2>
                {country && <CountryFlag country={country} className="w-5 h-3.5" />}
                {favoriteDriver && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#E10600]/15 border border-[#E10600]/40 text-[10px] font-mono font-bold text-[#FF6B66]">
                    <Star className="w-2.5 h-2.5 fill-current" />
                    {favoriteDriver}
                  </span>
                )}
              </div>
              <p className="text-xs font-mono text-slate-400 truncate">
                @{username.trim().replace(/^@+/, '') || 'username'} •{' '}
                <span className="text-slate-300">{userProfile?.email}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-5 pt-3 bg-[#10131C] border-b border-[#1E2333] flex items-center gap-2 overflow-x-auto scrollbar-hide shrink-0">
          {[
            { id: 'profile', label: 'Personal Details', icon: User },
            {
              id: 'drivers',
              label: `Driver Watchlist (${followedDrivers.length})`,
              icon: Star,
            },
            { id: 'avatar', label: 'Profile Picture', icon: Camera },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={cn(
                  'flex items-center gap-1.5 px-3.5 py-2 text-xs font-heading font-bold uppercase tracking-wider border-b-2 transition-all whitespace-nowrap',
                  active
                    ? 'border-[#E10600] text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                )}
              >
                <Icon className={cn('w-3.5 h-3.5', active ? 'text-[#E10600]' : 'text-slate-500')} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSaveProfile} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-5">
            {activeSection === 'profile' && (
              <div className="space-y-4">
                {/* Immutable Verified Email */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Lock className="w-3 h-3 text-slate-500" />
                      <span>Email Address</span>
                    </label>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-mono text-emerald-400">
                      <ShieldCheck className="w-3 h-3" />
                      Immutable • Google Verified
                    </span>
                  </div>
                  <input
                    type="email"
                    value={userProfile?.email || ''}
                    readOnly
                    disabled
                    className="w-full bg-[#0A0C12] border border-[#1E2333] rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-400 cursor-not-allowed select-all"
                  />
                </div>

                {/* Full Name & Username */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        maxLength={60}
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full bg-[#151926] border border-[#262C40] focus:border-[#00E5FF] rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Username
                    </label>
                    <div className="relative">
                      <AtSign className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        maxLength={32}
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value.replace(/^@+/, ''))}
                        placeholder="pitwall_strategist"
                        className="w-full bg-[#151926] border border-[#262C40] focus:border-[#00E5FF] rounded-xl pl-10 pr-3.5 py-2.5 text-sm font-mono text-white outline-none transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* Date of Birth & Country */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Date of Birth
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        min="1920-01-01"
                        max={todayIso}
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        className="w-full bg-[#151926] border border-[#262C40] focus:border-[#00E5FF] rounded-xl pl-10 pr-3.5 py-2.5 text-sm font-mono text-white outline-none transition-colors [color-scheme:dark]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Country
                    </label>
                    <div className="relative flex items-center">
                      {country ? (
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                          <CountryFlag country={country} className="w-5 h-3.5" />
                        </div>
                      ) : (
                        <Globe className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      )}
                      <select
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full bg-[#151926] border border-[#262C40] focus:border-[#00E5FF] rounded-xl pl-11 pr-3.5 py-2.5 text-sm text-white outline-none transition-colors cursor-pointer"
                      >
                        <option value="" className="bg-[#12141D]">
                          Select your country...
                        </option>
                        {COUNTRY_OPTIONS.map((c) => (
                          <option key={c} value={c} className="bg-[#12141D]">
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Summary Card pointing to Driver Preferences */}
                <div className="rounded-xl bg-[#141824] border border-[#23283A] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-[#E10600]" />
                      <span>F1 Driver Preferences &amp; Stats Watchlist</span>
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Favorite:{' '}
                      <strong className="text-white">
                        {favoriteDriver
                          ? `${DRIVER_DIRECTORY[favoriteDriver]?.name || favoriteDriver} (${favoriteDriver})`
                          : 'None selected'}
                      </strong>{' '}
                      • Following:{' '}
                      <strong className="text-[#00E5FF]">
                        {followedDrivers.length > 0 ? followedDrivers.join(', ') : 'None yet'}
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('drivers')}
                    className="px-3 py-1.5 rounded-lg bg-[#1C2233] hover:bg-[#252D42] border border-[#2F3852] text-xs font-semibold text-white transition-colors shrink-0"
                  >
                    Configure Drivers
                  </button>
                </div>
              </div>
            )}

            {activeSection === 'drivers' && (
              <div className="space-y-5">
                {/* Search Bar */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={driverQuery}
                    onChange={(e) => setDriverQuery(e.target.value)}
                    placeholder="Filter drivers by name, code, car #, or team..."
                    className="w-full bg-[#151926] border border-[#262C40] focus:border-[#00E5FF] rounded-xl pl-10 pr-3.5 py-2 text-xs text-white outline-none"
                  />
                </div>

                {/* 1. Favorite Driver Selection */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-[#E10600]" />
                      <span>1. Favorite Driver (Driver You Like Most)</span>
                    </label>
                    {favoriteDriver && (
                      <button
                        type="button"
                        onClick={() => setFavoriteDriver('')}
                        className="text-[10px] font-mono text-slate-400 hover:text-white"
                      >
                        Clear ({favoriteDriver})
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto overscroll-contain pr-1">
                    {filteredDrivers.map((drv) => {
                      const isFav = favoriteDriver === drv.code;
                      const teamMeta = resolveTeamMeta(drv.team);
                      return (
                        <button
                          key={`fav-${drv.code}`}
                          type="button"
                          onClick={() => handleSelectFavorite(drv.code)}
                          className={cn(
                            'flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all',
                            isFav
                              ? 'bg-[#E10600]/15 border-[#E10600] shadow-[0_0_14px_rgba(225,6,0,0.22)]'
                              : 'bg-[#141824] border-[#23283A] hover:border-slate-500'
                          )}
                        >
                          <DriverPortrait
                            code={drv.code}
                            team={drv.team}
                            number={drv.number}
                            year={2025}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-white truncate">
                                {drv.code}
                              </span>
                              <span
                                className="text-[10px] font-mono font-bold"
                                style={{ color: teamMeta.color }}
                              >
                                #{drv.number}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 truncate">{drv.name}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Followed Drivers Multi-Select */}
                <div className="space-y-2 pt-2 border-t border-[#1F2436]">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-[#00E5FF]" />
                      <span>
                        2. Drivers to Follow for Stats &amp; News ({followedDrivers.length}/12)
                      </span>
                    </label>
                    {followedDrivers.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setFollowedDrivers([])}
                        className="text-[10px] font-mono text-slate-400 hover:text-white"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Velocity generates tailored telemetry/incident prompts for these drivers and
                    automatically understands queries about &ldquo;my followed drivers&rdquo;.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto overscroll-contain pr-1">
                    {filteredDrivers.map((drv) => {
                      const isFollowed = followedDrivers.includes(drv.code);
                      return (
                        <button
                          key={`fol-${drv.code}`}
                          type="button"
                          onClick={() => toggleFollowedDriver(drv.code)}
                          className={cn(
                            'flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left transition-all',
                            isFollowed
                              ? 'bg-[#00E5FF]/12 border-[#00E5FF]/70 text-white'
                              : 'bg-[#141824] border-[#23283A] text-slate-300 hover:border-slate-500'
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <DriverPortrait
                              code={drv.code}
                              team={drv.team}
                              number={drv.number}
                              year={2025}
                              size="xs"
                            />
                            <div className="min-w-0">
                              <span className="block text-xs font-semibold truncate">
                                {drv.name}
                              </span>
                              <span className="block text-[10px] font-mono text-slate-400 truncate">
                                {drv.team}
                              </span>
                            </div>
                          </div>
                          <span
                            className={cn(
                              'w-4 h-4 rounded flex items-center justify-center border shrink-0',
                              isFollowed
                                ? 'bg-[#00E5FF] border-[#00E5FF] text-[#0B0C10]'
                                : 'border-[#323A52]'
                            )}
                          >
                            {isFollowed && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'avatar' && (
              <div className="space-y-5">
                {/* Custom Photo Upload + Google / Initials */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#141824] border border-[#23283A] p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-white">Custom Profile Photo</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Upload any PNG, JPG, or WebP photo — automatically optimized and saved to
                        your cloud profile.
                      </p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleCustomPhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-2 px-3 rounded-lg bg-[#1D2336] hover:bg-[#262E47] border border-[#323B59] text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#00E5FF]" />
                      <span>Upload Photo</span>
                    </button>
                  </div>

                  <div className="rounded-xl bg-[#141824] border border-[#23283A] p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-white">Initials Monogram / Google</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Pick a livery color badge or use your Google account picture.
                      </p>
                    </div>
                    <div className="flex items-center flex-wrap gap-2">
                      {userProfile?.picture && (
                        <button
                          type="button"
                          onClick={() => setAvatarDraft({ type: 'google' })}
                          className={cn(
                            'px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all',
                            avatarDraft?.type === 'google'
                              ? 'bg-[#00E5FF]/15 border-[#00E5FF] text-[#00E5FF]'
                              : 'bg-[#10131C] border-[#283048] text-slate-300 hover:text-white'
                          )}
                        >
                          Google Photo
                        </button>
                      )}
                      {INITIALS_COLORS.map((sw) => {
                        const selected =
                          avatarDraft?.type === 'initials' && avatarDraft?.color === sw.hex;
                        return (
                          <button
                            key={sw.hex}
                            type="button"
                            onClick={() =>
                              setAvatarDraft({
                                type: 'initials',
                                color: sw.hex,
                                label: sw.label,
                              })
                            }
                            title={sw.label}
                            className={cn(
                              'w-6 h-6 rounded-full border-2 transition-transform',
                              selected ? 'border-white scale-110' : 'border-transparent opacity-80 hover:opacity-100'
                            )}
                            style={{ backgroundColor: sw.hex }}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Official F1 Driver Portrait Badges */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-300">
                    Or Select an F1 Driver Helmet / Portrait Badge
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-60 overflow-y-auto overscroll-contain pr-1">
                    {ALL_DRIVERS.map((drv) => {
                      const selected =
                        avatarDraft?.type === 'driver' && avatarDraft?.code === drv.code;
                      return (
                        <button
                          key={`av-${drv.code}`}
                          type="button"
                          onClick={() =>
                            setAvatarDraft({
                              type: 'driver',
                              code: drv.code,
                              number: drv.number,
                              label: drv.name.split(' ').slice(-1)[0],
                              team: drv.team,
                            })
                          }
                          className={cn(
                            'flex items-center gap-2 p-2 rounded-xl border text-left transition-all',
                            selected
                              ? 'bg-[#E10600]/15 border-[#E10600] text-white'
                              : 'bg-[#141824] border-[#23283A] text-slate-300 hover:border-slate-500'
                          )}
                        >
                          <DriverPortrait
                            code={drv.code}
                            team={drv.team}
                            number={drv.number}
                            year={2025}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <span className="block text-xs font-bold text-white truncate">
                              #{drv.number} {drv.code}
                            </span>
                            <span className="block text-[10px] text-slate-400 truncate">
                              {drv.name.split(' ').slice(-1)[0]}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Persistent Save Footer */}
          <div className="px-5 py-3.5 bg-[#141824] border-t border-[#23283A] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="min-h-[20px] flex items-center">
              {errorMsg ? (
                <p className="text-xs text-[#FF6B66] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              ) : savedToast ? (
                <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Profile &amp; preferences saved to cloud!</span>
                </p>
              ) : (
                <p className="text-[11px] text-slate-400">
                  Synced permanently with your verified Google account.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#1A1F2E] hover:bg-[#232A3E] border border-[#2C344C] text-xs font-semibold text-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#E10600] hover:bg-[#B80500] text-white font-heading font-bold italic uppercase tracking-wider text-xs flex items-center gap-2 shadow-lg shadow-[#E10600]/25 transition-all disabled:opacity-50"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{saving ? 'Saving...' : 'Save Profile'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
