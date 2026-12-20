import { useState, useEffect, useRef } from 'react';

/**
 * Reusable hook managing the F1 5-Light Starting Gantry lifecycle:
 * `'loading'` (5 red lights sequencing) -> `'verified'` (all 5 lights turn emerald green) -> `'ready'`.
 */
export function useGantryPhase(loading, verifiedCondition = true, holdMs = 500) {
  const [phase, setPhase] = useState(loading ? 'loading' : 'ready');
  const wasLoadingRef = useRef(Boolean(loading));

  useEffect(() => {
    if (loading) {
      wasLoadingRef.current = true;
      setPhase('loading');
      return undefined;
    }

    if (wasLoadingRef.current) {
      wasLoadingRef.current = false;
      if (verifiedCondition) {
        setPhase('verified');
        const timer = setTimeout(() => {
          setPhase('ready');
        }, holdMs);
        return () => clearTimeout(timer);
      }
    }

    setPhase('ready');
    return undefined;
  }, [loading, verifiedCondition, holdMs]);

  if (loading) return 'loading';
  if (!verifiedCondition && phase !== 'verified') return 'ready';
  return phase;
}

/**
 * Authentic F1 5-Light Starting Gantry Telemetry & Security Loader.
 * Cycles 5 red lights while verifying/syncing, then illuminates all 5 emerald green when verified.
 */
export default function CarLoader({
  label = 'Syncing Pit Wall Telemetry...',
  verifiedLabel = 'Telemetry Verified — Green Light',
  status = 'loading',
}) {
  const [litCount, setLitCount] = useState(1);
  const isVerified = status === 'verified';

  useEffect(() => {
    if (isVerified) return undefined;
    const timer = setInterval(() => {
      setLitCount((prev) => (prev >= 5 ? 0 : prev + 1));
    }, 300);
    return () => clearInterval(timer);
  }, [isVerified]);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full py-8 select-none">
      <div
        className={`px-5 py-3.5 rounded-xl bg-[#0E1017] border shadow-xl flex items-center gap-3 transition-colors duration-200 ${
          isVerified
            ? 'border-emerald-500/60 shadow-[0_0_24px_rgba(34,197,94,0.22)]'
            : 'border-[#232736]'
        }`}
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const active = isVerified || litCount >= n;
          return (
            <div
              key={n}
              className="w-3.5 h-3.5 rounded-full transition-all duration-200"
              style={{
                backgroundColor: isVerified
                  ? '#22C55E'
                  : active
                    ? '#E10600'
                    : '#1E2231',
                boxShadow: isVerified
                  ? '0 0 16px rgba(34, 197, 94, 0.9)'
                  : active
                    ? '0 0 14px rgba(225, 6, 0, 0.75)'
                    : 'inset 0 1px 2px rgba(0,0,0,0.7)',
              }}
            />
          );
        })}
      </div>
      <p
        className={`mt-3 text-xs font-mono uppercase tracking-[0.2em] transition-colors duration-200 ${
          isVerified ? 'text-emerald-400 font-semibold' : 'text-slate-400'
        }`}
      >
        {isVerified ? verifiedLabel : label}
      </p>
    </div>
  );
}
