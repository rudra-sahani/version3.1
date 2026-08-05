import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2, Users, Layers, Plus, Search, Archive, RefreshCw, Trash2, Edit3,
  UserCheck, AlertCircle, Sparkles, ChevronRight, CheckCircle2, ShieldAlert,
  Repeat, ArrowRight, User
} from 'lucide-react';
import { DepartmentRecord, UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { DepartmentCreateEditModal } from './DepartmentCreateEditModal.tsx';
import { ArchiveConfirmModal } from './ArchiveConfirmModal.tsx';
import { EmptyState } from './ui/EmptyState.tsx';
import { Skeleton, CardSkeleton } from './ui/Skeleton.tsx';
import { Button } from './ui/Button.tsx';

interface DepartmentDirectoryViewProps {
  currentUser: UserProfile;
  authToken: string;
  onNavigateToTeams?: (departmentId?: string) => void;
}

export const DepartmentDirectoryView: React.FC<DepartmentDirectoryViewProps> = ({
  currentUser,
  authToken,
  onNavigateToTeams
}) => {
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [editingDept, setEditingDept] = useState<DepartmentRecord | null>(null);
  const [selectedDeptForDetails, setSelectedDeptForDetails] = useState<DepartmentRecord | null>(null);

  // Archive / Restore / Delete confirm modal
  const [confirmModalState, setConfirmModalState] = useState<{
    isOpen: boolean;
    dept: DepartmentRecord | null;
    action: 'archive' | 'restore' | 'delete';
  }>({ isOpen: false, dept: null, action: 'archive' });

  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isSubmittingConfirm, setIsSubmittingConfirm] = useState<boolean>(false);

  const isOwnerOrHr = currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN';

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [deptData, empData] = await Promise.all([
        apiClient.get('/api/v1/departments?include_archived=true'),
        apiClient.get('/api/v1/users')
      ]);

      if (deptData.success && Array.isArray(deptData.data)) {
        setDepartments(deptData.data);
      }

      if (empData.success && Array.isArray(empData.data)) {
        setEmployees(empData.data);
      }
    } catch (err) {
      console.error('Error fetching departments data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [authToken]);

  // Filter departments
  const filteredDepartments = departments.filter(d => {
    const matchesSearch =
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.description && d.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (d.head_name && d.head_name.toLowerCase().includes(searchQuery.toLowerCase()));

    if (statusFilter === 'active') return matchesSearch && !d.is_archived;
    if (statusFilter === 'archived') return matchesSearch && d.is_archived;
    return matchesSearch;
  });

  // Calculate stats
  const activeDepts = departments.filter(d => !d.is_archived);
  const totalEmployeesInDepts = activeDepts.reduce((sum, d) => sum + d.employee_count, 0);
  const totalTeamsInDepts = activeDepts.reduce((sum, d) => sum + d.active_team_count, 0);
  const deptsWithoutHead = activeDepts.filter(d => !d.head_id);

  const handleConfirmAction = async () => {
    if (!confirmModalState.dept) return;
    const { dept, action } = confirmModalState;

    setIsSubmittingConfirm(true);
    setConfirmError(null);

    try {
      let data: any;
      if (action === 'archive') {
        data = await apiClient.post(`/api/v1/departments/${dept.id}/archive`);
      } else if (action === 'restore') {
        data = await apiClient.post(`/api/v1/departments/${dept.id}/restore`);
      } else if (action === 'delete') {
        data = await apiClient.delete(`/api/v1/departments/${dept.id}`);
      }

      if (data && data.success) {
        setConfirmModalState({ isOpen: false, dept: null, action: 'archive' });
        fetchData();
      } else {
        setConfirmError(data.error?.message || `Failed to ${action} department`);
      }
    } catch (err: any) {
      setConfirmError(err.message || 'Action failed');
    } finally {
      setIsSubmittingConfirm(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-64 flex items-center justify-center p-12 text-[var(--color-text-secondary)] text-sm font-mono">
        <div className="flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-cyan-500 animate-spin" />
          <span>Loading Department Hierarchy & Leadership Assignments...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      
      {/* Header & Quick Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-300 text-xs font-mono font-semibold mb-2">
            <Building2 className="w-3.5 h-3.5 text-cyan-500" />
            <span>Workforce Organizational Governance</span>
          </div>
          <h1 className="text-2xl font-black text-[var(--color-text-primary)] tracking-tight">Department Directory</h1>
          <p className="text-xs text-[var(--color-text-secondary)] max-w-xl mt-1">
            Model internal functional divisions, assign department heads, monitor team distribution, and review performance metrics.
          </p>
        </div>

        {isOwnerOrHr && (
          <button
            onClick={() => {
              setEditingDept(null);
              setIsCreateModalOpen(true);
            }}
            className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black rounded-2xl shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-2 shrink-0 self-start md:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Create Department</span>
          </button>
        )}
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-[var(--color-text-secondary)] text-xs font-mono uppercase">
            <span className="font-semibold">Active Departments</span>
            <Building2 className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="text-2xl font-black text-[var(--color-text-primary)]">{activeDepts.length}</div>
          <div className="text-[11px] text-[var(--color-text-muted)] font-mono">Total functional units</div>
        </div>

        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-[var(--color-text-secondary)] text-xs font-mono uppercase">
            <span className="font-semibold">Active Teams</span>
            <Layers className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-[var(--color-text-primary)]">{totalTeamsInDepts}</div>
          <div className="text-[11px] text-[var(--color-text-muted)] font-mono">Nested working groups</div>
        </div>

        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-[var(--color-text-secondary)] text-xs font-mono uppercase">
            <span className="font-semibold">Assigned Employees</span>
            <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-[var(--color-text-primary)]">{totalEmployeesInDepts}</div>
          <div className="text-[11px] text-[var(--color-text-muted)] font-mono">Across all department rosters</div>
        </div>

        <div className={`border rounded-2xl p-5 space-y-2 ${
          deptsWithoutHead.length > 0
            ? 'bg-amber-500/10 border-amber-500/30'
            : 'bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)]'
        }`}>
          <div className="flex items-center justify-between text-[var(--color-text-secondary)] text-xs font-mono uppercase">
            <span className="font-semibold">Depts Without Head</span>
            <ShieldAlert className={`w-4 h-4 ${deptsWithoutHead.length > 0 ? 'text-amber-500' : 'text-[var(--color-text-muted)]'}`} />
          </div>
          <div className={`text-2xl font-black ${deptsWithoutHead.length > 0 ? 'text-amber-500' : 'text-[var(--color-text-primary)]'}`}>
            {deptsWithoutHead.length}
          </div>
          <div className="text-[11px] text-[var(--color-text-muted)] font-mono">
            {deptsWithoutHead.length > 0 ? 'Leadership assignment needed' : 'All departments assigned'}
          </div>
        </div>
      </div>

      {/* Controls: Search & Status Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-[var(--color-bg-surface)] p-3 border border-[var(--color-border-subtle)] rounded-2xl">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search departments by name, description, or head..."
            className="w-full pl-10 pr-4 py-2 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl text-xs text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] focus:outline-none focus:border-cyan-500 transition-all font-sans"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-[var(--color-bg-card)] p-1 border border-[var(--color-border-subtle)] rounded-xl text-xs font-mono font-semibold">
          <button
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'active' ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-md' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            Active ({departments.filter(d => !d.is_archived).length})
          </button>
          <button
            onClick={() => setStatusFilter('archived')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'archived' ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-md' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            Archived ({departments.filter(d => d.is_archived).length})
          </button>
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'all' ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-md' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            All ({departments.length})
          </button>
        </div>
      </div>

      {/* Department Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
        </div>
      ) : filteredDepartments.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No departments found"
          description={
            searchQuery
              ? 'No departments match your search criteria. Try modifying your filter.'
              : "No departments created yet. Get started by creating your organization's first department."
          }
          primaryAction={
            isOwnerOrHr
              ? {
                  label: 'Create First Department',
                  onClick: () => {
                    setEditingDept(null);
                    setIsCreateModalOpen(true);
                  },
                  icon: Plus
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDepartments.map((dept) => (
            <motion.div
              key={dept.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-[var(--color-bg-surface)] border rounded-3xl p-6 shadow-xl flex flex-col justify-between space-y-5 transition-all hover:border-cyan-500/40 ${
                dept.is_archived ? 'opacity-60 border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]/40' : 'border-[var(--color-border-subtle)]'
              }`}
            >
              <div className="space-y-4">
                {/* Card Top Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] flex items-center justify-center text-cyan-500 shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[var(--color-text-primary)] group-hover:text-cyan-500 transition-colors">
                        {dept.name}
                      </h3>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold ${
                        dept.is_archived
                          ? 'bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300'
                          : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
                      }`}>
                        {dept.status}
                      </span>
                    </div>
                  </div>

                  {/* Actions dropdown or button cluster */}
                  {isOwnerOrHr && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingDept(dept);
                          setIsCreateModalOpen(true);
                        }}
                        title="Edit Department"
                        className="p-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-bg-elevated)] transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {dept.is_archived ? (
                        <button
                          onClick={() => setConfirmModalState({ isOpen: true, dept, action: 'restore' })}
                          title="Restore Department"
                          className="p-1.5 text-emerald-500 hover:text-emerald-400 rounded-lg hover:bg-emerald-500/10 transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmModalState({ isOpen: true, dept, action: 'archive' })}
                          title="Archive Department"
                          className="p-1.5 text-amber-500 hover:text-amber-400 rounded-lg hover:bg-amber-500/10 transition-colors cursor-pointer"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => setConfirmModalState({ isOpen: true, dept, action: 'delete' })}
                        title="Delete Department"
                        className="p-1.5 text-[var(--color-text-muted)] hover:text-red-500 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-[var(--color-text-secondary)] line-clamp-2 min-h-[2.25rem]">
                  {dept.description || 'No description provided.'}
                </p>

                {/* Department Head Section */}
                <div className="p-3 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-1">
                  <div className="text-[10px] uppercase font-mono font-bold text-[var(--color-text-muted)] tracking-wider">
                    Department Head
                  </div>
                  {dept.head_id ? (
                    <div className="flex items-center gap-2.5 pt-0.5">
                      <div className="w-6 h-6 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[10px] font-bold text-cyan-500 shrink-0">
                        {dept.head_name?.charAt(0) || 'H'}
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-semibold text-[var(--color-text-primary)] truncate">{dept.head_name}</div>
                        <div className="text-[10px] text-[var(--color-text-muted)] font-mono truncate">{dept.head_email}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-amber-500 font-medium pt-0.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Unassigned (Head needed)</span>
                    </div>
                  )}
                </div>

                {/* Metrics Stats Grid */}
                <div className="grid grid-cols-3 gap-2 text-center pt-1 font-mono">
                  <div className="p-2 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl">
                    <div className="text-sm font-black text-[var(--color-text-primary)]">{dept.employee_count}</div>
                    <div className="text-[10px] text-[var(--color-text-muted)]">Employees</div>
                  </div>
                  <div className="p-2 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl">
                    <div className="text-sm font-black text-indigo-500">{dept.active_team_count}</div>
                    <div className="text-[10px] text-[var(--color-text-muted)]">Teams</div>
                  </div>
                  <div className="p-2 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl">
                    <div className="text-sm font-black text-cyan-500">{dept.active_review_count}</div>
                    <div className="text-[10px] text-[var(--color-text-muted)]">Reviews</div>
                  </div>
                </div>
              </div>

              {/* View Details / Navigate to Teams */}
              <div className="pt-3 border-t border-[var(--color-border-subtle)] flex items-center justify-between gap-2">
                <button
                  onClick={() => setSelectedDeptForDetails(dept)}
                  className="text-xs font-bold text-cyan-500 hover:text-cyan-400 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>Department Roster</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>

                {onNavigateToTeams && (
                  <button
                    onClick={() => onNavigateToTeams(dept.id)}
                    className="text-[11px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>View Teams</span>
                    <ArrowRight className="w-3 h-3 text-indigo-500" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Department Create / Edit Modal */}
      <DepartmentCreateEditModal
        isOpen={isCreateModalOpen}
        department={editingDept}
        employees={employees}
        authToken={authToken}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingDept(null);
        }}
        onSuccess={() => {
          fetchData();
        }}
      />

      {/* Archive / Restore / Delete Confirmation Modal */}
      <ArchiveConfirmModal
        isOpen={confirmModalState.isOpen}
        title={
          confirmModalState.action === 'archive'
            ? `Archive Department "${confirmModalState.dept?.name}"?`
            : confirmModalState.action === 'restore'
            ? `Restore Department "${confirmModalState.dept?.name}"?`
            : `Delete Department "${confirmModalState.dept?.name}"?`
        }
        description={
          confirmModalState.action === 'archive'
            ? 'Archiving this department will preserve all employee performance history while hiding it from active organizational selection lists.'
            : confirmModalState.action === 'restore'
            ? 'Restoring this department will reactivate it across the organizational directory.'
            : 'Safe Delete: Department deletion will fail if teams or active employees are assigned.'
        }
        confirmLabel={
          confirmModalState.action === 'archive' ? 'Archive Department' : confirmModalState.action === 'restore' ? 'Restore Department' : 'Delete Department'
        }
        actionType={confirmModalState.action}
        isSubmitting={isSubmittingConfirm}
        errorMsg={confirmError}
        onClose={() => {
          setConfirmModalState({ isOpen: false, dept: null, action: 'archive' });
          setConfirmError(null);
        }}
        onConfirm={handleConfirmAction}
      />

      {/* Department Roster / Details Slide-over Drawer */}
      {selectedDeptForDetails && (
        <AnimatePresence>
          <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="bg-[var(--color-bg-surface)] border-l border-[var(--color-border-subtle)] w-full max-w-xl h-full flex flex-col shadow-2xl p-6 overflow-y-auto space-y-6"
            >
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] flex items-center justify-center text-cyan-500">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[var(--color-text-primary)]">{selectedDeptForDetails.name}</h2>
                    <span className="text-xs text-[var(--color-text-secondary)] font-mono">Department Overview & Assigned Workforce</span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedDeptForDetails(null)}
                  className="p-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-bg-elevated)] cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* Head info */}
              <div className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-2">
                <span className="text-[10px] uppercase font-mono font-bold text-[var(--color-text-muted)] tracking-wider">Department Head</span>
                {selectedDeptForDetails.head_id ? (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-xs font-bold text-cyan-500">
                      {selectedDeptForDetails.head_name?.charAt(0) || 'H'}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[var(--color-text-primary)]">{selectedDeptForDetails.head_name}</div>
                      <div className="text-[11px] text-[var(--color-text-secondary)] font-mono">{selectedDeptForDetails.head_email}</div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-amber-500 font-medium">No Department Head assigned.</p>
                )}
              </div>

              {/* Employee list for this dept */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-bold text-[var(--color-text-primary)] uppercase tracking-wider flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-500" />
                  <span>Assigned Employees ({selectedDeptForDetails.employee_count})</span>
                </h3>

                {employees.filter(e => e.department_id === selectedDeptForDetails.id).length === 0 ? (
                  <p className="text-xs text-[var(--color-text-muted)] p-4 border border-[var(--color-border-subtle)] rounded-xl text-center">
                    No employees directly assigned to this department yet.
                  </p>
                ) : (
                  <div className="border border-[var(--color-border-subtle)] rounded-2xl divide-y divide-[var(--color-border-subtle)] bg-[var(--color-bg-card)]">
                    {employees.filter(e => e.department_id === selectedDeptForDetails.id).map(emp => (
                      <div key={emp.id} className="p-3 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-xs font-bold text-[var(--color-text-primary)]">
                            {emp.full_name.charAt(0)}
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[var(--color-text-primary)]">{emp.full_name}</div>
                            <div className="text-[11px] text-[var(--color-text-secondary)] font-mono">{emp.job_title || emp.role} • {emp.email}</div>
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] font-mono">
                          {emp.team_name || 'No Team'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[var(--color-border-subtle)] flex justify-end">
                <button
                  onClick={() => setSelectedDeptForDetails(null)}
                  className="px-4 py-2 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] text-xs font-bold text-[var(--color-text-primary)] border border-[var(--color-border-subtle)] rounded-xl cursor-pointer"
                >
                  Close Panel
                </button>
              </div>
            </motion.div>
          </div>
        </AnimatePresence>
      )}

    </div>
  );
};
