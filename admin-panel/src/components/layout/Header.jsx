import { useEffect, useState } from 'react';
import { getServerTime } from '../../lib/api';
import { useProject } from '../../context/ProjectContext';
import { useNotifications } from '../../context/NotificationContext';
import { NotificationPanel } from '../NotificationPanel';
import { Clock, Globe, Bell, Menu } from 'lucide-react';
import { cn } from '../../lib/utils';

export function Header({ onMenuClick }) {
  const { selectedProject } = useProject();
  const { unreadCount } = useNotifications();
  const [time, setTime] = useState(new Date(getServerTime()));
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date(getServerTime()));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="relative h-16 sm:h-20 border-b border-slate-800 bg-slate-900/40 backdrop-blur-md flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 sticky top-0 z-40 transition-all duration-300">
      <div className="nexus-wave-bar wave-ltr absolute -bottom-[3px] left-0 right-0 z-50" />
      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden h-10 w-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-300 hover:border-cyan-500/40 hover:text-cyan-400 transition-colors shrink-0"
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <div className="w-2 h-2 rounded-full bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.6)] animate-pulse" />
          <h2 className="hidden sm:block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
            Systems Operational
          </h2>
        </div>

        {selectedProject && (
          <>
            <div className="hidden sm:block h-4 w-px bg-slate-800 shrink-0" />
            <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full bg-slate-800/50 border border-slate-700/50 min-w-0 max-w-[160px] sm:max-w-[240px]">
              <Globe size={12} className="text-cyan-400 shrink-0" />
              <span className="text-xs font-bold text-slate-200 tracking-tight truncate">{selectedProject.name}</span>
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <div className="hidden md:flex flex-col items-end">
          <div className="flex items-center gap-2 text-[13px] font-bold text-slate-100 font-mono tracking-tighter">
            <Clock size={14} className="text-slate-500" />
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
          </div>
          <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest mt-0.5">
            Server Sync (UTC/IST)
          </p>
        </div>

        {/* Bell */}
        <div className="relative">
          <button
            onClick={() => setPanelOpen(o => !o)}
            className={cn(
              "relative h-10 w-10 rounded-xl border flex items-center justify-center transition-all",
              panelOpen
                ? "bg-cyan-500/10 border-cyan-500/40 text-cyan-400"
                : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
            )}
            aria-label="Notifications"
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center px-1 shadow-lg">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {panelOpen && (
            <NotificationPanel onClose={() => setPanelOpen(false)} />
          )}
        </div>

        <div className="relative group">
          <div className="absolute inset-0 bg-cyan-500/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-slate-950 border border-slate-800 p-1.5 flex items-center justify-center shadow-2xl relative z-10 hover:border-cyan-500/50 transition-all cursor-pointer">
             <img
               src="/favicon.png"
               alt="User Instance"
               className="w-full h-full object-contain"
             />
          </div>
        </div>
      </div>
    </header>
  );
}
