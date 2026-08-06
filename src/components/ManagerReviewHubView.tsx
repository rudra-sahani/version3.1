import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Users, CheckCircle2, Clock, AlertTriangle, Shield, Sparkles, ChevronRight, RefreshCw, Eye, Search, Filter
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { EmptyState } from './ui/EmptyState.tsx';
import { TableSkeleton, CardSkeleton } from './ui/Skeleton.tsx';

interface ManagerReviewHubViewProps {
  currentUser: UserProfile;
  authToken: string;
  onOpenWorkspace?: (reviewId: string) => void;
}

export const ManagerReviewHubView: React.FC<ManagerReviewHubViewProps> = ({
  currentUser,
  authToken,
  onOpenWorkspace
}) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');

  useEffect(() => {
    fetchManagerHubData();
  }, []);

  const fetchManagerHubData = async () => {
    setLoading(true);
    try {
      const resData = await apiClient.get('/api/v1/review-cycles/dashboard/manager');
      if (resData.success) {
        setData(resData.data);
      }
    } catch (err) {
      console.error('Failed to fetch manager review hub data:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredDirectReports = (data?.directReports || []).filter((dr: any) => {
    const matchesSearch = !searchQuery || 
      dr.employee?.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dr.employee?.jobTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dr.review?.review_period?.toLowerCase().includes(searchQuery.toLowerCase());

    const status = dr.review?.status;
    const matchesStatus = 
      statusFilter === 'ALL' ? true :
      statusFilter === 'PENDING' ? (status !== 'FINALIZED' && status !== 'COMPLETED') :
      statusFilter === 'COMPLETED' ? (status === 'FINALIZED' || status === 'COMPLETED') : true;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <motion.div 
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="bg-[var(--color-bg-card)] backdrop-blur-md border border-[var(--color-border-subtle)] p-5 sm:p-6 rounded-2xl shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[var(--color-border-hover)] transition-all relative overflow-hidden"
      >
        <div className="absolute right-0 top-0 w-80 h-80 bg-[var(--color-interactive-primary)]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[var(--color-interactive-primary)]/10 border border-[var(--color-border-accent)] text-[var(--color-interactive-primary)]">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-mono font-bold uppercase text-[var(--color-interactive-primary)] tracking-wider">
              Manager Review Hub
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black font-display text-[var(--color-text-primary)] tracking-tight">
            Manager Review & Evaluation Center
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)] max-w-2xl leading-relaxed">
            Track direct reports' review progress, review AI-synthesized draft performance evaluations, mitigate bias alerts, and finalize human review.
          </p>
        </div>

        <button
          onClick={fetchManagerHubData}
          className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-strong)] transition-all cursor-pointer focus-ring shrink-0 self-start md:self-auto"
          title="Refresh Data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[var(--color-interactive-primary)]' : ''}`} />
        </button>
      </motion.div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <CardSkeleton rows={1} />
            <CardSkeleton rows={1} />
            <CardSkeleton rows={1} />
            <CardSkeleton rows={1} />
          </div>
          <TableSkeleton rows={4} columns={5} />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Manager Summary Stats */}
          {data && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <motion.div whileHover={{ y: -2 }} className="bg-[var(--color-bg-surface)] backdrop-blur-md border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-1 shadow-lg">
                <div className="text-[10px] font-mono text-[var(--color-text-muted)] uppercase font-bold">Direct Reports</div>
                <div className="text-2xl font-black font-mono text-[var(--color-text-primary)]">{data.totalDirectReports}</div>
                <div className="text-[10px] text-[var(--color-text-muted)] font-mono">Assigned team members</div>
              </motion.div>

              <motion.div whileHover={{ y: -2 }} className="bg-[var(--color-bg-surface)] backdrop-blur-md border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-1 shadow-lg">
                <div className="text-[10px] font-mono text-amber-500 uppercase font-bold">Pending Reviews</div>
                <div className="text-2xl font-black font-mono text-amber-600 dark:text-amber-300">{data.pendingReviewsCount}</div>
                <div className="text-[10px] text-[var(--color-text-muted)] font-mono">In collection/review stage</div>
              </motion.div>

              <motion.div whileHover={{ y: -2 }} className="bg-[var(--color-bg-surface)] backdrop-blur-md border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-1 shadow-lg">
                <div className="text-[10px] font-mono text-indigo-500 uppercase font-bold">AI Drafts Awaiting Approval</div>
                <div className="text-2xl font-black font-mono text-indigo-600 dark:text-indigo-300">{data.awaitingApprovalCount}</div>
                <div className="text-[10px] text-[var(--color-text-muted)] font-mono">Synthesized by 5-agent pipeline</div>
              </motion.div>

              <motion.div whileHover={{ y: -2 }} className="bg-[var(--color-bg-surface)] backdrop-blur-md border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-1 shadow-lg">
                <div className="text-[10px] font-mono text-emerald-500 uppercase font-bold">Completed Reviews</div>
                <div className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-300">{data.completedReviewsCount}</div>
                <div className="text-[10px] text-[var(--color-text-muted)] font-mono">Finalized & published</div>
              </motion.div>
            </div>
          )}

          {/* Sticky Toolbar */}
          <div className="sticky top-2 z-20 bg-[var(--color-bg-surface)] backdrop-blur-md border border-[var(--color-border-subtle)] p-3 rounded-2xl shadow-xl flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by employee, job title, period..."
                className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-interactive-primary)]"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <span className="text-[11px] font-mono text-[var(--color-text-muted)]">Filter:</span>
              <div className="flex items-center gap-1 bg-[var(--color-bg-card)] p-1 rounded-xl border border-[var(--color-border-strong)] text-xs">
                {(['ALL', 'PENDING', 'COMPLETED'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setStatusFilter(f)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-mono font-bold transition-all ${
                      statusFilter === f 
                        ? 'bg-[var(--color-interactive-primary)] text-slate-950 shadow' 
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Direct Reports Table */}
          <div className="bg-[var(--color-bg-surface)] backdrop-blur-md border border-[var(--color-border-subtle)] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
              <h2 className="text-base font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                <span>Direct Reports Performance Reviews</span>
              </h2>

              <span className="text-xs font-mono font-bold text-[var(--color-text-secondary)]">
                {filteredDirectReports.length} Records
              </span>
            </div>

            {filteredDirectReports.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No Direct Reports Found"
                description="No direct reports match your search criteria."
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[var(--color-border-subtle)]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[var(--color-bg-card)] border-b border-[var(--color-border-subtle)] text-[var(--color-text-muted)] font-mono uppercase text-[10px] tracking-wider sticky top-0">
                      <th className="py-3 px-4 font-bold">Employee</th>
                      <th className="py-3 px-4 font-bold">Job Title</th>
                      <th className="py-3 px-4 font-bold">Period</th>
                      <th className="py-3 px-4 font-bold">Review Status</th>
                      <th className="py-3 px-4 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
                    {filteredDirectReports.map((dr: any) => {
                      const rev = dr.review;
                      return (
                        <tr key={dr.employee.id} className="hover:bg-[var(--color-bg-elevated)] transition-colors group">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-interactive-primary)] transition-colors">
                              {dr.employee.fullName}
                            </div>
                            <div className="text-[11px] text-[var(--color-text-muted)] font-mono">{dr.employee.email}</div>
                          </td>
                          <td className="py-3.5 px-4 text-[var(--color-text-secondary)] font-medium">{dr.employee.jobTitle || 'Team Member'}</td>
                          <td className="py-3.5 px-4 font-mono text-[var(--color-text-secondary)]">{rev ? rev.review_period : 'N/A'}</td>
                          <td className="py-3.5 px-4 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase ${
                                rev?.status === 'FINALIZED'
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                                  : rev?.status === 'HUMAN_REVIEW'
                                  ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30'
                                  : rev?.status === 'PIPELINE_RUNNING'
                                  ? 'bg-[var(--color-interactive-primary)]/20 text-[var(--color-interactive-primary)] border border-[var(--color-border-accent)]'
                                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30'
                              }`}>
                                {rev?.status || 'NOT_ASSIGNED'}
                              </span>

                              {(rev?.status === 'HUMAN_REVIEW' || rev?.status === 'FINALIZED') && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-indigo-500 dark:text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20" title="Cross-Model Consensus Verified by Groq">
                                  <Shield className="w-3 h-3 text-indigo-500" />
                                  <span>Gemini + Groq</span>
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {rev && onOpenWorkspace && (
                              <button
                                onClick={() => onOpenWorkspace(rev.id)}
                                className="px-3.5 py-1.5 rounded-xl bg-[var(--color-bg-card)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)] text-xs font-bold border border-[var(--color-border-strong)] inline-flex items-center gap-1 transition-all cursor-pointer focus-ring"
                              >
                                <span>Review Workspace</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

