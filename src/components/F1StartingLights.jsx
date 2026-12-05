import { useState, useEffect } from 'react'

/**
 * F1 Starting Lights — 5-light typing indicator
 * Lights illuminate red one by one, then all go green and fade out.
 * Cycle repeats until unmounted (when AI response arrives).
 */
export default function F1StartingLights() {
  const [phase, setPhase] = useState(0) // 0-4: lights turning on, 5: lights out
  const LIGHT_DELAY = 600  // ms between each light
  const GREEN_HOLD = 400   // ms to show green before resetting

  useEffect(() => {
    let timer
    if (phase < 5) {
      timer = setTimeout(() => setPhase(p => p + 1), LIGHT_DELAY)
    } else {
      timer = setTimeout(() => setPhase(0), GREEN_HOLD)
    }
    return () => clearTimeout(timer)
  }, [phase])

  return (
    <div className="flex justify-start">
      <div className="bg-f1-surface border border-f1-border rounded-2xl rounded-tl-sm px-5 py-3.5">
        {/* Starting gantry frame */}
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-[10px] text-f1-gray-dark uppercase tracking-widest font-heading font-semibold">
            Lights Out...
          </span>
          <div className="flex gap-2.5 items-center">
            {[0, 1, 2, 3, 4].map((i) => {
              const isLit = phase > i
              const isGreen = phase === 5

              return (
                <div
                  key={i}
                  className="relative w-5 h-5 rounded-full transition-all duration-300"
                  style={{
                    backgroundColor: isGreen
                      ? '#22C55E'
                      : isLit
                        ? '#E10600'
                        : '#2E2E3A',
                    boxShadow: isGreen
                      ? '0 0 14px 3px rgba(34, 197, 94, 0.5)'
                      : isLit
                        ? '0 0 14px 3px rgba(225, 6, 0, 0.5)'
                        : 'inset 0 1px 3px rgba(0,0,0,0.4)',
                    opacity: isGreen ? 0.7 : 1,
                  }}
                >
                  {/* Inner highlight dot */}
                  {(isLit || isGreen) && (
                    <div
                      className="absolute top-0.5 left-0.5 w-2 h-2 rounded-full"
                      style={{
                        background: isGreen
                          ? 'radial-gradient(circle, rgba(255,255,255,0.5) 0%, transparent 70%)'
                          : 'radial-gradient(circle, rgba(255,255,255,0.4) 0%, transparent 70%)',
                      }}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
