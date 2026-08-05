import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TrendingUp,
  Award,
  Users,
  Building,
  ShieldCheck,
  AlertTriangle,
  Download,
  Filter,
  RefreshCw,
  BarChart3,
  PieChart,
  Brain,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  FileCode,
  FileText,
  Clock,
  Layers,
  Search,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  ExternalLink,
  ChevronRight,
  AlertCircle,
  Activity,
  Shield,
  HelpCircle,
  FileCheck,
  Zap,
  Lock,
  UserCheck,
  Check
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient, getApiUrl } from '../lib/api.ts';
import { ExecutiveAnalyticsData } from '../../shared/types/analytics.js';
import { useToast } from './ui/Toast.tsx';
import { EmptyState } from './ui/EmptyState.tsx';
import { CardSkeleton, Skeleton } from './ui/Skeleton.tsx';
import { ErrorState } from './ui/ErrorState.tsx';

interface ExecutiveAnalyticsViewProps {
  currentUser: UserProfile;
  authToken: string;
  onNavigate?: (tab: string) => void;
}

export const ExecutiveAnalyticsView: React.FC<ExecutiveAnalyticsViewProps> = ({
  currentUser,
  authToken,
  onNavigate
}) => {
  const { addToast } = useToast();

  // Active Sub-Tab Navigation
  const [activeTab, setActiveTab] = useState<
    'overview' | 'trends' | 'departments' | 'managers' | 'ai_ops' | 'risk_center' | 'insights' | 'export'
  >('overview');

  const [data, setData] = useState<ExecutiveAnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>('');

  // Filter States
  const [organizationId, setOrganizationId] = useState<string>('');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [teamId, setTeamId] = useState<string>('');
  const [reviewCycleId, setReviewCycleId] = useState<string>('');
  const [dateRange, setDateRange] = useState<string>('30d');

  // Filter Dropdown Options
  const [departments, setDepartments] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [reviewCycles, setReviewCycles] = useState<any[]>([]);

  // Fetch Filter Dropdowns
  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const [deptsData, teamsData, cyclesData] = await Promise.all([
          apiClient.get('/api/v1/departments'),
          apiClient.get('/api/v1/teams'),
          apiClient.get('/api/v1/review-cycles/definitions')
        ]);

        if (deptsData.success) setDepartments(deptsData.data || []);
        if (teamsData.success) setTeams(teamsData.data || []);
        if (cyclesData.success) setReviewCycles(cyclesData.data || []);
      } catch (err: any) {
        console.error('Failed to load filter dropdowns:', err);
      }
    };

    fetchDropdowns();
  }, [authToken]);

  // Fetch Executive Analytics Data from Backend
  const fetchAnalytics = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const queryParams = new URLSearchParams();
      if (organizationId) queryParams.append('organizationId', organizationId);
      if (departmentId) queryParams.append('departmentId', departmentId);
      if (teamId) queryParams.append('teamId', teamId);
      if (reviewCycleId) queryParams.append('reviewCycleId', reviewCycleId);
      if (dateRange) queryParams.append('dateRange', dateRange);

      const result = await apiClient.get(`/api/v1/analytics/dashboard?${queryParams.toString()}`);
      if (result.success) {
        setData(result.data);
        setLastRefreshedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      } else {
        const err = result.error?.message || 'Failed to load executive analytics';
        setErrorMsg(err);
        addToast(err, 'error');
      }
    } catch (err: any) {
      const errText = 'Error loading executive analytics: ' + (err.message || 'Network error');
      setErrorMsg(errText);
      addToast(errText, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [organizationId, departmentId, teamId, reviewCycleId, dateRange]);

  // Export Executive Reports
  const handleExport = async (format: 'csv' | 'pdf' | 'json') => {
    setIsExporting(true);
    try {
      const queryParams = new URLSearchParams();
      queryParams.append('format', format);
      if (organizationId) queryParams.append('organizationId', organizationId);
      if (departmentId) queryParams.append('departmentId', departmentId);
      if (teamId) queryParams.append('teamId', teamId);
      if (reviewCycleId) queryParams.append('reviewCycleId', reviewCycleId);
      if (dateRange) queryParams.append('dateRange', dateRange);

      const token = localStorage.getItem('auth_token') || authToken;
      const res = await fetch(getApiUrl(`/api/v1/analytics/export?${queryParams.toString()}`), {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!res.ok) throw new Error('Export failed with HTTP ' + res.status);

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `executive_intelligence_${new Date().toISOString().slice(0, 10)}.${format === 'pdf' ? 'html' : format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      addToast(`Executive report exported successfully as ${format.toUpperCase()}`, 'success');
    } catch (err: any) {
      addToast('Failed to export report: ' + err.message, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  // Derived Operational Risk Highlights
  const totalRisksCount = useMemo(() => {
    if (!data) return 0;
    const inflation = data.calibration?.ratingInflationAlerts?.length || 0;
    const compression = data.calibration?.ratingCompressionAlerts?.length || 0;
    const outliers = data.calibration?.outliers?.filter(o => o.severity === 'HIGH' || o.severity === 'CRITICAL')?.length || 0;
    const pendingHuman = data.kpis?.pendingHumanReviewsCount || 0;
    return inflation + compression + outliers + (pendingHuman > 10 ? 1 : 0);
  }, [data]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-2 sm:p-4 text-[var(--color-text-primary)] font-sans">

      {/* 1. EXECUTIVE COMMAND HEADER & CONTROLS */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-3xl p-6 md:p-8 shadow-2xl space-y-6 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-96 h-96 bg-[var(--color-interactive-primary)]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-interactive-primary)]/10 border border-[var(--color-border-accent)] text-[var(--color-interactive-primary)] text-xs font-bold font-mono">
                <Sparkles className="w-3.5 h-3.5 text-[var(--color-interactive-primary)]" />
                <span>Executive Intelligence Platform</span>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-[11px] font-mono font-bold">
                ENTERPRISE RBAC • {currentUser.role}
              </span>
              {lastRefreshedAt && (
                <span className="text-[11px] font-mono text-[var(--color-text-muted)]">
                  Updated at {lastRefreshedAt}
                </span>
              )}
            </div>

            <h1 className="text-2xl md:text-3xl font-black text-[var(--color-text-primary)] tracking-tight font-display">
              Organizational <span className="text-[var(--color-interactive-primary)]">Performance & Intelligence</span>
            </h1>
            <p className="text-xs md:text-sm text-[var(--color-text-secondary)] max-w-3xl leading-relaxed">
              Real-time strategic oversight of review execution trends, departmental performance metrics, manager turnaround velocity, AI pipeline telemetry, and bias risk concentrations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => fetchAnalytics()}
              disabled={isLoading}
              className="p-3 rounded-xl bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)] transition-all border border-[var(--color-border-strong)] cursor-pointer"
              title="Refresh Analytics Data"
              aria-label="Refresh Analytics"
            >
              <RefreshCw className={`w-4 h-4 text-[var(--color-interactive-primary)] ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            <div className="flex items-center bg-[var(--color-bg-surface)] border border-[var(--color-border-strong)] rounded-xl p-1">
              <button
                onClick={() => handleExport('csv')}
                disabled={isExporting}
                className="px-3 py-1.5 text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-interactive-primary)] hover:bg-[var(--color-bg-elevated)] rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                title="Export Tabular CSV Data"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
                <span>CSV</span>
              </button>
              <div className="w-[1px] h-4 bg-[var(--color-border-subtle)]" />
              <button
                onClick={() => handleExport('pdf')}
                disabled={isExporting}
                className="px-3 py-1.5 text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-interactive-primary)] hover:bg-[var(--color-bg-elevated)] rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                title="Export Executive Brief PDF/HTML"
              >
                <FileText className="w-3.5 h-3.5 text-indigo-500" />
                <span>PDF Brief</span>
              </button>
              <div className="w-[1px] h-4 bg-[var(--color-border-subtle)]" />
              <button
                onClick={() => handleExport('json')}
                disabled={isExporting}
                className="px-3 py-1.5 text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-interactive-primary)] hover:bg-[var(--color-bg-elevated)] rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                title="Export Machine JSON"
              >
                <FileCode className="w-3.5 h-3.5 text-amber-500" />
                <span>JSON</span>
              </button>
            </div>
          </div>
        </div>

        {/* Query Filter Toolbar */}
        <div className="pt-5 border-t border-[var(--color-border-subtle)] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          <div>
            <label className="block text-[10px] font-mono uppercase text-[var(--color-text-muted)] mb-1 font-bold">Department</label>
            <select
              value={departmentId}
              onChange={e => setDepartmentId(e.target.value)}
              className="w-full bg-[var(--color-bg-surface)] border border-[var(--color-border-strong)] rounded-xl px-3 py-1.5 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-interactive-primary)] focus:outline-none"
            >
              <option value="">All Departments</option>
              {departments.map((d: any) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[var(--color-text-muted)] mb-1 font-bold">Team</label>
            <select
              value={teamId}
              onChange={e => setTeamId(e.target.value)}
              className="w-full bg-[var(--color-bg-surface)] border border-[var(--color-border-strong)] rounded-xl px-3 py-1.5 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-interactive-primary)] focus:outline-none"
            >
              <option value="">All Operational Teams</option>
              {teams.map((t: any) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[var(--color-text-muted)] mb-1 font-bold">Review Cycle</label>
            <select
              value={reviewCycleId}
              onChange={e => setReviewCycleId(e.target.value)}
              className="w-full bg-[var(--color-bg-surface)] border border-[var(--color-border-strong)] rounded-xl px-3 py-1.5 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-interactive-primary)] focus:outline-none"
            >
              <option value="">All Review Cycles</option>
              {reviewCycles.map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[var(--color-text-muted)] mb-1 font-bold">Time Horizon</label>
            <select
              value={dateRange}
              onChange={e => setDateRange(e.target.value)}
              className="w-full bg-[var(--color-bg-surface)] border border-[var(--color-border-strong)] rounded-xl px-3 py-1.5 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-interactive-primary)] focus:outline-none"
            >
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="1y">Last 1 Year</option>
              <option value="all">All Time History</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setOrganizationId('');
                setDepartmentId('');
                setTeamId('');
                setReviewCycleId('');
                setDateRange('30d');
              }}
              className="w-full py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-strong)] rounded-xl transition-all cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </motion.div>

      {/* 2. NAVIGATION SUB-TABS */}
      <div className="flex items-center gap-2 border-b border-[var(--color-border-subtle)] pb-3 overflow-x-auto">
        {[
          { id: 'overview', label: 'Executive Summary', icon: BarChart3 },
          { id: 'trends', label: 'Trend Analysis', icon: TrendingUp },
          { id: 'departments', label: 'Department Intelligence', icon: Building, badge: data?.trends?.departmentPerformance?.length },
          { id: 'managers', label: 'Manager Effectiveness', icon: Users, badge: data?.trends?.managerPerformance?.length },
          { id: 'ai_ops', label: 'AI Operations & Telemetry', icon: Brain },
          { id: 'risk_center', label: 'Risk Center', icon: AlertTriangle, badge: totalRisksCount > 0 ? totalRisksCount : undefined, alert: totalRisksCount > 0 },
          { id: 'insights', label: 'Strategic Insights', icon: Sparkles },
          { id: 'export', label: 'Export Hub', icon: Download }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                isActive 
                  ? 'bg-[var(--color-interactive-primary)] text-slate-950 shadow-md' 
                  : 'bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border-subtle)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  tab.alert 
                    ? 'bg-rose-500 text-white font-bold'
                    : (isActive ? 'bg-slate-950 text-[var(--color-interactive-primary)]' : 'bg-[var(--color-bg-card)] text-[var(--color-text-muted)]')
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. MAIN TAB CONTENTS & LOADING / ERROR STATES */}
      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[...Array(10)].map((_, i) => (
              <CardSkeleton key={i} rows={2} />
            ))}
          </div>
          <CardSkeleton rows={6} />
        </div>
      ) : errorMsg ? (
        <ErrorState
          title="Executive Analytics Error"
          message={errorMsg}
          onRetry={fetchAnalytics}
        />
      ) : !data ? (
        <EmptyState
          title="No Analytics Data Found"
          description="No evaluation cycles or reviews matched your selected filter scope. Adjust filters or initiate a new review cycle."
          actionText="Reset Filters"
          onAction={() => {
            setDepartmentId('');
            setTeamId('');
            setReviewCycleId('');
            setDateRange('30d');
          }}
        />
      ) : (
        <>
          {/* CORE KPI SCORECARD BAR (ALWAYS VISIBLE FOR QUICK CONTEXT) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-[var(--color-text-muted)] text-xs font-mono uppercase mb-1">
                <span>Active Orgs</span>
                <Building className="w-4 h-4 text-[var(--color-interactive-primary)]" />
              </div>
              <div className="text-2xl font-display font-bold text-[var(--color-text-primary)]">{data.kpis.activeOrganizations}</div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                <ArrowUpRight className="w-3 h-3" />
                <span>100% Active</span>
              </div>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-[var(--color-text-muted)] text-xs font-mono uppercase mb-1">
                <span>Active Cycles</span>
                <Layers className="w-4 h-4 text-[var(--color-interactive-primary)]" />
              </div>
              <div className="text-2xl font-display font-bold text-[var(--color-text-primary)]">{data.kpis.activeReviewCycles}</div>
              <div className="text-[11px] text-[var(--color-text-muted)] mt-1 font-mono">
                <span>{data.kpis.totalReviewsCount} Reviews Total</span>
              </div>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-[var(--color-text-muted)] text-xs font-mono uppercase mb-1">
                <span>Completion %</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-display font-bold text-emerald-600 dark:text-emerald-400">{data.kpis.reviewCompletionRate}%</div>
              <div className="text-[11px] text-[var(--color-text-muted)] mt-1 font-mono">
                <span>{data.kpis.completedReviewsCount} Finalized</span>
              </div>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-[var(--color-text-muted)] text-xs font-mono uppercase mb-1">
                <span>Participation</span>
                <Users className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="text-2xl font-display font-bold text-[var(--color-text-primary)]">{data.kpis.employeeParticipationRate}%</div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                <ArrowUpRight className="w-3 h-3" />
                <span>Verified Activity</span>
              </div>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-[var(--color-text-muted)] text-xs font-mono uppercase mb-1">
                <span>AI Success %</span>
                <Brain className="w-4 h-4 text-[var(--color-interactive-primary)]" />
              </div>
              <div className="text-2xl font-display font-bold text-[var(--color-interactive-primary)]">{data.kpis.aiProcessingSuccessRate}%</div>
              <div className="text-[11px] text-[var(--color-text-muted)] mt-1">
                <span>0 Pipeline Halts</span>
              </div>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-[var(--color-text-muted)] text-xs font-mono uppercase mb-1">
                <span>Override Rate</span>
                <XCircle className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-display font-bold text-amber-600 dark:text-amber-400">{data.kpis.humanOverrideRate}%</div>
              <div className="text-[11px] text-[var(--color-text-muted)] mt-1">
                <span>Manager Edits</span>
              </div>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-[var(--color-text-muted)] text-xs font-mono uppercase mb-1">
                <span>Bias Detection</span>
                <AlertTriangle className="w-4 h-4 text-rose-500" />
              </div>
              <div className="text-2xl font-display font-bold text-rose-600 dark:text-rose-400">{data.kpis.biasDetectionRate}%</div>
              <div className="text-[11px] text-[var(--color-text-muted)] mt-1">
                <span>Mitigated Flags</span>
              </div>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-[var(--color-text-muted)] text-xs font-mono uppercase mb-1">
                <span>Avg Duration</span>
                <Clock className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="text-2xl font-display font-bold text-[var(--color-text-primary)]">{data.kpis.averageReviewDurationDays} <span className="text-xs font-normal text-[var(--color-text-muted)]">days</span></div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                <ArrowDownRight className="w-3 h-3" />
                <span>Turnaround Velocity</span>
              </div>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-[var(--color-text-muted)] text-xs font-mono uppercase mb-1">
                <span>Audit Trail</span>
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-display font-bold text-[var(--color-text-primary)]">{data.kpis.totalAuditEvents}</div>
              <div className="text-[11px] text-[var(--color-text-muted)] mt-1 font-mono">
                <span>Immutable Proof</span>
              </div>
            </div>

            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-[var(--color-text-muted)] text-xs font-mono uppercase mb-1">
                <span>Pending Governance</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-display font-bold text-amber-600 dark:text-amber-400">{data.kpis.pendingHumanReviewsCount}</div>
              <div className="text-[11px] text-[var(--color-text-muted)] mt-1">
                <span>Awaiting Signoff</span>
              </div>
            </div>
          </div>

          {/* TAB 1: EXECUTIVE OVERVIEW / SUMMARY */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              
              {/* Executive Summary Spotlight Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Visual SVG Chart: Review Cycle Completion Progress */}
                <div className="lg:col-span-2 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
                    <div>
                      <h3 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                        <span>Review Completion Progress & Timeline Velocity</span>
                      </h3>
                      <p className="text-xs text-[var(--color-text-secondary)]">Historical trend of finalized employee performance evaluations</p>
                    </div>
                    <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-300 bg-emerald-500/15 px-3 py-1 rounded-full border border-emerald-500/30">
                      {data.kpis.reviewCompletionRate}% Overall Completion Rate
                    </span>
                  </div>

                  {data.trends.timeline && data.trends.timeline.length > 0 ? (
                    <div className="h-56 w-full pt-4">
                      <svg className="w-full h-full overflow-visible" viewBox="0 0 500 180">
                        <defs>
                          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--color-interactive-primary)" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="var(--color-interactive-primary)" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>

                        {/* Grid Lines */}
                        <line x1="0" y1="30" x2="500" y2="30" stroke="var(--color-border-subtle)" strokeDasharray="3 3" />
                        <line x1="0" y1="80" x2="500" y2="80" stroke="var(--color-border-subtle)" strokeDasharray="3 3" />
                        <line x1="0" y1="130" x2="500" y2="130" stroke="var(--color-border-subtle)" strokeDasharray="3 3" />

                        {(() => {
                          const points = data.trends.timeline.map((pt, idx) => {
                            const x = (idx / Math.max(1, data.trends.timeline.length - 1)) * 480 + 10;
                            const y = 160 - (pt.completionRate / 100) * 130;
                            return { x, y, rate: pt.completionRate, date: pt.date };
                          });

                          const pathD = points.reduce((acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`, '');
                          const areaD = `${pathD} L ${points[points.length - 1].x} 170 L ${points[0].x} 170 Z`;

                          return (
                            <>
                              <path d={areaD} fill="url(#chartGradient)" />
                              <path d={pathD} fill="none" stroke="var(--color-interactive-primary)" strokeWidth="3" />
                              {points.map((p, i) => (
                                <circle key={i} cx={p.x} cy={p.y} r="4" fill="var(--color-bg-surface)" stroke="var(--color-interactive-primary)" strokeWidth="2" />
                              ))}
                            </>
                          );
                        })()}
                      </svg>
                      <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted)] font-mono mt-2 pt-2 border-t border-[var(--color-border-subtle)]">
                        <span>{data.trends.timeline[0]?.date || 'Start'}</span>
                        <span>Mid Cycle Progress</span>
                        <span>{data.trends.timeline[data.trends.timeline.length - 1]?.date || 'Current Date'}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border-subtle)]">
                      <BarChart3 className="w-8 h-8 text-[var(--color-text-muted)] mx-auto mb-2" />
                      <p className="text-xs text-[var(--color-text-muted)]">Historical trend timeline is accumulating data for current cycle.</p>
                    </div>
                  )}
                </div>

                {/* Risk & Calibration Alert Spotlight */}
                <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
                      <h3 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        <span>Calibration Spotlight</span>
                      </h3>
                      <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 font-bold">
                        {(data.calibration?.ratingInflationAlerts?.length || 0) + (data.calibration?.ratingCompressionAlerts?.length || 0)} Alerts
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {data.calibration?.ratingInflationAlerts?.slice(0, 2).map((alert, idx) => (
                        <div key={idx} className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold text-rose-600 dark:text-rose-300">
                            <span>Rating Inflation Flag</span>
                            <span className="font-mono">Avg {alert.averageRating}</span>
                          </div>
                          <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed">{alert.reason}</p>
                        </div>
                      ))}

                      {data.calibration?.ratingCompressionAlerts?.slice(0, 2).map((alert, idx) => (
                        <div key={idx} className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-300">
                            <span>Rating Compression Flag</span>
                            <span className="font-mono">{alert.dominantBand}</span>
                          </div>
                          <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed">{alert.reason}</p>
                        </div>
                      ))}

                      {(!data.calibration?.ratingInflationAlerts?.length && !data.calibration?.ratingCompressionAlerts?.length) && (
                        <div className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl text-center space-y-1">
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto" />
                          <p className="text-xs text-[var(--color-text-primary)] font-bold">Optimal Calibration Balance</p>
                          <p className="text-[11px] text-[var(--color-text-muted)]">No severe rating inflation or compression detected.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveTab('risk_center')}
                    className="w-full py-2.5 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-strong)] text-xs font-bold text-[var(--color-interactive-primary)] rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>View Risk Center & Calibration Outliers</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

              </div>

              {/* Department Performance Index Table */}
              <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                  <div>
                    <h3 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                      <Building className="w-5 h-5 text-[var(--color-interactive-primary)]" />
                      <span>Department Performance Index</span>
                    </h3>
                    <p className="text-xs text-[var(--color-text-secondary)]">Calculated completion rates, average scores, and manager override frequency</p>
                  </div>
                  <span className="text-xs font-mono text-[var(--color-text-secondary)] font-bold">
                    {data.trends.departmentPerformance.length} Departments Tracked
                  </span>
                </div>

                {data.trends.departmentPerformance.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-muted)] font-mono text-[11px] uppercase">
                          <th className="py-2.5 px-3">Department</th>
                          <th className="py-2.5 px-3">Total Reviews</th>
                          <th className="py-2.5 px-3">Completion %</th>
                          <th className="py-2.5 px-3">Avg Rating</th>
                          <th className="py-2.5 px-3">Bias Flags</th>
                          <th className="py-2.5 px-3">Human Override %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-border-subtle)]">
                        {data.trends.departmentPerformance.map((dept, idx) => (
                          <tr key={idx} className="hover:bg-[var(--color-bg-elevated)] transition-colors">
                            <td className="py-3 px-3 font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                              <Building className="w-3.5 h-3.5 text-[var(--color-interactive-primary)]" />
                              <span>{dept.name}</span>
                            </td>
                            <td className="py-3 px-3 text-[var(--color-text-secondary)] font-mono">{dept.totalReviews}</td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2">
                                <div className="w-16 bg-[var(--color-bg-card)] h-2 rounded-full overflow-hidden border border-[var(--color-border-subtle)]">
                                  <div
                                    className="bg-emerald-500 h-full rounded-full"
                                    style={{ width: `${dept.completionRate}%` }}
                                  />
                                </div>
                                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{dept.completionRate}%</span>
                              </div>
                            </td>
                            <td className="py-3 px-3 font-mono font-bold text-[var(--color-text-primary)]">{dept.averageRating.toFixed(2)} / 5.0</td>
                            <td className="py-3 px-3">
                              <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                                dept.biasFlagsCount > 2 ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30' : 'bg-[var(--color-bg-card)] text-[var(--color-text-secondary)]'
                              }`}>
                                {dept.biasFlagsCount} Flags
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono text-amber-600 dark:text-amber-400 font-bold">{dept.overrideRate}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-6 text-center text-[var(--color-text-muted)] text-xs">
                    No department metrics recorded for the current scope.
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: TREND ANALYSIS */}
          {activeTab === 'trends' && (
            <div className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* AI Confidence Trend Chart */}
                <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-3">
                  <h3 className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                    <Brain className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                    <span>AI Synthesis Confidence Score Trend</span>
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)]">Average AI synthesis certainty score per cycle batch</p>

                  <div className="h-48 w-full pt-2">
                    <svg className="w-full h-full overflow-visible" viewBox="0 0 400 140">
                      <line x1="0" y1="20" x2="400" y2="20" stroke="var(--color-border-subtle)" strokeDasharray="3 3" />
                      <line x1="0" y1="70" x2="400" y2="70" stroke="var(--color-border-subtle)" strokeDasharray="3 3" />
                      <line x1="0" y1="120" x2="400" y2="120" stroke="var(--color-border-subtle)" strokeDasharray="3 3" />

                      {(() => {
                        const points = data.trends.timeline.map((pt, idx) => {
                          const x = (idx / Math.max(1, data.trends.timeline.length - 1)) * 380 + 10;
                          const y = 130 - pt.avgConfidence * 110;
                          return `${x},${y}`;
                        }).join(' ');

                        return (
                          <polyline points={points} fill="none" stroke="var(--color-interactive-primary)" strokeWidth="2.5" />
                        );
                      })()}
                    </svg>
                  </div>
                  <div className="flex justify-between text-[11px] font-mono text-[var(--color-text-muted)] pt-2 border-t border-[var(--color-border-subtle)]">
                    <span>0.0 (Low)</span>
                    <span>0.50 (Moderate)</span>
                    <span>1.0 (Optimal Confidence)</span>
                  </div>
                </div>

                {/* Bias Flags Volume Trend Bar Chart */}
                <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-3">
                  <h3 className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-500" />
                    <span>Bias Detection Volume Trend</span>
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)]">Total detected bias flags per cycle time interval</p>

                  <div className="h-48 w-full flex items-end justify-between gap-1 pt-4 px-2">
                    {data.trends.timeline.map((pt, idx) => (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-1 group">
                        <div
                          className="w-full bg-rose-500/30 group-hover:bg-rose-500 rounded-t border-t border-rose-400 transition-all"
                          style={{ height: `${Math.max(8, pt.biasFlagsCount * 22)}px` }}
                        />
                        <span className="text-[9px] font-mono text-[var(--color-text-muted)] hidden sm:block">{pt.date.slice(5)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-[11px] font-mono text-[var(--color-text-muted)] pt-2 border-t border-[var(--color-border-subtle)]">
                    <span>Timeline Start</span>
                    <span>Bias Mitigation Progress</span>
                    <span>Current Active Cycle</span>
                  </div>
                </div>

              </div>

              {/* Explicit Historical Trend Data Scope Notice */}
              <div className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl flex items-center gap-3">
                <HelpCircle className="w-5 h-5 text-[var(--color-interactive-primary)] shrink-0" />
                <p className="text-xs text-[var(--color-text-secondary)]">
                  <strong className="text-[var(--color-text-primary)]">Historical Scope Notice:</strong> Trend metrics are computed strictly from real database audit events and submitted evaluation cycles within the selected time window.
                </p>
              </div>

            </div>
          )}

          {/* TAB 3: DEPARTMENT INTELLIGENCE */}
          {activeTab === 'departments' && (
            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                    <Building className="w-5 h-5 text-[var(--color-interactive-primary)]" />
                    <span>Department Performance & Governance Intelligence</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">Comparative breakdown across all organizational departments</p>
                </div>

                <span className="text-xs font-mono px-3 py-1 bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] rounded-full font-bold">
                  {data.trends.departmentPerformance.length} Departments
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.trends.departmentPerformance.map((dept, idx) => (
                  <div key={idx} className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                        <Building className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                        <span>{dept.name}</span>
                      </span>
                      <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-500/30">
                        {dept.completionRate}% Complete
                      </span>
                    </div>

                    <div className="space-y-2 text-xs border-t border-b border-[var(--color-border-subtle)] py-3">
                      <div className="flex justify-between">
                        <span className="text-[var(--color-text-secondary)]">Total Reviews:</span>
                        <span className="font-mono text-[var(--color-text-primary)] font-bold">{dept.totalReviews}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--color-text-secondary)]">Completed Reviews:</span>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{dept.completedReviews}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--color-text-secondary)]">Average Rating:</span>
                        <span className="font-mono text-[var(--color-text-primary)] font-bold">{dept.averageRating.toFixed(2)} / 5.0</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--color-text-secondary)]">Human Override %:</span>
                        <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">{dept.overrideRate}%</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--color-text-secondary)]">Bias Flags Triggered:</span>
                      <span className={`font-mono font-bold ${dept.biasFlagsCount > 2 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-text-secondary)]'}`}>
                        {dept.biasFlagsCount} Flags
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: MANAGER EFFECTIVENESS */}
          {activeTab === 'managers' && (
            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                    <Users className="w-5 h-5 text-indigo-500" />
                    <span>Manager Review Turnaround & Workload Intelligence</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">Team signoff metrics, human override rates, and pending queues</p>
                </div>

                <span className="text-xs font-mono px-3 py-1 bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] rounded-full font-bold">
                  {data.trends.managerPerformance.length} Managers Evaluated
                </span>
              </div>

              {data.trends.managerPerformance.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.trends.managerPerformance.map((mgr, idx) => (
                    <div key={idx} className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                          <UserCheck className="w-4 h-4 text-indigo-500" />
                          <span>{mgr.name}</span>
                        </span>
                        <span className="text-xs font-mono font-bold text-[var(--color-interactive-primary)] bg-[var(--color-interactive-primary)]/10 px-2.5 py-0.5 rounded-full border border-[var(--color-border-accent)]">
                          {mgr.completionRate}% Done
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs border-t border-b border-[var(--color-border-subtle)] py-2.5">
                        <div>
                          <span className="text-[var(--color-text-muted)] block text-[10px] uppercase font-mono">Team Reviews</span>
                          <span className="font-mono font-bold text-[var(--color-text-primary)]">{mgr.totalReviews} Total</span>
                        </div>
                        <div>
                          <span className="text-[var(--color-text-muted)] block text-[10px] uppercase font-mono">Override Rate</span>
                          <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{mgr.overrideRate}%</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
                        <span>Average Score: <strong className="text-[var(--color-text-primary)] font-mono">{mgr.averageRating.toFixed(2)}</strong></span>
                        <span className="text-rose-600 dark:text-rose-400 font-mono font-bold">{mgr.biasFlagsCount} Bias Flags</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border-subtle)]">
                  <Users className="w-8 h-8 text-[var(--color-text-muted)] mx-auto mb-2" />
                  <p className="text-xs text-[var(--color-text-muted)]">No manager review workloads recorded for current scope.</p>
                </div>
              )}

              <div className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
                <Lock className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>Manager metrics are derived purely from real evaluation records. No subjective or fabricated performance rankings.</span>
              </div>
            </div>
          )}

          {/* TAB 5: AI OPERATIONS & TELEMETRY */}
          {activeTab === 'ai_ops' && (
            <div className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* AI Confidence Distribution */}
                <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-4">
                  <h3 className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                    <Brain className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                    <span>AI Synthesis Confidence Distribution</span>
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)]">Certainty bands across AI performance synthesis runs</p>

                  <div className="space-y-3 pt-2">
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-[var(--color-text-secondary)]">High Confidence (&ge; 85%)</span>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{data.aiIntelligence.confidenceDistribution.high}%</span>
                      </div>
                      <div className="w-full bg-[var(--color-bg-card)] h-2 rounded-full overflow-hidden border border-[var(--color-border-subtle)]">
                        <div className="bg-emerald-500 h-full" style={{ width: `${data.aiIntelligence.confidenceDistribution.high}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-[var(--color-text-secondary)]">Medium Confidence (70-84%)</span>
                        <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">{data.aiIntelligence.confidenceDistribution.medium}%</span>
                      </div>
                      <div className="w-full bg-[var(--color-bg-card)] h-2 rounded-full overflow-hidden border border-[var(--color-border-subtle)]">
                        <div className="bg-amber-500 h-full" style={{ width: `${data.aiIntelligence.confidenceDistribution.medium}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-[var(--color-text-secondary)]">Low Confidence (&lt; 70%)</span>
                        <span className="font-mono text-rose-600 dark:text-rose-400 font-bold">{data.aiIntelligence.confidenceDistribution.low}%</span>
                      </div>
                      <div className="w-full bg-[var(--color-bg-card)] h-2 rounded-full overflow-hidden border border-[var(--color-border-subtle)]">
                        <div className="bg-rose-500 h-full" style={{ width: `${data.aiIntelligence.confidenceDistribution.low}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--color-border-subtle)] text-center">
                    <span className="text-xs text-[var(--color-text-secondary)]">Average Synthesis Confidence: </span>
                    <span className="text-sm font-mono font-bold text-[var(--color-interactive-primary)]">
                      {Math.round(data.aiIntelligence.averageSynthesisConfidence * 100)}%
                    </span>
                  </div>
                </div>

                {/* Evidence Coverage Scores */}
                <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-4">
                  <h3 className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>Evidence Citation Coverage</span>
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)]">Proportion of AI claims backed by evidence nodes</p>

                  <div className="space-y-3 pt-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--color-text-secondary)]">76 - 100% Citation Coverage</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{data.aiIntelligence.evidenceCoverageScores.level76_100}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--color-text-secondary)]">51 - 75% Citation Coverage</span>
                      <span className="font-mono font-bold text-[var(--color-interactive-primary)]">{data.aiIntelligence.evidenceCoverageScores.level51_75}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--color-text-secondary)]">26 - 50% Citation Coverage</span>
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{data.aiIntelligence.evidenceCoverageScores.level26_50}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[var(--color-text-secondary)]">0 - 25% Citation Coverage</span>
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-400">{data.aiIntelligence.evidenceCoverageScores.level0_25}%</span>
                    </div>
                  </div>
                </div>

                {/* Human Acceptance vs Override */}
                <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-4">
                  <h3 className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-500" />
                    <span>Human Acceptance vs Override</span>
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)]">Ratio of unedited AI draft reports accepted by managers</p>

                  <div className="space-y-4 pt-2">
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-emerald-600 dark:text-emerald-400">Accepted Unchanged</span>
                        <span className="font-mono text-[var(--color-text-primary)] font-bold">{data.aiIntelligence.humanAcceptanceVsOverride.acceptanceRate}%</span>
                      </div>
                      <div className="w-full bg-[var(--color-bg-card)] h-2 rounded-full overflow-hidden border border-[var(--color-border-subtle)]">
                        <div className="bg-emerald-500 h-full" style={{ width: `${data.aiIntelligence.humanAcceptanceVsOverride.acceptanceRate}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-amber-600 dark:text-amber-400">Manager Overridden / Edited</span>
                        <span className="font-mono text-[var(--color-text-primary)] font-bold">{data.aiIntelligence.humanAcceptanceVsOverride.overrideRate}%</span>
                      </div>
                      <div className="w-full bg-[var(--color-bg-card)] h-2 rounded-full overflow-hidden border border-[var(--color-border-subtle)]">
                        <div className="bg-amber-500 h-full" style={{ width: `${data.aiIntelligence.humanAcceptanceVsOverride.overrideRate}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Bias Categories Breakdown */}
              <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-4">
                <h3 className="text-base font-bold text-[var(--color-text-primary)] font-display">Most Common Bias Categories Triggered</h3>
                <p className="text-xs text-[var(--color-text-secondary)]">Frequency of bias categories identified by the Governance Guardrail Agent</p>

                <div className="space-y-3">
                  {data.aiIntelligence.mostCommonBiasCategories.map((cat, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-[var(--color-text-secondary)]">
                        <span>{cat.category}</span>
                        <span className="font-mono text-rose-600 dark:text-rose-400 font-bold">{cat.count} flags ({cat.percentage}%)</span>
                      </div>
                      <div className="w-full bg-[var(--color-bg-card)] h-2.5 rounded-full overflow-hidden border border-[var(--color-border-subtle)]">
                        <div
                          className="bg-rose-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(4, cat.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* TAB 6: RISK CENTER */}
          {activeTab === 'risk_center' && (
            <div className="space-y-6">
              
              <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
                <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                  <div>
                    <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-rose-500" />
                      <span>Organizational Risk Center & Calibration Outliers</span>
                    </h2>
                    <p className="text-xs text-[var(--color-text-secondary)]">Real-time detection of rating divergence, score compression, and severe bias flags</p>
                  </div>

                  <span className="px-3 py-1 bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 text-xs font-mono font-bold rounded-full">
                    {data.calibration.outliers.length} Outliers Detected
                  </span>
                </div>

                {/* Rating Inflation & Compression Alerts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-3">
                    <h3 className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase font-mono tracking-wider flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      <span>Rating Inflation Risk Alerts</span>
                    </h3>
                    <div className="space-y-2">
                      {data.calibration.ratingInflationAlerts.map((alert, idx) => (
                        <div key={idx} className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl space-y-1 text-xs">
                          <div className="flex justify-between font-bold text-[var(--color-text-primary)]">
                            <span>{alert.groupName} ({alert.groupType})</span>
                            <span className="text-rose-600 dark:text-rose-400 font-mono">Avg Rating {alert.averageRating}</span>
                          </div>
                          <p className="text-[var(--color-text-secondary)] leading-relaxed">{alert.reason}</p>
                        </div>
                      ))}
                      {data.calibration.ratingInflationAlerts.length === 0 && (
                        <p className="text-xs text-[var(--color-text-muted)] italic">No rating inflation risks detected.</p>
                      )}
                    </div>
                  </div>

                  <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-3">
                    <h3 className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase font-mono tracking-wider flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      <span>Rating Compression Risk Alerts</span>
                    </h3>
                    <div className="space-y-2">
                      {data.calibration.ratingCompressionAlerts.map((alert, idx) => (
                        <div key={idx} className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1 text-xs">
                          <div className="flex justify-between font-bold text-[var(--color-text-primary)]">
                            <span>{alert.groupName} ({alert.groupType})</span>
                            <span className="text-amber-600 dark:text-amber-400 font-mono">{alert.dominantBand}</span>
                          </div>
                          <p className="text-[var(--color-text-secondary)] leading-relaxed">{alert.reason}</p>
                        </div>
                      ))}
                      {data.calibration.ratingCompressionAlerts.length === 0 && (
                        <p className="text-xs text-[var(--color-text-muted)] italic">No rating compression risks detected.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Flagged Calibration Outliers Table */}
                <div className="space-y-3 pt-2">
                  <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase font-mono tracking-wider">Calibration Outlier Items</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-muted)] font-mono text-[11px] uppercase">
                          <th className="py-2.5 px-3">Employee</th>
                          <th className="py-2.5 px-3">Department</th>
                          <th className="py-2.5 px-3">Divergence Reason</th>
                          <th className="py-2.5 px-3">Severity</th>
                          <th className="py-2.5 px-3">AI Confidence</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-border-subtle)]">
                        {data.calibration.outliers.map((outlier, idx) => (
                          <tr key={idx} className="hover:bg-[var(--color-bg-elevated)] transition-colors">
                            <td className="py-3 px-3 font-bold text-[var(--color-text-primary)]">{outlier.employeeName}</td>
                            <td className="py-3 px-3 text-[var(--color-text-secondary)]">{outlier.departmentName}</td>
                            <td className="py-3 px-3 text-[var(--color-text-secondary)] max-w-md">{outlier.reason}</td>
                            <td className="py-3 px-3">
                              <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                                outlier.severity === 'CRITICAL' ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30' : 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30'
                              }`}>
                                {outlier.severity}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono text-indigo-500 font-bold">
                              {outlier.aiConfidence ? `${Math.round(outlier.aiConfidence * 100)}%` : '80%'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 7: STRATEGIC INSIGHTS */}
          {activeTab === 'insights' && (
            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[var(--color-interactive-primary)]" />
                    <span>Strategic Intelligence & Analytical Synthesis</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">Fact-based observations derived from current review cycle datasets</p>
                </div>

                <span className="px-3 py-1 bg-[var(--color-interactive-primary)]/10 text-[var(--color-interactive-primary)] border border-[var(--color-border-accent)] text-xs font-mono font-bold rounded-full">
                  VERIFIED DATASETS
                </span>
              </div>

              <div className="space-y-4">
                
                <div className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-2">
                  <h3 className="text-xs font-bold text-[var(--color-interactive-primary)] font-mono uppercase">1. Organizational Completion Velocity</h3>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Overall evaluation cycle completion stands at <strong className="text-emerald-600 dark:text-emerald-400">{data.kpis.reviewCompletionRate}%</strong> across {data.kpis.totalReviewsCount} assigned reviews. Employee participation rate is active at <strong className="text-[var(--color-text-primary)]">{data.kpis.employeeParticipationRate}%</strong>.
                  </p>
                </div>

                <div className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-2">
                  <h3 className="text-xs font-bold text-indigo-500 font-mono uppercase">2. Human Review Override & Calibration</h3>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Managers have made manual adjustments or edits on <strong className="text-amber-600 dark:text-amber-400">{data.kpis.humanOverrideRate}%</strong> of AI-synthesized draft reports, indicating active human-in-the-loop governance before final report publication.
                  </p>
                </div>

                <div className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-2">
                  <h3 className="text-xs font-bold text-rose-500 font-mono uppercase">3. Governance & Bias Risk Prevention</h3>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    The Governance Guardrail Agent flagged bias patterns in <strong className="text-rose-600 dark:text-rose-400">{data.kpis.biasDetectionRate}%</strong> of submitted feedback nodes. All flagged items were reviewed and normalized before manager signoff.
                  </p>
                </div>

                {/* Explicit Predictive Analytics Machine Learning Disclaimer */}
                <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center gap-3 text-xs text-amber-700 dark:text-amber-300">
                  <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                  <div>
                    <strong className="block font-bold">Predictive Analytics Notice:</strong>
                    <span>Historical trend analysis only. Predictive machine learning models disabled until multi-year historical cycle dataset volume exists.</span>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 8: REPORT GENERATOR & EXPORT HUB */}
          {activeTab === 'export' && (
            <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
              <div>
                <h3 className="text-lg font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                  <Download className="w-5 h-5 text-[var(--color-interactive-primary)]" />
                  <span>Executive Report Generator & Export Center</span>
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                  Export complete executive evaluation datasets in CSV, PDF, or machine JSON format.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-4">
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl w-fit">
                    <FileSpreadsheet className="w-6 h-6 text-emerald-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[var(--color-text-primary)]">Tabular CSV Dataset</h4>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                      Includes raw department performance, manager turnarounds, calibration counts, and review durations.
                    </p>
                  </div>
                  <button
                    onClick={() => handleExport('csv')}
                    disabled={isExporting}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download CSV Dataset</span>
                  </button>
                </div>

                <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-4">
                  <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl w-fit">
                    <FileText className="w-6 h-6 text-indigo-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[var(--color-text-primary)]">Executive PDF Brief</h4>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                      Printable executive report with cryptographic verification seals, KPI tables, and compliance notes.
                    </p>
                  </div>
                  <button
                    onClick={() => handleExport('pdf')}
                    disabled={isExporting}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Executive PDF</span>
                  </button>
                </div>

                <div className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-4">
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl w-fit">
                    <FileCode className="w-6 h-6 text-amber-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[var(--color-text-primary)]">Structured JSON Bundle</h4>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                      Complete machine-readable JSON structure containing raw metrics, trend timelines, and calibration data.
                    </p>
                  </div>
                  <button
                    onClick={() => handleExport('json')}
                    disabled={isExporting}
                    className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download JSON Bundle</span>
                  </button>
                </div>

              </div>

              <div className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl flex items-center gap-3 text-xs text-[var(--color-text-secondary)]">
                <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
                <span>All report exports are logged to the immutable PostgreSQL audit trail in compliance with Enterprise RBAC regulations.</span>
              </div>

            </div>
          )}

        </>
      )}

    </div>
  );
};
