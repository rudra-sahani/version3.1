import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, CheckCircle2, Clock, Sparkles, ChevronRight, Send, AlertCircle, RefreshCw,
  Search, Filter, Lock, HelpCircle, Layers, ArrowRight, ShieldCheck, X
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { EmptyState } from './ui/EmptyState.tsx';
import { Skeleton, CardSkeleton } from './ui/Skeleton.tsx';
import { Button } from './ui/Button.tsx';
import { Badge } from './ui/Badge.tsx';

interface EmployeeReviewHubViewProps {
  currentUser: UserProfile;
  authToken: string;
  onOpenWorkspace?: (reviewId: string) => void;
}

export const EmployeeReviewHubView: React.FC<EmployeeReviewHubViewProps> = ({
  currentUser,
  authToken,
  onOpenWorkspace
}) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeFeedbackReviewId, setActiveFeedbackReviewId] = useState<string | null>(null);
  
  // Filtering & search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');

  // Feedback submission modal form state
  const [sourceType, setSourceType] = useState<string>('SELF_ASSESSMENT');
  const [title, setTitle] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchEmployeeHubData();
  }, []);

  const fetchEmployeeHubData = async () => {
    setLoading(true);
    try {
      const resData = await apiClient.get('/api/v1/review-cycles/dashboard/employee');
      if (resData.success) {
        setData(resData.data);
      }
    } catch (err) {
      console.error('Failed to fetch employee review hub data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFeedbackReviewId || !content.trim()) return;

    setIsSubmitting(true);
    setSubmitMessage(null);

    try {
      const resData = await apiClient.post('/api/v1/feedback', {
        reviewId: activeFeedbackReviewId,
        sourceType,
        title: title || `${sourceType} Submission`,
        content
      });

      if (resData.success) {
        setSubmitMessage('Feedback submitted successfully! Indexed into AI evidence engine.');
        setTitle('');
        setContent('');
        setTimeout(() => {
          setActiveFeedbackReviewId(null);
          setSubmitMessage(null);
          fetchEmployeeHubData();
        }, 1200);
      } else {
        throw new Error(resData.error?.message || 'Failed to submit feedback');
      }
    } catch (err: any) {
      setSubmitMessage(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered Reviews
  const filteredCurrentReviews = (data?.currentReviews || []).filter((r: any) => {
    const matchesSearch = !searchQuery || r.cycleName?.toLowerCase().includes(searchQuery.toLowerCase()) || r.review_period?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || (statusFilter === 'PENDING' && r.status !== 'FINALIZED');
    return matchesSearch && matchesStatus;
  });

  const filteredCompletedReviews = (data?.completedReviews || []).filter((r: any) => {
    return !searchQuery || r.cycleName?.toLowerCase().includes(searchQuery.toLowerCase()) || r.review_period?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Executive Command Header */}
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
              Employee Operational Workspace
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black font-display text-[var(--color-text-primary)] tracking-tight">
            Employee Performance Review Hub
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)] max-w-2xl leading-relaxed">
            Submit self-assessments, peer observations, track live review cycles, and access published evaluation reports.
          </p>
        </div>

        <div className="flex items-center gap-2 relative z-10 shrink-0">
          <button
            onClick={fetchEmployeeHubData}
            className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-strong)] transition-all cursor-pointer focus-ring"
            title="Refresh Workspace"
            aria-label="Refresh Workspace Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[var(--color-interactive-primary)]' : ''}`} />
          </button>
        </div>
      </motion.div>

      {/* Floating Sticky Search & Filter Toolbar */}
      <div className="sticky top-2 z-20 bg-[var(--color-bg-surface)] backdrop-blur-md border border-[var(--color-border-subtle)] p-3 rounded-2xl shadow-xl flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search cycle names, review periods..."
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

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Active Reviews & Tasks */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-2">
              <h2 className="text-sm font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                <span>Active Review Tasks</span>
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                {filteredCurrentReviews.length} Active
              </span>
            </div>

            {filteredCurrentReviews.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No Active Reviews"
                description="No active performance reviews currently require your action. You're all caught up!"
              />
            ) : (
              <div className="space-y-3">
                {filteredCurrentReviews.map((r: any) => (
                  <motion.div 
                    key={r.id}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.15 }}
                    className="p-5 bg-[var(--color-bg-surface)] backdrop-blur-md border border-[var(--color-border-subtle)] rounded-2xl space-y-4 shadow-xl hover:border-[var(--color-border-hover)] transition-all group"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[10px] font-mono text-amber-500 font-bold uppercase tracking-wider">
                          Action Required
                        </div>
                        <h3 className="text-base font-bold font-display text-[var(--color-text-primary)] mt-0.5 group-hover:text-[var(--color-interactive-primary)] transition-colors">
                          {r.cycleName}
                        </h3>
                        <p className="text-xs text-[var(--color-text-secondary)] font-mono mt-0.5">Period: {r.review_period}</p>
                      </div>

                      <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/30 text-[10px] font-mono font-bold uppercase shrink-0">
                        {r.status}
                      </span>
                    </div>

                    <div className="bg-[var(--color-bg-card)] p-3 rounded-xl border border-[var(--color-border-subtle)] space-y-1 text-xs">
                      <div className="text-[10px] font-mono text-[var(--color-text-muted)] uppercase font-bold">Milestone Deadlines</div>
                      <div className="flex justify-between text-[var(--color-text-secondary)] pt-0.5">
                        <span>Self Assessment:</span>
                        <span className="font-mono text-amber-500 font-bold">{r.deadlines?.selfReview || 'Pending'}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
                      <button
                        onClick={() => {
                          setActiveFeedbackReviewId(r.id);
                          setSourceType('SELF_ASSESSMENT');
                        }}
                        className="px-4 py-2 rounded-xl bg-[var(--color-interactive-primary)] text-slate-950 font-bold text-xs hover:bg-[var(--color-interactive-hover)] shadow-md transition-all flex items-center gap-1.5 cursor-pointer focus-ring"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit Self Assessment</span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveFeedbackReviewId(r.id);
                          setSourceType('PEER_FEEDBACK');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[var(--color-bg-card)] text-[var(--color-text-primary)] border border-[var(--color-border-strong)] hover:bg-[var(--color-bg-elevated)] text-xs font-semibold transition-all cursor-pointer"
                      >
                        Submit Peer Feedback
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Completed Reviews & Reports */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-2">
              <h2 className="text-sm font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Completed Performance Reports</span>
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold">
                {filteredCompletedReviews.length} Published
              </span>
            </div>

            {filteredCompletedReviews.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="No Completed Reports"
                description="No finalized performance reports available yet. Finalized review summaries will appear here once cycles complete."
              />
            ) : (
              <div className="space-y-3">
                {filteredCompletedReviews.map((r: any) => (
                  <motion.div 
                    key={r.id}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.15 }}
                    className="p-5 bg-[var(--color-bg-surface)] backdrop-blur-md border border-[var(--color-border-subtle)] rounded-2xl flex items-center justify-between gap-3 shadow-xl hover:border-emerald-500/50 transition-all"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <h3 className="text-sm font-bold font-display text-[var(--color-text-primary)]">{r.cycleName}</h3>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-300 bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20">
                          <ShieldCheck className="w-3 h-3 text-indigo-500" />
                          <span>Consensus: Gemini + Groq</span>
                        </span>
                      </div>
                      <p className="text-xs text-[var(--color-text-secondary)] font-mono">Finalized: {new Date(r.updated_at).toLocaleDateString()}</p>
                    </div>

                    {onOpenWorkspace && (
                      <button
                        onClick={() => onOpenWorkspace(r.id)}
                        className="px-4 py-2 rounded-xl bg-[var(--color-bg-card)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)] text-xs font-bold border border-[var(--color-border-strong)] flex items-center gap-1 shrink-0 transition-all cursor-pointer focus-ring"
                      >
                        <span>View Report</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Feedback Form Modal */}
      <AnimatePresence>
        {activeFeedbackReviewId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--color-bg-overlay)] backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="bg-[var(--color-bg-surface)] border border-[var(--color-border-strong)] rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl relative"
            >
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
                <h3 className="text-sm font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                  <span>Submit Performance Feedback ({sourceType.replace('_', ' ')})</span>
                </h3>
                <button
                  onClick={() => setActiveFeedbackReviewId(null)}
                  className="p-1 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {submitMessage && (
                <div className="p-3 bg-indigo-500/15 border border-indigo-500/30 rounded-xl text-indigo-600 dark:text-indigo-300 text-xs flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span>{submitMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmitFeedback} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono font-bold text-[var(--color-text-secondary)] mb-1">Feedback Channel</label>
                  <select
                    value={sourceType}
                    onChange={(e) => setSourceType(e.target.value)}
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-interactive-primary)]"
                  >
                    <option value="SELF_ASSESSMENT">Self Assessment</option>
                    <option value="PEER_FEEDBACK">Peer Feedback</option>
                    <option value="GOALS">Goals & Accomplishments</option>
                    <option value="MEETING_NOTES">Meeting Notes / Project Logs</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-[var(--color-text-secondary)] mb-1">Title / Headline</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Q3 Key Technical Accomplishments & Cross-functional Leadership"
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-interactive-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-[var(--color-text-secondary)] mb-1">Detailed Observations *</label>
                  <textarea
                    rows={5}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Provide concrete details, metrics, deliverables, and examples..."
                    required
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-interactive-primary)] leading-relaxed"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--color-border-subtle)]">
                  <span className="text-[10px] text-[var(--color-text-muted)] font-mono">Normalized into evidence graph</span>
                  
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveFeedbackReviewId(null)}
                      className="px-4 py-2 rounded-xl bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-elevated)] text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting || !content.trim()}
                      className="px-5 py-2 rounded-xl bg-[var(--color-interactive-primary)] text-slate-950 font-bold text-xs hover:bg-[var(--color-interactive-hover)] disabled:opacity-50 shadow-md cursor-pointer"
                    >
                      {isSubmitting ? 'Submitting...' : 'Submit to AI Engine'}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

