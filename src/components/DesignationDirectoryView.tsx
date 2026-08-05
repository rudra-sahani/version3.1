import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Briefcase, Users, Plus, Search, Archive, RefreshCw, Trash2, Edit3,
  Building2, AlertCircle, Sparkles, ChevronRight, CheckCircle2, ShieldAlert,
  Award, TrendingUp, Layers
} from 'lucide-react';
import { DesignationRecord, DepartmentRecord, UserProfile } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { DesignationCreateEditModal } from './DesignationCreateEditModal.tsx';
import { ArchiveConfirmModal } from './ArchiveConfirmModal.tsx';
import { EmptyState } from './ui/EmptyState.tsx';
import { Skeleton, CardSkeleton } from './ui/Skeleton.tsx';

interface DesignationDirectoryViewProps {
  currentUser: UserProfile;
  authToken: string;
}

export const DesignationDirectoryView: React.FC<DesignationDirectoryViewProps> = ({
  currentUser,
  authToken
}) => {
  const [designations, setDesignations] = useState<DesignationRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [editingDesignation, setEditingDesignation] = useState<DesignationRecord | null>(null);

  // Archive / Restore / Delete confirm modal
  const [confirmModalState, setConfirmModalState] = useState<{
    isOpen: boolean;
    designation: DesignationRecord | null;
    action: 'archive' | 'restore' | 'delete';
  }>({ isOpen: false, designation: null, action: 'archive' });

  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isSubmittingConfirm, setIsSubmittingConfirm] = useState<boolean>(false);

  const isOwnerOrHr = currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN';

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [desigData, deptData] = await Promise.all([
        apiClient.get('/api/v1/designations?include_archived=true'),
        apiClient.get('/api/v1/departments')
      ]);

      if (desigData.success && Array.isArray(desigData.data)) {
        setDesignations(desigData.data);
      }

      if (deptData.success && Array.isArray(deptData.data)) {
        setDepartments(deptData.data);
      }
    } catch (err) {
      console.error('Error fetching designation directory data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [authToken]);

  // Filter designations
  const filteredDesignations = designations.filter(d => {
    const matchesSearch =
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.code && d.code.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (d.description && d.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (d.department_name && d.department_name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesDept = departmentFilter === 'all' || d.department_id === departmentFilter;
    const matchesLevel = levelFilter === 'all' || (d.level && String(d.level) === levelFilter);

    if (statusFilter === 'active') return matchesSearch && matchesDept && matchesLevel && !d.is_archived;
    if (statusFilter === 'archived') return matchesSearch && matchesDept && matchesLevel && d.is_archived;
    return matchesSearch && matchesDept && matchesLevel;
  });

  const activeDesignations = designations.filter(d => !d.is_archived);
  const totalEmployeesWithDesignation = activeDesignations.reduce((sum, d) => sum + d.employee_count, 0);

  // Extract unique levels
  const uniqueLevels = Array.from(new Set(designations.map(d => d.level).filter(Boolean))).sort((a, b) => (Number(a) || 0) - (Number(b) || 0));

  const handleConfirmAction = async () => {
    if (!confirmModalState.designation) return;
    const { designation, action } = confirmModalState;

    setIsSubmittingConfirm(true);
    setConfirmError(null);

    try {
      let data: any;
      if (action === 'archive') {
        data = await apiClient.post(`/api/v1/designations/${designation.id}/archive`);
      } else if (action === 'restore') {
        data = await apiClient.post(`/api/v1/designations/${designation.id}/restore`);
      } else if (action === 'delete') {
        data = await apiClient.delete(`/api/v1/designations/${designation.id}`);
      }

      if (data && data.success) {
        setConfirmModalState({ isOpen: false, designation: null, action: 'archive' });
        fetchData();
      } else {
        setConfirmError(data.error?.message || `Failed to ${action} designation`);
      }
    } catch (err: any) {
      setConfirmError(err.message || 'Action failed');
    } finally {
      setIsSubmittingConfirm(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-64 flex items-center justify-center p-12 text-slate-400 text-sm font-mono">
        <div className="flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-cyan-400 animate-spin" />
          <span>Loading Job Designations & Level Band Matrix...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold mb-2">
            <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
            <span>Role & Compensation Level Matrix</span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">Designation Directory</h1>
          <p className="text-xs text-slate-400 max-w-xl mt-1">
            Maintain job titles, career progression levels, role codes, and department assignments for evaluation benchmarking.
          </p>
        </div>

        {isOwnerOrHr && (
          <button
            onClick={() => {
              setEditingDesignation(null);
              setIsCreateModalOpen(true);
            }}
            className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black rounded-2xl shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-2 shrink-0 self-start md:self-auto"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Create Designation</span>
          </button>
        )}
      </div>

      {/* Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
            <span className="font-semibold">Active Titles</span>
            <Briefcase className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black text-white">{activeDesignations.length}</div>
          <div className="text-[11px] text-slate-500 font-mono">Job titles registered</div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
            <span className="font-semibold">Assigned Employees</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-black text-white">{totalEmployeesWithDesignation}</div>
          <div className="text-[11px] text-slate-500 font-mono">Mapped to designations</div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
            <span className="font-semibold">Job Level Bands</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white">{uniqueLevels.length}</div>
          <div className="text-[11px] text-slate-500 font-mono">Career tier levels</div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
            <span className="font-semibold">Departments Covered</span>
            <Building2 className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-white">{departments.length}</div>
          <div className="text-[11px] text-slate-500 font-mono">Functional divisions</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-slate-950 p-3 border border-slate-800 rounded-2xl">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, code, or department..."
              className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all font-sans"
            />
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 text-slate-300 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 font-sans"
          >
            <option value="all">All Departments ({departments.length})</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          {uniqueLevels.length > 0 && (
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-slate-300 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 font-sans font-mono"
            >
              <option value="all">All Levels</option>
              {uniqueLevels.map((lvl) => (
                <option key={lvl} value={String(lvl)}>
                  Level {lvl}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900 p-1 border border-slate-800 rounded-xl text-xs font-mono font-semibold self-start md:self-auto">
          <button
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              statusFilter === 'active' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            Active ({designations.filter(d => !d.is_archived).length})
          </button>
          <button
            onClick={() => setStatusFilter('archived')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              statusFilter === 'archived' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            Archived ({designations.filter(d => d.is_archived).length})
          </button>
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              statusFilter === 'all' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            All ({designations.length})
          </button>
        </div>
      </div>

      {/* Designation Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
        </div>
      ) : filteredDesignations.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No designations found"
          description={
            searchQuery || departmentFilter !== 'all' || levelFilter !== 'all'
              ? 'No designations match your search or filter parameters.'
              : "No job designations created yet. Define your organization's first job title."
          }
          primaryAction={
            isOwnerOrHr
              ? {
                  label: 'Create Designation',
                  onClick: () => {
                    setEditingDesignation(null);
                    setIsCreateModalOpen(true);
                  },
                  icon: Plus
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDesignations.map((desig) => (
            <motion.div
              key={desig.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-slate-950 border rounded-3xl p-6 shadow-xl flex flex-col justify-between space-y-5 transition-all hover:border-cyan-500/40 ${
                desig.is_archived ? 'opacity-60 border-slate-800/60 bg-slate-950/40' : 'border-slate-800'
              }`}
            >
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-cyan-400 shrink-0">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                        {desig.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 font-bold">
                          {desig.code}
                        </span>
                        {desig.level && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-cyan-300 font-bold">
                            L{desig.level}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  {isOwnerOrHr && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingDesignation(desig);
                          setIsCreateModalOpen(true);
                        }}
                        title="Edit Designation"
                        className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-900 transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {desig.is_archived ? (
                        <button
                          onClick={() => setConfirmModalState({ isOpen: true, designation: desig, action: 'restore' })}
                          title="Restore Designation"
                          className="p-1.5 text-emerald-400 hover:text-emerald-300 rounded-lg hover:bg-emerald-950/40 transition-colors"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmModalState({ isOpen: true, designation: desig, action: 'archive' })}
                          title="Archive Designation"
                          className="p-1.5 text-amber-400 hover:text-amber-300 rounded-lg hover:bg-amber-950/40 transition-colors"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => setConfirmModalState({ isOpen: true, designation: desig, action: 'delete' })}
                        title="Delete Designation"
                        className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-400 line-clamp-2 min-h-[2.25rem]">
                  {desig.description || 'No job description provided.'}
                </p>

                {/* Department Info */}
                <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-2xl flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono text-[11px]">Department:</span>
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{desig.department_name || 'Global / General'}</span>
                  </span>
                </div>

                {/* Employees Assigned Counter */}
                <div className="p-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">Assigned Employees:</span>
                  <span className="font-bold text-cyan-400 text-sm">{desig.employee_count}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Designation Create/Edit Modal */}
      <DesignationCreateEditModal
        isOpen={isCreateModalOpen}
        designation={editingDesignation}
        departments={departments}
        authToken={authToken}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingDesignation(null);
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
            ? `Archive Designation "${confirmModalState.designation?.title}"?`
            : confirmModalState.action === 'restore'
            ? `Restore Designation "${confirmModalState.designation?.title}"?`
            : `Delete Designation "${confirmModalState.designation?.title}"?`
        }
        description={
          confirmModalState.action === 'archive'
            ? 'Archiving this designation preserves historical title records while hiding it from active selection dropdowns.'
            : confirmModalState.action === 'restore'
            ? 'Restoring this designation reactivates it across the organizational directory.'
            : 'Safe Delete: Deletion will fail if employees are actively assigned to this job title.'
        }
        confirmLabel={
          confirmModalState.action === 'archive' ? 'Archive Designation' : confirmModalState.action === 'restore' ? 'Restore Designation' : 'Delete Designation'
        }
        actionType={confirmModalState.action}
        isSubmitting={isSubmittingConfirm}
        errorMsg={confirmError}
        onClose={() => {
          setConfirmModalState({ isOpen: false, designation: null, action: 'archive' });
          setConfirmError(null);
        }}
        onConfirm={handleConfirmAction}
      />

    </div>
  );
};
