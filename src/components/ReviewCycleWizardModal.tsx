import React, { useState, useEffect } from 'react';
import { 
  X, Check, ArrowRight, ArrowLeft, Calendar, Users, Building2, Layers, 
  FileText, CheckCircle2, Sparkles, Sliders, Shield, AlertCircle
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';

interface ReviewCycleWizardModalProps {
  currentUser: UserProfile;
  authToken: string;
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export const ReviewCycleWizardModal: React.FC<ReviewCycleWizardModalProps> = ({
  currentUser,
  authToken,
  isOpen,
  onClose,
  onCreated
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Departments, Teams, Employees metadata for scope selection
  const [departments, setDepartments] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);

  // Wizard Form State
  // Step 1
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [reviewType, setReviewType] = useState<string>('ANNUAL');

  // Step 2
  const [scopeType, setScopeType] = useState<'ORGANIZATION' | 'DEPARTMENTS' | 'TEAMS' | 'EMPLOYEES'>('ORGANIZATION');
  const [selectedDeptIds, setSelectedDeptIds] = useState<string[]>([]);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  // Step 3
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selfReviewDeadline, setSelfReviewDeadline] = useState<string>('');
  const [peerReviewDeadline, setPeerReviewDeadline] = useState<string>('');
  const [managerReviewDeadline, setManagerReviewDeadline] = useState<string>('');
  const [aiProcessingWindow, setAiProcessingWindow] = useState<string>('');
  const [finalApprovalDeadline, setFinalApprovalDeadline] = useState<string>('');

  // Step 4
  const [feedbackSources, setFeedbackSources] = useState<Record<string, boolean>>({
    SELF_ASSESSMENT: true,
    PEER_FEEDBACK: true,
    MANAGER_FEEDBACK: true,
    GOALS: true,
    PROJECT_OUTCOMES: true,
    MEETING_NOTES: true,
    CUSTOMER_FEEDBACK: false
  });

  // Step 5
  const [autoAssignManagers, setAutoAssignManagers] = useState<boolean>(true);
  const [autoAssignPeers, setAutoAssignPeers] = useState<boolean>(true);
  const [autoAssignHr, setAutoAssignHr] = useState<boolean>(true);
  const [allowManualOverrides, setAllowManualOverrides] = useState<boolean>(true);

  useEffect(() => {
    if (isOpen) {
      fetchMetadata();
      // Set sensible default deadlines relative to start date
      const today = new Date();
      const addDays = (d: Date, days: number) => {
        const copy = new Date(d);
        copy.setDate(copy.getDate() + days);
        return copy.toISOString().split('T')[0];
      };
      setStartDate(today.toISOString().split('T')[0]);
      setSelfReviewDeadline(addDays(today, 7));
      setPeerReviewDeadline(addDays(today, 14));
      setManagerReviewDeadline(addDays(today, 21));
      setAiProcessingWindow(addDays(today, 24));
      setFinalApprovalDeadline(addDays(today, 28));
    }
  }, [isOpen]);

  const fetchMetadata = async () => {
    try {
      const [dData, tData, eData] = await Promise.all([
        apiClient.get('/api/v1/departments'),
        apiClient.get('/api/v1/teams'),
        apiClient.get('/api/v1/users')
      ]);
      if (dData.success) setDepartments(dData.data || []);
      if (tData.success) setTeams(tData.data || []);
      if (eData.success) setEmployees(eData.data || []);
    } catch (err) {
      console.error('Failed to fetch wizard metadata:', err);
    }
  };

  if (!isOpen) return null;

  // Calculate estimated count based on scope
  const calculateEstimatedEmployees = () => {
    if (scopeType === 'ORGANIZATION') return employees.length;
    if (scopeType === 'DEPARTMENTS') {
      const deptSet = new Set(selectedDeptIds);
      return employees.filter(e => e.department_id && deptSet.has(e.department_id)).length;
    }
    if (scopeType === 'TEAMS') {
      const teamSet = new Set(selectedTeamIds);
      return employees.filter(e => e.team_id && teamSet.has(e.team_id)).length;
    }
    if (scopeType === 'EMPLOYEES') return selectedUserIds.length;
    return employees.length;
  };

  const handleSubmitWizard = async (status: 'DRAFT' | 'ACTIVE') => {
    if (!name.trim()) {
      setErrorMessage('Please enter a review cycle name.');
      setCurrentStep(1);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const activeSources = Object.keys(feedbackSources).filter(k => feedbackSources[k]);

    try {
      const data = await apiClient.post('/api/v1/review-cycles', {
        name,
        description,
        review_type: reviewType,
        scope_type: scopeType,
        target_department_ids: selectedDeptIds,
        target_team_ids: selectedTeamIds,
        target_user_ids: selectedUserIds,
        start_date: startDate,
        self_review_deadline: selfReviewDeadline,
        peer_review_deadline: peerReviewDeadline,
        manager_review_deadline: managerReviewDeadline,
        ai_processing_window: aiProcessingWindow,
        final_approval_deadline: finalApprovalDeadline,
        feedback_sources: activeSources,
        reviewer_assignments: {
          autoAssignManagers,
          autoAssignPeers,
          autoAssignHr,
          allowManualOverrides
        }
      });

      if (!data.success) {
        throw new Error(data.error?.message || 'Failed to create review cycle');
      }

      const cycleId = data.data.cycle.id;

      if (status === 'ACTIVE') {
        await apiClient.post(`/api/v1/review-cycles/${cycleId}/launch`);
      }

      onCreated();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Error executing review cycle creation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--color-bg-overlay)] backdrop-blur-md overflow-y-auto">
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-strong)] rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden my-8 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-card)]">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[var(--color-interactive-primary)]" />
              <h2 className="text-xl font-bold font-display text-[var(--color-text-primary)]">
                Enterprise Review Cycle Builder
              </h2>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
              Configure cycle scope, timeline, feedback channels, and reviewer logic.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Steps Header */}
        <div className="px-6 py-3 bg-[var(--color-bg-card)] border-b border-[var(--color-border-subtle)]">
          <div className="grid grid-cols-6 gap-2 text-center">
            {[
              { num: 1, label: 'Info' },
              { num: 2, label: 'Scope' },
              { num: 3, label: 'Timeline' },
              { num: 4, label: 'Sources' },
              { num: 5, label: 'Reviewers' },
              { num: 6, label: 'Summary' }
            ].map((s) => (
              <button
                key={s.num}
                onClick={() => setCurrentStep(s.num)}
                className={`py-1.5 px-1 rounded-lg font-mono text-[11px] font-bold transition-all cursor-pointer ${
                  currentStep === s.num
                    ? 'bg-[var(--color-interactive-primary)] text-slate-950 shadow-sm'
                    : currentStep > s.num
                    ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                    : 'bg-[var(--color-bg-surface)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {s.num}. {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {errorMessage && (
            <div className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl text-rose-600 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* STEP 1: CYCLE INFORMATION */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                Step 1: Review Cycle Information
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-mono font-semibold text-[var(--color-text-secondary)] mb-1">
                    Cycle Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Q3 2026 Engineering & Product Performance Review"
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-interactive-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-semibold text-[var(--color-text-secondary)] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe objectives, focus areas, and guidelines for this review period..."
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-interactive-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-semibold text-[var(--color-text-secondary)] mb-1">
                    Review Type
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { id: 'ANNUAL', label: 'Annual Review' },
                      { id: 'QUARTERLY', label: 'Quarterly Review' },
                      { id: 'MONTHLY', label: 'Monthly Check-in' },
                      { id: 'PROBATION', label: 'Probation Review' },
                      { id: 'PROMOTION', label: 'Promotion Evaluation' },
                      { id: 'CUSTOM', label: 'Custom Cycle' }
                    ].map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => setReviewType(type.id)}
                        className={`p-2.5 rounded-xl text-xs font-semibold text-left transition-all border cursor-pointer ${
                          reviewType === type.id
                            ? 'bg-[var(--color-interactive-primary)]/10 border-[var(--color-interactive-primary)] text-[var(--color-interactive-primary)]'
                            : 'bg-[var(--color-bg-card)] border-[var(--color-border-strong)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: SELECT SCOPE */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                Step 2: Target Scope Selection
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: 'ORGANIZATION', label: 'Entire Org', icon: Building2 },
                  { id: 'DEPARTMENTS', label: 'Departments', icon: Layers },
                  { id: 'TEAMS', label: 'Teams', icon: Users },
                  { id: 'EMPLOYEES', label: 'Specific Employees', icon: Users }
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setScopeType(s.id as any)}
                      className={`p-3 rounded-xl text-xs font-semibold text-center transition-all border flex flex-col items-center gap-2 cursor-pointer ${
                        scopeType === s.id
                          ? 'bg-[var(--color-interactive-primary)]/10 border-[var(--color-interactive-primary)] text-[var(--color-interactive-primary)]'
                          : 'bg-[var(--color-bg-card)] border-[var(--color-border-strong)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      {s.label}
                    </button>
                  );
                })}
              </div>

              {/* Department Multi-Select */}
              {scopeType === 'DEPARTMENTS' && (
                <div className="space-y-2 bg-[var(--color-bg-card)] p-4 rounded-xl border border-[var(--color-border-strong)]">
                  <div className="text-xs font-mono font-bold text-[var(--color-text-secondary)]">Select Target Departments</div>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {departments.map((d) => (
                      <label key={d.id} className="flex items-center gap-2 text-xs text-[var(--color-text-primary)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedDeptIds.includes(d.id)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedDeptIds([...selectedDeptIds, d.id]);
                            else setSelectedDeptIds(selectedDeptIds.filter(id => id !== d.id));
                          }}
                          className="rounded border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-interactive-primary)] focus:ring-0"
                        />
                        <span>{d.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Team Multi-Select */}
              {scopeType === 'TEAMS' && (
                <div className="space-y-2 bg-[var(--color-bg-card)] p-4 rounded-xl border border-[var(--color-border-strong)]">
                  <div className="text-xs font-mono font-bold text-[var(--color-text-secondary)]">Select Target Teams</div>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {teams.map((t) => (
                      <label key={t.id} className="flex items-center gap-2 text-xs text-[var(--color-text-primary)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedTeamIds.includes(t.id)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedTeamIds([...selectedTeamIds, t.id]);
                            else setSelectedTeamIds(selectedTeamIds.filter(id => id !== t.id));
                          }}
                          className="rounded border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-interactive-primary)] focus:ring-0"
                        />
                        <span>{t.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Employee Multi-Select */}
              {scopeType === 'EMPLOYEES' && (
                <div className="space-y-2 bg-[var(--color-bg-card)] p-4 rounded-xl border border-[var(--color-border-strong)]">
                  <div className="text-xs font-mono font-bold text-[var(--color-text-secondary)]">Select Target Employees</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {employees.map((e) => (
                      <label key={e.id} className="flex items-center gap-2 text-xs text-[var(--color-text-primary)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedUserIds.includes(e.id)}
                          onChange={(evt) => {
                            if (evt.target.checked) setSelectedUserIds([...selectedUserIds, e.id]);
                            else setSelectedUserIds(selectedUserIds.filter(id => id !== e.id));
                          }}
                          className="rounded border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-interactive-primary)] focus:ring-0"
                        />
                        <span>{e.full_name} ({e.job_title || 'Employee'})</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-[var(--color-interactive-primary)]/10 p-3 rounded-xl border border-[var(--color-border-accent)] text-xs text-[var(--color-interactive-primary)]">
                Target Employee Count: <span className="font-bold">{calculateEstimatedEmployees()} Employees</span> will be assigned to this review cycle.
              </div>
            </div>
          )}

          {/* STEP 3: TIMELINE */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                Step 3: Review Timeline Configuration
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono font-semibold text-[var(--color-text-secondary)] mb-1">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-interactive-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-semibold text-[var(--color-text-secondary)] mb-1">Self Review Deadline</label>
                  <input
                    type="date"
                    value={selfReviewDeadline}
                    onChange={(e) => setSelfReviewDeadline(e.target.value)}
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-interactive-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-semibold text-[var(--color-text-secondary)] mb-1">Peer Review Deadline</label>
                  <input
                    type="date"
                    value={peerReviewDeadline}
                    onChange={(e) => setPeerReviewDeadline(e.target.value)}
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-interactive-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-semibold text-[var(--color-text-secondary)] mb-1">Manager Review Deadline</label>
                  <input
                    type="date"
                    value={managerReviewDeadline}
                    onChange={(e) => setManagerReviewDeadline(e.target.value)}
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-interactive-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-semibold text-[var(--color-text-secondary)] mb-1">AI Processing Window</label>
                  <input
                    type="date"
                    value={aiProcessingWindow}
                    onChange={(e) => setAiProcessingWindow(e.target.value)}
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-interactive-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-semibold text-[var(--color-text-secondary)] mb-1">Final Approval Deadline</label>
                  <input
                    type="date"
                    value={finalApprovalDeadline}
                    onChange={(e) => setFinalApprovalDeadline(e.target.value)}
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-interactive-primary)]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: FEEDBACK SOURCES */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                Step 4: Enable Feedback Sources
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key: 'SELF_ASSESSMENT', title: 'Self Assessment', desc: 'Employee self-reflection on achievements, learnings, and goals.' },
                  { key: 'PEER_FEEDBACK', title: 'Peer Review', desc: 'Feedback collected from cross-functional team peers.' },
                  { key: 'MANAGER_FEEDBACK', title: 'Manager Review', desc: 'Direct manager performance evaluation and coaching notes.' },
                  { key: 'GOALS', title: 'Goals / KPIs', desc: 'Quantitative goal achievement metrics and status.' },
                  { key: 'PROJECT_OUTCOMES', title: 'Project Outcomes', desc: 'Deliverables, code commits, and project retrospectives.' },
                  { key: 'MEETING_NOTES', title: 'Meeting Notes', desc: 'Weekly 1:1 notes, sprint check-ins, and performance logs.' },
                  { key: 'CUSTOMER_FEEDBACK', title: 'Customer Feedback (Future-Ready)', desc: 'Client NPS and external stakeholder testimonials.' }
                ].map((item) => (
                  <div
                    key={item.key}
                    onClick={() => setFeedbackSources({ ...feedbackSources, [item.key]: !feedbackSources[item.key] })}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      feedbackSources[item.key]
                        ? 'bg-[var(--color-interactive-primary)]/10 border-[var(--color-interactive-primary)] text-[var(--color-text-primary)]'
                        : 'bg-[var(--color-bg-card)] border-[var(--color-border-strong)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-xs font-display">{item.title}</span>
                      <input
                        type="checkbox"
                        checked={feedbackSources[item.key]}
                        onChange={() => {}}
                        className="rounded border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-interactive-primary)] focus:ring-0"
                      />
                    </div>
                    <p className="text-[11px] text-[var(--color-text-secondary)] leading-tight">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5: REVIEWER ASSIGNMENT */}
          {currentStep === 5 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                Step 5: Reviewer Assignment Rules
              </h3>

              <div className="space-y-3 bg-[var(--color-bg-card)] p-4 rounded-xl border border-[var(--color-border-strong)]">
                <label className="flex items-center justify-between text-xs text-[var(--color-text-primary)] cursor-pointer">
                  <div>
                    <div className="font-bold">Auto-Assign Direct Managers</div>
                    <div className="text-[11px] text-[var(--color-text-secondary)]">Map direct report relationship directly from organizational chart hierarchy.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoAssignManagers}
                    onChange={(e) => setAutoAssignManagers(e.target.checked)}
                    className="rounded border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-interactive-primary)] focus:ring-0"
                  />
                </label>

                <div className="border-t border-[var(--color-border-subtle)] pt-3" />

                <label className="flex items-center justify-between text-xs text-[var(--color-text-primary)] cursor-pointer">
                  <div>
                    <div className="font-bold">Auto-Assign Team Peers</div>
                    <div className="text-[11px] text-[var(--color-text-secondary)]">Randomly or algorithmically select 2 peers from the same team or department.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoAssignPeers}
                    onChange={(e) => setAutoAssignPeers(e.target.checked)}
                    className="rounded border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-interactive-primary)] focus:ring-0"
                  />
                </label>

                <div className="border-t border-[var(--color-border-subtle)] pt-3" />

                <label className="flex items-center justify-between text-xs text-[var(--color-text-primary)] cursor-pointer">
                  <div>
                    <div className="font-bold">Auto-Assign HR Governance Reviewers</div>
                    <div className="text-[11px] text-[var(--color-text-secondary)]">Assign HR Admins to human review queue for governance check before finalization.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoAssignHr}
                    onChange={(e) => setAutoAssignHr(e.target.checked)}
                    className="rounded border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-interactive-primary)] focus:ring-0"
                  />
                </label>

                <div className="border-t border-[var(--color-border-subtle)] pt-3" />

                <label className="flex items-center justify-between text-xs text-[var(--color-text-primary)] cursor-pointer">
                  <div>
                    <div className="font-bold">Allow Manual Overrides</div>
                    <div className="text-[11px] text-[var(--color-text-secondary)]">Enable managers and HR to manually adjust reviewer assignments.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={allowManualOverrides}
                    onChange={(e) => setAllowManualOverrides(e.target.checked)}
                    className="rounded border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-interactive-primary)] focus:ring-0"
                  />
                </label>
              </div>
            </div>
          )}

          {/* STEP 6: SUMMARY & CONFIRMATION */}
          {currentStep === 6 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold font-display text-[var(--color-text-primary)] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--color-interactive-primary)]" />
                Step 6: Review Summary & Confirmation
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[var(--color-bg-card)] p-4 rounded-xl border border-[var(--color-border-strong)] space-y-2 text-xs">
                  <div className="text-[var(--color-text-muted)] uppercase font-mono text-[10px]">General Info</div>
                  <div className="font-bold font-display text-[var(--color-text-primary)]">{name || 'Untitled Cycle'}</div>
                  <div className="text-[var(--color-text-secondary)]">{description || 'No description provided.'}</div>
                  <div className="text-[var(--color-interactive-primary)] font-mono text-[11px]">Type: {reviewType}</div>
                </div>

                <div className="bg-[var(--color-bg-card)] p-4 rounded-xl border border-[var(--color-border-strong)] space-y-2 text-xs">
                  <div className="text-[var(--color-text-muted)] uppercase font-mono text-[10px]">Scope & Targets</div>
                  <div className="font-bold text-[var(--color-text-primary)]">Scope: {scopeType}</div>
                  <div className="text-emerald-500 font-mono text-[11px]">
                    Target Employees: {calculateEstimatedEmployees()} Employees
                  </div>
                </div>

                <div className="bg-[var(--color-bg-card)] p-4 rounded-xl border border-[var(--color-border-strong)] space-y-2 text-xs">
                  <div className="text-[var(--color-text-muted)] uppercase font-mono text-[10px]">Timeline</div>
                  <div>Start Date: <span className="font-mono text-[var(--color-text-primary)]">{startDate}</span></div>
                  <div>Self Deadline: <span className="font-mono text-[var(--color-text-primary)]">{selfReviewDeadline}</span></div>
                  <div>Approval Deadline: <span className="font-mono text-[var(--color-text-primary)]">{finalApprovalDeadline}</span></div>
                </div>

                <div className="bg-[var(--color-bg-card)] p-4 rounded-xl border border-[var(--color-border-strong)] space-y-2 text-xs">
                  <div className="text-[var(--color-text-muted)] uppercase font-mono text-[10px]">AI Pipeline Processing</div>
                  <div>Estimated Processing Window: <span className="font-mono text-[var(--color-text-primary)]">{aiProcessingWindow}</span></div>
                  <div className="text-[var(--color-interactive-primary)] text-[11px]">
                    Auto-synthesis triggered after feedback submission window closes.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-6 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-card)] flex items-center justify-between">
          <button
            type="button"
            onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
            disabled={currentStep === 1 || isSubmitting}
            className="px-4 py-2.5 rounded-xl bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-elevated)] text-xs font-semibold disabled:opacity-50 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>

          {currentStep < 6 ? (
            <button
              type="button"
              onClick={() => setCurrentStep(currentStep + 1)}
              className="px-6 py-2.5 rounded-xl bg-[var(--color-interactive-primary)] text-slate-950 hover:bg-[var(--color-interactive-hover)] font-bold text-xs shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
            >
              Next Step
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleSubmitWizard('DRAFT')}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] border border-[var(--color-border-strong)] hover:bg-[var(--color-bg-elevated)] text-xs font-semibold transition-all cursor-pointer"
              >
                Save as Draft
              </button>

              <button
                type="button"
                onClick={() => handleSubmitWizard('ACTIVE')}
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-[var(--color-interactive-primary)] text-slate-950 hover:bg-[var(--color-interactive-hover)] font-bold text-xs shadow-lg transition-all flex items-center gap-2 cursor-pointer"
              >
                {isSubmitting ? 'Creating Cycle...' : 'Launch Review Cycle'}
                <Check className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
