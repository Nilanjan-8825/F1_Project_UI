import { Cpu } from 'lucide-react';
import { cn } from '../lib/utils';

/**
 * Floating Pit Wall Co-Pilot Launcher Pill.
 * Opens the docked right-hand AI Race Engineer sidebar (or falls back to full Chat tab).
 */
export default function ChatWidget({ onOpenDrawer, activeTab, setActiveTab }) {
  const isVisible = activeTab !== 'chat';

  const handleClick = () => {
    if (onOpenDrawer) {
      onOpenDrawer();
    } else if (setActiveTab) {
      setActiveTab('chat');
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        'fixed bottom-5 right-5 z-40 flex items-center gap-2.5 px-4 py-3 rounded-xl',
        'bg-[#12141D]/95 backdrop-blur-md border border-[#262B3D] hover:border-[#00E5FF]/60',
        'text-white shadow-[0_12px_32px_rgba(0,0,0,0.65)] transition-all duration-200 hover:-translate-y-0.5 group',
        isVisible ? 'scale-100 opacity-100' : 'scale-0 opacity-0 pointer-events-none'
      )}
      aria-label="Open Pit Wall AI Race Engineer"
    >
      <div className="relative w-7 h-7 rounded-lg bg-[#00E5FF]/15 border border-[#00E5FF]/40 flex items-center justify-center">
        <Cpu className="w-4 h-4 text-[#00E5FF] group-hover:scale-110 transition-transform" />
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-[#12141D]" />
      </div>
      <div className="hidden sm:flex flex-col items-start leading-none pr-0.5">
        <span className="font-heading font-bold italic uppercase text-xs tracking-wider text-white">
          AI Engineer
        </span>
        <span className="text-[9px] font-mono uppercase tracking-widest text-[#00E5FF] mt-0.5">
          Pit Wall Co-Pilot
        </span>
      </div>
    </button>
  );
}
