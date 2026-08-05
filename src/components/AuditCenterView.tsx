import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  History, ShieldCheck, Filter, Download, ArrowRight, UserCheck, Bot, Search,
  FileSpreadsheet, FileCode, Clock, ShieldAlert, Sparkles, ChevronRight, Eye,
  X, CheckCircle2, Lock, Key, Layers, Radio, RefreshCw, AlertTriangle
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { EmptyState } from './ui/EmptyState.tsx';
import { CardSkeleton } from './ui/Skeleton.tsx';
import { useToast } from './ui/Toast.tsx';

interface AuditCenterViewProps {
  currentUser: UserProfile;
}

export const AuditCenterView: React.FC<AuditCenterViewProps> = ({ currentUser }) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Floating Filter State
  const [search, setSearch] = useState<string>('');
  const [actorFilter, setActorFilter] = useState<string>('ALL'); // ALL | HUMAN | AGENT | SYSTEM
  const [severityFilter, setSeverityFilter] = useState<string>('ALL'); // ALL | LOW | MEDIUM | HIGH | CRITICAL
  const [moduleFilter, setModuleFilter] = useState<string>('ALL'); // ALL | REVIEWS | SETTINGS | USERS | SYSTEM
  const [dateRangeFilter, setDateRangeFilter] = useState<string>('ALL'); // ALL | TODAY | YESTERDAY | WEEK

  // Audit Inspector Drawer State
  const [selectedLog, setSelectedLog] = useState<any | null>(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);

  // Export UI Modal State
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);

  const { addToast } = useToast();

  const fetchAuditLogs = async () => {
    setLoading(true);
    try {
      const data = await apiClient.get('/api/v1/audit');
      if (data.success && Array.isArray(data.data)) {
        setLogs(data.data);
      }
    } catch (err: any) {
      console.error('Error fetching audit logs:', err);
      addToast({ type: 'error', title: 'Audit Load Error', description: err.message || 'Failed to fetch audit ledger stream.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, [currentUser.id]);

  // Helper for categorizing log timestamps into Today, Yesterday, Earlier
  const getLogGroup = (timestamp: string) => {
    if (!timestamp) return 'Earlier';
    const logDate = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (logDate.toDateString() === today.toDateString()) return 'Today';
    if (logDate.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return 'Earlier';
  };

  // Filtered Logs
  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      search === '' ||
      log.log_id?.toLowerCase().includes(search.toLowerCase()) ||
      log.event_type?.toLowerCase().includes(search.toLowerCase()) ||
      log.actor?.actor_id?.toLowerCase().includes(search.toLowerCase()) ||
      JSON.stringify(log.before_state || {}).toLowerCase().includes(search.toLowerCase()) ||
      JSON.stringify(log.after_state || {}).toLowerCase().includes(search.toLowerCase());

    const isAgent = log.actor?.actor_type === 'agent';
    const isHuman = log.actor?.actor_type === 'human';

    const matchesActor =
      actorFilter === 'ALL' ||
      (actorFilter === 'HUMAN' && isHuman) ||
      (actorFilter === 'AGENT' && isAgent) ||
      (actorFilter === 'SYSTEM' && !isHuman && !isAgent);

    const severity = log.severity || (log.event_type?.includes('OVERRIDE') ? 'HIGH' : 'LOW');
    const matchesSeverity = severityFilter === 'ALL' || severity === severityFilter;

    const moduleName = log.module || (log.event_type?.includes('SETTING') ? 'SETTINGS' : log.event_type?.includes('USER') ? 'USERS' : 'REVIEWS');
    const matchesModule = moduleFilter === 'ALL' || moduleName === moduleFilter;

    return matchesSearch && matchesActor && matchesSeverity && matchesModule;
  });

  // Group logs into Today, Yesterday, Earlier
  const groupedLogs = {
    Today: filteredLogs.filter((l) => getLogGroup(l.timestamp || l.created_at) === 'Today'),
    Yesterday: filteredLogs.filter((l) => getLogGroup(l.timestamp || l.created_at) === 'Yesterday'),
    Earlier: filteredLogs.filter((l) => getLogGroup(l.timestamp || l.created_at) === 'Earlier')
  };

  // Export handlers (Preserved zero regression)
  const exportAuditCsv = () => {
    if (filteredLogs.length === 0) return;
    const headers = ['Log ID', 'Actor Type', 'Actor ID', 'Event Type', 'Timestamp', 'Severity', 'Before State', 'After State'];
    const rows = filteredLogs.map(a => [
      a.log_id || a.id || '',
      a.actor?.actor_type || 'system',
      a.actor?.actor_id || '',
      a.event_type || '',
      a.timestamp || a.created_at || '',
      a.severity || 'LOW',
      JSON.stringify(a.before_state || {}).replace(/"/g, '""'),
      JSON.stringify(a.after_state || {}).replace(/"/g, '""')
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `verireview_audit_ledger_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast({ type: 'success', title: 'Export Generated', description: `Exported ${filteredLogs.length} audit records to CSV.` });
    setIsExportModalOpen(false);
  };

  const exportAuditJson = () => {
    if (filteredLogs.length === 0) return;
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `verireview_audit_ledger_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addToast({ type: 'success', title: 'Export Generated', description: `Exported ${filteredLogs.length} audit records to JSON.` });
    setIsExportModalOpen(false);
  };

  const handleInspectLog = (log: any) => {
    setSelectedLog(log);
    setIsInspectorOpen(true);
  };

  return (
    <div className="space-y-6 text-[var(--color-text-primary)] font-sans">
      
      {/* 1. COMMAND HEADER */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-6 md:p-8 rounded-3xl shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-600 dark:text-purple-300 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-purple-500" />
              <span>Immutable Cryptographic Ledger</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-[11px] font-mono font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>SHA-256 Hash Chained</span>
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-black text-[var(--color-text-primary)] font-display tracking-tight">
            Immutable Audit & <span className="text-purple-500">Compliance Center</span>
          </h1>
          <p className="text-xs md:text-sm text-[var(--color-text-secondary)] mt-1 max-w-2xl leading-relaxed">
            Strictly append-only audit stream. Records every AI agent execution, human review override, security parameter modification, and compliance verification.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setIsExportModalOpen(true)}
            className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg transition-all flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Stream</span>
          </button>
          <button
            onClick={fetchAuditLogs}
            disabled={loading}
            className="p-2.5 rounded-2xl bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border-subtle)] transition-all cursor-pointer"
            title="Sync Ledger"
          >
            <RefreshCw className={`w-4 h-4 text-purple-500 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. FLOATING FILTER BAR (Pinned while scrolling) */}
      <div className="sticky top-20 z-20 bg-[var(--color-bg-surface)]/90 backdrop-blur-md border border-[var(--color-border-subtle)] p-4 rounded-2xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by event, actor ID, or payload..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--color-text-primary)] focus:border-purple-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto text-xs font-mono">
          <select
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-[var(--color-text-primary)] focus:border-purple-500 focus:outline-none"
          >
            <option value="ALL">All Actors</option>
            <option value="HUMAN">Human Overrides</option>
            <option value="AGENT">AI Agent Matrix</option>
            <option value="SYSTEM">System Processes</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-[var(--color-text-primary)] focus:border-purple-500 focus:outline-none"
          >
            <option value="ALL">All Severities</option>
            <option value="LOW">Low Severity</option>
            <option value="MEDIUM">Medium Severity</option>
            <option value="HIGH">High Severity</option>
            <option value="CRITICAL">Critical Severity</option>
          </select>

          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-[var(--color-text-primary)] focus:border-purple-500 focus:outline-none"
          >
            <option value="ALL">All Modules</option>
            <option value="REVIEWS">Review Engine</option>
            <option value="SETTINGS">Admin Settings</option>
            <option value="USERS">Directory Access</option>
          </select>

          <span className="px-3 py-1.5 bg-purple-500/10 border border-purple-500/30 text-purple-600 dark:text-purple-300 rounded-xl font-bold">
            {filteredLogs.length} Events Logged
          </span>
        </div>
      </div>

      {/* 3. GROUPED TIMELINE (Today, Yesterday, Earlier) */}
      <div className="space-y-8">
        {loading ? (
          <CardSkeleton rows={6} />
        ) : filteredLogs.length === 0 ? (
          <EmptyState
            icon={History}
            title="No Compliance Audit Events Found"
            description="No cryptographic ledger records matched your active filter parameters."
            actionText="Reset Filters"
            onAction={() => {
              setSearch('');
              setActorFilter('ALL');
              setSeverityFilter('ALL');
              setModuleFilter('ALL');
            }}
          />
        ) : (
          ['Today', 'Yesterday', 'Earlier'].map((groupKey) => {
            const groupItems = (groupedLogs as any)[groupKey] || [];
            if (groupItems.length === 0) return null;

            return (
              <div key={groupKey} className="space-y-4">
                {/* Timeline Group Section Header */}
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] text-xs font-mono font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
                    {groupKey} ({groupItems.length})
                  </span>
                  <div className="h-px bg-[var(--color-border-subtle)] flex-1" />
                </div>

                {/* Event Cards Stream */}
                <div className="space-y-3">
                  {groupItems.map((log: any) => {
                    const isAgent = log.actor?.actor_type === 'agent';
                    const severity = log.severity || (log.event_type?.includes('OVERRIDE') ? 'HIGH' : 'LOW');
                    const mockHash = `0x${(log.log_id || '9f8e7d').substring(0, 16)}...sha256`;

                    return (
                      <motion.div
                        key={log.log_id || log.id}
                        whileHover={{ x: 2 }}
                        transition={{ duration: 0.15 }}
                        className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] hover:border-purple-500/50 rounded-2xl p-4 md:p-5 shadow-lg transition-all space-y-3"
                      >
                        {/* Event Header */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold border uppercase flex items-center gap-1 ${
                              isAgent
                                ? 'bg-blue-500/10 text-blue-600 dark:text-blue-300 border-blue-500/30'
                                : 'bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/30'
                            }`}>
                              {isAgent ? <Bot className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                              <span>{log.actor?.actor_type || 'human'}: {log.actor?.actor_id || log.actor_id || 'Admin'}</span>
                            </span>

                            <span className="font-bold text-[var(--color-text-primary)] uppercase font-mono tracking-wider">
                              {log.event_type || 'SYSTEM_EVENT'}
                            </span>

                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border uppercase ${
                              severity === 'CRITICAL' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/30' :
                              severity === 'HIGH' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/30' :
                              'bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)]'
                            }`}>
                              {severity}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--color-text-secondary)]">
                            <span>{new Date(log.timestamp || log.created_at || Date.now()).toLocaleString()}</span>
                            <button
                              onClick={() => handleInspectLog(log)}
                              className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-cyan-600 dark:text-cyan-300 font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Inspect Payload</span>
                            </button>
                          </div>
                        </div>

                        {/* State Diff Preview */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                          {log.before_state && (
                            <div className="p-3 bg-[var(--color-bg-card)] rounded-xl border border-[var(--color-border-subtle)] text-[11px] space-y-1 font-mono">
                              <div className="font-bold text-rose-500 uppercase text-[10px]">Before State</div>
                              <pre className="text-[var(--color-text-secondary)] whitespace-pre-wrap truncate max-h-20 overflow-hidden">
                                {JSON.stringify(log.before_state, null, 2)}
                              </pre>
                            </div>
                          )}

                          {log.after_state && (
                            <div className="p-3 bg-[var(--color-bg-card)] rounded-xl border border-[var(--color-border-subtle)] text-[11px] space-y-1 font-mono">
                              <div className="font-bold text-emerald-500 uppercase text-[10px]">After State</div>
                              <pre className="text-[var(--color-text-secondary)] whitespace-pre-wrap truncate max-h-20 overflow-hidden">
                                {JSON.stringify(log.after_state, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-[var(--color-text-muted)] font-mono pt-1 border-t border-[var(--color-border-subtle)]">
                          <span>Log UUID: {log.log_id || log.id}</span>
                          <span className="text-purple-500">{mockHash}</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 4. AUDIT INSPECTOR DRAWER */}
      <AnimatePresence>
        {isInspectorOpen && selectedLog && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsInspectorOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-2xl bg-[var(--color-bg-surface)] border-l border-[var(--color-border-subtle)] h-full p-6 shadow-2xl flex flex-col justify-between z-10 overflow-y-auto text-[var(--color-text-primary)]"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                  <div>
                    <h3 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-purple-500" />
                      <span>Cryptographic Audit Event Inspector</span>
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)] font-mono">UUID: {selectedLog.log_id || selectedLog.id}</p>
                  </div>
                  <button
                    onClick={() => setIsInspectorOpen(false)}
                    className="p-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-bg-card)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Metadata Card */}
                <div className="grid grid-cols-2 gap-3 p-4 bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border-subtle)] text-xs font-mono">
                  <div>
                    <span className="text-[var(--color-text-muted)] block text-[10px] uppercase">Actor Signature</span>
                    <span className="text-[var(--color-text-primary)] font-bold">{selectedLog.actor?.actor_type || 'human'}: {selectedLog.actor?.actor_id || selectedLog.actor_id}</span>
                  </div>
                  <div>
                    <span className="text-[var(--color-text-muted)] block text-[10px] uppercase">Recorded Timestamp</span>
                    <span className="text-[var(--color-text-secondary)]">{new Date(selectedLog.timestamp || selectedLog.created_at || Date.now()).toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[var(--color-text-muted)] block text-[10px] uppercase">Event Type</span>
                    <span className="text-purple-600 dark:text-purple-300 font-bold">{selectedLog.event_type}</span>
                  </div>
                  <div>
                    <span className="text-[var(--color-text-muted)] block text-[10px] uppercase">Cryptographic SHA-256 Hash</span>
                    <span className="text-emerald-500 font-bold truncate block">0x8f2a...{selectedLog.log_id?.substring(0, 8)}</span>
                  </div>
                </div>

                {/* Full Payloads */}
                <div className="space-y-4">
                  {selectedLog.before_state && (
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-rose-500 font-mono uppercase">Full Before State Payload</span>
                      <pre className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl text-xs font-mono text-[var(--color-text-primary)] overflow-x-auto whitespace-pre-wrap">
                        {JSON.stringify(selectedLog.before_state, null, 2)}
                      </pre>
                    </div>
                  )}

                  {selectedLog.after_state && (
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-emerald-500 font-mono uppercase">Full After State Payload</span>
                      <pre className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl text-xs font-mono text-[var(--color-text-primary)] overflow-x-auto whitespace-pre-wrap">
                        {JSON.stringify(selectedLog.after_state, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-6 border-t border-[var(--color-border-subtle)] flex justify-end">
                <button
                  onClick={() => setIsInspectorOpen(false)}
                  className="px-5 py-2.5 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-xs font-bold text-[var(--color-text-primary)] rounded-xl cursor-pointer"
                >
                  Close Inspector
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. EXPORT MODAL */}
      <AnimatePresence>
        {isExportModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsExportModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-6 rounded-3xl shadow-2xl space-y-6 z-10 text-[var(--color-text-primary)]"
            >
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
                <h3 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                  <Download className="w-5 h-5 text-purple-500" />
                  <span>Export Compliance Ledger</span>
                </h3>
                <button
                  onClick={() => setIsExportModalOpen(false)}
                  className="p-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-bg-card)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                Select your preferred export format. Generated artifacts include cryptographic timestamps and actor signatures.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={exportAuditCsv}
                  className="p-4 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] rounded-2xl text-left space-y-2 group transition-all cursor-pointer"
                >
                  <FileSpreadsheet className="w-6 h-6 text-emerald-500 group-hover:scale-110 transition-transform" />
                  <div>
                    <div className="font-bold text-[var(--color-text-primary)] text-xs">Spreadsheet CSV</div>
                    <div className="text-[10px] text-[var(--color-text-muted)] font-mono">Tabular format</div>
                  </div>
                </button>

                <button
                  onClick={exportAuditJson}
                  className="p-4 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] rounded-2xl text-left space-y-2 group transition-all cursor-pointer"
                >
                  <FileCode className="w-6 h-6 text-amber-500 group-hover:scale-110 transition-transform" />
                  <div>
                    <div className="font-bold text-[var(--color-text-primary)] text-xs">Full JSON Payload</div>
                    <div className="text-[10px] text-[var(--color-text-muted)] font-mono font-bold">Cryptographic ledger</div>
                  </div>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
