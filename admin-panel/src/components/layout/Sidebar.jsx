import { useState, useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Settings, TerminalSquare, LogOut, ChevronDown, Cpu, Plus, Search, Globe, BarChart3, Sparkles, Radio, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProject } from '../../context/ProjectContext';
import { cn } from '../../lib/utils';
import { CreateProjectModal } from '../modals/CreateProjectModal';

export function Sidebar({ isOpen = false, onClose }) {
  const { logout } = useAuth();
  const { projects, selectedProjectId, setSelectedProjectId, refreshProjects } = useProject();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const triggerWave = () => {
    const wave = document.createElement('div');
    wave.className = 'nexus-wave-element';
    document.body.appendChild(wave);
    
    // Auto cleanup after animation finishes (duration is 1s)
    setTimeout(() => {
      if (document.body.contains(wave)) {
        wave.remove();
      }
    }, 1200);
  };

  const filteredProjects = useMemo(() => {
    return projects.filter(p => 
      p.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [projects, searchTerm]);

  const globalLinks = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/search', icon: Globe, label: 'Global Search' },
  ];

  const projectLinks = [
    { to: '/clients', icon: Users, label: 'Client Registry' },
    { to: '/hardware', icon: Cpu, label: 'Hardware Insights' },
    { to: '/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/insights', icon: Sparkles, label: 'Insights' },
    { to: '/live', icon: Radio, label: 'Live Activity' },
    { to: '/integration', icon: TerminalSquare, label: 'Integration Hub' },
    { to: '/settings', icon: Settings, label: 'Project Settings' },
  ];

  const selectedProject = projects.find((p) => p.projectId === selectedProjectId);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-[100dvh] fixed top-0 left-0 z-50 transition-transform duration-300 ease-out lg:translate-x-0',
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        )}
      >
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center justify-between gap-2 mb-6 lg:mb-8 px-1">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="relative flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-2xl bg-gradient-to-br from-cyan-500/10 to-emerald-500/10 p-1 border border-slate-800/50 shadow-[0_0_20px_rgba(6,182,212,0.15)]">
                <img
                  src="/favicon.png"
                  alt="NexusGate Logo"
                  className="w-full h-full object-contain drop-shadow-[0_0_15px_rgba(6,182,212,0.4)] relative z-10"
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-black tracking-tighter text-slate-100 flex items-center gap-2 leading-none truncate">
                  NexusGate
                </h1>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                  <span className="text-[9px] font-black tracking-[0.2em] text-slate-500 uppercase">
                    Enterprise
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors shrink-0"
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>

          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="w-full flex items-center justify-between p-2.5 bg-slate-950 border border-slate-800 rounded-md text-sm text-left hover:border-slate-700 transition-colors"
            >
              <span className="truncate flex-1">
                {selectedProject ? selectedProject.name : 'Select a project...'}
              </span>
              <ChevronDown size={16} className="text-slate-400 ml-2 shrink-0" />
            </button>

            {dropdownOpen && (
              <div className="absolute top-full left-0 w-full mt-1 bg-slate-950 border border-slate-800 rounded-md shadow-xl z-50 flex flex-col overflow-hidden">
                <div className="p-2 border-b border-slate-800 bg-slate-900/50">
                  <div className="relative">
                    <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search projects..."
                      className="w-full bg-slate-950 border border-slate-800 rounded px-8 py-1.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 transition-colors"
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        triggerWave();
                      }}
                      autoFocus
                    />
                  </div>
                </div>
                
                <div className="max-h-60 overflow-y-auto">
                  {filteredProjects.length === 0 ? (
                    <div className="p-3 text-xs text-slate-500 italic text-center">No projects found</div>
                  ) : (
                    filteredProjects.map((p) => (
                      <button
                        key={p.projectId}
                        className={cn('w-full text-left px-3 py-2.5 text-sm hover:bg-slate-800 transition-colors', {
                          'bg-slate-800/50 text-cyan-400 font-bold border-l-2 border-cyan-500': p.projectId === selectedProjectId
                        })}
                        onClick={() => {
                          setSelectedProjectId(p.projectId);
                          setDropdownOpen(false);
                          setSearchTerm('');
                          onClose?.();
                        }}
                      >
                        {p.name}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
          {globalLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => onClose?.()}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-cyan-500/10 text-cyan-400 border-l-2 border-cyan-500 rounded-l-none'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                )
              }
            >
              <link.icon size={18} />
              {link.label}
            </NavLink>
          ))}

          <div className="pt-3 pb-1 px-3">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-600">Project</p>
          </div>

          {projectLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => onClose?.()}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-cyan-500/10 text-cyan-400 border-l-2 border-cyan-500 rounded-l-none'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                )
              }
            >
              <link.icon size={18} />
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            onClick={() => {
              onClose?.();
              setModalOpen(true);
            }}
            className="flex items-center gap-3 px-3 py-2 w-full rounded-md text-sm font-bold text-cyan-400 hover:bg-cyan-500/10 transition-colors"
          >
            <Plus size={18} />
            New Project
          </button>
          
          <button
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2 w-full rounded-md text-sm font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      <CreateProjectModal 
        isOpen={modalOpen} 
        onClose={() => setModalOpen(false)} 
        onCreated={refreshProjects} 
      />
    </>
  );
}
