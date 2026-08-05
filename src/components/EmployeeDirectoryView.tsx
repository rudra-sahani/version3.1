import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Users, UserPlus, Eye, Edit3, Archive, RotateCcw, Briefcase, Mail, Phone,
  Building2, MapPin, Sparkles, AlertTriangle, ShieldCheck, CheckCircle2, UserCheck, Shield
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { UserRole } from '../../shared/types/common.js';
import { EmployeeCreateModal } from './EmployeeCreateModal.tsx';
import { EmployeeEditDrawer } from './EmployeeEditDrawer.tsx';
import { ArchiveConfirmModal } from './ArchiveConfirmModal.tsx';
import { EmployeeDetailsView } from './EmployeeDetailsView.tsx';
import { EmptyState } from './ui/EmptyState.tsx';
import { Skeleton } from './ui/Skeleton.tsx';
import { Badge } from './ui/Badge.tsx';
import { Button } from './ui/Button.tsx';
import { Card } from './ui/Card.tsx';
import { ErrorState } from './ui/ErrorState.tsx';

interface EmployeeDirectoryViewProps {
  currentUser: UserProfile;
  authToken: string;
}

export const EmployeeDirectoryView: React.FC<EmployeeDirectoryViewProps> = ({
  currentUser,
  authToken
}) => {
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [viewTab, setViewTab] = useState<'active' | 'archived'>('active');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

  // Modals & Drawers
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [editingEmployee, setEditingEmployee] = useState<UserProfile | null>(null);
  const [archivingEmployee, setArchivingEmployee] = useState<{ employee: UserProfile; action: 'archive' | 'restore' } | null>(null);

  const isOwnerOrHr = currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN';
  const isManager = currentUser.role === 'MANAGER' || isOwnerOrHr;

  const fetchEmployees = async () => {
    setIsLoading(true);
    try {
      const includeArchived = viewTab === 'archived';
      const data = await apiClient.get(`/api/v1/users?includeArchived=${includeArchived}`);
      if (data.success && Array.isArray(data.data)) {
        setEmployees(data.data);
      }
    } catch (err) {
      console.error('Error fetching employee directory:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [viewTab, authToken]);

  if (selectedEmployeeId) {
    return (
      <EmployeeDetailsView
        employeeId={selectedEmployeeId}
        currentUser={currentUser}
        authToken={authToken}
        onBack={() => setSelectedEmployeeId(null)}
        onEdit={(emp) => setEditingEmployee(emp)}
        onArchive={(emp, action) => setArchivingEmployee({ employee: emp, action })}
      />
    );
  }

  return (
    <div className="space-y-8">
      
      {/* Top Banner Header */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-2 z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-300 text-xs font-mono font-semibold">
            <Users className="w-3.5 h-3.5 text-cyan-500" />
            <span>Enterprise Workforce Directory</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-[var(--color-text-primary)] tracking-tight">Workforce Command Roster</h1>
          <p className="text-xs text-[var(--color-text-secondary)] max-w-xl">
            Manage organization members, reporting hierarchy, contact profiles, and review cycle assignments.
          </p>
        </div>

        {isOwnerOrHr && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2 shrink-0 z-10 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" />
            <span>Onboard Employee</span>
          </button>
        )}
      </div>

      {/* Directory Tab Controls */}
      <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4 flex-wrap gap-4">
        <div className="flex items-center gap-2 bg-[var(--color-bg-card)] p-1.5 rounded-2xl border border-[var(--color-border-subtle)]">
          <button
            onClick={() => setViewTab('active')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              viewTab === 'active'
                ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-cyan-500" />
            <span>Active Workforce</span>
          </button>

          {isOwnerOrHr && (
            <button
              onClick={() => setViewTab('archived')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                viewTab === 'archived'
                  ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40 shadow-sm'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Archived Profiles</span>
            </button>
          )}
        </div>

        <div className="text-xs text-[var(--color-text-secondary)] font-mono">
          Showing <span className="text-cyan-500 font-bold">{employees.length}</span> {viewTab} records
        </div>
      </div>

      {/* Employee List Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div key={idx} className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <Skeleton className="w-12 h-12 rounded-2xl" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t border-[var(--color-border-subtle)]">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : employees.length === 0 ? (
        <EmptyState
          icon={Users}
          title={`No ${viewTab} employees found`}
          description={
            viewTab === 'active'
              ? 'Click Onboard Employee above to create a new team member record.'
              : 'No archived employee profiles exist in the system.'
          }
          primaryAction={
            isOwnerOrHr && viewTab === 'active'
              ? {
                  label: 'Onboard Employee',
                  onClick: () => setShowCreateModal(true),
                  icon: UserPlus
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {employees.map(emp => (
            <motion.div
              key={emp.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] hover:border-cyan-500/40 rounded-3xl p-6 flex flex-col justify-between space-y-5 transition-all shadow-xl group relative overflow-hidden"
            >
              <div className="space-y-4">
                {/* Header Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] flex items-center justify-center text-sm font-black text-cyan-500 overflow-hidden shrink-0">
                      {emp.avatar_url ? (
                        <img src={emp.avatar_url} alt={emp.full_name} className="w-full h-full object-cover" />
                      ) : (
                        emp.full_name.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--color-text-primary)] group-hover:text-cyan-500 transition-colors line-clamp-1">
                        {emp.full_name}
                      </h3>
                      <p className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">{emp.employee_code}</p>
                    </div>
                  </div>

                  {emp.is_archived ? (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-300 border border-amber-500/30 shrink-0">
                      Archived
                    </span>
                  ) : emp.is_active ? (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                      Active
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--color-bg-card)] text-[var(--color-text-muted)] border border-[var(--color-border-subtle)] shrink-0">
                      Inactive
                    </span>
                  )}
                </div>

                {/* Info Fields */}
                <div className="space-y-2 pt-2 border-t border-[var(--color-border-subtle)] text-xs">
                  <div className="flex items-center gap-2 text-[var(--color-text-primary)]">
                    <Briefcase className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                    <span className="font-semibold line-clamp-1">{emp.job_title || 'Software Engineer'}</span>
                  </div>

                  <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                    <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span className="line-clamp-1">{emp.department_name || 'Engineering'}</span>
                  </div>

                  <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                    <Mail className="w-3.5 h-3.5 text-[var(--color-text-muted)] shrink-0" />
                    <span className="line-clamp-1 text-[11px] font-mono">{emp.email}</span>
                  </div>

                  <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span>{emp.location || 'Remote'} ({emp.employment_type || 'Full-time'})</span>
                  </div>
                </div>
              </div>

              {/* Card Bottom Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border-subtle)] text-xs">
                <button
                  onClick={() => setSelectedEmployeeId(emp.id)}
                  className="px-3.5 py-1.5 rounded-xl bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-cyan-500 font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Details</span>
                </button>

                <div className="flex items-center gap-1">
                  {isManager && (
                    <button
                      onClick={() => setEditingEmployee(emp)}
                      title="Edit Profile"
                      className="p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)] transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}

                  {isOwnerOrHr && (
                    <button
                      onClick={() => setArchivingEmployee({ employee: emp, action: emp.is_archived ? 'restore' : 'archive' })}
                      title={emp.is_archived ? 'Restore Employee' : 'Archive Employee'}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        emp.is_archived ? 'text-emerald-500 hover:bg-emerald-500/10' : 'text-amber-500 hover:bg-amber-500/10'
                      }`}
                    >
                      {emp.is_archived ? <RotateCcw className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create Employee Modal */}
      <EmployeeCreateModal
        isOpen={showCreateModal}
        authToken={authToken}
        managers={employees}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => fetchEmployees()}
      />

      {/* Edit Employee Drawer */}
      <EmployeeEditDrawer
        isOpen={editingEmployee !== null}
        employee={editingEmployee}
        currentUserRole={currentUser.role}
        authToken={authToken}
        managers={employees}
        onClose={() => setEditingEmployee(null)}
        onSuccess={() => fetchEmployees()}
      />

      {/* Archive / Restore Confirmation Modal */}
      <ArchiveConfirmModal
        isOpen={archivingEmployee !== null}
        employee={archivingEmployee?.employee || null}
        actionType={archivingEmployee?.action || 'archive'}
        authToken={authToken}
        onClose={() => setArchivingEmployee(null)}
        onSuccess={() => fetchEmployees()}
      />

    </div>
  );
};
