import React, { useState, useEffect } from 'react';
import {
  getDriverPortraitCandidates,
  getCarRenderCandidates,
  getFlagUrl,
  DRIVER_DIRECTORY,
  resolveTeamMeta,
} from '../lib/f1Media';

/**
 * Progressive multi-source image loader for studio driver portraits.
 * Automatically steps through candidate CDN/local URLs and falls back
 * to a clean team-colored racing number monogram (zero broken icons, zero emojis).
 */
export function DriverPortrait({
  code,
  headshotUrl,
  team,
  year = 2024,
  number,
  size = 'md',
  className = '',
}) {
  const candidates = getDriverPortraitCandidates({ code, headshotUrl, team, year });
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [code, headshotUrl, team, year]);

  const meta = DRIVER_DIRECTORY[String(code || '').toUpperCase()] || {};
  const teamMeta = resolveTeamMeta(team || meta.team);
  const displayNumber = number ?? meta.number ?? '';

  const sizeMap = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-sm',
    lg: 'w-20 h-20 text-xl',
    xl: 'w-28 h-28 sm:w-32 sm:h-32 text-3xl',
  };
  const dimClass = sizeMap[size] || sizeMap.md;

  if (idx >= candidates.length) {
    return (
      <div
        className={`relative rounded-lg overflow-hidden flex items-center justify-center font-heading font-bold italic select-none shrink-0 border border-white/10 ${dimClass} ${className}`}
        style={{
          background: `linear-gradient(145deg, ${teamMeta.color}35 0%, #0E1017 100%)`,
          color: '#F8FAFC',
        }}
      >
        <span>{displayNumber ? `#${displayNumber}` : String(code || 'F1').slice(0, 3)}</span>
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-lg overflow-hidden shrink-0 bg-[#141620] border border-white/10 ${dimClass} ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 50% 25%, ${teamMeta.color}38 0%, transparent 72%)`,
      }}
    >
      <img
        src={candidates[idx]}
        alt={code || 'Driver'}
        loading="lazy"
        onError={() => setIdx((prev) => prev + 1)}
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
}

/**
 * Official F1 side-profile studio car livery image with automatic year/slug fallback.
 */
export function TeamCarRender({ team, year = 2024, className = '' }) {
  const candidates = getCarRenderCandidates(team, year);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [team, year]);

  if (idx >= candidates.length) {
    return null;
  }

  return (
    <img
      src={candidates[idx]}
      alt={`${team || 'F1'} car`}
      loading="lazy"
      onError={() => setIdx((prev) => prev + 1)}
      className={`object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)] select-none ${className}`}
    />
  );
}

/**
 * Crisp realistic country flag badge (flagcdn.com) replacing cartoon flag emojis.
 */
export function CountryFlag({ country, className = 'w-7 h-5' }) {
  const [failed, setFailed] = useState(false);
  const url = getFlagUrl(country);

  useEffect(() => {
    setFailed(false);
  }, [country]);

  if (!url || failed) return null;

  return (
    <img
      src={url}
      alt={country || 'Flag'}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover rounded-[3px] border border-white/15 shadow-sm shrink-0 ${className}`}
    />
  );
}
