import React, { useState, useEffect } from 'react';
import { ShieldCheck, ShieldAlert, Lock, LogOut, Cpu } from 'lucide-react';
import {
  isFirebaseAuthConfigured,
  isLocalHost,
  signInWithGoogle,
  signOutUser,
  subscribeAuthState,
} from '../lib/firebaseAuth';
import { api } from '../api';
import CarLoader, { useGantryPhase } from './CarLoader';

/**
 * Cryptographic Authentication & Email Allowlist Gate.
 * Blocks dashboard mounting (zero unauthenticated REST/WebSocket traffic) until
 * Firebase Google Sign-In AND backend `/api/auth/me` allowlist verification succeed.
 */
export default function AuthGate({ children }) {
  const [checking, setChecking] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [accessDeniedMsg, setAccessDeniedMsg] = useState('');
  const [signInBusy, setSignInBusy] = useState(false);
  const authGantryPhase = useGantryPhase(checking, Boolean(userProfile), 650);

  useEffect(() => {
    // Allow zero-config local dev on localhost if VITE_FIREBASE_API_KEY is unset
    if (!isFirebaseAuthConfigured && isLocalHost) {
      api.getMe().then((res) => {
        setUserProfile(
          res.ok
            ? res.profile
            : {
                email: 'local-dev@localhost',
                name: 'Local Dev',
                picture: '',
                chat_remaining_today: 25,
                chat_daily_limit: 25,
              }
        );
        setChecking(false);
      });
      return undefined;
    }

    if (!isFirebaseAuthConfigured) {
      setChecking(false);
      return undefined;
    }

    const unsubscribe = subscribeAuthState(async (fbUser) => {
      setFirebaseUser(fbUser);
      setAccessDeniedMsg('');

      if (!fbUser) {
        setUserProfile(null);
        setChecking(false);
        return;
      }

      setChecking(true);
      const res = await api.getMe();
      if (res.ok && res.profile) {
        setUserProfile(res.profile);
        setAccessDeniedMsg('');
      } else {
        setUserProfile(null);
        setAccessDeniedMsg(
          res.detail ||
            `Access denied for ${fbUser.email || 'this Google account'}.`
        );
      }
      setChecking(false);
    });

    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    setSignInBusy(true);
    setAccessDeniedMsg('');
    try {
      await signInWithGoogle();
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAccessDeniedMsg(err?.message || 'Google Sign-In failed. Please try again.');
      }
    } finally {
      setSignInBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setUserProfile(null);
    setAccessDeniedMsg('');
  };

  const handleQuotaUpdate = (remaining, limit) => {
    setUserProfile((prev) =>
      prev
        ? {
            ...prev,
            chat_remaining_today: remaining,
            chat_daily_limit: limit ?? prev.chat_daily_limit,
          }
        : prev
    );
  };

  const handleProfileUpdate = (updatedProfile) => {
    if (!updatedProfile) return;
    setUserProfile((prev) => (prev ? { ...prev, ...updatedProfile } : updatedProfile));
  };

  if (authGantryPhase !== 'ready') {
    return (
      <div className="min-h-screen bg-[#0B0C10] flex items-center justify-center p-6">
        <CarLoader
          status={authGantryPhase === 'verified' ? 'verified' : 'loading'}
          label="Verifying Pit Wall Security Token"
          verifiedLabel="Pit Wall Security Token Verified — Access Granted"
        />
      </div>
    );
  }

  // Fail closed in production if VITE_FIREBASE_API_KEY was not set yet
  if (!isFirebaseAuthConfigured && !isLocalHost) {
    return (
      <div className="min-h-screen bg-[#0B0C10] flex items-center justify-center p-6 text-slate-100">
        <div className="max-w-md w-full bg-[#12141D] border border-[#232736] rounded-2xl p-6 text-center space-y-3 shadow-2xl">
          <ShieldAlert className="w-10 h-10 text-[#E10600] mx-auto" />
          <h1 className="font-heading font-black italic uppercase text-xl text-white">
            Authentication Configuration Pending
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Set <code className="text-[#00E5FF] font-mono">VITE_FIREBASE_API_KEY</code> in GitHub
            Repository Variables and re-run the frontend deploy to enable Google Sign-In.
          </p>
        </div>
      </div>
    );
  }

  // Verified & allowlisted -> render protected F1 Data Hub + Velocity workspace
  if (userProfile) {
    return children({
      userProfile,
      onSignOut: isFirebaseAuthConfigured ? handleSignOut : null,
      onQuotaUpdate: handleQuotaUpdate,
      onProfileUpdate: handleProfileUpdate,
    });
  }

  // Unauthenticated or Non-Allowlisted Gate UI
  return (
    <div className="min-h-screen bg-[#0B0C10] carbon-texture flex items-center justify-center p-4 text-slate-100">
      <div className="relative max-w-md w-full bg-[#12141D] border border-[#232736] rounded-2xl overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.75)]">
        <div className="h-[3px] bg-gradient-to-r from-[#E10600] via-[#FF4D47] to-[#00E5FF]" />

        <div className="p-7 sm:p-8 space-y-6">
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-14 h-10 rounded-lg bg-gradient-to-br from-[#E10600] to-[#9E0400] flex items-center justify-center shadow-[0_0_24px_rgba(225,6,0,0.4)]">
              <span className="font-heading font-black italic text-white text-2xl tracking-tighter">
                F1
              </span>
            </div>
            <div>
              <h1 className="font-heading font-black italic uppercase text-2xl text-white tracking-wide">
                F1 Data Hub &amp; Velocity
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Authorized Pit Wall Telemetry, Live Race Replay &amp; Velocity AI
              </p>
            </div>
          </div>

          {/* Access Denied Banner (signed into non-allowlisted Google account) */}
          {accessDeniedMsg && (
            <div className="rounded-xl bg-[#E10600]/10 border border-[#E10600]/40 p-3.5 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#FF4D47] shrink-0 mt-0.5" />
              <div className="text-xs text-slate-200 leading-relaxed">
                <p className="font-semibold text-white mb-0.5">Access Restricted</p>
                <p className="text-slate-300">{accessDeniedMsg}</p>
              </div>
            </div>
          )}

          {/* Security Controls Summary */}
          <div className="rounded-xl bg-[#0B0C10] border border-[#1F2434] p-3.5 space-y-2 text-xs text-slate-400">
            <div className="flex items-center gap-2 text-slate-200 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Protected by Google Identity &amp; Allowlist Verification</span>
            </div>
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#00E5FF] shrink-0" />
              <span>Per-account daily Velocity AI quota protection active</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              <span>All REST, SSE &amp; WebSocket channels require RS256 JWT</span>
            </div>
          </div>

          {/* Action Buttons */}
          {firebaseUser ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-3 px-4 rounded-xl bg-[#191D2B] hover:bg-[#22273A] border border-[#2E354D] text-white font-heading font-bold italic uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4 text-[#FF4D47]" />
              Switch Google Account
            </button>
          ) : (
            <button
              type="button"
              disabled={signInBusy}
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-4 rounded-xl bg-[#E10600] hover:bg-[#B80500] text-white font-heading font-bold italic uppercase tracking-wider text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-[#E10600]/25 transition-all disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#FFFFFF"
                  d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.25-.93 2.31-1.99 3.02v2.5h3.22c1.89-1.74 2.98-4.3 2.98-7.35 0-.39-.04-.77-.1-1.15z"
                />
                <path
                  fill="#FFFFFF"
                  fillOpacity="0.85"
                  d="M12.17 22c2.7 0 4.96-.89 6.62-2.4l-3.22-2.5c-.9.6-2.05.96-3.4.96-2.61 0-4.82-1.76-5.61-4.13H3.24v2.58C4.89 19.78 8.27 22 12.17 22z"
                />
                <path
                  fill="#FFFFFF"
                  fillOpacity="0.7"
                  d="M6.56 13.93a5.96 5.96 0 0 1 0-3.86V7.49H3.24a9.98 9.98 0 0 0 0 9.02l3.32-2.58z"
                />
                <path
                  fill="#FFFFFF"
                  fillOpacity="0.9"
                  d="M12.17 5.94c1.47 0 2.79.51 3.83 1.5l2.87-2.87C17.12 2.95 14.86 2 12.17 2 8.27 2 4.89 4.22 3.24 7.49l3.32 2.58c.79-2.37 3-4.13 5.61-4.13z"
                />
              </svg>
              <span>{signInBusy ? 'Opening Google Sign-In...' : 'Sign In with Google'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
