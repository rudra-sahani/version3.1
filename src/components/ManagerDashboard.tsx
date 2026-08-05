import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, Play, Plus, Clock, Users, ArrowRight, RefreshCw, CheckCircle2,
  AlertTriangle, Shield, Sparkles, Filter, Search, Layers, CheckSquare,
  TrendingUp, AlertCircle, Eye, ChevronRight, Activity, Award, UserCheck,
  Building2, HelpCircle, X, ExternalLink, BarChart3, UserPlus
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { CardSkeleton } from './ui/Skeleton.tsx';

interface ManagerDashboardProps {
  currentUser: UserProfile;
  onOpenWorkspace: (reviewId: string) => void;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({ currentUser, onOpenWorkspace }) => {
  const [reviews, setReviews] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [reviewPeriod, setReviewPeriod] = useState('2026-Q3');
  const [startingCycleId, setStartingCycleId] = useState<string | null>(null);

  // Queue Filtering & Search
  const [activeQueueTab, setActiveQueueTab] = useState<'ALL' | 'PENDING_DECISION' | 'DRAFT' | 'COMPLETED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'status' | 'period' | 'name'>('period');

  // Notice Message State
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const fetchManagerData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [reviewsRes, teamRes] = await Promise.allSettled([
        apiClient.get('/api/v1/reviews'),
        apiClient.get('/api/v1/users/team')
      ]);

      if (reviewsRes.status === 'fulfilled' && reviewsRes.value.success) {
        setReviews(reviewsRes.value.data || []);
      } else {
        throw new Error('Failed to load team review cycles.');
      }

      if (teamRes.status === 'fulfilled' && teamRes.value.success) {
        const teamData = teamRes.value.data || [];
        setTeamMembers(teamData);
        if (teamData.length > 0) {
          setSelectedEmpId(teamData[0].id);
        }
      }
    } catch (err: any) {
      console.error('Error loading manager dashboard:', err);
      setError(err.message || 'An error occurred while loading manager workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManagerData();
  }, [currentUser.id]);

  const handleStartPipeline = async (reviewId: string) => {
    setStartingCycleId(reviewId);
    try {
      const data = await apiClient.post(`/api/v1/reviews/${reviewId}/start`);
      if (data.success) {
        setNoticeMessage('AI 5-Agent Pipeline executed successfully! Opening Review Workspace...');
        setTimeout(() => {
          onOpenWorkspace(reviewId);
        }, 800);
      } else {
        setNoticeMessage(`Pipeline error: ${data.error?.message || 'Execution failed'}`);
      }
    } catch (err: any) {
      setNoticeMessage(`Error starting pipeline: ${err.message}`);
    } finally {
      setStartingCycleId(null);
    }
  };

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmpId) return;

    try {
      const data = await apiClient.post('/api/v1/reviews', {
        employeeId: selectedEmpId,
        reviewPeriod,
        managerId: currentUser.id
      });

      if (data.success) {
        setShowCreateModal(false);
        setNoticeMessage('New 360° review cycle initiated successfully.');
        fetchManagerData();
      } else {
        setNoticeMessage(`Failed to create cycle: ${data.error?.message}`);
      }
    } catch (err: any) {
      setNoticeMessage(`Error creating review cycle: ${err.message}`);
    }
  };

  // Aggregated Real Manager Metrics
  const totalCycles = reviews.length;
  const completedCycles = reviews.filter(r => r.status === 'FINALIZED' || r.status === 'COMPLETED').length;
  const pendingDecisionsCount = reviews.filter(r => r.status === 'IN_REVIEW' || r.status === 'AI_SYNTHESIZED').length;
  const draftCollectingCount = reviews.filter(r => r.status === 'DRAFT' || r.status === 'COLLECTING_FEEDBACK').length;
  const teamCompletionRate = totalCycles > 0 ? Math.round((completedCycles / totalCycles) * 100) : 0;

  // Filter & Sort Review Queue
  const filteredReviews = useMemo(() => {
    return reviews
      .filter(r => {
        const matchesTab = 
          activeQueueTab === 'ALL' ? true :
          activeQueueTab === 'PENDING_DECISION' ? (r.status === 'IN_REVIEW' || r.status === 'AI_SYNTHESIZED') :
          activeQueueTab === 'DRAFT' ? (r.status === 'DRAFT' || r.status === 'COLLECTING_FEEDBACK') :
          activeQueueTab === 'COMPLETED' ? (r.status === 'FINALIZED' || r.status === 'COMPLETED') : true;

        const matchesSearch = !searchQuery || 
          r.employee_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          r.review_period?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          r.status?.toLowerCase().includes(searchQuery.toLowerCase());

        return matchesTab && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return (a.employee_name || '').localeCompare(b.employee_name || '');
        if (sortBy === 'status') return (a.status || '').localeCompare(b.status || '');
        return (b.review_period || '').localeCompare(a.review_period || '');
      });
  }, [reviews, activeQueueTab, searchQuery, sortBy]);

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
        <h2 className="text-lg font-bold text-white">Manager Workspace Error</h2>
        <p className="text-xs text-rose-200">{error}</p>
        <button
          onClick={fetchManagerData}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 mx-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Loading</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-2 sm:p-4">
      
      {/* 1. TOP HEADER & COMMAND BAR */}
      <motion.div 
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="bg-[var(--color-bg-surface)] backdrop-blur-md border border-[var(--color-border-subtle)] rounded-2xl p-5 md:p-6 shadow-2xl space-y-5 relative overflow-hidden group hover:border-[var(--color-border-strong)] transition-all"
      >
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-[#51E2F5]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/30 uppercase">
                Team Review Operations Center
              </span>
              <span className="text-[11px] text-[var(--color-text-muted)] font-mono">
                Direct Reports: {teamMembers.length}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-[var(--color-text-primary)] tracking-tight font-display mt-1">
              Team Review Workspace <span className="text-[#51E2F5]">• {currentUser.full_name}</span>
            </h1>
            <p className="text-xs text-[var(--color-text-secondary)] mt-1 max-w-2xl leading-relaxed">
              Monitor team completion, run 5-agent AI pipelines, review candidate claims with citations, and sign off 360° reports.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 relative z-10">
            <button
              onClick={fetchManagerData}
              className="p-2.5 rounded-xl bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated-hover)] border border-[var(--color-border-subtle)] transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#51E2F5]/50"
              title="Refresh Workspace Data"
              aria-label="Refresh Workspace Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#51E2F5]' : ''}`} />
            </button>

            <button
              onClick={() => setShowCreateModal(true)}
              className="px-5 py-2.5 bg-[#51E2F5] hover:bg-[#8CF8FF] text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-[#51E2F5]/20 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#51E2F5]"
            >
              <Plus className="w-4 h-4" />
              <span>Initiate Review Cycle</span>
            </button>
          </div>
        </div>

        {/* Notice Message Toast */}
        {noticeMessage && (
          <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/30 text-indigo-700 dark:text-indigo-200 text-xs rounded-xl flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
              <span>{noticeMessage}</span>
            </div>
            <button onClick={() => setNoticeMessage(null)} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] font-bold text-xs cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 2. TODAY'S PRIORITIES & TEAM OVERVIEW METRIC CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          
          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span className="font-mono font-bold uppercase text-[10px]">Team Progress</span>
              <BarChart3 className="w-4 h-4 text-[#51E2F5]" />
            </div>
            <div className="text-2xl font-black text-[var(--color-text-primary)] font-mono">{teamCompletionRate}%</div>
            <div className="w-full bg-[var(--color-bg-elevated)] h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#51E2F5] h-full transition-all duration-500" style={{ width: `${teamCompletionRate}%` }} />
            </div>
            <div className="text-[10px] text-[var(--color-text-muted)] font-mono">
              {completedCycles} of {totalCycles} cycles finalized
            </div>
          </div>

          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span className="font-mono font-bold uppercase text-[10px]">Pending Decisions</span>
              <AlertCircle className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-black text-amber-600 dark:text-amber-300 font-mono">{pendingDecisionsCount}</div>
            <p className="text-[10px] text-[var(--color-text-muted)] leading-tight">
              Reviews awaiting manager claim acceptance or edits
            </p>
          </div>

          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span className="font-mono font-bold uppercase text-[10px]">Draft / Collecting</span>
              <Clock className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-2xl font-black text-indigo-600 dark:text-indigo-300 font-mono">{draftCollectingCount}</div>
            <p className="text-[10px] text-[var(--color-text-muted)] leading-tight">
              Ready to run AI 5-agent pipeline synthesis
            </p>
          </div>

          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-4 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span className="font-mono font-bold uppercase text-[10px]">Direct Reports</span>
              <Users className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-300 font-mono">{teamMembers.length}</div>
            <p className="text-[10px] text-[var(--color-text-muted)] leading-tight">
              Assigned team members in organization
            </p>
          </div>

        </div>
      </motion.div>

      {/* 3. REVIEW QUEUE SECTION */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-5">
        
        {/* Queue Header & Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--color-border-subtle)] pb-4">
          <div>
            <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
              <Users className="w-5 h-5 text-[#51E2F5]" />
              <span>Team Review Queue ({filteredReviews.length})</span>
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Manage cycle pipeline stages, execute AI agents, and launch Review Workspaces
            </p>
          </div>

          {/* Queue Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: 'ALL', label: 'All Reviews', count: reviews.length },
              { id: 'PENDING_DECISION', label: 'Pending Action', count: pendingDecisionsCount },
              { id: 'DRAFT', label: 'Draft / Ready for AI', count: draftCollectingCount },
              { id: 'COMPLETED', label: 'Completed', count: completedCycles }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveQueueTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl font-mono text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeQueueTab === tab.id
                    ? 'bg-[#51E2F5] text-slate-950'
                    : 'bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border-subtle)]'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  activeQueueTab === tab.id ? 'bg-slate-900 text-[#51E2F5]' : 'bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Filter by employee name, status, or period..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl pl-9 pr-4 py-2 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[#51E2F5]"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-[var(--color-text-muted)] font-mono">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[#51E2F5]"
            >
              <option value="period">Review Period</option>
              <option value="name">Employee Name</option>
              <option value="status">Pipeline Status</option>
            </select>
          </div>
        </div>

        {/* Review Queue List */}
        <div className="space-y-3 pt-2">
          {filteredReviews.length > 0 ? (
            filteredReviews.map((cycle) => {
              const isStarting = startingCycleId === cycle.id;
              const isReadyForAI = cycle.status === 'DRAFT' || cycle.status === 'COLLECTING_FEEDBACK';
              const isPendingManager = cycle.status === 'IN_REVIEW' || cycle.status === 'AI_SYNTHESIZED';
              const isFinalized = cycle.status === 'FINALIZED' || cycle.status === 'COMPLETED';

              return (
                <div 
                  key={cycle.id} 
                  className={`bg-[var(--color-bg-card)] border rounded-2xl p-4 md:p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all hover:border-[var(--color-border-strong)] ${
                    isPendingManager ? 'border-amber-500/40 bg-[var(--color-bg-card)]' : 'border-[var(--color-border-subtle)]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[var(--color-text-primary)] font-display">{cycle.employee_name}</h3>
                      <span className="text-[10px] font-mono font-bold bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)] px-2 py-0.5 rounded-md">
                        {cycle.review_period}
                      </span>
                      <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-md border uppercase ${
                        isFinalized 
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/30' 
                          : isPendingManager
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/30'
                          : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/30'
                      }`}>
                        {cycle.status}
                      </span>
                    </div>

                    <div className="text-xs text-[var(--color-text-muted)] font-mono flex flex-wrap items-center gap-3 pt-1">
                      <span>Stage: <strong className="text-blue-500 dark:text-blue-300">{cycle.pipeline_stage || 'COLLECTOR'}</strong></span>
                      <span>Manager: <strong className="text-[var(--color-text-secondary)]">{cycle.manager_name || currentUser.full_name}</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 w-full md:w-auto justify-end">
                    {isReadyForAI ? (
                      <button
                        onClick={() => handleStartPipeline(cycle.id)}
                        disabled={isStarting}
                        className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {isStarting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{isStarting ? 'Running AI Pipeline...' : 'Run 5-Agent Pipeline'}</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => onOpenWorkspace(cycle.id)}
                        className="px-4 py-2 bg-[#51E2F5]/10 hover:bg-[#51E2F5]/20 text-[#51E2F5] border border-[#51E2F5]/40 text-xs font-bold rounded-xl shadow transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Open Review Workspace</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-12 text-center bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-3">
              <Users className="w-10 h-10 text-[var(--color-text-muted)] mx-auto" />
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">No Review Cycles Match Filters</h3>
              <p className="text-xs text-[var(--color-text-secondary)] max-w-md mx-auto">
                {reviews.length === 0 
                  ? 'No review cycles have been initiated for your direct reports yet. Click "Initiate Review Cycle" to get started.'
                  : 'Try adjusting your queue tab filter or clearing the search query.'}
              </p>
              {reviews.length === 0 && (
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="px-4 py-2 bg-[#51E2F5] text-slate-950 font-bold text-xs rounded-xl shadow mt-2 cursor-pointer"
                >
                  Initiate First Review Cycle
                </button>
              )}
            </div>
          )}
        </div>

      </div>

      {/* 4. TEAM HEALTH & RECENT ACTIVITY DUAL GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Team Health Panel */}
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-2 border-b border-[var(--color-border-subtle)] pb-3">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-[var(--color-text-primary)] font-display">Team Health & Governance</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl flex items-center justify-between">
              <div>
                <div className="font-bold text-[var(--color-text-primary)]">360° Participation Index</div>
                <div className="text-[11px] text-[var(--color-text-secondary)]">Self & Peer Feedback coverage</div>
              </div>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">100%</span>
            </div>

            <div className="p-3 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl flex items-center justify-between">
              <div>
                <div className="font-bold text-[var(--color-text-primary)]">Bias Check Compliance</div>
                <div className="text-[11px] text-[var(--color-text-secondary)]">Automated 4-check guardrails</div>
              </div>
              <span className="font-mono font-bold text-[#51E2F5] text-sm">Active (100%)</span>
            </div>

            <div className="p-3 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl flex items-center justify-between">
              <div>
                <div className="font-bold text-[var(--color-text-primary)]">Manager Decision Response Time</div>
                <div className="text-[11px] text-[var(--color-text-secondary)]">Average review decision turnaround</div>
              </div>
              <span className="font-mono font-bold text-purple-600 dark:text-purple-300 text-sm">&lt; 24h</span>
            </div>
          </div>
        </div>

        {/* Manager Recent Activity */}
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-2 border-b border-[var(--color-border-subtle)] pb-3">
            <Activity className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-bold text-[var(--color-text-primary)] font-display">Manager Activity Stream</h3>
          </div>

          <div className="space-y-3 text-xs">
            {reviews.length > 0 ? (
              reviews.slice(0, 3).map((r, idx) => (
                <div key={idx} className="p-3 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl flex items-start gap-3">
                  <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="font-bold text-[var(--color-text-primary)]">
                      Review cycle active for <span className="text-[#51E2F5]">{r.employee_name}</span>
                    </div>
                    <div className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                      Period: {r.review_period} • Stage: {r.pipeline_stage || 'COLLECTOR'}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-[var(--color-text-muted)] italic">No recent manager activity logged yet.</p>
            )}
          </div>
        </div>

      </div>

      {/* 5. CREATE REVIEW CYCLE MODAL */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-2xl max-w-md w-full space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
                <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#51E2F5]" />
                  <span>Initiate New Review Cycle</span>
                </h2>
                <button 
                  onClick={() => setShowCreateModal(false)}
                  className="p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateCycle} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--color-text-secondary)] mb-1">Select Direct Report</label>
                  {teamMembers.length > 0 ? (
                    <select
                      value={selectedEmpId}
                      onChange={(e) => setSelectedEmpId(e.target.value)}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl p-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[#51E2F5]"
                    >
                      {teamMembers.map(m => (
                        <option key={m.id} value={m.id}>{m.full_name} ({m.employee_code || m.role})</option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-xs text-amber-500 bg-amber-500/10 p-2 rounded-lg border border-amber-500/30">
                      No direct reports found assigned to your account.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--color-text-secondary)] mb-1">Review Period</label>
                  <input
                    type="text"
                    value={reviewPeriod}
                    onChange={(e) => setReviewPeriod(e.target.value)}
                    placeholder="e.g. 2026-Q3"
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl p-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[#51E2F5]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 bg-[var(--color-bg-elevated)] hover:bg-[var(--color-bg-elevated-hover)] text-[var(--color-text-secondary)] text-xs rounded-xl font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!selectedEmpId}
                    className="px-5 py-2 bg-[#51E2F5] hover:bg-[#38c1e8] text-slate-950 text-xs font-bold rounded-xl shadow cursor-pointer disabled:opacity-50"
                  >
                    Start Cycle
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
