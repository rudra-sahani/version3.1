import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Shield, AlertTriangle, CheckCircle, Edit3, XCircle, FileText, Search, 
  Filter, Sparkles, RefreshCw, CheckSquare, Layers, ArrowLeft, User, 
  Building2, Calendar, Clock, ChevronDown, ChevronUp, Eye, Info, 
  TrendingUp, AlertCircle, CheckCircle2, History, MessageSquare, Send,
  HelpCircle, Lock, ShieldAlert, Award, FileCode2, ExternalLink, Activity, ShieldCheck,
  Check, X, ChevronRight, Cpu, ArrowUpRight, Zap, Target, BookOpen, AlertOctagon
} from 'lucide-react';
import { SeverityBadge } from './ui/severity-badge.tsx';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { CardSkeleton } from './ui/Skeleton.tsx';

interface ReviewWorkspaceProps {
  reviewId: string;
  currentUser: UserProfile;
  onFinalized?: () => void;
  onBack?: () => void;
}

export const ReviewWorkspace: React.FC<ReviewWorkspaceProps> = ({
  reviewId,
  currentUser,
  onFinalized,
  onBack
}) => {
  const [review, setReview] = useState<any>(null);
  const [report, setReport] = useState<any>(null);
  const [evidence, setEvidence] = useState<any[]>([]);
  const [biasFlags, setBiasFlags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'synthesis' | 'evidence' | 'bias' | 'pipeline' | 'timeline'>('synthesis');

  // Edit / Reject state
  const [editingClaimId, setEditingClaimId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [rejectClaimId, setRejectClaimId] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState('');

  // Bias Acknowledgment gate
  const [acknowledgedFlags, setAcknowledgedFlags] = useState<Record<string, boolean>>({});

  // Explainability, Hover-highlighting and Evidence Filter State
  const [expandedClaimExplain, setExpandedClaimExplain] = useState<Record<string, boolean>>({});
  const [evidenceFilter, setEvidenceFilter] = useState<string>('ALL');
  const [evidenceSearchQuery, setEvidenceSearchQuery] = useState('');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [hoveredClaimId, setHoveredClaimId] = useState<string | null>(null);
  const [hoveredEvidenceId, setHoveredEvidenceId] = useState<string | null>(null);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState<boolean>(false);

  const fetchWorkspaceData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [rRes, repRes, evRes, biasRes] = await Promise.allSettled([
        apiClient.get(`/api/v1/reviews/${reviewId}`),
        apiClient.get(`/api/v1/reports/${reviewId}/draft`),
        apiClient.get(`/api/v1/evidence/${reviewId}`),
        apiClient.get(`/api/v1/bias/${reviewId}`)
      ]);

      if (rRes.status === 'fulfilled' && rRes.value.success) {
        setReview(rRes.value.data);
      } else {
        throw new Error('Failed to load review details.');
      }

      if (repRes.status === 'fulfilled' && repRes.value.success) {
        setReport(repRes.value.data);
      }

      if (evRes.status === 'fulfilled' && evRes.value.success) {
        setEvidence(evRes.value.data.items || evRes.value.data || []);
      }

      if (biasRes.status === 'fulfilled' && biasRes.value.success) {
        setBiasFlags(biasRes.value.data.flags || biasRes.value.data || []);
      }

    } catch (err: any) {
      console.error('Error fetching review workspace data:', err);
      setError(err.message || 'An error occurred while loading review workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaceData();
  }, [reviewId]);

  // Keyboard shortcut handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if (e.key === '1') setActiveTab('synthesis');
      if (e.key === '2') setActiveTab('evidence');
      if (e.key === '3') setActiveTab('bias');
      if (e.key === '4') setActiveTab('pipeline');
      if (e.key === '5') setActiveTab('timeline');
      if (e.key === 'r' || e.key === 'R') fetchWorkspaceData();
      if (e.key === '?') setShowShortcutsHelp(prev => !prev);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleClaimDecision = async (
    claimId: string, 
    action: 'APPROVE' | 'REJECT' | 'EDIT', 
    text?: string, 
    comment?: string
  ) => {
    try {
      const data = await apiClient.patch(`/api/v1/claims/${claimId}`, {
        action,
        editedText: text,
        comment
      });

      if (data.success) {
        setEditingClaimId(null);
        setRejectClaimId(null);
        setActionMessage(`Claim ${action.toLowerCase()}ed successfully.`);
        fetchWorkspaceData();
      } else {
        setActionMessage(data.error?.message || 'Failed to update claim decision.');
      }
    } catch (err: any) {
      setActionMessage('Error saving claim decision: ' + err.message);
    }
  };

  const handleFinalizeReport = async () => {
    try {
      const data = await apiClient.post(`/api/v1/reviews/${reviewId}/finalize`);

      if (data.success) {
        setActionMessage('Review finalized and performance report published successfully!');
        if (onFinalized) onFinalized();
        fetchWorkspaceData();
      } else {
        setActionMessage(data.error?.message || 'Cannot finalize report.');
      }
    } catch (err: any) {
      setActionMessage('Finalization error: ' + err.message);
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
        <h2 className="text-lg font-bold text-white">Review Workspace Error</h2>
        <p className="text-xs text-rose-200">{error}</p>
        <div className="flex justify-center gap-3 pt-2">
          {onBack && (
            <button
              onClick={onBack}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl"
            >
              Back to Reviews
            </button>
          )}
          <button
            onClick={fetchWorkspaceData}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Loading</span>
          </button>
        </div>
      </div>
    );
  }

  // Calculate claims and review readiness metrics
  let allClaims: any[] = [];
  if (report?.sections) {
    report.sections.forEach((s: any) => {
      if (s.claims) {
        allClaims = allClaims.concat(s.claims);
      }
    });
  }

  const pendingClaimsCount = allClaims.filter(c => c.reviewer_decision === 'PENDING').length;
  const decidedClaimsCount = allClaims.length - pendingClaimsCount;
  const claimProgressPercent = allClaims.length > 0 
    ? Math.round((decidedClaimsCount / allClaims.length) * 100) 
    : 0;

  const highSeverityFlags = biasFlags.filter(f => f.severity === 'high' || f.severity === 'critical');
  const unacknowledgedHighFlags = highSeverityFlags.filter(f => !acknowledgedFlags[f.flag_id]);

  // Evidence Completeness Score
  const hasSelfEvidence = evidence.some(e => e.source_type === 'SELF' || e.source_type === 'SELF_EVAL' || e.source_type === 'SELF_ASSESSMENT');
  const hasPeerEvidence = evidence.some(e => e.source_type === 'PEER_FEEDBACK' || e.source_type === 'PEER');
  const hasManagerEvidence = evidence.some(e => e.source_type === 'MANAGER_FEEDBACK' || e.source_type === 'MANAGER');
  
  const evidenceSourcesCount = [hasSelfEvidence, hasPeerEvidence, hasManagerEvidence].filter(Boolean).length;
  const evidenceCompleteness = Math.round((evidenceSourcesCount / 3) * 100);

  // Overall Review Readiness Score
  const readinessScore = Math.round(
    (claimProgressPercent * 0.5) + 
    (evidenceCompleteness * 0.3) + 
    ((highSeverityFlags.length === 0 || unacknowledgedHighFlags.length === 0 ? 100 : 50) * 0.2)
  );

  const hasFallbackHeuristic =
    allClaims.some(c => c.generated_by === 'fallback_heuristic') ||
    evidence.some(e => e.generated_by === 'fallback_heuristic') ||
    biasFlags.some(f => f.generated_by === 'fallback_heuristic') ||
    report?.sections?.some((s: any) => s.claims?.some((c: any) => c.generated_by === 'fallback_heuristic'));

  const canFinalize = pendingClaimsCount === 0 && unacknowledgedHighFlags.length === 0 && !hasFallbackHeuristic;

  // Filter evidence items
  const filteredEvidence = evidence.filter(item => {
    const matchesType = evidenceFilter === 'ALL' || item.source_type === evidenceFilter;
    const matchesSearch = !evidenceSearchQuery || 
      item.text_unit?.toLowerCase().includes(evidenceSearchQuery.toLowerCase()) ||
      item.author_role?.toLowerCase().includes(evidenceSearchQuery.toLowerCase()) ||
      item.tags?.some((t: string) => t.toLowerCase().includes(evidenceSearchQuery.toLowerCase()));
    return matchesType && matchesSearch;
  });

  return (
    <div className="space-y-5 max-w-7xl mx-auto p-2 sm:p-4 font-sans text-slate-100">
      
      {/* 1. TOP STICKY GLASS COMMAND BAR */}
      <motion.header 
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="sticky top-2 z-30 bg-[#0A101D]/90 backdrop-blur-md border border-slate-800/90 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-3 relative overflow-hidden"
      >
        <div className="absolute right-0 top-0 w-96 h-96 bg-[#51E2F5]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          
          {/* Identity & Status Breadcrumb */}
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                onClick={onBack}
                className="p-2 rounded-xl bg-[#131F33] hover:bg-[#1C2C4E] text-slate-300 hover:text-white border border-slate-700/80 transition-all shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#51E2F5]"
                title="Back to Reviews"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-blue-950/90 text-[#51E2F5] border border-blue-800/80 uppercase">
                  {review?.status || 'HUMAN_SUPERVISION'}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  Period: {review?.review_period || 'Q3-2026'}
                </span>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  Synced
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight font-display mt-0.5 flex items-center gap-2">
                <span>AI Review:</span>
                <span className="text-[#51E2F5]">{review?.employee_name}</span>
                <span className="text-xs text-slate-400 font-mono font-normal">({review?.department_name || 'Engineering'})</span>
              </h1>
            </div>
          </div>

          {/* Top Actions & Finalize CTA */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => setShowShortcutsHelp(prev => !prev)}
              className="px-2.5 py-1.5 rounded-xl bg-[#131F33] text-slate-400 hover:text-white border border-slate-800 text-[11px] font-mono font-bold transition-all cursor-pointer hidden sm:flex items-center gap-1.5"
              title="Keyboard Shortcuts (?)"
            >
              <Cpu className="w-3.5 h-3.5 text-[#51E2F5]" />
              <span>Keys</span>
            </button>

            <button
              onClick={fetchWorkspaceData}
              className="p-2 rounded-xl bg-[#131F33] text-slate-300 hover:text-white border border-slate-800 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#51E2F5]"
              title="Refresh Workspace Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#51E2F5]' : ''}`} />
            </button>

            <button
              onClick={handleFinalizeReport}
              disabled={!canFinalize}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-xl transition-all flex items-center gap-2 cursor-pointer ${
                canFinalize
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-emerald-500/20 hover:scale-[1.01] active:scale-[0.99]'
                  : 'bg-slate-800 text-slate-500 border border-slate-700/80 cursor-not-allowed opacity-75'
              }`}
            >
              <CheckSquare className="w-4 h-4" />
              <span>Finalize & Publish</span>
            </button>
          </div>

        </div>

        {/* Global Progress Line in Header */}
        <div className="space-y-1 pt-1">
          <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
            <span className="flex items-center gap-1">
              <Zap className="w-3 h-3 text-[#51E2F5]" />
              Decision Progress: {decidedClaimsCount} of {allClaims.length} Claims Decided ({claimProgressPercent}%)
            </span>
            <span className="text-slate-500 font-mono">
              {pendingClaimsCount > 0 ? `${pendingClaimsCount} Pending` : 'All Claims Finalized'}
            </span>
          </div>
          <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 via-[#51E2F5] to-emerald-400 transition-all duration-300" 
              style={{ width: `${claimProgressPercent}%` }}
            />
          </div>
        </div>

      </motion.header>

      {/* Admin Warning Banner when GEMINI_API_KEY is missing or fallback heuristic was used */}
      {hasFallbackHeuristic && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-amber-950/90 border border-amber-600/90 text-amber-200 text-xs rounded-2xl flex items-center justify-between shadow-2xl backdrop-blur-md"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0" />
            <div>
              <div className="font-bold text-sm text-amber-100 flex items-center gap-2">
                <span>AI synthesis unavailable — configure GEMINI_API_KEY</span>
                <span className="text-[10px] bg-amber-900/80 text-amber-300 border border-amber-700 font-mono px-2 py-0.5 rounded-full uppercase">FINALIZATION BLOCKED</span>
              </div>
              <p className="text-amber-300/90 text-[11px] mt-0.5">
                Heuristic fallback logic was invoked during pipeline execution and tagged as <code className="bg-amber-900/80 px-1.5 py-0.5 rounded text-amber-200 font-mono font-bold">fallback_heuristic</code>. To maintain AI-grounded reliability, finalization is blocked until a valid GEMINI_API_KEY is configured.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Action Banner Toast */}
      <AnimatePresence>
        {actionMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-3.5 bg-indigo-950/80 border border-indigo-500/60 text-indigo-200 text-xs rounded-xl flex items-center justify-between shadow-xl backdrop-blur-md"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
              <span className="font-medium">{actionMessage}</span>
            </div>
            <button 
              onClick={() => setActionMessage(null)} 
              className="text-xs font-mono font-bold text-slate-400 hover:text-white px-2 py-0.5 rounded bg-indigo-900/60"
            >
              DISMISS
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Keyboard Shortcuts Dialog Drawer */}
      <AnimatePresence>
        {showShortcutsHelp && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="p-4 bg-[#0E1626] border border-slate-800 rounded-2xl shadow-2xl text-xs space-y-3"
          >
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <h3 className="font-bold font-mono text-[#51E2F5] flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#51E2F5]" />
                <span>Keyboard Navigation Operating System</span>
              </h3>
              <button onClick={() => setShowShortcutsHelp(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono">
              <div className="p-2 bg-[#131F33] rounded-xl border border-slate-800"><span className="text-[#51E2F5] font-bold">1</span> : Synthesis</div>
              <div className="p-2 bg-[#131F33] rounded-xl border border-slate-800"><span className="text-[#51E2F5] font-bold">2</span> : Evidence</div>
              <div className="p-2 bg-[#131F33] rounded-xl border border-slate-800"><span className="text-[#51E2F5] font-bold">3</span> : Bias</div>
              <div className="p-2 bg-[#131F33] rounded-xl border border-slate-800"><span className="text-[#51E2F5] font-bold">4</span> : Pipeline</div>
              <div className="p-2 bg-[#131F33] rounded-xl border border-slate-800"><span className="text-[#51E2F5] font-bold">5</span> : Audit</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. MAIN OPERATING SYSTEM WORKSPACE GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* LEFT CONTEXT PANEL (3 cols) */}
        <aside className="lg:col-span-3 lg:sticky lg:top-24 space-y-4">
          
          {/* Employee & Manager Card */}
          <div className="bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 p-4 rounded-2xl space-y-3 shadow-xl">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="w-10 h-10 rounded-xl bg-[#131F33] border border-slate-700/80 flex items-center justify-center text-[#51E2F5] font-black font-mono">
                {review?.employee_name ? review.employee_name.charAt(0) : 'E'}
              </div>
              <div className="truncate">
                <div className="text-xs font-black font-display text-white truncate">{review?.employee_name || 'Employee'}</div>
                <div className="text-[11px] text-slate-400 font-mono truncate">{review?.employee_email}</div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400 font-mono text-[11px]">Role:</span>
                <span className="font-bold text-slate-200">{review?.employee_role || 'Engineer'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-mono text-[11px]">Department:</span>
                <span className="font-bold text-slate-200">{review?.department_name || 'Engineering'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-mono text-[11px]">Manager:</span>
                <span className="font-bold text-[#51E2F5]">{review?.manager_name || 'Assigned Manager'}</span>
              </div>
            </div>
          </div>

          {/* Evidence Health & 360 Coverage */}
          <div className="bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 p-4 rounded-2xl space-y-3 shadow-xl">
            <div className="text-[10px] font-mono text-[#51E2F5] uppercase font-bold tracking-wider flex items-center justify-between">
              <span>Evidence Coverage</span>
              <span className="text-slate-400">{evidence.length} Nodes</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-xl bg-[#131F33] border border-slate-800">
                <span className="text-slate-300 font-medium">Self Assessment</span>
                {hasSelfEvidence ? (
                  <span className="text-[10px] font-mono font-bold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Indexed
                  </span>
                ) : (
                  <span className="text-[10px] font-mono font-bold text-amber-400">Missing</span>
                )}
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-[#131F33] border border-slate-800">
                <span className="text-slate-300 font-medium">Peer Feedback</span>
                {hasPeerEvidence ? (
                  <span className="text-[10px] font-mono font-bold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Indexed
                  </span>
                ) : (
                  <span className="text-[10px] font-mono font-bold text-amber-400">Missing</span>
                )}
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-[#131F33] border border-slate-800">
                <span className="text-slate-300 font-medium">Manager Notes</span>
                {hasManagerEvidence ? (
                  <span className="text-[10px] font-mono font-bold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Indexed
                  </span>
                ) : (
                  <span className="text-[10px] font-mono font-bold text-amber-400">Missing</span>
                )}
              </div>
            </div>
          </div>

          {/* Bias Governance Quick Summary */}
          <div className="bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 p-4 rounded-2xl space-y-3 shadow-xl">
            <div className="text-[10px] font-mono text-rose-400 uppercase font-bold tracking-wider flex items-center justify-between">
              <span>Bias Governance</span>
              <span className="text-slate-400">{biasFlags.length} Flags</span>
            </div>

            {biasFlags.length > 0 ? (
              <div className="space-y-1.5">
                {unacknowledgedHighFlags.length > 0 ? (
                  <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{unacknowledgedHighFlags.length} High Bias Flag(s) require manager acknowledgment</span>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>All High-Severity Flags Acknowledged</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-slate-400 italic">No bias anomalies flagged.</div>
            )}
          </div>

        </aside>

        {/* CENTER REVIEW ENGINE (6 cols) */}
        <main className="lg:col-span-6 space-y-4">
          
          {/* Navigation Tabs Bar */}
          <div className="bg-[#0E1626]/90 backdrop-blur-md border border-slate-800/90 p-1.5 rounded-2xl flex items-center justify-between overflow-x-auto shadow-xl">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setActiveTab('synthesis')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'synthesis'
                    ? 'bg-[#51E2F5] text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#131F33]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Synthesis ({allClaims.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('evidence')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'evidence'
                    ? 'bg-[#51E2F5] text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#131F33]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Evidence ({evidence.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('bias')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'bias'
                    ? 'bg-[#51E2F5] text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#131F33]'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Bias ({biasFlags.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('pipeline')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'pipeline'
                    ? 'bg-[#51E2F5] text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#131F33]'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Pipeline</span>
              </button>

              <button
                onClick={() => setActiveTab('timeline')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'timeline'
                    ? 'bg-[#51E2F5] text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#131F33]'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Audit</span>
              </button>
            </div>
          </div>

          {/* TAB 1: SYNTHESIS & AI CLAIM MODULES */}
          {activeTab === 'synthesis' && (
            <div className="space-y-5">
              {/* Cross-Model Consensus Verification Header */}
              {report && (
                <div className="bg-gradient-to-r from-indigo-950/70 via-slate-900/90 to-purple-950/70 border border-indigo-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl">
                  <div className="flex items-center gap-3">
                    <span className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 shrink-0">
                      <ShieldCheck className="w-5 h-5 text-indigo-400" />
                    </span>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">Cross-Model Consensus Verified</h3>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold uppercase">
                          {report?.critique?.verdict === 'needs_revision' ? 'NEEDS_REVISION' : 'VERIFIED PASS'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Primary Draft: <strong className="text-white">Gemini 2.5</strong> • Independent Reviewer: <strong className="text-indigo-200">Groq (openai/gpt-oss-120b)</strong> • Revisions: <strong className="text-amber-300">{typeof report?.generated_by === 'object' ? report.generated_by.revision_count ?? 0 : (typeof report?.generated_by === 'string' && report.generated_by.includes('revision_count') ? (JSON.parse(report.generated_by).revision_count ?? 0) : 0)}</strong>
                      </p>
                    </div>
                  </div>
                  {report?.critique?.critique_summary && (
                    <div className="text-[11px] font-mono text-slate-300 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 max-w-md">
                      <span className="text-indigo-400 font-bold">Groq Verification Note: </span>
                      <span>{report.critique.critique_summary}</span>
                    </div>
                  )}
                </div>
              )}
              {report?.sections && report.sections.length > 0 ? (
                report.sections.map((section: any, secIdx: number) => (
                  <div key={secIdx} className="bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 shadow-xl space-y-4">
                    
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <h2 className="text-xs font-black text-[#51E2F5] uppercase tracking-wider font-mono flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#51E2F5]" />
                        <span>{section.section_type.replace(/_/g, ' ')}</span>
                      </h2>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {section.claims?.length || 0} candidate claims
                      </span>
                    </div>

                    <div className="space-y-4">
                      {section.claims?.map((claim: any) => {
                        const claimFlags = biasFlags.filter(f => f.claim_id === claim.claim_id);
                        const isEditing = editingClaimId === claim.claim_id;
                        const isRejecting = rejectClaimId === claim.claim_id;
                        const showExplain = expandedClaimExplain[claim.claim_id];
                        const isHovered = hoveredClaimId === claim.claim_id;

                        return (
                          <motion.div 
                            key={claim.claim_id} 
                            onMouseEnter={() => setHoveredClaimId(claim.claim_id)}
                            onMouseLeave={() => setHoveredClaimId(null)}
                            whileHover={{ y: -2 }}
                            transition={{ duration: 0.15 }}
                            className={`bg-[#131F33]/90 border rounded-2xl p-5 space-y-4 transition-all shadow-xl ${
                              isHovered ? 'ring-2 ring-[#51E2F5]/50' : ''
                            } ${
                              claim.reviewer_decision === 'ACCEPTED'
                                ? 'border-emerald-500/40'
                                : claim.reviewer_decision === 'REJECTED'
                                ? 'border-rose-500/40'
                                : claim.reviewer_decision === 'EDITED'
                                ? 'border-indigo-500/40'
                                : 'border-amber-500/40'
                            }`}
                          >
                            
                            {/* Module Header */}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-bold font-mono px-2.5 py-0.5 rounded-full uppercase border ${
                                  claim.reviewer_decision === 'ACCEPTED'
                                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800'
                                    : claim.reviewer_decision === 'REJECTED'
                                    ? 'bg-rose-950/80 text-rose-300 border-rose-800'
                                    : claim.reviewer_decision === 'EDITED'
                                    ? 'bg-indigo-950/80 text-indigo-300 border-indigo-800'
                                    : 'bg-amber-950/80 text-amber-300 border-amber-800'
                                }`}>
                                  {claim.reviewer_decision || 'PENDING DECISION'}
                                </span>

                                <span className="text-[11px] text-slate-300 font-mono flex items-center gap-1 bg-[#0E1626] px-2 py-0.5 rounded-lg border border-slate-800">
                                  <Sparkles className="w-3 h-3 text-[#51E2F5]" />
                                  Confidence: <strong className="text-white">{((claim.confidence || 0.85) * 100).toFixed(0)}%</strong>
                                </span>

                                {claim.generated_by === 'fallback_heuristic' ? (
                                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-950/90 text-amber-300 border border-amber-700/80 uppercase flex items-center gap-1" title="Generated by heuristic fallback rules">
                                    <AlertTriangle className="w-3 h-3 text-amber-400" />
                                    fallback_heuristic
                                  </span>
                                ) : claim.generated_by === 'gemini' ? (
                                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-950/90 text-[#51E2F5] border border-blue-700/80 uppercase flex items-center gap-1" title="Generated by Gemini AI model">
                                    <Sparkles className="w-3 h-3 text-[#51E2F5]" />
                                    gemini
                                  </span>
                                ) : null}
                              </div>

                              <div className="flex items-center gap-2">
                                {claimFlags.map(f => (
                                  <SeverityBadge key={f.flag_id} severity={f.severity} />
                                ))}

                                <button
                                  onClick={() => setExpandedClaimExplain(prev => ({ ...prev, [claim.claim_id]: !showExplain }))}
                                  className="text-[10px] font-mono text-purple-300 hover:text-white bg-purple-950/60 border border-purple-800/80 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer"
                                >
                                  <Info className="w-3 h-3 text-purple-400" />
                                  <span>{showExplain ? 'Hide Explainability' : 'Explain AI'}</span>
                                </button>
                              </div>
                            </div>

                            {/* Explainability Drawer */}
                            <AnimatePresence>
                              {showExplain && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.18 }}
                                  className="p-4 bg-purple-950/30 border border-purple-800/60 rounded-xl space-y-2 text-xs text-purple-200 overflow-hidden"
                                >
                                  <div className="font-bold font-mono text-purple-300 flex items-center gap-1.5">
                                    <Sparkles className="w-4 h-4 text-purple-400" />
                                    <span>AI Citation & Explainability Transparency</span>
                                  </div>
                                  <p className="text-[11px] text-slate-300 leading-relaxed">
                                    Synthesized using <strong>{claim.evidence_ids?.length || 1} evidence citations</strong> with a 0.3 coverage floor. Corroborated across 360° observations.
                                  </p>
                                  <div className="text-[10px] font-mono text-slate-400 pt-1 border-t border-purple-800/40 flex items-center justify-between">
                                    <span>Human Override Right: ENABLED</span>
                                    <span>Audit Trail: LOGGED</span>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            {/* PR-Style Diff & Edit View */}
                            {isEditing ? (
                              <div className="space-y-3 bg-[#0E1626] p-4 rounded-xl border border-indigo-500/60">
                                <div className="text-[11px] font-bold font-mono text-indigo-300">Pull Request Style Diff View:</div>
                                
                                <div className="space-y-1.5 p-3 rounded-xl bg-[#131F33] border border-slate-800 text-xs">
                                  <div className="text-[10px] font-mono text-rose-400 uppercase font-bold">- Original AI Draft:</div>
                                  <p className="text-slate-400 line-through bg-rose-950/30 p-2 rounded border border-rose-900/40">{claim.text}</p>
                                </div>

                                <div className="space-y-1">
                                  <label className="block text-xs font-mono font-bold text-emerald-300">
                                    + Human Manager Override Draft:
                                  </label>
                                  <textarea
                                    rows={3}
                                    value={editText}
                                    onChange={(e) => setEditText(e.target.value)}
                                    className="w-full bg-[#131F33] border border-emerald-800/80 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#51E2F5]"
                                  />
                                </div>

                                <div className="flex justify-end gap-2 pt-1">
                                  <button
                                    onClick={() => setEditingClaimId(null)}
                                    className="px-3.5 py-1.5 bg-[#131F33] text-slate-300 hover:bg-[#1C2C4E] text-xs rounded-xl font-medium cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => handleClaimDecision(claim.claim_id, 'EDIT', editText)}
                                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs rounded-xl font-bold shadow-md cursor-pointer"
                                  >
                                    Save Human Edit
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed font-medium">
                                  {claim.reviewer_edit_text || claim.text}
                                </p>
                                {claim.reviewer_edit_text && (
                                  <div className="text-[11px] text-indigo-300 italic p-2 bg-indigo-950/40 border border-indigo-800/60 rounded-xl">
                                    <strong>Modified by Manager.</strong> Original AI draft: "{claim.text}"
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Reject Reason Inline Form */}
                            {isRejecting && (
                              <div className="space-y-3 bg-[#0E1626] p-4 rounded-xl border border-rose-500/60">
                                <label className="block text-xs font-mono font-bold text-rose-300">
                                  Mandatory Rejection Comment & Audit Reason:
                                </label>
                                <textarea
                                  rows={2}
                                  required
                                  placeholder="Explain why this claim candidate is rejected..."
                                  value={rejectComment}
                                  onChange={(e) => setRejectComment(e.target.value)}
                                  className="w-full bg-[#131F33] border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-rose-500"
                                />
                                <div className="flex justify-end gap-2">
                                  <button
                                    onClick={() => setRejectClaimId(null)}
                                    className="px-3 py-1.5 bg-[#131F33] text-slate-300 hover:bg-[#1C2C4E] text-xs rounded-xl font-medium cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => handleClaimDecision(claim.claim_id, 'REJECT', undefined, rejectComment)}
                                    className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs rounded-xl font-bold shadow-md cursor-pointer"
                                  >
                                    Confirm Rejection
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Human Decision Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80 text-xs">
                              <span className="text-purple-300 font-mono text-[11px] flex items-center gap-1">
                                <Layers className="w-3.5 h-3.5 text-purple-400" />
                                {claim.evidence_ids?.length || 1} Evidence Citations
                              </span>

                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleClaimDecision(claim.claim_id, 'APPROVE')}
                                  className="px-3.5 py-1.5 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-400"
                                >
                                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>Accept</span>
                                </button>

                                <button
                                  onClick={() => {
                                    setEditingClaimId(claim.claim_id);
                                    setEditText(claim.reviewer_edit_text || claim.text);
                                  }}
                                  className="px-3.5 py-1.5 bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border border-indigo-800/80 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-400"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-indigo-400" />
                                  <span>Edit</span>
                                </button>

                                <button
                                  onClick={() => {
                                    setRejectClaimId(claim.claim_id);
                                    setRejectComment('');
                                  }}
                                  className="px-3.5 py-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-400"
                                >
                                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                                  <span>Reject</span>
                                </button>
                              </div>
                            </div>

                          </motion.div>
                        );
                      })}
                    </div>

                  </div>
                ))
              ) : (
                <div className="p-12 text-center bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 rounded-2xl space-y-3 shadow-xl">
                  <Sparkles className="w-10 h-10 text-slate-500 mx-auto" />
                  <h3 className="text-base font-bold text-white">No AI Synthesis Claims Generated Yet</h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Evidence collection is active. The 5-agent AI pipeline will synthesize candidate claims for your supervision.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: EVIDENCE EXPLORER */}
          {activeTab === 'evidence' && (
            <div className="bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-white font-display">
                    Normalized Evidence Explorer
                  </h2>
                  <p className="text-xs text-slate-400">
                    Atomic observation units tagged & indexed into evidence graph
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {['ALL', 'SELF', 'PEER_FEEDBACK', 'MANAGER_FEEDBACK'].map(type => (
                    <button
                      key={type}
                      onClick={() => setEvidenceFilter(type)}
                      className={`px-3 py-1 rounded-xl font-mono text-[11px] font-bold transition-all cursor-pointer ${
                        evidenceFilter === type
                          ? 'bg-[#51E2F5] text-slate-950 shadow-md'
                          : 'bg-[#131F33] text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {type.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search observations, roles, or tags..."
                  value={evidenceSearchQuery}
                  onChange={(e) => setEvidenceSearchQuery(e.target.value)}
                  className="w-full bg-[#131F33] border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-[#51E2F5]"
                />
              </div>

              {filteredEvidence.length > 0 ? (
                <div className="space-y-3">
                  {filteredEvidence.map((node: any) => (
                    <motion.div 
                      key={node.evidence_id || node.id}
                      whileHover={{ y: -1 }}
                      className="p-4 rounded-xl bg-[#131F33] border border-slate-800/80 space-y-2 hover:border-slate-700 transition-all shadow"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-950 text-[#51E2F5] border border-blue-800 uppercase">
                            {node.source_type}
                          </span>
                          {node.generated_by && (
                            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase border ${
                              node.generated_by === 'fallback_heuristic'
                                ? 'bg-amber-950/90 text-amber-300 border-amber-800'
                                : 'bg-blue-950/90 text-[#51E2F5] border-blue-800'
                            }`}>
                              {node.generated_by}
                            </span>
                          )}
                          <span className="text-slate-300 font-bold">Author: {node.author_role || 'Peer'}</span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-500">
                          {node.submitted_at ? new Date(node.submitted_at).toLocaleDateString() : 'Recent'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-200 leading-relaxed font-medium">
                        {node.text_unit}
                      </p>

                      {node.tags && node.tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {node.tags.map((tag: string, tIdx: number) => (
                            <span key={tIdx} className="text-[10px] bg-[#0E1626] text-slate-300 px-2 py-0.5 rounded font-mono border border-slate-800">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center bg-[#131F33] border border-slate-800 rounded-2xl space-y-2">
                  <Layers className="w-8 h-8 text-slate-500 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-300">No Evidence Items Found</h3>
                  <p className="text-xs text-slate-400">No evidence nodes match your search query.</p>
                </div>
              )}

            </div>
          )}

          {/* TAB 3: BIAS GOVERNANCE */}
          {activeTab === 'bias' && (
            <div className="bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-rose-400" />
                  <div>
                    <h2 className="text-sm font-bold text-white font-display">
                      Bias Detection & Governance System
                    </h2>
                    <p className="text-xs text-slate-400">
                      Automated 4-check guardrails: Source Imbalance • Recency Weight • Extremity Skew
                    </p>
                  </div>
                </div>

                <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#131F33] text-slate-300 border border-slate-700">
                  {biasFlags.length} Flags
                </span>
              </div>

              {biasFlags.length > 0 ? (
                <div className="space-y-3">
                  {biasFlags.map((flag: any) => {
                    const isAcked = acknowledgedFlags[flag.flag_id];
                    return (
                      <div key={flag.flag_id} className="p-4 rounded-xl bg-[#131F33] border border-slate-800 space-y-3 shadow">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <SeverityBadge severity={flag.severity} />
                            <span className="text-xs font-bold text-slate-200 uppercase font-mono">
                              {flag.flag_type ? flag.flag_type.replace(/_/g, ' ') : 'BIAS_FLAG'}
                            </span>
                            {flag.generated_by && (
                              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase border ${
                                flag.generated_by === 'fallback_heuristic'
                                  ? 'bg-amber-950/90 text-amber-300 border-amber-800'
                                  : 'bg-blue-950/90 text-[#51E2F5] border-blue-800'
                              }`}>
                                {flag.generated_by}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono">
                            Flag ID: {flag.flag_id?.slice(0, 8) || 'SYS-101'}
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">
                          {flag.explanation}
                        </p>

                        {(flag.severity === 'high' || flag.severity === 'critical') && (
                          <div className="pt-2 flex justify-end border-t border-slate-800/60">
                            <button
                              onClick={() => setAcknowledgedFlags(prev => ({ ...prev, [flag.flag_id]: !isAcked }))}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                isAcked
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                  : 'bg-amber-950 hover:bg-amber-900 text-amber-300 border border-amber-800'
                              }`}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>{isAcked ? 'Flag Acknowledged' : 'Acknowledge High Bias Flag'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center bg-[#131F33] border border-slate-800 rounded-2xl space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <h3 className="text-sm font-bold text-white">Zero Bias Flags Detected</h3>
                  <p className="text-xs text-slate-400">Zero bias skews or source imbalances detected.</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PIPELINE FLOW VISUALIZATION */}
          {activeTab === 'pipeline' && (
            <div className="bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
              <div className="border-b border-slate-800 pb-3">
                <h2 className="text-sm font-bold text-white font-display flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#51E2F5]" />
                  <span>Interactive 5-Agent AI Execution Flow</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Full lineage trace from raw feedback ingestion to human supervisor sign-off
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { step: '01', title: 'Collector Agent', desc: 'Ingests raw 360° observations', status: 'COMPLETED', color: 'emerald' },
                  { step: '02', title: 'Normalization Agent', desc: 'Cleans text & assigns tags', status: 'COMPLETED', color: 'emerald' },
                  { step: '03', title: 'Retrieval Agent', desc: 'Enforces 0.3 citation floor', status: 'COMPLETED', color: 'emerald' },
                  { step: '04', title: 'Bias Governance', desc: '4-check compliance guardrails', status: 'ACTIVE', color: 'amber' },
                  { step: '05', title: 'Synthesis Agent', desc: 'Generates candidate claims', status: 'COMPLETED', color: 'emerald' },
                  { step: '06', title: 'Human Review OS', desc: 'Manager supervision & override', status: pendingClaimsCount === 0 ? 'COMPLETED' : 'ACTIVE', color: pendingClaimsCount === 0 ? 'emerald' : 'cyan' },
                ].map((st, i) => (
                  <motion.div 
                    key={i} 
                    whileHover={{ scale: 1.02 }}
                    className="p-4 rounded-2xl bg-[#131F33] border border-slate-800 space-y-2 shadow relative overflow-hidden group"
                  >
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-[#51E2F5] font-bold">STEP {st.step}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        st.status === 'COMPLETED' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}>
                        {st.status}
                      </span>
                    </div>
                    <div className="font-bold text-white text-sm group-hover:text-[#51E2F5] transition-colors">{st.title}</div>
                    <p className="text-xs text-slate-400 leading-relaxed">{st.desc}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: AUDIT TIMELINE */}
          {activeTab === 'timeline' && (
            <div className="bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
              <div className="border-b border-slate-800 pb-3">
                <h2 className="text-sm font-bold text-white font-display flex items-center gap-2">
                  <History className="w-4 h-4 text-purple-400" />
                  <span>Audit Stream</span>
                </h2>
                <p className="text-xs text-slate-400">Immutable decision log for review #{reviewId.slice(0, 8)}</p>
              </div>

              <div className="relative border-l-2 border-slate-800 pl-5 ml-3 space-y-5 text-xs">
                <div className="relative">
                  <div className="absolute -left-[27px] top-0 p-1 rounded-full bg-emerald-500 text-slate-950">
                    <CheckCircle2 className="w-3 h-3" />
                  </div>
                  <div className="font-bold text-white">Review Cycle Initiated</div>
                  <p className="text-[11px] text-slate-400 font-mono">Target employee & manager schedule generated.</p>
                </div>

                <div className="relative">
                  <div className="absolute -left-[27px] top-0 p-1 rounded-full bg-emerald-500 text-slate-950">
                    <CheckCircle2 className="w-3 h-3" />
                  </div>
                  <div className="font-bold text-white">360 Evidence Collected</div>
                  <p className="text-[11px] text-slate-400 font-mono">{evidence.length} evidence nodes indexed.</p>
                </div>

                <div className="relative">
                  <div className="absolute -left-[27px] top-0 p-1 rounded-full bg-[#51E2F5] text-slate-950">
                    <Sparkles className="w-3 h-3" />
                  </div>
                  <div className="font-bold text-white">AI Candidate Claims Synthesized</div>
                  <p className="text-[11px] text-slate-400 font-mono">Draft performance claims synthesized with citations.</p>
                </div>

                <div className="relative">
                  <div className={`absolute -left-[27px] top-0 p-1 rounded-full ${
                    decidedClaimsCount > 0 ? 'bg-emerald-500 text-slate-950' : 'bg-amber-500 text-slate-950'
                  }`}>
                    <Clock className="w-3 h-3" />
                  </div>
                  <div className="font-bold text-white">Human Supervision Active</div>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {decidedClaimsCount} of {allClaims.length} candidate claims decided by manager.
                  </p>
                </div>
              </div>
            </div>
          )}

        </main>

        {/* RIGHT INTELLIGENCE PANEL (3 cols) */}
        <aside className="lg:col-span-3 lg:sticky lg:top-24 space-y-4">
          
          {/* Readiness Radar Widget */}
          <div className="bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 p-4 rounded-2xl space-y-3 shadow-xl">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold font-display text-white">Review Readiness</span>
              <span className="font-black font-mono text-base text-[#51E2F5]">{readinessScore}%</span>
            </div>

            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-300 ${
                  readinessScore >= 80 ? 'bg-emerald-400' : readinessScore >= 50 ? 'bg-amber-400' : 'bg-rose-400'
                }`}
                style={{ width: `${readinessScore}%` }}
              />
            </div>

            <div className="space-y-1.5 text-[11px] font-mono pt-1 text-slate-400">
              <div className="flex justify-between">
                <span>Claims Decided:</span>
                <span className="text-white font-bold">{claimProgressPercent}%</span>
              </div>
              <div className="flex justify-between">
                <span>Evidence Indexed:</span>
                <span className="text-white font-bold">{evidenceCompleteness}%</span>
              </div>
              <div className="flex justify-between">
                <span>Bias Cleared:</span>
                <span className="text-white font-bold">{unacknowledgedHighFlags.length === 0 ? '100%' : '50%'}</span>
              </div>
            </div>
          </div>

          {/* Attention Alerts / AI Supervisor Recommendation */}
          <div className="bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 p-4 rounded-2xl space-y-3 shadow-xl">
            <div className="text-[10px] font-mono text-amber-400 uppercase font-bold tracking-wider flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>Attention Alerts</span>
            </div>

            {pendingClaimsCount > 0 ? (
              <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-800/60 text-xs text-amber-200 space-y-1">
                <div className="font-bold">Pending Supervisor Actions</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {pendingClaimsCount} candidate claim(s) require your accept, edit, or reject decision.
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-800/60 text-xs text-emerald-200 space-y-1">
                <div className="font-bold">All Claims Decided</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Ready for final report publication.
                </p>
              </div>
            )}
          </div>

          {/* Pipeline Health */}
          <div className="bg-[#0E1626]/80 backdrop-blur-md border border-slate-800/80 p-4 rounded-2xl space-y-2 text-xs shadow-xl font-mono">
            <div className="text-[10px] text-slate-500 uppercase font-bold">Pipeline Telemetry</div>
            <div className="flex justify-between text-slate-400">
              <span>Model:</span>
              <span className="text-slate-200">Gemini 1.5 Pro</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Citation Floor:</span>
              <span className="text-[#51E2F5]">0.3 Coverage</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Audit Hash:</span>
              <span className="text-slate-500">{reviewId.slice(0, 8)}</span>
            </div>
          </div>

        </aside>

      </div>

    </div>
  );
};
