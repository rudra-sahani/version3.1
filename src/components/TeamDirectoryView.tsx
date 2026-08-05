import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Layers, Users, Plus, Search, Archive, RefreshCw, Trash2, Edit3,
  Building2, AlertCircle, Sparkles, ChevronRight, CheckCircle2, ShieldAlert,
  UserCheck, ArrowRight
} from 'lucide-react';
import { TeamRecord, DepartmentRecord, UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { TeamCreateEditModal } from './TeamCreateEditModal.tsx';
import { ArchiveConfirmModal } from './ArchiveConfirmModal.tsx';
import { EmptyState } from './ui/EmptyState.tsx';
import { Skeleton, CardSkeleton } from './ui/Skeleton.tsx';

interface TeamDirectoryViewProps {
  currentUser: UserProfile;
  authToken: string;
  initialDepartmentId?: string;
  onNavigateToDesignations?: () => void;
}

export const TeamDirectoryView: React.FC<TeamDirectoryViewProps> = ({
  currentUser,
  authToken,
  initialDepartmentId,
  onNavigateToDesignations
}) => {
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [departmentFilter, setDepartmentFilter] = useState<string>(initialDepartmentId || 'all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [editingTeam, setEditingTeam] = useState<TeamRecord | null>(null);

  // Archive / Restore / Delete confirm modal
  const [confirmModalState, setConfirmModalState] = useState<{
    isOpen: boolean;
    team: TeamRecord | null;
    action: 'archive' | 'restore' | 'delete';
  }>({ isOpen: false, team: null, action: 'archive' });

  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isSubmittingConfirm, setIsSubmittingConfirm] = useState<boolean>(false);

  const isOwnerOrHr = currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN';

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [teamData, deptData, empData] = await Promise.all([
        apiClient.get('/api/v1/teams?include_archived=true'),
        apiClient.get('/api/v1/departments'),
        apiClient.get('/api/v1/users')
      ]);

      if (teamData.success && Array.isArray(teamData.data)) {
        setTeams(teamData.data);
      }

      if (deptData.success && Array.isArray(deptData.data)) {
        setDepartments(deptData.data);
      }

      if (empData.success && Array.isArray(empData.data)) {
        setEmployees(empData.data);
      }
    } catch (err) {
      console.error('Error fetching team directory data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [authToken]);

  // Filter teams
  const filteredTeams = teams.filter(t => {
    const matchesSearch =
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.lead_name && t.lead_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.department_name && t.department_name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesDept = departmentFilter === 'all' || t.department_id === departmentFilter;

    if (statusFilter === 'active') return matchesSearch && matchesDept && !t.is_archived;
    if (statusFilter === 'archived') return matchesSearch && matchesDept && t.is_archived;
    return matchesSearch && matchesDept;
  });

  const activeTeams = teams.filter(t => !t.is_archived);
  const totalEmployeesInTeams = activeTeams.reduce((sum, t) => sum + t.member_count, 0);
  const teamsWithoutLead = activeTeams.filter(t => !t.lead_id);

  const handleConfirmAction = async () => {
    if (!confirmModalState.team) return;
    const { team, action } = confirmModalState;

    setIsSubmittingConfirm(true);
    setConfirmError(null);

    try {
      let data: any;
      if (action === 'archive') {
        data = await apiClient.post(`/api/v1/teams/${team.id}/archive`);
      } else if (action === 'restore') {
        data = await apiClient.post(`/api/v1/teams/${team.id}/restore`);
      } else if (action === 'delete') {
        data = await apiClient.delete(`/api/v1/teams/${team.id}`);
      }

      if (data && data.success) {
        setConfirmModalState({ isOpen: false, team: null, action: 'archive' });
        fetchData();
      } else {
        setConfirmError(data.error?.message || `Failed to ${action} team`);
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
          <span>Loading Working Groups & Team Leadership Matrix...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      
      {/* Header & Action Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-300 text-xs font-mono font-semibold mb-2">
            <Layers className="w-3.5 h-3.5 text-cyan-500" />
            <span>Operational Team Structures</span>
          </div>
          <h1 className="text-2xl font-black text-[var(--color-text-primary)] tracking-tight">Team Directory</h1>
          <p className="text-xs text-[var(--color-text-secondary)] max-w-xl mt-1">
            Manage functional working groups, assign team leads, track department alignment, and monitor review submission velocity.
          </p>
        </div>

        {isOwnerOrHr && (
          <button
            onClick={() => {
              setEditingTeam(null);
              setIsCreateModalOpen(true);
            }}
            className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black rounded-2xl shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-2 shrink-0 self-start md:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Create Team</span>
          </button>
        )}
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-[var(--color-text-secondary)] text-xs font-mono uppercase">
            <span className="font-semibold">Active Teams</span>
            <Layers className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="text-2xl font-black text-[var(--color-text-primary)]">{activeTeams.length}</div>
          <div className="text-[11px] text-[var(--color-text-muted)] font-mono">Working groups</div>
        </div>

        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-[var(--color-text-secondary)] text-xs font-mono uppercase">
            <span className="font-semibold">Team Members</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-[var(--color-text-primary)]">{totalEmployeesInTeams}</div>
          <div className="text-[11px] text-[var(--color-text-muted)] font-mono">Assigned workforce</div>
        </div>

        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-[var(--color-text-secondary)] text-xs font-mono uppercase">
            <span className="font-semibold">Parent Departments</span>
            <Building2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-[var(--color-text-primary)]">{departments.length}</div>
          <div className="text-[11px] text-[var(--color-text-muted)] font-mono font-sans">Department containers</div>
        </div>

        <div className={`border rounded-2xl p-5 space-y-2 ${
          teamsWithoutLead.length > 0 ? 'bg-amber-500/10 border-amber-500/30' : 'bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)]'
        }`}>
          <div className="flex items-center justify-between text-[var(--color-text-secondary)] text-xs font-mono uppercase">
            <span className="font-semibold">Teams Without Lead</span>
            <ShieldAlert className={`w-4 h-4 ${teamsWithoutLead.length > 0 ? 'text-amber-500' : 'text-[var(--color-text-muted)]'}`} />
          </div>
          <div className={`text-2xl font-black ${teamsWithoutLead.length > 0 ? 'text-amber-500' : 'text-[var(--color-text-primary)]'}`}>
            {teamsWithoutLead.length}
          </div>
          <div className="text-[11px] text-[var(--color-text-muted)] font-mono">
            {teamsWithoutLead.length > 0 ? 'Lead assignment needed' : 'All teams led'}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-[var(--color-bg-surface)] p-3 border border-[var(--color-border-subtle)] rounded-2xl">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search teams by name, lead, or department..."
              className="w-full pl-10 pr-4 py-2 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl text-xs text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] focus:outline-none focus:border-cyan-500 transition-all font-sans"
            />
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] text-[var(--color-text-primary)] text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 font-sans"
          >
            <option value="all">All Departments ({departments.length})</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 bg-[var(--color-bg-card)] p-1 border border-[var(--color-border-subtle)] rounded-xl text-xs font-mono font-semibold self-start md:self-auto">
          <button
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'active' ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-md' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            Active ({teams.filter(t => !t.is_archived).length})
          </button>
          <button
            onClick={() => setStatusFilter('archived')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'archived' ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-md' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            Archived ({teams.filter(t => t.is_archived).length})
          </button>
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'all' ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-md' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            All ({teams.length})
          </button>
        </div>
      </div>

      {/* Teams Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
        </div>
      ) : filteredTeams.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No teams found"
          description={
            searchQuery || departmentFilter !== 'all'
              ? 'No teams match your selected filter options. Try adjusting search queries.'
              : "No functional teams created yet. Get started by creating your organization's first team."
          }
          primaryAction={
            isOwnerOrHr
              ? {
                  label: 'Create First Team',
                  onClick: () => {
                    setEditingTeam(null);
                    setIsCreateModalOpen(true);
                  },
                  icon: Plus
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeams.map((team) => (
            <motion.div
              key={team.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-[var(--color-bg-surface)] border rounded-3xl p-6 shadow-xl flex flex-col justify-between space-y-5 transition-all hover:border-cyan-500/40 ${
                team.is_archived ? 'opacity-60 border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]/40' : 'border-[var(--color-border-subtle)]'
              }`}
            >
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] flex items-center justify-center text-cyan-500 shrink-0">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[var(--color-text-primary)] group-hover:text-cyan-500 transition-colors">
                        {team.name}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400 font-semibold flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-[var(--color-text-muted)]" />
                          <span>{team.department_name || 'Unassigned Dept'}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  {isOwnerOrHr && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingTeam(team);
                          setIsCreateModalOpen(true);
                        }}
                        title="Edit Team"
                        className="p-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-bg-elevated)] transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {team.is_archived ? (
                        <button
                          onClick={() => setConfirmModalState({ isOpen: true, team, action: 'restore' })}
                          title="Restore Team"
                          className="p-1.5 text-emerald-500 hover:text-emerald-400 rounded-lg hover:bg-emerald-500/10 transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmModalState({ isOpen: true, team, action: 'archive' })}
                          title="Archive Team"
                          className="p-1.5 text-amber-500 hover:text-amber-400 rounded-lg hover:bg-amber-500/10 transition-colors cursor-pointer"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => setConfirmModalState({ isOpen: true, team, action: 'delete' })}
                        title="Delete Team"
                        className="p-1.5 text-[var(--color-text-muted)] hover:text-red-500 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-[var(--color-text-secondary)] line-clamp-2 min-h-[2.25rem]">
                  {team.description || 'No description provided.'}
                </p>

                {/* Team Lead Box */}
                <div className="p-3 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl space-y-1">
                  <div className="text-[10px] uppercase font-mono font-bold text-[var(--color-text-muted)] tracking-wider">
                    Team Lead
                  </div>
                  {team.lead_id ? (
                    <div className="flex items-center gap-2.5 pt-0.5">
                      <div className="w-6 h-6 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[10px] font-bold text-cyan-500 shrink-0">
                        {team.lead_name?.charAt(0) || 'L'}
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-semibold text-[var(--color-text-primary)] truncate">{team.lead_name}</div>
                        <div className="text-[10px] text-[var(--color-text-muted)] font-mono truncate">{team.lead_email}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-amber-500 font-medium pt-0.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Unassigned (Lead needed)</span>
                    </div>
                  )}
                </div>

                {/* Team Members Count */}
                <div className="grid grid-cols-2 gap-2 text-center pt-1 font-mono">
                  <div className="p-2 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl">
                    <div className="text-sm font-black text-[var(--color-text-primary)]">{team.member_count}</div>
                    <div className="text-[10px] text-[var(--color-text-muted)]">Active Members</div>
                  </div>
                  <div className="p-2 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl">
                    <div className="text-sm font-black text-cyan-500">{team.active_review_count}</div>
                    <div className="text-[10px] text-[var(--color-text-muted)] font-sans">Active Reviews</div>
                  </div>
                </div>
              </div>

              {/* Bottom Card Footer */}
              {onNavigateToDesignations && (
                <div className="pt-3 border-t border-[var(--color-border-subtle)] flex items-center justify-between">
                  <span className="text-[11px] text-[var(--color-text-muted)] font-mono">Team Roster Assigned</span>
                  <button
                    onClick={onNavigateToDesignations}
                    className="text-xs font-bold text-cyan-500 hover:text-cyan-400 flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>Designations Matrix</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Team Create/Edit Modal */}
      <TeamCreateEditModal
        isOpen={isCreateModalOpen}
        team={editingTeam}
        departments={departments}
        employees={employees}
        authToken={authToken}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingTeam(null);
        }}
        onSuccess={() => {
          fetchData();
        }}
      />

      {/* Archive Confirm Modal */}
      <ArchiveConfirmModal
        isOpen={confirmModalState.isOpen}
        title={
          confirmModalState.action === 'archive'
            ? `Archive Team "${confirmModalState.team?.name}"?`
            : confirmModalState.action === 'restore'
            ? `Restore Team "${confirmModalState.team?.name}"?`
            : `Delete Team "${confirmModalState.team?.name}"?`
        }
        description={
          confirmModalState.action === 'archive'
            ? 'Archiving this team preserves member evaluation records while hiding the team from active assignment lists.'
            : confirmModalState.action === 'restore'
            ? 'Restoring this team will reactivate it across the organizational directory.'
            : 'Safe Delete: Deletion will fail if members or active reviews are assigned.'
        }
        confirmLabel={
          confirmModalState.action === 'archive' ? 'Archive Team' : confirmModalState.action === 'restore' ? 'Restore Team' : 'Delete Team'
        }
        actionType={confirmModalState.action}
        isSubmitting={isSubmittingConfirm}
        errorMsg={confirmError}
        onClose={() => {
          setConfirmModalState({ isOpen: false, team: null, action: 'archive' });
          setConfirmError(null);
        }}
        onConfirm={handleConfirmAction}
      />

    </div>
  );
};
