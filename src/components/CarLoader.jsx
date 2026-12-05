import { useState, useEffect } from 'react';

/**
 * Authentic F1 5-Light Starting Gantry Telemetry Loader (replaces cartoon car SVG).
 */
export default function CarLoader({ label = 'Syncing Pit Wall Telemetry...' }) {
  const [litCount, setLitCount] = useState(1);

  useEffect(() => {
    const timer = setInterval(() => {
      setLitCount((prev) => (prev >= 5 ? 0 : prev + 1));
    }, 320);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full py-8 select-none">
      <div className="px-5 py-3.5 rounded-xl bg-[#0E1017] border border-[#232736] shadow-xl flex items-center gap-3">
        {[1, 2, 3, 4, 5].map((n) => {
          const active = litCount >= n;
          return (
            <div
              key={n}
              className="w-3.5 h-3.5 rounded-full transition-all duration-150"
              style={{
                backgroundColor: active ? '#E10600' : '#1E2231',
                boxShadow: active ? '0 0 14px rgba(225, 6, 0, 0.75)' : 'inset 0 1px 2px rgba(0,0,0,0.7)',
              }}
            />
          );
        })}
      </div>
      <p className="mt-3 text-xs font-mono uppercase tracking-[0.2em] text-slate-400">
        {label}
      </p>
    </div>
  );
}
