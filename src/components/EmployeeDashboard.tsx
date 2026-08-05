import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, CheckCircle2, Clock, AlertCircle, Eye, ShieldAlert, Sparkles, MessageSquare, 
  Users, Send, TrendingUp, Activity, RefreshCw, ChevronRight, UserCheck, CheckSquare, 
  Calendar, ArrowRight, Lock, Award, AlertTriangle, X, Building2, UserCog, Layers, 
  Shield, HelpCircle, FileCheck, Check
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { FeedbackSubmissionModal } from './FeedbackSubmissionModal.tsx';
import { apiClient } from '../lib/api.ts';
import { CardSkeleton } from './ui/Skeleton.tsx';

interface EmployeeDashboardProps {
  currentUser: UserProfile;
}

export const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({ currentUser }) => {
  // Real Backend State
  const [reviews, setReviews] = useState<any[]>([]);
  const [activeReport, setActiveReport] = useState<any | null>(null);
  const [feedbackItems, setFeedbackItems] = useState<any[]>([]);
  const [timelineNodes, setTimelineNodes] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<string>('');
  const [showSubmission, setShowSubmission] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Active Sub-Tab Navigation inside Employee Hub
  const [activeTab, setActiveTab] = useState<
    'OVERVIEW' | 'PROGRESS' | 'SELF_REVIEW' | 'FEEDBACK' | 'TIMELINE' | 'INSIGHTS'
  >('OVERVIEW');

  // Self-Review Form State
  const [selfTitle, setSelfTitle] = useState('Quarterly Self-Assessment');
  const [selfContent, setSelfContent] = useState('');
  const [submittingSelf, setSubmittingSelf] = useState(false);

  // Peer-Review Form State
  const [peerTargetId, setPeerTargetId] = useState<string>('');
  const [peerTitle, setPeerTitle] = useState('');
  const [peerContent, setPeerContent] = useState('');
  const [submittingPeer, setSubmittingPeer] = useState(false);

  const fetchEmployeeData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [reviewsRes, usersRes] = await Promise.allSettled([
        apiClient.get('/api/v1/reviews'),
        apiClient.get('/api/v1/users')
      ]);

      let userReviews: any[] = [];
      if (reviewsRes.status === 'fulfilled' && reviewsRes.value.success) {
        userReviews = reviewsRes.value.data || [];
        setReviews(userReviews);
      }

      if (usersRes.status === 'fulfilled' && usersRes.value.success) {
        setAllUsers((usersRes.value.data || []).filter((u: any) => u.id !== currentUser.id));
      }

      // If active or latest cycle exists, fetch feedback, timeline, and report
      const latestCycle = userReviews.length > 0 ? userReviews[0] : null;

      if (latestCycle) {
        const [feedbackRes, timelineRes, reportRes] = await Promise.allSettled([
          apiClient.get(`/api/v1/feedback/${latestCycle.id}`),
          apiClient.get(`/api/v1/evidence/timeline/${latestCycle.id}`),
          apiClient.get(`/api/v1/reports/${latestCycle.id}`)
        ]);

        if (feedbackRes.status === 'fulfilled' && feedbackRes.value.success) {
          setFeedbackItems(feedbackRes.value.data || []);
        } else {
          setFeedbackItems([]);
        }

        if (timelineRes.status === 'fulfilled' && timelineRes.value.success) {
          setTimelineNodes(timelineRes.value.data || []);
        } else {
          setTimelineNodes([]);
        }

        if (reportRes.status === 'fulfilled' && reportRes.value.success) {
          setActiveReport(reportRes.value.data);
        } else {
          setActiveReport(null);
        }
      } else {
        setFeedbackItems([]);
        setTimelineNodes([]);
        setActiveReport(null);
      }

      setLastRefreshed(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err: any) {
      console.error('Error fetching employee hub data:', err);
      setError('Failed to fetch employee dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployeeData();
  }, [currentUser.id]);

  // Derived Properties from Real Data
  const activeCycle = useMemo(() => {
    return reviews.find(r => r.status !== 'FINALIZED') || reviews[0] || null;
  }, [reviews]);

  const hasSubmittedSelfAssessment = useMemo(() => {
    return feedbackItems.some(f => 
      f.source_type === 'SELF_ASSESSMENT' || 
      f.submitted_by === currentUser.id && f.source_type !== 'PEER_FEEDBACK'
    );
  }, [feedbackItems, currentUser.id]);

  const mySubmittedPeerFeedback = useMemo(() => {
    return feedbackItems.filter(f => f.submitted_by === currentUser.id && f.source_type === 'PEER_FEEDBACK');
  }, [feedbackItems, currentUser.id]);

  const peerFeedbackReceived = useMemo(() => {
    return feedbackItems.filter(f => f.submitted_by !== currentUser.id && f.source_type === 'PEER_FEEDBACK');
  }, [feedbackItems, currentUser.id]);

  // Calculate Pipeline Stage Progress Percentage
  const stageProgress = useMemo(() => {
    if (!activeCycle) return 0;
    if (activeCycle.status === 'FINALIZED') return 100;
    switch (activeCycle.pipeline_stage || activeCycle.status) {
      case 'COLLECTOR':
      case 'COLLECTING_FEEDBACK':
        return hasSubmittedSelfAssessment ? 40 : 20;
      case 'SYNTHESIZER':
      case 'AI_SYNTHESIZED':
        return 60;
      case 'GOVERNANCE':
        return 80;
      case 'MANAGER_REVIEW':
      case 'IN_REVIEW':
        return 90;
      default:
        return 25;
    }
  }, [activeCycle, hasSubmittedSelfAssessment]);

  // Handle Submitting Self Assessment directly
  const handleSelfAssessmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selfContent.trim()) return;
    setSubmittingSelf(true);
    setActionSuccessMessage(null);
    try {
      const data = await apiClient.post('/api/v1/feedback/self', {
        reviewId: activeCycle?.id,
        sourceType: 'SELF_ASSESSMENT',
        subjectEmployeeId: currentUser.id,
        title: selfTitle || 'Quarterly Self-Assessment',
        content: selfContent
      });

      if (data.success) {
        setActionSuccessMessage('Self-assessment submitted successfully! Normalized into evidence store.');
        setSelfContent('');
        fetchEmployeeData();
        setActiveTab('OVERVIEW');
      } else {
        alert(data.error?.message || 'Failed to submit self assessment');
      }
    } catch (err: any) {
      alert('Error submitting self assessment: ' + err.message);
    } finally {
      setSubmittingSelf(false);
    }
  };

  // Handle Submitting Peer Feedback directly
  const handlePeerFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!peerContent.trim() || !peerTargetId) return;
    setSubmittingPeer(true);
    setActionSuccessMessage(null);
    try {
      const data = await apiClient.post('/api/v1/feedback/peer', {
        sourceType: 'PEER_FEEDBACK',
        subjectEmployeeId: peerTargetId,
        title: peerTitle || 'Peer Feedback Assessment',
        content: peerContent
      });

      if (data.success) {
        setActionSuccessMessage('Peer feedback submitted successfully!');
        setPeerContent('');
        setPeerTitle('');
        setPeerTargetId('');
        fetchEmployeeData();
        setActiveTab('FEEDBACK');
      } else {
        alert(data.error?.message || 'Failed to submit peer feedback');
      }
    } catch (err: any) {
      alert('Error submitting peer feedback: ' + err.message);
    } finally {
      setSubmittingPeer(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-800 animate-pulse" />
          <div className="space-y-2">
            <div className="w-48 h-5 bg-slate-800 rounded animate-pulse" />
            <div className="w-64 h-3 bg-slate-800/60 rounded animate-pulse" />
          </div>
        </div>
        <CardSkeleton rows={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-rose-950/40 border border-rose-800 rounded-3xl text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
        <h2 className="text-lg font-bold text-white">Personal Hub Error</h2>
        <p className="text-xs text-rose-200">{error}</p>
        <button
          onClick={fetchEmployeeData}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 mx-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Loading Dashboard</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-2 sm:p-4">

      {/* 1. EXECUTIVE STATUS BANNER (Personal Review Command Center) */}
      <motion.div 
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="bg-[var(--color-bg-card)] backdrop-blur-md border border-[var(--color-border-subtle)] rounded-2xl p-5 md:p-6 shadow-2xl space-y-5 relative overflow-hidden group hover:border-[var(--color-border-strong)] transition-all"
      >
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-[var(--color-interactive-primary)]/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-300 text-[11px] font-mono font-bold">
                <UserCheck className="w-3.5 h-3.5 text-[var(--color-interactive-primary)]" />
                <span>Personal Review Hub</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-[11px] font-mono font-bold">
                {currentUser.job_title || 'EMPLOYEE'} • {currentUser.employee_code}
              </span>
              {lastRefreshed && (
                <span className="text-[10px] font-mono text-[var(--color-text-muted)]">
                  Refreshed {lastRefreshed}
                </span>
              )}
            </div>

            <h1 className="text-2xl md:text-3xl font-black text-[var(--color-text-primary)] tracking-tight font-display">
              Personal Command Center <span className="text-[var(--color-interactive-primary)]">• {currentUser.full_name}</span>
            </h1>
            <p className="text-xs text-[var(--color-text-secondary)] max-w-2xl leading-relaxed">
              Real-time 360° review tracking, self-assessment submission, peer feedback contribution, and evaluation reports.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 relative z-10">
            <button
              onClick={fetchEmployeeData}
              className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card)] transition-all border border-[var(--color-border-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--color-interactive-primary)]/50 cursor-pointer"
              title="Refresh Dashboard Data"
              aria-label="Refresh Dashboard Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[var(--color-interactive-primary)]' : ''}`} />
            </button>

            <button
              onClick={() => setActiveTab('SELF_REVIEW')}
              className="px-4 py-2.5 rounded-xl bg-[var(--color-interactive-primary)] hover:opacity-90 text-slate-950 font-bold text-xs shadow-lg shadow-[var(--color-interactive-primary)]/20 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--color-interactive-primary)]"
            >
              <CheckSquare className="w-4 h-4" />
              <span>{hasSubmittedSelfAssessment ? 'Edit Self Assessment' : 'Complete Self Assessment'}</span>
            </button>
          </div>
        </div>

        {/* Action Status Summary Strip */}
        <div className="pt-4 border-t border-[var(--color-border-subtle)] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-[var(--color-bg-surface)] rounded-xl border border-[var(--color-border-subtle)] flex items-center gap-3">
            <div className={`p-2 rounded-lg shrink-0 ${hasSubmittedSelfAssessment ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'}`}>
              {hasSubmittedSelfAssessment ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
            </div>
            <div>
              <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono font-bold">Self Assessment</div>
              <div className="font-bold text-[var(--color-text-primary)]">{hasSubmittedSelfAssessment ? 'Submitted' : 'Action Required'}</div>
            </div>
          </div>

          <div className="p-3 bg-[var(--color-bg-surface)] rounded-xl border border-[var(--color-border-subtle)] flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-500 border border-purple-500/20 shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono font-bold">Peer Feedback Given</div>
              <div className="font-bold text-[var(--color-text-primary)]">{mySubmittedPeerFeedback.length} Submitted</div>
            </div>
          </div>

          <div className="p-3 bg-[var(--color-bg-surface)] rounded-xl border border-[var(--color-border-subtle)] flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500 border border-blue-500/20 shrink-0">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono font-bold">Review Cycle Stage</div>
              <div className="font-bold text-blue-600 dark:text-blue-300 truncate max-w-[110px]">
                {activeCycle ? (activeCycle.pipeline_stage || activeCycle.status) : 'No Active Cycle'}
              </div>
            </div>
          </div>

          <div className="p-3 bg-[var(--color-bg-surface)] rounded-xl border border-[var(--color-border-subtle)] flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono font-bold">360° Report Status</div>
              <div className="font-bold text-[var(--color-text-primary)]">
                {activeReport ? 'Published' : (activeCycle ? 'In Progress' : 'None')}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Success Notification Alert */}
      {actionSuccessMessage && (
        <div className="p-4 bg-emerald-950/80 border border-emerald-700 text-emerald-200 text-xs rounded-2xl flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{actionSuccessMessage}</span>
          </div>
          <button onClick={() => setActionSuccessMessage(null)} className="font-bold text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. SUB-NAVIGATION TABS */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'OVERVIEW', label: "Today's Overview", icon: Activity },
          { id: 'PROGRESS', label: 'Review Progress & Stage', icon: Clock, badge: `${stageProgress}%` },
          { id: 'SELF_REVIEW', label: 'Self-Review Workspace', icon: CheckSquare, badge: hasSubmittedSelfAssessment ? 'Done' : 'Action' },
          { id: 'FEEDBACK', label: 'Peer Feedback Center', icon: MessageSquare, badge: mySubmittedPeerFeedback.length },
          { id: 'TIMELINE', label: 'Review Milestones Timeline', icon: Calendar, badge: timelineNodes.length },
          { id: 'INSIGHTS', label: 'Personal History & Insights', icon: Award, badge: reviews.length }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                isActive 
                  ? 'bg-[var(--color-interactive-primary)] text-slate-950 shadow-md' 
                  : 'bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border-subtle)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  isActive ? 'bg-slate-950 text-[var(--color-interactive-primary)]' : 'bg-[var(--color-bg-card)] text-[var(--color-text-secondary)]'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. SUB-TAB VIEW CONTENTS */}

      {/* --- OVERVIEW TAB --- */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          
          {/* Action Tasks Queue */}
          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  <CheckSquare className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display">
                    Today's Pending Actions
                  </h2>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    High-priority review milestones requiring your input
                  </p>
                </div>
              </div>

              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)] font-bold">
                {!hasSubmittedSelfAssessment ? 1 : 0} Outstanding Tasks
              </span>
            </div>

            <div className="space-y-3">
              {/* Task 1: Self Assessment Pending */}
              {!hasSubmittedSelfAssessment ? (
                <div className="p-4 bg-[var(--color-bg-card)] border border-amber-500/40 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-amber-500/20 text-amber-500 shrink-0 mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                        <span>Complete Self-Assessment for {activeCycle?.review_period || 'Current Cycle'}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30">
                          Action Required
                        </span>
                      </h3>
                      <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                        Summarize your accomplishments, key goals, and project outcomes for AI synthesis.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveTab('SELF_REVIEW')}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow shrink-0 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Start Self Assessment</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="p-4 bg-[var(--color-bg-card)] border border-emerald-500/30 rounded-2xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-500 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-[var(--color-text-primary)]">Self-Assessment Submitted</h3>
                      <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                        Your self-assessment has been normalized into evidence store. Collector Agent step is satisfied.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab('SELF_REVIEW')}
                    className="px-3 py-1.5 bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] text-xs font-bold rounded-lg border border-[var(--color-border-strong)] shrink-0"
                  >
                    View / Update
                  </button>
                </div>
              )}

              {/* Task 2: Peer Feedback Prompt */}
              <div className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-purple-500/20 text-purple-500 shrink-0 mt-0.5">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[var(--color-text-primary)]">Provide Peer Feedback for Colleagues</h3>
                    <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                      Submit constructive peer observations for teammates. Peer quotes are automatically anonymized.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab('FEEDBACK')}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl shadow shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Peer Feedback Center</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>
          </div>
          {/* Current Review Cycle Summary Card */}
          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
              <div>
                <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-500 dark:text-blue-400" />
                  <span>Active 360° Review Cycle Status</span>
                </h2>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Real-time pipeline progression from collection to HR signoff
                </p>
              </div>

              {activeCycle && (
                <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/30 text-xs font-mono font-bold">
                  {activeCycle.review_period}
                </span>
              )}
            </div>

            {activeCycle ? (
              <div className="space-y-6">
                
                {/* Visual Pipeline Progress */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--color-text-secondary)] font-bold">Pipeline Completion</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{stageProgress}% Complete</span>
                  </div>
                  <div className="w-full bg-[var(--color-bg-elevated)] h-3 rounded-full overflow-hidden p-0.5 border border-[var(--color-border-subtle)]">
                    <div 
                      className="h-full bg-gradient-to-r from-blue-500 via-[#51E2F5] to-emerald-400 rounded-full transition-all duration-700" 
                      style={{ width: `${stageProgress}%` }}
                    />
                  </div>
                </div>

                {/* Pipeline Stages Grid */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
                  
                  <div className={`p-3 rounded-xl border space-y-1 ${
                    stageProgress >= 20 ? 'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-200' : 'bg-[var(--color-bg-card)] border-[var(--color-border-subtle)] text-[var(--color-text-muted)]'
                  }`}>
                    <div className="text-[10px] font-mono font-bold uppercase">Stage 1</div>
                    <div className="font-bold flex items-center gap-1">
                      {stageProgress >= 40 ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Clock className="w-3.5 h-3.5 text-blue-500" />}
                      <span>Collector</span>
                    </div>
                    <div className="text-[10px] text-[var(--color-text-muted)]">Evidence gathering</div>
                  </div>

                  <div className={`p-3 rounded-xl border space-y-1 ${
                    stageProgress >= 60 ? 'bg-purple-500/10 border-purple-500/30 text-purple-700 dark:text-purple-200' : 'bg-[var(--color-bg-card)] border-[var(--color-border-subtle)] text-[var(--color-text-muted)]'
                  }`}>
                    <div className="text-[10px] font-mono font-bold uppercase">Stage 2</div>
                    <div className="font-bold flex items-center gap-1">
                      {stageProgress >= 60 ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Sparkles className="w-3.5 h-3.5 text-purple-500" />}
                      <span>Synthesizer</span>
                    </div>
                    <div className="text-[10px] text-[var(--color-text-muted)]">AI draft generation</div>
                  </div>

                  <div className={`p-3 rounded-xl border space-y-1 ${
                    stageProgress >= 80 ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-200' : 'bg-[var(--color-bg-card)] border-[var(--color-border-subtle)] text-[var(--color-text-muted)]'
                  }`}>
                    <div className="text-[10px] font-mono font-bold uppercase">Stage 3</div>
                    <div className="font-bold flex items-center gap-1">
                      {stageProgress >= 80 ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Shield className="w-3.5 h-3.5 text-indigo-500" />}
                      <span>Governance</span>
                    </div>
                    <div className="text-[10px] text-[var(--color-text-muted)]">Bias & citations audit</div>
                  </div>

                  <div className={`p-3 rounded-xl border space-y-1 ${
                    stageProgress >= 90 ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-200' : 'bg-[var(--color-bg-card)] border-[var(--color-border-subtle)] text-[var(--color-text-muted)]'
                  }`}>
                    <div className="text-[10px] font-mono font-bold uppercase">Stage 4</div>
                    <div className="font-bold flex items-center gap-1">
                      {stageProgress >= 90 ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <UserCog className="w-3.5 h-3.5 text-amber-500" />}
                      <span>Manager Signoff</span>
                    </div>
                    <div className="text-[10px] text-[var(--color-text-muted)]">{activeCycle.manager_name}</div>
                  </div>

                  <div className={`p-3 rounded-xl border space-y-1 ${
                    stageProgress === 100 ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-200' : 'bg-[var(--color-bg-card)] border-[var(--color-border-subtle)] text-[var(--color-text-muted)]'
                  }`}>
                    <div className="text-[10px] font-mono font-bold uppercase">Stage 5</div>
                    <div className="font-bold flex items-center gap-1">
                      {stageProgress === 100 ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <FileText className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />}
                      <span>Finalized</span>
                    </div>
                    <div className="text-[10px] text-[var(--color-text-muted)]">Published report</div>
                  </div>

                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                  <div className="p-4 bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border-subtle)] space-y-1">
                    <span className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase font-bold">Assigned Manager</span>
                    <div className="text-sm font-bold text-[var(--color-text-primary)]">{activeCycle.manager_name}</div>
                  </div>

                  <div className="p-4 bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border-subtle)] space-y-1">
                    <span className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase font-bold">Feedback Items Logged</span>
                    <div className="text-sm font-bold text-purple-600 dark:text-purple-300 font-mono">{feedbackItems.length} Evidence Nodes</div>
                  </div>

                  <div className="p-4 bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border-subtle)] space-y-1">
                    <span className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase font-bold">Privacy Protection</span>
                    <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1">
                      <Lock className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Anonymized Peer Quotes</span>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div className="p-8 text-center bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-3">
                <Clock className="w-10 h-10 text-[var(--color-text-muted)] mx-auto" />
                <h3 className="text-sm font-bold text-[var(--color-text-primary)]">No Active Performance Review Cycle</h3>
                <p className="text-xs text-[var(--color-text-secondary)] max-w-md mx-auto">
                  You currently have no active performance review cycle initiated by your manager or HR department. When a cycle begins, your stage progress will automatically track here.
                </p>
              </div>
            )}
          </div>

          {/* Published Report Preview (if available) */}
          {activeReport ? (
            <div className="bg-[var(--color-bg-surface)] border border-emerald-500/30 rounded-3xl p-6 shadow-xl space-y-5">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                    <Award className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                    <span>Published 360° Performance Evaluation Report</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Finalized on {new Date(activeReport.finalized_at || Date.now()).toLocaleDateString()}
                  </p>
                </div>

                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 text-xs font-mono font-bold rounded-lg">
                  PUBLISHED & AUDITED
                </span>
              </div>

              <div className="space-y-4">
                {activeReport.sections?.map((section: any, idx: number) => (
                  <div key={idx} className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-4 space-y-3">
                    <h3 className="text-xs font-bold text-[#51E2F5] uppercase tracking-wider font-mono border-b border-[var(--color-border-subtle)] pb-2">
                      {section.section_type?.replace('_', ' ')}
                    </h3>
                    <div className="space-y-2">
                      {section.claims?.map((claim: any) => (
                        <div key={claim.claim_id} className="p-3 bg-[var(--color-bg-surface)] rounded-xl border border-[var(--color-border-subtle)] space-y-2 text-xs">
                          <p className="text-[var(--color-text-primary)] leading-relaxed font-medium">
                            {claim.reviewer_edit_text || claim.text}
                          </p>
                          <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted)] border-t border-[var(--color-border-subtle)] pt-2 font-mono">
                            <span>Confidence Score: {((claim.confidence || 0.85) * 100).toFixed(0)}%</span>
                            <span className="text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/30">
                              {claim.evidence_ids?.length || 1} Citation Ref(s)
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 text-center space-y-3">
              <FileText className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
              <h3 className="text-xs font-bold text-[var(--color-text-primary)]">No Finalized Report Available Yet</h3>
              <p className="text-[11px] text-[var(--color-text-secondary)] max-w-md mx-auto">
                {activeCycle 
                  ? 'Your performance evaluation is progressing through the AI agent synthesis pipeline and manager signoff. Once published, your 360° report will appear here.'
                  : 'Once a review cycle is completed by your manager, your finalized report will be accessible here.'}
              </p>
            </div>
          )}

        </div>
      )}

      {/* --- REVIEW PROGRESS TAB --- */}
      {activeTab === 'PROGRESS' && (
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div>
              <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-500 dark:text-blue-400" />
                <span>Review Progress & Completion Timeline</span>
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Detailed readiness metrics and pipeline stage verification
              </p>
            </div>

            <span className="text-xs font-mono px-3 py-1 rounded-full bg-[#51E2F5]/10 border border-[#51E2F5]/30 text-[#51E2F5] font-bold">
              {stageProgress}% Overall Completion
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-2">
              <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono font-bold">Self Assessment Status</div>
              <div className={`text-base font-bold ${hasSubmittedSelfAssessment ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {hasSubmittedSelfAssessment ? 'Completed' : 'Pending Action'}
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                {hasSubmittedSelfAssessment ? 'Self assessment logged in evidence repo' : 'Waiting for self assessment submission'}
              </p>
            </div>

            <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-2">
              <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono font-bold">Peer Feedback Count</div>
              <div className="text-base font-bold text-purple-600 dark:text-purple-300 font-mono">
                {peerFeedbackReceived.length} Received
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                Peer feedback entries submitted by teammates
              </p>
            </div>

            <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-2">
              <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono font-bold">Manager Review Status</div>
              <div className="text-base font-bold text-indigo-600 dark:text-indigo-300">
                {activeCycle ? (activeCycle.manager_name || 'Assigned') : 'N/A'}
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                {activeCycle?.status === 'FINALIZED' ? 'Signoff Completed' : 'Awaiting Synthesis & Signoff'}
              </p>
            </div>

            <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-2">
              <div className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono font-bold">Review Readiness Score</div>
              <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                {hasSubmittedSelfAssessment ? '100% Ready' : '50% Ready'}
              </div>
              <div className="w-full bg-[var(--color-bg-elevated)] h-1.5 rounded-full overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full transition-all duration-500" 
                  style={{ width: hasSubmittedSelfAssessment ? '100%' : '50%' }}
                />
              </div>
            </div>

          </div>

          <div className="p-5 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-3">
            <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase font-mono">Pipeline Verification Checklist</h3>
            <div className="space-y-2 text-xs">
              
              <div className="flex items-center justify-between p-2.5 bg-[var(--color-bg-surface)] rounded-xl border border-[var(--color-border-subtle)]">
                <span className="text-[var(--color-text-primary)]">1. Review Cycle Creation & Routing</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold font-mono flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>Verified</span>
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-[var(--color-bg-surface)] rounded-xl border border-[var(--color-border-subtle)]">
                <span className="text-[var(--color-text-primary)]">2. Employee Self-Assessment</span>
                <span className={`font-bold font-mono flex items-center gap-1 ${hasSubmittedSelfAssessment ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                  {hasSubmittedSelfAssessment ? <Check className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                  <span>{hasSubmittedSelfAssessment ? 'Completed' : 'Pending'}</span>
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-[var(--color-bg-surface)] rounded-xl border border-[var(--color-border-subtle)]">
                <span className="text-[var(--color-text-primary)]">3. Collector Agent Evidence Normalization</span>
                <span className="text-blue-600 dark:text-blue-400 font-bold font-mono flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>{feedbackItems.length} Evidence Nodes</span>
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-[var(--color-bg-surface)] rounded-xl border border-[var(--color-border-subtle)]">
                <span className="text-[var(--color-text-primary)]">4. AI Agent Synthesis & Governance Guardrails</span>
                <span className="text-purple-600 dark:text-purple-300 font-bold font-mono">
                  {stageProgress >= 80 ? 'Completed' : 'In Pipeline'}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-[var(--color-bg-surface)] rounded-xl border border-[var(--color-border-subtle)]">
                <span className="text-[var(--color-text-primary)]">5. Manager Human-in-the-loop Final Signoff</span>
                <span className="text-indigo-600 dark:text-indigo-300 font-bold font-mono">
                  {activeReport ? 'Signed Off & Published' : 'Pending Stage 4'}
                </span>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* --- SELF-REVIEW WORKSPACE TAB --- */}
      {activeTab === 'SELF_REVIEW' && (
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div>
              <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                <span>Self-Review Workspace</span>
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Document key achievements, project impacts, and quarterly performance goals
              </p>
            </div>

            <div className="text-right">
              <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold border ${
                hasSubmittedSelfAssessment ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/30' : 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/30'
              }`}>
                {hasSubmittedSelfAssessment ? 'Self Assessment Submitted' : 'Draft / Action Required'}
              </span>
              <div className="text-[10px] text-[var(--color-text-muted)] font-mono mt-1">
                Server-side persistence enabled via POST /api/v1/feedback/self
              </div>
            </div>
          </div>

          <form onSubmit={handleSelfAssessmentSubmit} className="space-y-4">
            
            <div>
              <label className="block text-xs font-bold text-[var(--color-text-primary)] mb-1 font-mono uppercase">Assessment Title</label>
              <input
                type="text"
                value={selfTitle}
                onChange={(e) => setSelfTitle(e.target.value)}
                placeholder="Quarterly Self-Assessment Title"
                className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-4 py-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[#51E2F5]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--color-text-primary)] mb-1 font-mono uppercase">
                Self-Assessment Content & Accomplishments
              </label>
              <textarea
                value={selfContent}
                onChange={(e) => setSelfContent(e.target.value)}
                rows={8}
                placeholder="Detail your key technical achievements, project deliverables, leadership contributions, and areas for growth during this review period..."
                className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl p-4 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[#51E2F5] leading-relaxed"
                required
              />
            </div>

            <div className="p-3 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                <HelpCircle className="w-4 h-4 text-[#51E2F5]" />
                <span>Autosave Status: Server-side submission required to normalize into Collector evidence store.</span>
              </div>

              <button
                type="submit"
                disabled={submittingSelf || !selfContent.trim()}
                className="px-5 py-2.5 bg-[#51E2F5] hover:bg-[#8CF8FF] text-slate-950 text-xs font-bold rounded-xl shadow transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {submittingSelf ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{hasSubmittedSelfAssessment ? 'Update Self-Assessment' : 'Submit Self-Assessment'}</span>
              </button>
            </div>

          </form>

          {/* Previous Submissions Log */}
          {feedbackItems.filter(f => f.source_type === 'SELF_ASSESSMENT').length > 0 && (
            <div className="space-y-3 pt-4 border-t border-[var(--color-border-subtle)]">
              <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase font-mono">Logged Self-Assessment Evidence Nodes</h3>
              <div className="space-y-2">
                {feedbackItems.filter(f => f.source_type === 'SELF_ASSESSMENT').map((item) => (
                  <div key={item.id} className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-2 text-xs">
                    <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-2">
                      <span className="font-bold text-[var(--color-text-primary)]">{item.title}</span>
                      <span className="text-[11px] font-mono text-[var(--color-text-muted)]">
                        Submitted: {new Date(item.submitted_at || item.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[var(--color-text-secondary)] leading-relaxed font-sans">{item.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {/* --- PEER FEEDBACK CENTER TAB --- */}
      {activeTab === 'FEEDBACK' && (
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div>
              <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-purple-500 dark:text-purple-400" />
                <span>Peer Feedback Center</span>
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Submit peer reviews for colleagues and view feedback history
              </p>
            </div>

            <span className="text-xs font-mono px-3 py-1 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/30 font-bold">
              {mySubmittedPeerFeedback.length} Peer Submissions Logged
            </span>
          </div>

          {/* Submit Peer Review Form */}
          <form onSubmit={handlePeerFeedbackSubmit} className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase font-mono tracking-wider">Submit Peer Feedback</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[var(--color-text-primary)] mb-1">Target Teammate / Peer</label>
                <select
                  value={peerTargetId}
                  onChange={(e) => setPeerTargetId(e.target.value)}
                  className="w-full bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-xl px-3 py-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-purple-500"
                  required
                >
                  <option value="">-- Select Teammate --</option>
                  {allUsers.map(user => (
                    <option key={user.id} value={user.id}>
                      {user.full_name} ({user.department || 'Employee'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--color-text-primary)] mb-1">Feedback Title</label>
                <input
                  type="text"
                  value={peerTitle}
                  onChange={(e) => setPeerTitle(e.target.value)}
                  placeholder="e.g., Peer Assessment - Q2 Project Delivery"
                  className="w-full bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-xl px-3 py-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--color-text-primary)] mb-1">Peer Observations & Feedback</label>
              <textarea
                value={peerContent}
                onChange={(e) => setPeerContent(e.target.value)}
                rows={4}
                placeholder="Provide constructive feedback regarding collaboration, technical output, teamwork, and communication..."
                className="w-full bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-xl p-3 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-purple-500"
                required
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="text-[11px] text-purple-600 dark:text-purple-300 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-purple-500" />
                <span>Peer feedback quotes are automatically anonymized before final report synthesis.</span>
              </div>

              <button
                type="submit"
                disabled={submittingPeer || !peerContent.trim() || !peerTargetId}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {submittingPeer ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>Submit Peer Feedback</span>
              </button>
            </div>
          </form>

          {/* Peer Submissions Log */}
          {mySubmittedPeerFeedback.length > 0 ? (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase font-mono">My Submitted Peer Feedback Log</h3>
              <div className="space-y-2">
                {mySubmittedPeerFeedback.map(item => (
                  <div key={item.id} className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-2 text-xs">
                    <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-2">
                      <span className="font-bold text-purple-600 dark:text-purple-300">{item.title}</span>
                      <span className="text-[11px] font-mono text-[var(--color-text-muted)]">
                        {new Date(item.submitted_at || item.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[var(--color-text-secondary)] leading-relaxed font-sans">{item.content}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-6 text-center bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-2">
              <MessageSquare className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
              <h3 className="text-xs font-bold text-[var(--color-text-primary)]">No Peer Feedback Submitted Yet</h3>
              <p className="text-[11px] text-[var(--color-text-secondary)] max-w-sm mx-auto">
                Use the form above to submit peer observations for your colleagues.
              </p>
            </div>
          )}
        </div>
      )}

      {/* --- REVIEW MILESTONES TIMELINE TAB --- */}
      {activeTab === 'TIMELINE' && (
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div>
              <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-500 dark:text-blue-400" />
                <span>Review Milestones & Evidence Timeline</span>
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Chronological audit trail of cycle assignment, evidence submissions, and report publishing
              </p>
            </div>

            <span className="text-xs font-mono px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/30 font-bold">
              {timelineNodes.length + (activeCycle ? 1 : 0)} Milestones Logged
            </span>
          </div>

          <div className="relative border-l-2 border-[var(--color-border-subtle)] ml-4 pl-6 space-y-6">
            
            {/* Milestone 1: Review Cycle Assigned */}
            {activeCycle && (
              <div className="relative space-y-1">
                <div className="absolute -left-[31px] top-1 p-1 bg-blue-500 rounded-full text-slate-950">
                  <Check className="w-3 h-3" />
                </div>
                <div className="text-xs font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                  <span>Review Cycle Assigned ({activeCycle.review_period})</span>
                  <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/30">
                    Cycle Initialized
                  </span>
                </div>
                <p className="text-[11px] text-[var(--color-text-secondary)]">
                  Manager: {activeCycle.manager_name} • Period: {activeCycle.review_period}
                </p>
                <div className="text-[10px] font-mono text-[var(--color-text-muted)]">
                  {new Date(activeCycle.created_at || Date.now()).toLocaleString()}
                </div>
              </div>
            )}

            {/* Milestones: Evidence Timeline Nodes */}
            {timelineNodes.map((node, idx) => (
              <div key={node.id || idx} className="relative space-y-1">
                <div className="absolute -left-[31px] top-1 p-1 bg-emerald-500 rounded-full text-slate-950">
                  <Check className="w-3 h-3" />
                </div>
                <div className="text-xs font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                  <span>Evidence Node #{idx + 1}: {node.source_type || node.author_role}</span>
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                    Collector Normalized
                  </span>
                </div>
                <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed max-w-2xl bg-[var(--color-bg-card)] p-3 rounded-xl border border-[var(--color-border-subtle)] mt-1">
                  {node.text_unit || node.content}
                </p>
                <div className="text-[10px] font-mono text-[var(--color-text-muted)]">
                  {new Date(node.submitted_at || Date.now()).toLocaleString()}
                </div>
              </div>
            ))}

            {/* Milestone: Report Published (if applicable) */}
            {activeReport && (
              <div className="relative space-y-1">
                <div className="absolute -left-[31px] top-1 p-1 bg-purple-500 rounded-full text-slate-950">
                  <Award className="w-3 h-3" />
                </div>
                <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                  <span>Finalized 360° Performance Evaluation Published</span>
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                    Final Stage
                  </span>
                </div>
                <p className="text-[11px] text-[var(--color-text-secondary)]">
                  Audited with 4-check bias guardrails and published to personal dashboard.
                </p>
                <div className="text-[10px] font-mono text-[var(--color-text-muted)]">
                  {new Date(activeReport.finalized_at || Date.now()).toLocaleString()}
                </div>
              </div>
            )}

            {timelineNodes.length === 0 && !activeCycle && (
              <div className="text-xs text-[var(--color-text-muted)] py-4">
                No milestone events recorded yet. Milestones will automatically appear as review cycles progress.
              </div>
            )}

          </div>
        </div>
      )}

      {/* --- PERSONAL HISTORY & INSIGHTS TAB --- */}
      {activeTab === 'INSIGHTS' && (
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
            <div>
              <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                <Award className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                <span>Personal Performance History & Review Insights</span>
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Historical record of review cycles, participation metrics, and published evaluations
              </p>
            </div>

            <span className="text-xs font-mono px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 font-bold">
              {reviews.length} Total Cycles Tracked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-1">
              <span className="text-[10px] font-mono text-[var(--color-text-muted)] uppercase font-bold">Total Review Cycles</span>
              <div className="text-2xl font-black text-[var(--color-text-primary)] font-mono">{reviews.length}</div>
              <p className="text-[11px] text-[var(--color-text-secondary)]">Recorded performance cycles</p>
            </div>

            <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-1">
              <span className="text-[10px] font-mono text-[var(--color-text-muted)] uppercase font-bold">Participation Rate</span>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                {hasSubmittedSelfAssessment ? '100%' : '50%'}
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)]">Self assessment submission compliance</p>
            </div>

            <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-1">
              <span className="text-[10px] font-mono text-[var(--color-text-muted)] uppercase font-bold">Total Evidence Contributed</span>
              <div className="text-2xl font-black text-purple-600 dark:text-purple-300 font-mono">
                {feedbackItems.length} Nodes
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)]">Atomic evidence entries</p>
            </div>

          </div>

          {/* Historical Review Cycles Table */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase font-mono">Performance Review History Log</h3>
            {reviews.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-muted)] font-mono text-[11px]">
                      <th className="py-2.5 px-3">Period</th>
                      <th className="py-2.5 px-3">Manager</th>
                      <th className="py-2.5 px-3">Pipeline Stage</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Date Initialized</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {reviews.map((cycle) => (
                      <tr key={cycle.id} className="hover:bg-[var(--color-bg-card)] transition-colors">
                        <td className="py-2.5 px-3 font-bold text-[#51E2F5] font-mono">{cycle.review_period}</td>
                        <td className="py-2.5 px-3 text-[var(--color-text-primary)]">{cycle.manager_name}</td>
                        <td className="py-2.5 px-3 font-mono text-[var(--color-text-secondary)]">{cycle.pipeline_stage || 'COLLECTOR'}</td>
                        <td className="py-2.5 px-3 font-mono">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            cycle.status === 'FINALIZED' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300' : 'bg-blue-500/10 text-blue-600 dark:text-blue-300'
                          }`}>
                            {cycle.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[var(--color-text-muted)]">
                          {new Date(cycle.created_at || Date.now()).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 text-center bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl text-xs text-[var(--color-text-secondary)]">
                No past review cycles recorded in history database.
              </div>
            )}
          </div>

          <div className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl text-xs text-[var(--color-text-secondary)] flex items-center gap-2 font-mono">
            <Sparkles className="w-4 h-4 text-[#51E2F5] shrink-0" />
            <span>AI-generated personal career insights require a finalized 360° performance evaluation published by your manager.</span>
          </div>

        </div>
      )}

    </div>
  );
};
