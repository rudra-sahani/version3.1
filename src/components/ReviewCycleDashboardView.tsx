import React, { useState, useEffect } from 'react';
import { 
  Plus, Play, Pause, Archive, XCircle, Copy, Sparkles, RefreshCw, 
  Users, CheckCircle2, Clock, AlertTriangle, ChevronRight, Building2, Shield, Eye
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { ReviewCycleWizardModal } from './ReviewCycleWizardModal.tsx';
import { apiClient } from '../lib/api.ts';
import { EmptyState } from './ui/EmptyState.tsx';
import { Skeleton, CardSkeleton } from './ui/Skeleton.tsx';
import { Badge } from './ui/Badge.tsx';
import { Button } from './ui/Button.tsx';

interface ReviewCycleDashboardViewProps {
  currentUser: UserProfile;
  authToken: string;
  onSelectReview?: (reviewId: string) => void;
}

export const ReviewCycleDashboardView: React.FC<ReviewCycleDashboardViewProps> = ({
  currentUser,
  authToken,
  onSelectReview
}) => {
  const [cycles, setCycles] = useState<any[]>([]);
  const [dashboardStats, setDashboardStats] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isWizardOpen, setIsWizardOpen] = useState<boolean>(false);
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);
  const [cycleDetails, setCycleDetails] = useState<any>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [cData, dData] = await Promise.all([
        apiClient.get('/api/v1/review-cycles'),
        apiClient.get('/api/v1/review-cycles/dashboard/hr')
      ]);

      if (cData.success) setCycles(cData.data || []);
      if (dData.success) setDashboardStats(dData.data || null);
    } catch (err) {
      console.error('Failed to fetch review cycles dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCycleAction = async (cycleId: string, action: 'launch' | 'pause' | 'resume' | 'close' | 'archive' | 'clone' | 'trigger-ai') => {
    try {
      const data = await apiClient.post(`/api/v1/review-cycles/${cycleId}/${action}`);
      if (data.success) {
        setActionMessage(`Cycle action '${action}' completed successfully.`);
        fetchDashboardData();
        if (selectedCycleId === cycleId) {
          fetchCycleDetails(cycleId);
        }
      }
    } catch (err) {
      console.error(`Error performing cycle action ${action}:`, err);
    }
  };

  const fetchCycleDetails = async (cycleId: string) => {
    setSelectedCycleId(cycleId);
    try {
      const data = await apiClient.get(`/api/v1/review-cycles/${cycleId}`);
      if (data.success) {
        setCycleDetails(data.data);
      }
    } catch (err) {
      console.error('Error fetching cycle details:', err);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#51E2F5]" />
            <h1 className="text-2xl font-bold font-display text-[var(--color-text-primary)]">
              Enterprise Review Cycle Builder & Management
            </h1>
          </div>
          <p className="text-xs text-[var(--color-text-secondary)] mt-1 max-w-2xl">
            Orchestrate performance review cycles, auto-assign reviewers, schedule AI pipeline synthesis, and monitor real-time completion across departments.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={fetchDashboardData}
            className="p-2.5 rounded-xl bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)] transition-all border border-[var(--color-border-subtle)] cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {(currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN') && (
            <button
              onClick={() => setIsWizardOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-[#51E2F5] text-slate-950 hover:bg-[#8CF8FF] font-bold text-xs shadow-lg transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Review Cycle
            </button>
          )}
        </div>
      </div>

      {actionMessage && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-600 dark:text-emerald-200 text-xs flex items-center justify-between">
          <span>{actionMessage}</span>
          <button onClick={() => setActionMessage(null)} className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* Metrics Row */}
      {dashboardStats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-4 rounded-xl space-y-1">
            <div className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase">Total Employees</div>
            <div className="text-2xl font-bold font-display text-[var(--color-text-primary)]">{dashboardStats.totalEmployees}</div>
            <div className="text-[10px] text-[var(--color-text-muted)]">Active Workforce</div>
          </div>

          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-4 rounded-xl space-y-1">
            <div className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase">Active Cycles</div>
            <div className="text-2xl font-bold font-display text-[#51E2F5]">{dashboardStats.activeCyclesCount}</div>
            <div className="text-[10px] text-[var(--color-text-muted)]">In Progress</div>
          </div>

          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-4 rounded-xl space-y-1">
            <div className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase">Pending Reviews</div>
            <div className="text-2xl font-bold font-display text-amber-500 dark:text-amber-400">{dashboardStats.pendingReviewsCount}</div>
            <div className="text-[10px] text-[var(--color-text-muted)]">Self/Peer/Mgr</div>
          </div>

          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-4 rounded-xl space-y-1">
            <div className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase">Human Review Queue</div>
            <div className="text-2xl font-bold font-display text-indigo-500 dark:text-indigo-400">{dashboardStats.humanReviewQueueCount}</div>
            <div className="text-[10px] text-[var(--color-text-muted)]">AI Draft Ready</div>
          </div>

          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-4 rounded-xl space-y-1">
            <div className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase">Completed Reports</div>
            <div className="text-2xl font-bold font-display text-emerald-500 dark:text-emerald-400">{dashboardStats.completedReportsCount}</div>
            <div className="text-[10px] text-[var(--color-text-muted)]">Finalized</div>
          </div>

          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-4 rounded-xl space-y-1">
            <div className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase">Overall Progress</div>
            <div className="text-2xl font-bold font-display text-[#51E2F5]">{dashboardStats.completionPercentage}%</div>
            <div className="w-full bg-[var(--color-bg-elevated)] h-1.5 rounded-full overflow-hidden mt-1">
              <div className="bg-[#51E2F5] h-full" style={{ width: `${dashboardStats.completionPercentage}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Main Grid: Cycle List vs Cycle Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cycle Master List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#51E2F5]" />
              Review Cycles Master List
            </h2>
            <span className="text-xs font-mono text-[var(--color-text-muted)]">{cycles.length} Total Cycles</span>
          </div>

          {loading ? (
            <div className="space-y-3">
              <CardSkeleton rows={3} />
              <CardSkeleton rows={3} />
            </div>
          ) : cycles.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No Review Cycles Configured Yet"
              description="Launch your first enterprise review cycle using the wizard to auto-assign direct reports and trigger AI synthesis."
              primaryAction={{
                label: 'Create Review Cycle',
                onClick: () => setIsWizardOpen(true),
                icon: Plus
              }}
            />
          ) : (
            <div className="space-y-3">
              {cycles.map((c) => {
                const isSelected = selectedCycleId === c.id;
                return (
                  <div
                    key={c.id}
                    className={`p-5 rounded-2xl border transition-all ${
                      isSelected
                        ? 'bg-[var(--color-bg-card)] border-[#51E2F5] shadow-lg'
                        : 'bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                            c.status === 'ACTIVE'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                              : c.status === 'DRAFT'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                              : c.status === 'PAUSED'
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                              : 'bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)]'
                          }`}>
                            {c.status}
                          </span>
                          <span className="text-xs font-mono text-[var(--color-text-muted)] uppercase">{c.review_type}</span>
                        </div>

                        <h3 className="text-base font-bold font-display text-[var(--color-text-primary)] mt-1">
                          {c.name}
                        </h3>
                        <p className="text-xs text-[var(--color-text-secondary)] line-clamp-1 mt-0.5">
                          {c.description || 'No description specified.'}
                        </p>
                      </div>

                      <button
                        onClick={() => fetchCycleDetails(c.id)}
                        className="px-3 py-1.5 rounded-xl bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] text-xs font-semibold border border-[var(--color-border-subtle)] flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        Inspect
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Quick Stats Bar */}
                    <div className="grid grid-cols-4 gap-2 mt-4 pt-3 border-t border-[var(--color-border-subtle)] text-center text-xs">
                      <div>
                        <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono">Assigned</div>
                        <div className="font-bold text-[var(--color-text-primary)]">{c.stats?.totalEmployees || 0}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono">Self Done</div>
                        <div className="font-bold text-emerald-600 dark:text-emerald-400">{c.stats?.completedSelf || 0}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono">Human Rev</div>
                        <div className="font-bold text-indigo-600 dark:text-indigo-400">{c.stats?.awaitingHuman || 0}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono">Finalized</div>
                        <div className="font-bold text-[#51E2F5]">{c.stats?.completedFinalized || 0}</div>
                      </div>
                    </div>

                    {/* Cycle Lifecycle Action Bar */}
                    {(currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN') && (
                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[var(--color-border-subtle)]">
                        {c.status === 'DRAFT' && (
                          <button
                            onClick={() => handleCycleAction(c.id, 'launch')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1 border border-emerald-500/30 cursor-pointer"
                          >
                            <Play className="w-3 h-3" /> Launch
                          </button>
                        )}

                        {c.status === 'ACTIVE' && (
                          <button
                            onClick={() => handleCycleAction(c.id, 'pause')}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 text-xs font-bold flex items-center gap-1 border border-rose-500/30 cursor-pointer"
                          >
                            <Pause className="w-3 h-3" /> Pause
                          </button>
                        )}

                        {c.status === 'PAUSED' && (
                          <button
                            onClick={() => handleCycleAction(c.id, 'resume')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1 border border-emerald-500/30 cursor-pointer"
                          >
                            <Play className="w-3 h-3" /> Resume
                          </button>
                        )}

                        <button
                          onClick={() => handleCycleAction(c.id, 'trigger-ai')}
                          className="px-3 py-1.5 rounded-lg bg-[#51E2F5]/10 text-[#51E2F5] hover:bg-[#51E2F5]/20 text-xs font-bold flex items-center gap-1 border border-[#51E2F5]/30 cursor-pointer"
                          title="Trigger AI Pipeline Synthesis Batch"
                        >
                          <Sparkles className="w-3 h-3" /> Run AI Batch
                        </button>

                        <button
                          onClick={() => handleCycleAction(c.id, 'clone')}
                          className="px-3 py-1.5 rounded-lg bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] text-xs font-bold flex items-center gap-1 border border-[var(--color-border-subtle)] cursor-pointer"
                        >
                          <Copy className="w-3 h-3" /> Clone
                        </button>

                        {c.status !== 'CLOSED' && (
                          <button
                            onClick={() => handleCycleAction(c.id, 'close')}
                            className="px-3 py-1.5 rounded-lg bg-[var(--color-bg-card)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] text-xs font-semibold flex items-center gap-1 ml-auto cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" /> Close
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Cycle Inspector Drawer */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
            <Eye className="w-5 h-5 text-[#51E2F5]" />
            Cycle Inspector
          </h2>

          {!selectedCycleId || !cycleDetails ? (
            <div className="p-8 text-center bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl text-[var(--color-text-muted)] text-xs">
              Select a review cycle from the master list to inspect assigned individual employee reviews and pipeline status.
            </div>
          ) : (
            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-4">
              <div>
                <span className="text-[10px] font-mono text-[var(--color-text-muted)] uppercase">Selected Cycle</span>
                <h3 className="text-base font-bold font-display text-[var(--color-text-primary)]">{cycleDetails.cycle.name}</h3>
                <p className="text-xs text-[var(--color-text-secondary)] mt-1">{cycleDetails.cycle.description}</p>
              </div>

              <div className="bg-[var(--color-bg-card)] p-3 rounded-xl border border-[var(--color-border-subtle)] space-y-1 text-xs">
                <div className="text-[var(--color-text-muted)]">Timeline Deadlines:</div>
                <div>Self Review: <span className="font-mono text-[var(--color-text-primary)]">{cycleDetails.cycle.self_review_deadline || 'N/A'}</span></div>
                <div>Approval Deadline: <span className="font-mono text-[var(--color-text-primary)]">{cycleDetails.cycle.final_approval_deadline || 'N/A'}</span></div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-mono font-bold text-[var(--color-text-primary)] flex items-center justify-between">
                  <span>Assigned Employees ({cycleDetails.individualReviews?.length || 0})</span>
                </div>

                <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                  {cycleDetails.individualReviews?.map((r: any) => (
                    <div
                      key={r.id}
                      className="p-3 bg-[var(--color-bg-card)] rounded-xl border border-[var(--color-border-subtle)] flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[var(--color-text-primary)]">{r.employee_name}</div>
                        <div className="text-[11px] text-[var(--color-text-muted)]">{r.department_name || 'General'} • Manager: {r.manager_name || 'N/A'}</div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          r.status === 'FINALIZED'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : r.status === 'HUMAN_REVIEW'
                            ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        }`}>
                          {r.status}
                        </span>

                        {onSelectReview && (
                          <button
                            onClick={() => onSelectReview(r.id)}
                            className="p-1 rounded bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
                            title="Open Workspace"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Review Cycle Wizard Modal */}
      <ReviewCycleWizardModal
        currentUser={currentUser}
        authToken={authToken}
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onCreated={fetchDashboardData}
      />
    </div>
  );
};
