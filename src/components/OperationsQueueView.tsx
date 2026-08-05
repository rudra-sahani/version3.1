import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle, RefreshCw, CheckCircle2, RotateCw, Activity, Clock, Layers,
  ChevronRight, Filter, ShieldAlert, Cpu, Zap, Radio, Search, Play, Pause,
  AlertCircle, Check, X, ArrowDown, History, BarChart2
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { useToast } from './ui/Toast.tsx';
import { CardSkeleton } from './ui/Skeleton.tsx';
import { EmptyState } from './ui/EmptyState.tsx';

interface OperationsQueueViewProps {
  currentUser: UserProfile;
}

export const OperationsQueueView: React.FC<OperationsQueueViewProps> = ({ currentUser }) => {
  const [operations, setOperations] = useState<any[]>([]);
  const [ingestionIssues, setIngestionIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [retriggeringId, setRetriggeringId] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');
  const [selectedOp, setSelectedOp] = useState<any | null>(null);

  const { addToast } = useToast();

  const fetchQueueData = async () => {
    setLoading(true);
    try {
      const [opsRes, issueRes] = await Promise.all([
        apiClient.get('/api/v1/operations'),
        apiClient.get('/api/v1/operations/ingestion-issues')
      ]);

      if (opsRes.success && Array.isArray(opsRes.data)) {
        setOperations(opsRes.data);
      }
      if (issueRes.success && Array.isArray(issueRes.data)) {
        setIngestionIssues(issueRes.data);
      }
    } catch (err: any) {
      console.error('Error fetching operations queue:', err);
      addToast({ type: 'error', title: 'Queue Load Error', description: err.message || 'Failed to sync queue pipeline.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueueData();
    const timer = setInterval(fetchQueueData, 15000);
    return () => clearInterval(timer);
  }, []);

  const handleRetrigger = async (opId: string) => {
    setRetriggeringId(opId);
    try {
      const res = await apiClient.post(`/api/v1/operations/${opId}/retrigger`);
      if (res.success) {
        addToast({ type: 'success', title: 'Pipeline Retriggered', description: 'Pipeline step queued for execution re-try.' });
        fetchQueueData();
      } else {
        addToast({ type: 'error', title: 'Retrigger Error', description: res.error?.message || 'Failed to retrigger.' });
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Execution Failure', description: err.message });
    } finally {
      setRetriggeringId(null);
    }
  };

  // Compute stage breakdown
  const queuedCount = operations.filter((o) => o.status === 'QUEUED' || o.status === 'PENDING').length;
  const runningCount = operations.filter((o) => o.status === 'RUNNING' || o.status === 'PROCESSING').length;
  const retryCount = operations.filter((o) => o.status === 'RETRYING' || o.status === 'RETRY').length;
  const completedCount = operations.filter((o) => o.status === 'COMPLETED' || o.status === 'RESOLVED').length;
  const failedCount = operations.filter((o) => o.status === 'FAILED' || o.status === 'ERROR').length;
  const archivedCount = operations.filter((o) => o.status === 'ARCHIVED').length;

  const filteredOperations = operations.filter((op) => {
    const matchesSearch =
      search === '' ||
      (op.employeeName && op.employeeName.toLowerCase().includes(search.toLowerCase())) ||
      (op.review_id && op.review_id.toLowerCase().includes(search.toLowerCase())) ||
      (op.type && op.type.toLowerCase().includes(search.toLowerCase()));

    if (stageFilter === 'ALL') return matchesSearch;
    if (stageFilter === 'QUEUED') return matchesSearch && (op.status === 'QUEUED' || op.status === 'PENDING');
    if (stageFilter === 'RUNNING') return matchesSearch && (op.status === 'RUNNING' || op.status === 'PROCESSING');
    if (stageFilter === 'RETRY') return matchesSearch && (op.status === 'RETRYING' || op.status === 'RETRY');
    if (stageFilter === 'COMPLETED') return matchesSearch && (op.status === 'COMPLETED' || op.status === 'RESOLVED');
    if (stageFilter === 'FAILED') return matchesSearch && (op.status === 'FAILED' || op.status === 'ERROR');
    if (stageFilter === 'ARCHIVED') return matchesSearch && op.status === 'ARCHIVED';
    return matchesSearch;
  });

  return (
    <div className="space-y-6 text-[var(--color-text-primary)] font-sans">
      
      {/* Command Header */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-6 rounded-3xl shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
              <Activity className="w-3 h-3 text-amber-500 animate-pulse" />
              <span>Pipeline Monitor • 15s Pulse</span>
            </span>
            <span className="text-[10px] font-mono text-[var(--color-text-muted)]">Worker Cluster Active</span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-[var(--color-text-primary)] font-display tracking-tight">
            Enterprise Operations & <span className="text-cyan-500">Pipeline Queue</span>
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)] mt-1 max-w-2xl">
            Live execution pipeline status. Monitor agent task queues, background synthesis jobs, ingestion bottlenecks, and automated retry policies.
          </p>
        </div>

        <button
          onClick={fetchQueueData}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] transition-all cursor-pointer flex items-center gap-2 text-xs font-bold"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-cyan-500 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* PIPELINE STAGE VISUALIZER (Queue ↓ Running ↓ Retry ↓ Completed ↓ Failed ↓ Archived) */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
          <h2 className="text-xs font-bold text-[var(--color-text-primary)] uppercase font-mono tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-500" />
            <span>Execution Stage Pipeline Monitor</span>
          </h2>
          <span className="text-[11px] font-mono text-[var(--color-text-muted)]">Total Jobs: {operations.length}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { stage: 'QUEUED', label: 'Queue', count: queuedCount, color: 'text-blue-500', border: 'border-blue-500/30', bg: 'bg-blue-500/10' },
            { stage: 'RUNNING', label: 'Running', count: runningCount, color: 'text-amber-500', border: 'border-amber-500/30', bg: 'bg-amber-500/10' },
            { stage: 'RETRY', label: 'Retry', count: retryCount, color: 'text-indigo-500', border: 'border-indigo-500/30', bg: 'bg-indigo-500/10' },
            { stage: 'COMPLETED', label: 'Completed', count: completedCount, color: 'text-emerald-500', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10' },
            { stage: 'FAILED', label: 'Failed', count: failedCount, color: 'text-rose-500', border: 'border-rose-500/30', bg: 'bg-rose-500/10' },
            { stage: 'ARCHIVED', label: 'Archived', count: archivedCount, color: 'text-[var(--color-text-muted)]', border: 'border-[var(--color-border-subtle)]', bg: 'bg-[var(--color-bg-card)]' }
          ].map((item) => {
            const isSelected = stageFilter === item.stage;
            return (
              <button
                key={item.stage}
                onClick={() => setStageFilter(isSelected ? 'ALL' : item.stage)}
                className={`p-3.5 rounded-2xl border ${item.border} ${item.bg} text-left transition-all cursor-pointer relative group ${
                  isSelected ? 'ring-2 ring-cyan-500 shadow-lg' : 'hover:border-[var(--color-border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase text-[var(--color-text-muted)]">
                  <span>{item.label}</span>
                  <ArrowDown className="w-3 h-3 text-[var(--color-text-muted)] group-hover:text-cyan-500 transition-colors" />
                </div>
                <div className={`text-2xl font-black font-mono mt-1 ${item.color}`}>{item.count}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search queue by employee name or job ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-[var(--color-text-muted)] bg-[var(--color-bg-card)] px-3 py-1.5 rounded-xl font-bold border border-[var(--color-border-subtle)]">
            Showing {filteredOperations.length} Jobs
          </span>
          {stageFilter !== 'ALL' && (
            <button
              onClick={() => setStageFilter('ALL')}
              className="text-xs text-cyan-600 dark:text-cyan-300 hover:underline font-mono"
            >
              Clear Filter
            </button>
          )}
        </div>
      </div>

      {/* Operations Queue Table */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl shadow-xl overflow-hidden">
        {loading ? (
          <div className="p-6">
            <CardSkeleton rows={4} />
          </div>
        ) : filteredOperations.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={CheckCircle2}
              title="No Queue Bottlenecks Detected"
              description="All background tasks and pipeline executions are running cleanly without pending errors."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[var(--color-bg-card)] border-b border-[var(--color-border-subtle)] text-[var(--color-text-muted)] font-mono text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Subject Employee / Job ID</th>
                  <th className="py-3 px-4">Pipeline Stage</th>
                  <th className="py-3 px-4">Retry Attempts</th>
                  <th className="py-3 px-4">Error / Status Context</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {filteredOperations.map((op) => {
                  const isRetryingThis = retriggeringId === op.id;
                  return (
                    <tr key={op.id} className="hover:bg-[var(--color-bg-card)]/60 transition-colors group">
                      <td className="py-3.5 px-4 font-bold text-[var(--color-text-primary)]">
                        <div>{op.employeeName || op.review_id || 'System Process'}</div>
                        <div className="text-[10px] font-mono text-[var(--color-text-muted)]">ID: {op.id}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border inline-flex items-center gap-1 ${
                          op.status === 'RESOLVED' || op.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/30' :
                          op.status === 'RETRYING' || op.status === 'RETRY' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/30' :
                          op.status === 'RUNNING' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-300 border-blue-500/30' :
                          'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/30'
                        }`}>
                          <Radio className="w-3 h-3 animate-pulse" />
                          <span>{op.status}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[var(--color-text-secondary)]">
                        {op.retry_count || op.retryCount || 0} / 3
                      </td>

                      <td className="py-3.5 px-4 text-[var(--color-text-secondary)] max-w-xs truncate text-[11px]">
                        {op.failureReason || op.error_message || op.details?.message || 'Executing agent pipeline step'}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleRetrigger(op.id)}
                          disabled={isRetryingThis}
                          className="px-3 py-1.5 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-xs font-bold text-cyan-600 dark:text-cyan-300 rounded-xl transition-all cursor-pointer inline-flex items-center gap-1"
                        >
                          <RotateCw className={`w-3 h-3 ${isRetryingThis ? 'animate-spin' : ''}`} />
                          <span>Retrigger Step</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ingestion Bottlenecks Card */}
      {ingestionIssues.length > 0 && (
        <div className="bg-[var(--color-bg-surface)] border border-rose-500/30 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-rose-500/30 pb-3">
            <h3 className="text-sm font-bold text-rose-600 dark:text-rose-300 font-display flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-500" />
              <span>Data Ingestion & Formatting Alerts ({ingestionIssues.length})</span>
            </h3>
            <span className="text-[10px] font-mono text-rose-600 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/30 font-bold">
              ATTENTION REQUIRED
            </span>
          </div>

          <div className="space-y-2">
            {ingestionIssues.map((issue, idx) => (
              <div key={idx} className="p-3 bg-[var(--color-bg-card)] border border-rose-500/30 rounded-xl flex items-center justify-between text-xs">
                <div className="space-y-0.5">
                  <div className="font-bold text-[var(--color-text-primary)]">{issue.source || 'Workforce Sync'}</div>
                  <div className="text-[11px] text-rose-600 dark:text-rose-300">{issue.description || 'Data format mismatch encountered during record parsing.'}</div>
                </div>
                <span className="font-mono text-[10px] text-[var(--color-text-muted)]">{issue.timestamp ? new Date(issue.timestamp).toLocaleTimeString() : 'Recent'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
