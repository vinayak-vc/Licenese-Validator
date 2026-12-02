import { useEffect, useState, useMemo } from 'react';
import { formatDistanceToNow } from 'date-fns';
import {
  Monitor, Apple, TerminalSquare, Cpu, HardDrive,
  MoreVertical, CheckCircle2, XCircle, AlertCircle,
  Trash2, Calendar, Download, ShieldAlert, UserCheck,
  UserMinus, Search, Filter, Zap, ChevronUp, ChevronDown, ChevronsUpDown,
  Activity, Key, Upload, ShieldCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { api, getServerTime } from '../lib/api';
import { Button } from '../components/ui/Button';
import { cn } from '../lib/utils';
import { readSystemInfo, countryToFlag } from '../lib/systemInfo';
import { ClientDetailModal } from '../components/ClientDetailModal';
import { Sparkline } from '../components/charts/Sparkline';
import { FlagIcon } from '../components/ui/FlagIcon';

function StatusPill({ status, trialEnd }) {
  const now = getServerTime();
  const isExpired = trialEnd < now;

  if (status === 'revoked') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-500/10 text-red-500 border border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]">
        <XCircle size={12} /> Revoked
      </span>
    );
  }
  if (isExpired) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/20">
        <AlertCircle size={12} /> Expired
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]">
      <CheckCircle2 size={12} /> Active
    </span>
  );
}

// Lazy-loading 7-day activity sparkline. Fetches once per (projectId, deviceId)
// and caches in a module-level Map so scrolling through the registry doesn't
// re-hit the API for the same row.
const sparkCache = new Map();
function ClientSparkline({ projectId, deviceId }) {
  const [values, setValues] = useState(sparkCache.get(`${projectId}__${deviceId}`) || null);

  useEffect(() => {
    const key = `${projectId}__${deviceId}`;
    if (sparkCache.has(key)) {
      setValues(sparkCache.get(key));
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const result = await api.getClientEvents(projectId, deviceId, { limit: 500 });
        if (cancelled) return;
        const events = result.events || [];
        const now = new Date();
        now.setUTCHours(0, 0, 0, 0);
        const buckets = new Array(7).fill(0);
        events.forEach((event) => {
          const t = event.receivedAt || event.clientTimestamp;
          if (!t) return;
          const ageDays = Math.floor((now.getTime() - t) / (24 * 60 * 60 * 1000));
          if (ageDays >= 0 && ageDays < 7) {
            buckets[6 - ageDays] += 1;
          }
        });
        sparkCache.set(key, buckets);
        setValues(buckets);
      } catch (_) {
        sparkCache.set(key, [0, 0, 0, 0, 0, 0, 0]);
        if (!cancelled) setValues([0, 0, 0, 0, 0, 0, 0]);
      }
    })();
    return () => { cancelled = true; };
  }, [projectId, deviceId]);

  return <Sparkline values={values || []} width={70} height={20} />;
}

function OsIcon({ os }) {
  const osLower = (os || '').toLowerCase();
  if (osLower.includes('win')) return <Monitor size={16} />;
  if (osLower.includes('mac') || osLower.includes('darwin')) return <Apple size={16} />;
  return <TerminalSquare size={16} />;
}

function ClientRowActions({
  client,
  confirmRevoke,
  setConfirmRevoke,
  revokeReasonOpen,
  setRevokeReasonOpen,
  datePickerOpen,
  onOpenDatePicker,
  onDownloadOffline,
  onExtend,
  onRevoke,
  onToggleStaff,
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
      <Link
        to={`/clients/${encodeURIComponent(client.deviceId)}/analytics`}
        title="View analytics"
        className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-400 hover:bg-cyan-500/10 hover:text-cyan-400 transition-colors"
      >
        <Activity size={14} />
      </Link>

      <Button
        size="icon"
        variant="ghost"
        className="h-8 w-8 hover:bg-cyan-500/10 hover:text-cyan-400"
        title="Download Offline License (.vclic)"
        onClick={() => onDownloadOffline(client)}
      >
        <Download size={14} />
      </Button>

      <Button
        size="icon"
        variant="ghost"
        className="h-8 w-8 hover:bg-amber-500/10 hover:text-amber-400"
        title="Quick +7 Days"
        onClick={() => onExtend(client.deviceId, 7)}
      >
        <Zap size={14} />
      </Button>

      <Button
        size="icon"
        variant="ghost"
        className={cn(
          "h-8 w-8 transition-all",
          datePickerOpen === client.deviceId
            ? "bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40"
            : "hover:bg-emerald-500/10 hover:text-emerald-500"
        )}
        title="Set Expiry Date"
        onClick={() => onOpenDatePicker(client.deviceId)}
      >
        <Calendar size={14} />
      </Button>

      <div className="relative">
        <Button
          size="icon"
          variant="ghost"
          className={cn(
            "h-8 w-8 transition-all",
            confirmRevoke === client.deviceId ? "bg-red-500 text-white hover:bg-red-600 scale-110" : "hover:bg-red-500/10 hover:text-red-500"
          )}
          title="Revoke License"
          onClick={() => {
            if (confirmRevoke === client.deviceId) setRevokeReasonOpen(client.deviceId);
            else {
              setConfirmRevoke(client.deviceId);
              setTimeout(() => setConfirmRevoke(null), 3000);
            }
          }}
        >
          <Trash2 size={14} />
        </Button>

        {revokeReasonOpen === client.deviceId && (
          <div className="absolute right-0 bottom-full mb-2 w-48 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl z-50 p-2 overflow-hidden ring-1 ring-white/10">
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-2 px-2">Revocation Reason</p>
            {['Time Tampering', 'Leaked Key', 'Manual Override'].map(reason => (
              <button
                key={reason}
                onClick={() => onRevoke(client.deviceId, reason)}
                className="w-full text-left px-3 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-red-500/10 hover:text-red-400 rounded-md transition-colors"
              >
                {reason}
              </button>
            ))}
            <div className="border-t border-slate-800 mt-2 pt-1">
              <button
                onClick={() => setRevokeReasonOpen(null)}
                className="w-full text-center py-1 text-[9px] font-bold text-slate-500 hover:text-slate-300"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <Button
        size="icon"
        variant="ghost"
        className="h-8 w-8 hover:bg-slate-800"
        title={client.isStaff ? "Demote from Staff" : "Promote to Staff"}
        onClick={() => onToggleStaff(client)}
      >
        {client.isStaff ? <UserMinus size={14} /> : <UserCheck size={14} />}
      </Button>
    </div>
  );
}

export function ClientRegistry() {
  const { selectedProjectId } = useProject();
  const { addToast } = useToast();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [confirmRevoke, setConfirmRevoke] = useState(null);
  const [revokeReasonOpen, setRevokeReasonOpen] = useState(null);
  const [detailClient, setDetailClient] = useState(null);
  const [datePickerOpen, setDatePickerOpen] = useState(null);
  const [datePickerDate, setDatePickerDate] = useState('');
  const [sort, setSort] = useState({ col: null, dir: 'asc' });
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [offlineRequestData, setOfflineRequestData] = useState(null);
  const [offlineRequestFileName, setOfflineRequestFileName] = useState('');
  const [offlineManualDeviceId, setOfflineManualDeviceId] = useState('');
  const [offlineTrialDays, setOfflineTrialDays] = useState(30);
  const [offlineIssuing, setOfflineIssuing] = useState(false);

  const downloadVclicBundle = (licenseFile, fallbackDeviceId = 'device') => {
    const safeName = String(licenseFile?.deviceName || licenseFile?.deviceId || fallbackDeviceId)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 48);
    const jsonStr = JSON.stringify(licenseFile, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.vclic`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadOfflineLicense = async (client, extendDays = undefined) => {
    try {
      const res = await api.issueOfflineLicense({
        projectId: selectedProjectId,
        deviceId: client.deviceId,
        ...(extendDays ? { extendDays } : {}),
      });
      if (res.licenseFile) {
        downloadVclicBundle(res.licenseFile, client.deviceId);
      }
      addToast(`Offline license (.vclic) downloaded for ${client.deviceId}`, 'success');
      loadClients();
    } catch (error) {
      addToast(`Failed to issue offline license: ${error.message}`, 'error');
    }
  };

  const handleOfflineFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || !parsed.deviceId) {
        throw new Error('Missing deviceId in .vcreq request file.');
      }
      setOfflineRequestData(parsed);
      setOfflineRequestFileName(file.name);
      setOfflineManualDeviceId(parsed.deviceId);
      addToast(`Loaded offline request for ${parsed.deviceId}`, 'info');
    } catch (err) {
      addToast(`Invalid .vcreq file: ${err.message}`, 'error');
    }
  };

  const handleIssueOfflineFromModal = async () => {
    const targetDeviceId = (offlineRequestData?.deviceId || offlineManualDeviceId || '').trim();
    if (!targetDeviceId) {
      addToast('Upload a .vcreq request file or enter a Device ID.', 'error');
      return;
    }
    setOfflineIssuing(true);
    try {
      const res = await api.issueOfflineLicense({
        projectId: selectedProjectId,
        deviceId: targetDeviceId,
        trialDays: Number(offlineTrialDays) || 30,
        ...(offlineRequestData ? { offlineRequest: offlineRequestData } : {}),
      });
      if (res.licenseFile) {
        downloadVclicBundle(res.licenseFile, targetDeviceId);
      }
      addToast(`Offline license (.vclic) issued and downloaded for ${targetDeviceId}`, 'success');
      setOfflineModalOpen(false);
      setOfflineRequestData(null);
      setOfflineRequestFileName('');
      setOfflineManualDeviceId('');
      loadClients();
    } catch (error) {
      addToast(`Offline license error: ${error.message}`, 'error');
    } finally {
      setOfflineIssuing(false);
    }
  };

  const loadClients = async () => {
    if (!selectedProjectId) return;
    setLoading(true);
    try {
      const res = await api.getClients(selectedProjectId, search);
      setClients(res.clients || []);
      setSelectedRows(new Set());
    } catch (error) {
      addToast(`Failed to load clients: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, [selectedProjectId]);

  const ipCollisions = useMemo(() => {
    const counts = {};
    clients.forEach(c => {
      if (c.ip) counts[c.ip] = (counts[c.ip] || 0) + 1;
    });
    return Object.fromEntries(Object.entries(counts).filter(([_, count]) => count > 1));
  }, [clients]);

  const toggleSort = (col) =>
    setSort(prev => prev.col === col
      ? { col, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
      : { col, dir: 'asc' });

  const sortedClients = useMemo(() => {
    if (!sort.col) return clients;
    const statusOrder = { active: 0, expired: 1, revoked: 2 };
    return [...clients].sort((a, b) => {
      let av, bv;
      if (sort.col === 'status') {
        av = statusOrder[a.status] ?? 3;
        bv = statusOrder[b.status] ?? 3;
      } else if (sort.col === 'lastOnline') {
        av = a.lastOnline || 0;
        bv = b.lastOnline || 0;
      } else if (sort.col === 'trialEnd') {
        av = Number(a.trialEnd || 0);
        bv = Number(b.trialEnd || 0);
      }
      return sort.dir === 'asc' ? av - bv : bv - av;
    });
  }, [clients, sort]);

  const latestOnlineDeviceId = useMemo(() => {
    let best = null, bestTs = 0;
    clients.forEach(c => {
      if (c.lastOnline && c.lastOnline > bestTs) { bestTs = c.lastOnline; best = c.deviceId; }
    });
    return best;
  }, [clients]);

  const toggleRow = (id) => {
    const next = new Set(selectedRows);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedRows(next);
  };

  const toggleAll = () => {
    if (selectedRows.size === clients.length) setSelectedRows(new Set());
    else setSelectedRows(new Set(clients.map(c => c.deviceId)));
  };

  const handleExtend = async (deviceId, extendDays = 7) => {
    try {
      await api.extendTrial({ projectId: selectedProjectId, deviceId, extendDays });
      addToast(`Extended trial for ${deviceId} (+${extendDays}d)`, 'success');
      loadClients();
    } catch (error) {
      addToast(`Failed to extend: ${error.message}`, 'error');
    }
  };

  const handleExtendToDate = async (deviceId, dateStr) => {
    const client = clients.find(c => c.deviceId === deviceId);
    const now = getServerTime();
    const currentEnd = Number(client?.trialEnd || 0);
    const base = Math.max(currentEnd, now);
    const target = new Date(dateStr).getTime();
    const extendDays = Math.max(1, Math.ceil((target - base) / (1000 * 60 * 60 * 24)));
    await handleExtend(deviceId, extendDays);
    setDatePickerOpen(null);
    setDatePickerDate('');
  };

  const handleRevoke = async (deviceId, reason = 'Manual Override') => {
    try {
      await api.revokeTrial({ projectId: selectedProjectId, deviceId, reason });
      addToast(`Revoked trial for ${deviceId}: ${reason}`, 'success');
      setRevokeReasonOpen(null);
      setConfirmRevoke(null);
      loadClients();
    } catch (error) {
      addToast(`Failed to revoke: ${error.message}`, 'error');
    }
  };

  const handleBatchExtend = async () => {
    if (selectedRows.size === 0) return;
    const ids = Array.from(selectedRows);
    addToast(`Batch extending ${ids.length} clients...`, 'info');
    try {
      await Promise.all(ids.map(id => api.extendTrial({ projectId: selectedProjectId, deviceId: id, extendDays: 7 })));
      addToast(`Successfully extended ${ids.length} trials.`, 'success');
      loadClients();
    } catch (error) {
      addToast(`Batch operation partially failed: ${error.message}`, 'error');
    }
  };

  const handleExport = () => {
    const rows = clients.filter(c => selectedRows.size === 0 || selectedRows.has(c.deviceId));
    const csv = [
      ['Device ID', 'Device Name', 'Country', 'Status', 'IP', 'OS', 'CPU', 'GPU', 'Trial End'],
      ...rows.map(c => {
        const info = readSystemInfo(c.systemInfo);
        return [
          c.deviceId, info.deviceName, info.country, c.status, c.ip || '',
          info.os, info.cpu, info.gpu, new Date(Number(c.trialEnd)).toISOString()
        ];
      })
    ].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexusgate_export_${selectedProjectId}.csv`;
    a.click();
    addToast("Client list exported to CSV", "success");
  };

  if (!selectedProjectId) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-slate-500 italic px-4 text-center">
        Select a project to unlock registry insights.
      </div>
    );
  }

  const handleOpenDatePicker = (deviceId) => {
    setDatePickerDate('');
    setDatePickerOpen(deviceId);
    setRevokeReasonOpen(null);
    setConfirmRevoke(null);
  };

  const handleToggleStaff = (client) => {
    const next = clients.map(c => c.deviceId === client.deviceId ? { ...c, isStaff: !c.isStaff } : c);
    setClients(next);
    addToast(`${client.deviceId} staff status toggled.`, 'info');
  };

  return (
    <div className="space-y-6 relative pb-24">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-100 flex flex-wrap items-center gap-2 sm:gap-3">
            Client Registry
            <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono uppercase tracking-widest border border-slate-700">
              {clients.length} Total
            </span>
          </h2>
          <p className="text-slate-400 text-sm mt-1">Manage and audit cross-platform online & offline trial licenses.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full lg:w-auto">
          <Button
            type="button"
            variant="secondary"
            className="gap-2 justify-center bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 w-full sm:w-auto"
            onClick={() => {
              setOfflineRequestData(null);
              setOfflineRequestFileName('');
              setOfflineManualDeviceId('');
              setOfflineTrialDays(30);
              setOfflineModalOpen(true);
            }}
          >
            <Key size={14} />
            Offline License (.vcreq)
          </Button>
          <form onSubmit={(e) => { e.preventDefault(); loadClients(); }} className="flex gap-2 w-full sm:w-auto">
            <div className="relative group flex-1 sm:flex-none min-w-0">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-cyan-500 transition-colors" />
              <input
                type="text"
                placeholder="Search ID / IP..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-slate-950/50 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500/50 transition-all w-full sm:w-64"
              />
            </div>
            <Button type="submit" variant="secondary" className="gap-2 shrink-0">
              <Filter size={14} />
              Filter
            </Button>
          </form>
        </div>
      </div>

      {/* Mobile card list */}
      <div className="md:hidden space-y-3">
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-slate-900/50 border border-slate-800 rounded-xl">
          <label className="flex items-center gap-2.5 text-xs font-bold text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={clients.length > 0 && selectedRows.size === clients.length}
              onChange={toggleAll}
              className="rounded border-slate-800 bg-slate-950 text-cyan-600 focus:ring-cyan-500/20"
            />
            Select All
          </label>
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
            <span>Sort:</span>
            <select
              value={sort.col ? `${sort.col}:${sort.dir}` : ''}
              onChange={(e) => {
                const val = e.target.value;
                if (!val) setSort({ col: null, dir: 'asc' });
                else {
                  const [col, dir] = val.split(':');
                  setSort({ col, dir });
                }
              }}
              className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
            >
              <option value="">Default</option>
              <option value="lastOnline:desc">Last Online (Newest)</option>
              <option value="lastOnline:asc">Last Online (Oldest)</option>
              <option value="status:asc">Status</option>
              <option value="trialEnd:asc">Expiry (Soonest)</option>
              <option value="trialEnd:desc">Expiry (Latest)</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl px-6 py-12 text-center text-slate-500 animate-pulse font-medium tracking-wide italic text-sm">
            Accessing Central Repository...
          </div>
        ) : clients.length === 0 ? (
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl px-6 py-12 text-center text-slate-500 font-medium text-sm">
            No registry entries found for this project.
          </div>
        ) : (() => {
          const now = getServerTime();
          return sortedClients.map((client) => {
            const trialEndMs = Number(client.trialEnd || 0);
            const isSelected = selectedRows.has(client.deviceId);
            const hasCollision = ipCollisions[client.ip];
            const info = readSystemInfo(client.systemInfo);
            const flag = countryToFlag(info.country);
            const displayName = info.deviceName || client.deviceId;
            const relativeTime = trialEndMs > now
              ? `Expires in ${formatDistanceToNow(trialEndMs)}`
              : `Expired ${formatDistanceToNow(trialEndMs)} ago`;

            return (
              <div
                key={client.deviceId}
                onClick={() => setDetailClient(client)}
                className={cn(
                  "bg-slate-900/50 border rounded-2xl p-4 space-y-3 transition-colors cursor-pointer",
                  isSelected ? "border-cyan-500/40 bg-cyan-500/5" : "border-slate-800 hover:border-slate-700",
                  client.isStaff && "opacity-50 grayscale-[0.4]"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="pt-0.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleRow(client.deviceId)}
                        className="rounded border-slate-800 bg-slate-950 text-cyan-600 focus:ring-cyan-500/20"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-slate-200 font-bold text-sm">
                        <FlagIcon flag={flag} />
                        <span className={cn("truncate", !info.deviceName && "font-mono")}>
                          {displayName}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[10px] font-mono text-slate-500">
                        <span>IP: {client.ip || '---.---.---.---'}</span>
                        <span
                          className={cn(
                            client.lastOnline
                              ? client.deviceId === latestOnlineDeviceId
                                ? "text-cyan-400 font-bold"
                                : "text-cyan-600/80"
                              : "text-slate-600"
                          )}
                        >
                          · {client.lastOnline ? formatDistanceToNow(client.lastOnline, { addSuffix: true }) : 'Never'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <StatusPill status={client.status} trialEnd={trialEndMs} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2 text-slate-400 min-w-0 flex-1">
                    <OsIcon os={info.os} />
                    <span className="truncate">
                      {[info.os, info.cpu, info.gpu].filter(Boolean).join(' · ') || 'No telemetry'}
                    </span>
                  </div>
                  <ClientSparkline projectId={selectedProjectId} deviceId={client.deviceId} />
                </div>

                {hasCollision && (
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-bold">
                    <ShieldAlert size={11} />
                    IP COLLISION: {ipCollisions[client.ip]} Nodes
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-800/70">
                  <div className="flex flex-col">
                    <span className={cn(
                      "text-xs font-medium",
                      trialEndMs > now ? "text-slate-300" : "text-red-400/80"
                    )}>
                      {relativeTime}
                    </span>
                    <span className="text-[10px] text-slate-600 font-mono">
                      {new Date(trialEndMs).toLocaleDateString()}
                    </span>
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <ClientRowActions
                      client={client}
                      confirmRevoke={confirmRevoke}
                      setConfirmRevoke={setConfirmRevoke}
                      revokeReasonOpen={revokeReasonOpen}
                      setRevokeReasonOpen={setRevokeReasonOpen}
                      datePickerOpen={datePickerOpen}
                      onOpenDatePicker={handleOpenDatePicker}
                      onDownloadOffline={handleDownloadOfflineLicense}
                      onExtend={handleExtend}
                      onRevoke={handleRevoke}
                      onToggleStaff={handleToggleStaff}
                    />
                  </div>
                </div>
              </div>
            );
          });
        })()}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block bg-slate-900/40 border border-slate-800 rounded-2xl overflow-visible shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="text-[10px] uppercase font-bold tracking-[0.2em] bg-slate-950/50 text-slate-500 border-b border-slate-800">
              <tr>
                <th className="px-4 lg:px-6 py-5 w-4">
                  <input 
                    type="checkbox" 
                    checked={clients.length > 0 && selectedRows.size === clients.length}
                    onChange={toggleAll}
                    className="rounded border-slate-800 bg-slate-950 text-cyan-600 focus:ring-cyan-500/20"
                  />
                </th>
                <th className="px-4 lg:px-6 py-5">
                  <button onClick={() => toggleSort('lastOnline')} className="flex items-center gap-1 hover:text-slate-300 transition-colors">
                    Node Identity
                    {sort.col === 'lastOnline' ? (sort.dir === 'asc' ? <ChevronUp size={11} className="text-cyan-400" /> : <ChevronDown size={11} className="text-cyan-400" />) : <ChevronsUpDown size={11} className="text-slate-600" />}
                  </button>
                </th>
                <th className="px-4 lg:px-6 py-5">
                  <button onClick={() => toggleSort('status')} className="flex items-center gap-1 hover:text-slate-300 transition-colors">
                    Status
                    {sort.col === 'status' ? (sort.dir === 'asc' ? <ChevronUp size={11} className="text-cyan-400" /> : <ChevronDown size={11} className="text-cyan-400" />) : <ChevronsUpDown size={11} className="text-slate-600" />}
                  </button>
                </th>
                <th className="px-4 lg:px-6 py-5 text-center">Hardware</th>
                <th className="px-4 lg:px-6 py-5">
                  <button onClick={() => toggleSort('trialEnd')} className="flex items-center gap-1 hover:text-slate-300 transition-colors">
                    Chronology
                    {sort.col === 'trialEnd' ? (sort.dir === 'asc' ? <ChevronUp size={11} className="text-cyan-400" /> : <ChevronDown size={11} className="text-cyan-400" />) : <ChevronsUpDown size={11} className="text-slate-600" />}
                  </button>
                </th>
                <th className="px-4 lg:px-6 py-5 text-right">Directives</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-slate-500 animate-pulse font-medium tracking-wide italic">
                    Accessing Central Repository...
                  </td>
                </tr>
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-slate-500 font-medium">
                    No registry entries found for this project.
                  </td>
                </tr>
              ) : (() => {
                const now = getServerTime();
                return sortedClients.map((client) => {
                  const trialEndMs = Number(client.trialEnd || 0);
                  const isSelected = selectedRows.has(client.deviceId);
                  const hasCollision = ipCollisions[client.ip];
                  const info = readSystemInfo(client.systemInfo);
                  const flag = countryToFlag(info.country);
                  const displayName = info.deviceName || client.deviceId;

                  const relativeTime = trialEndMs > now
                    ? `Expires in ${formatDistanceToNow(trialEndMs)}`
                    : `Expired ${formatDistanceToNow(trialEndMs)} ago`;

                  return (
                    <tr
                      key={client.deviceId}
                      onClick={() => setDetailClient(client)}
                      className={cn(
                        "group transition-all duration-200 cursor-pointer",
                        isSelected ? "bg-cyan-500/5" : "hover:bg-slate-800/30",
                        client.isStaff && "opacity-40 grayscale-[0.5]",
                        (datePickerOpen === client.deviceId || revokeReasonOpen === client.deviceId) && "relative z-[50]"
                      )}
                    >
                      <td className="px-4 lg:px-6 py-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(client.deviceId)}
                          className="rounded border-slate-800 bg-slate-950 text-cyan-600 focus:ring-cyan-500/20"
                        />
                      </td>
                      <td className="px-4 lg:px-6 py-4">
                        <div className="flex flex-col">
                          <span className="flex items-center gap-1.5 text-slate-200 font-bold tracking-tight truncate max-w-[180px]" title={info.deviceName ? `${info.deviceName} • ${client.deviceId}` : client.deviceId}>
                            <FlagIcon flag={flag} />
                            <span className={cn("truncate", !info.deviceName && "font-mono")}>{displayName}</span>
                          </span>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-slate-500 font-mono tracking-tighter">
                              IP: {client.ip || '---.---.---.---'}
                            </span>
                            <span
                              className={cn(
                                "text-[10px] font-mono tracking-tighter",
                                client.lastOnline
                                  ? client.deviceId === latestOnlineDeviceId
                                    ? "text-cyan-400 font-bold"
                                    : "text-cyan-600/70"
                                  : "text-slate-600"
                              )}
                              title={client.lastOnline ? new Date(client.lastOnline).toLocaleString() : 'Never seen online'}
                            >
                              · {client.lastOnline ? formatDistanceToNow(client.lastOnline, { addSuffix: true }) : 'Never'}
                            </span>
                            <span className="ml-2" title="7-day activity">
                              <ClientSparkline projectId={selectedProjectId} deviceId={client.deviceId} />
                            </span>
                            {hasCollision && (
                              <div className="group/collision relative">
                                <ShieldAlert size={12} className="text-amber-500 animate-pulse cursor-help" />
                                <div className="absolute left-0 bottom-full mb-1 hidden group-hover/collision:block bg-amber-500 text-slate-950 text-[10px] font-bold px-2 py-1 rounded shadow-xl whitespace-nowrap z-50">
                                  IP COLLISION: {ipCollisions[client.ip]} Nodes
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 lg:px-6 py-4">
                        <StatusPill status={client.status} trialEnd={trialEndMs} />
                      </td>
                      <td className="px-4 lg:px-6 py-4 relative overflow-visible">
                        <div className="flex justify-center">
                          <div className="relative group/hw inline-flex items-center text-slate-500 hover:text-cyan-400 transition-colors p-2 rounded-lg hover:bg-cyan-500/5 ring-1 ring-transparent hover:ring-cyan-500/20 cursor-help">
                            <OsIcon os={info.os} />
                            <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-3 hidden group-hover/hw:block w-72 bg-slate-950 border border-slate-800 shadow-2xl rounded-xl p-4 z-[9999] pointer-events-none ring-1 ring-white/10">
                              <div className="space-y-3">
                                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                                   <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Hardware Metrics</span>
                                   <OsIcon os={info.os} />
                                </div>
                                <div className="space-y-2 text-left">
                                  <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center shrink-0 border border-slate-800">
                                      <Cpu size={14} className="text-cyan-500" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Processor</p>
                                      <p className="text-xs font-medium text-slate-200 truncate">{info.cpu || 'Standard Compute Node'}</p>
                                    </div>
                                  </div>
                                  <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center shrink-0 border border-slate-800">
                                      <HardDrive size={14} className="text-emerald-500" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">GPU Engine</p>
                                      <p className="text-xs font-medium text-slate-200 truncate">{info.gpu || 'Integrated Silicon'}</p>
                                    </div>
                                  </div>
                                </div>
                                <p className="text-[9px] text-slate-600 text-center pt-1 border-t border-slate-800">Click row for full telemetry</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 lg:px-6 py-4">
                        <div className="flex flex-col">
                          <span className={cn(
                            "text-xs font-medium tracking-tight",
                            trialEndMs > now ? "text-slate-300" : "text-red-400/80"
                          )}>
                            {relativeTime}
                          </span>
                          <span className="text-[10px] text-slate-600 font-mono mt-1">
                            {new Date(trialEndMs).toLocaleDateString()}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 lg:px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <ClientRowActions
                          client={client}
                          confirmRevoke={confirmRevoke}
                          setConfirmRevoke={setConfirmRevoke}
                          revokeReasonOpen={revokeReasonOpen}
                          setRevokeReasonOpen={setRevokeReasonOpen}
                          datePickerOpen={datePickerOpen}
                          onOpenDatePicker={handleOpenDatePicker}
                          onDownloadOffline={handleDownloadOfflineLicense}
                          onExtend={handleExtend}
                          onRevoke={handleRevoke}
                          onToggleStaff={handleToggleStaff}
                        />
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Batch Action Bar */}
      {selectedRows.size > 0 && (
        <div className="fixed bottom-3 sm:bottom-8 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-max max-w-[calc(100vw-1.5rem)] bg-slate-950 border border-slate-800 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-[60] p-2.5 sm:p-2 flex flex-col sm:flex-row sm:items-center gap-2 animate-in slide-in-from-bottom-8 duration-300 ring-1 ring-cyan-500/20">
          <div className="px-2 sm:px-4 pb-2 sm:pb-0 sm:py-2 border-b sm:border-b-0 sm:border-r border-slate-800 flex items-center justify-between sm:justify-start gap-3">
             <div className="flex items-center gap-2.5">
               <div className="w-6 h-6 rounded-full bg-cyan-500 text-slate-950 flex items-center justify-center text-[10px] font-black">
                  {selectedRows.size}
               </div>
               <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">Active Selections</span>
             </div>
             <button 
               className="sm:hidden text-[10px] font-bold text-slate-500 hover:text-slate-300 px-2 uppercase tracking-tighter"
               onClick={() => setSelectedRows(new Set())}
             >
               Clear
             </button>
          </div>
          
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-1 sm:p-1">
            <Button variant="ghost" size="sm" className="h-9 gap-1.5 sm:gap-2 text-xs sm:text-sm text-emerald-400 hover:bg-emerald-500/10" onClick={handleBatchExtend}>
               <Calendar size={14} />
               Extend +7d
            </Button>
            <Button variant="ghost" size="sm" className="h-9 gap-1.5 sm:gap-2 text-xs sm:text-sm text-red-400 hover:bg-red-500/10" onClick={() => {
              if (confirm("Revoke selected trials?")) {
                 Promise.all(Array.from(selectedRows).map(id => api.revokeTrial({ projectId: selectedProjectId, deviceId: id })))
                  .then(() => { addToast(`Revoked ${selectedRows.size} trials`, 'success'); loadClients(); });
              }
            }}>
               <Trash2 size={14} />
               Revoke Batch
            </Button>
            <div className="hidden sm:block w-px h-6 bg-slate-800 mx-2" />
            <Button variant="ghost" size="sm" className="h-9 gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-300 hover:bg-slate-800" onClick={handleExport}>
               <Download size={14} />
               Export CSV
            </Button>
            <button 
              className="hidden sm:inline-block ml-2 text-[10px] font-bold text-slate-500 hover:text-slate-300 px-3 uppercase tracking-tighter"
              onClick={() => setSelectedRows(new Set())}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {detailClient && (
        <ClientDetailModal
          client={detailClient}
          projectId={selectedProjectId}
          onClose={() => setDetailClient(null)}
          onSaved={(updated) => {
            setDetailClient(updated);
            setClients((prev) => prev.map((c) => (c.deviceId === updated.deviceId ? updated : c)));
          }}
        />
      )}

      {datePickerOpen && (() => {
        const client = clients.find(c => c.deviceId === datePickerOpen);
        if (!client) return null;
        const info = readSystemInfo(client.systemInfo);
        const displayName = info.deviceName || client.deviceId;
        const now = getServerTime();
        const currentEnd = Number(client.trialEnd || 0);
        const close = () => { setDatePickerOpen(null); setDatePickerDate(''); };
        return (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={close}
          >
            <div
              className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl ring-1 ring-white/10 animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-800 bg-slate-950/50">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <Calendar size={16} />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Set Expiry</span>
                  </div>
                  <p className="text-sm font-bold text-slate-100 truncate" title={displayName}>{displayName}</p>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    Current: {new Date(currentEnd).toLocaleDateString()} · {currentEnd > now ? `expires in ${formatDistanceToNow(currentEnd)}` : `expired ${formatDistanceToNow(currentEnd)} ago`}
                  </p>
                </div>
                <button
                  onClick={close}
                  className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-slate-200 transition-colors"
                >
                  <XCircle size={18} />
                </button>
              </div>

              <div className="px-4 sm:px-6 py-4 sm:py-5 space-y-5">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Quick Presets</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: '+30 Days', days: 30 },
                      { label: '+60 Days', days: 60 },
                      { label: '+6 Months', days: 183 },
                      { label: '+1 Year', days: 365 },
                    ].map(({ label, days }) => (
                      <button
                        key={label}
                        onClick={() => { handleExtend(client.deviceId, days); close(); }}
                        className="text-sm font-medium text-slate-200 hover:bg-emerald-500/10 hover:text-emerald-400 rounded-lg px-3 py-2.5 transition-colors text-center border border-slate-800 hover:border-emerald-500/40"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-5 space-y-3">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Manual Date</p>
                  <input
                    type="date"
                    value={datePickerDate}
                    min={new Date(now).toISOString().split('T')[0]}
                    onChange={(e) => setDatePickerDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500/50 [color-scheme:dark]"
                  />
                  <button
                    disabled={!datePickerDate}
                    onClick={() => handleExtendToDate(client.deviceId, datePickerDate)}
                    className="w-full text-sm font-bold text-slate-950 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg px-3 py-2.5 transition-colors"
                  >
                    Apply Date
                  </button>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/50">
                <button
                  onClick={close}
                  className="w-full text-center py-2 text-xs font-bold text-slate-500 hover:text-slate-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {offlineModalOpen && (() => {
        const parsedInfo = offlineRequestData?.systemInfo ? readSystemInfo(offlineRequestData.systemInfo) : null;
        return (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => !offlineIssuing && setOfflineModalOpen(false)}
          >
            <div
              className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl ring-1 ring-white/10 animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-800 bg-slate-950/50">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-cyan-400 mb-1">
                    <Key size={16} />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Unified Offline License</span>
                  </div>
                  <p className="text-sm font-bold text-slate-100">Issue RS256 Signed License (.vclic)</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Upload an exported <code className="text-cyan-400">.vcreq</code> activation request from an offline machine or enter its Device ID.
                  </p>
                </div>
                <button
                  onClick={() => !offlineIssuing && setOfflineModalOpen(false)}
                  className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-slate-200 transition-colors"
                >
                  <XCircle size={18} />
                </button>
              </div>

              <div className="px-4 sm:px-6 py-4 sm:py-5 space-y-5">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                    1. Upload Device Activation Request (.vcreq)
                  </p>
                  <label className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-slate-700 hover:border-cyan-500/50 bg-slate-950/60 cursor-pointer transition-colors text-center">
                    <Upload size={18} className="text-cyan-400" />
                    <span className="text-xs font-medium text-slate-300 break-all">
                      {offlineRequestFileName || 'Click to select .vcreq file exported from Unity'}
                    </span>
                    <input
                      type="file"
                      accept=".vcreq,.json"
                      onChange={handleOfflineFileSelect}
                      className="hidden"
                    />
                  </label>
                </div>

                {offlineRequestData && (
                  <div className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-500/20 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 flex items-center gap-1.5">
                        <ShieldCheck size={13} />
                        Hardware Telemetry Bound
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {offlineRequestData.format || 'vcreq-v1'}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-200 truncate">
                      {parsedInfo?.deviceName || offlineRequestData.deviceId}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 truncate">
                      ID: {offlineRequestData.deviceId}
                    </p>
                    {parsedInfo && (
                      <p className="text-[10px] text-slate-500 truncate">
                        {parsedInfo.os} · {parsedInfo.cpu} · {parsedInfo.gpu}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    2. Target Device Unique Identifier
                  </p>
                  <input
                    type="text"
                    placeholder="Device Unique Identifier..."
                    value={offlineManualDeviceId}
                    onChange={(e) => setOfflineManualDeviceId(e.target.value)}
                    disabled={Boolean(offlineRequestData)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-500/50 disabled:opacity-60"
                  />
                </div>

                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                    3. License Validity Duration (Days)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2.5">
                    {[
                      { label: '7 Days', days: 7 },
                      { label: '30 Days', days: 30 },
                      { label: '180 Days', days: 180 },
                      { label: '1 Year', days: 365 },
                    ].map(({ label, days }) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setOfflineTrialDays(days)}
                        className={cn(
                          'text-xs font-bold rounded-lg py-2 border transition-colors',
                          Number(offlineTrialDays) === days
                            ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min="1"
                    max="3650"
                    value={offlineTrialDays}
                    onChange={(e) => setOfflineTrialDays(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-500/50"
                  />
                </div>

                <button
                  type="button"
                  disabled={offlineIssuing}
                  onClick={handleIssueOfflineFromModal}
                  className="w-full text-sm font-bold text-slate-950 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 rounded-lg px-4 py-2.5 transition-colors flex items-center justify-center gap-2"
                >
                  <Download size={15} />
                  {offlineIssuing ? 'Signing & Registering...' : 'Issue & Download .vclic License'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
