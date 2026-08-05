import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users, Search, Filter, RefreshCw, UserCheck, ShieldCheck, Mail, Building2,
  Check, X, ChevronRight, Edit3, UserPlus, Sparkles, MoreVertical, ShieldAlert,
  ArrowUpDown, ExternalLink, CheckCircle2, Lock, UserX
} from 'lucide-react';
import { UserProfile, DepartmentRecord, TeamRecord } from '../../shared/types/api-contracts.js';
import { apiClient } from '../lib/api.ts';
import { useToast } from './ui/Toast.tsx';
import { CardSkeleton } from './ui/Skeleton.tsx';
import { EmptyState } from './ui/EmptyState.tsx';

interface UserDirectoryViewProps {
  currentUser: UserProfile;
  authToken: string;
}

export const UserDirectoryView: React.FC<UserDirectoryViewProps> = ({ currentUser }) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState<boolean>(false);
  const [editRole, setEditRole] = useState<string>('');
  const [editManagerId, setEditManagerId] = useState<string>('');
  const [savingUser, setSavingUser] = useState<boolean>(false);

  const { addToast } = useToast();

  const fetchDirectory = async () => {
    setLoading(true);
    try {
      const [usersRes, deptsRes, teamsRes] = await Promise.all([
        apiClient.get('/api/v1/users/team'),
        apiClient.get('/api/v1/departments'),
        apiClient.get('/api/v1/teams')
      ]);

      if (usersRes.success && Array.isArray(usersRes.data)) setUsers(usersRes.data);
      if (deptsRes.success && Array.isArray(deptsRes.data)) setDepartments(deptsRes.data);
      if (teamsRes.success && Array.isArray(teamsRes.data)) setTeams(teamsRes.data);
    } catch (err: any) {
      console.error('Error fetching user directory:', err);
      addToast({ type: 'error', title: 'Fetch Error', description: err.message || 'Failed to load directory.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDirectory();
  }, []);

  const handleOpenEditDrawer = (usr: UserProfile) => {
    setSelectedUser(usr);
    setEditRole(usr.role);
    setEditManagerId(usr.manager_id || '');
    setIsEditDrawerOpen(true);
  };

  const handleSaveUserPermissions = async () => {
    if (!selectedUser) return;
    setSavingUser(true);
    try {
      const res = await apiClient.patch(`/api/v1/employees/${selectedUser.id}`, {
        role: editRole,
        manager_id: editManagerId || null
      });

      if (res.success) {
        addToast({ type: 'success', title: 'User Updated', description: `Updated access permissions for ${selectedUser.full_name}.` });
        setIsEditDrawerOpen(false);
        fetchDirectory();
      } else {
        addToast({ type: 'error', title: 'Update Failed', description: res.error?.message });
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Error', description: err.message });
    } finally {
      setSavingUser(false);
    }
  };

  // Filter logic
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      search === '' ||
      u.full_name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.employee_code && u.employee_code.toLowerCase().includes(search.toLowerCase()));

    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    const matchesDept = departmentFilter === 'ALL' || u.department_id === departmentFilter || u.department_name === departmentFilter;
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && u.is_active !== false) ||
      (statusFilter === 'INACTIVE' && u.is_active === false);

    return matchesSearch && matchesRole && matchesDept && matchesStatus;
  });

  // Role counters
  const ownerCount = users.filter(u => u.role === 'OWNER').length;
  const adminCount = users.filter(u => u.role === 'HR_ADMIN').length;
  const managerCount = users.filter(u => u.role === 'MANAGER').length;
  const employeeCount = users.filter(u => u.role === 'EMPLOYEE').length;

  return (
    <div className="space-y-6 text-[var(--color-text-primary)] font-sans">
      
      {/* Command Header Banner */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-6 rounded-3xl shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-300 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
              <Users className="w-3 h-3" />
              <span>Identity & Workforce Directory</span>
            </span>
            <span className="text-[10px] font-mono text-[var(--color-text-muted)]">RBAC Synchronized</span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-[var(--color-text-primary)] font-display tracking-tight">
            User Directory & <span className="text-cyan-500">Access Control</span>
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)] mt-1 max-w-2xl">
            Enterprise identity workspace. Audit user roles, direct reporting structures, department assignments, and permission profiles.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDirectory}
            disabled={loading}
            className="p-2.5 rounded-xl bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] transition-all cursor-pointer flex items-center gap-2 text-xs font-bold"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-500 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Role Summary Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Owners', count: ownerCount, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-500/10 border-purple-500/30' },
          { label: 'HR Admins', count: adminCount, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10 border-blue-500/30' },
          { label: 'People Managers', count: managerCount, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-500/10 border-indigo-500/30' },
          { label: 'Individual Contributors', count: employeeCount, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' }
        ].map((stat, i) => (
          <div key={i} className={`p-4 rounded-2xl border ${stat.bg} flex items-center justify-between`}>
            <div>
              <span className="text-[10px] font-mono uppercase text-[var(--color-text-muted)] font-bold block">{stat.label}</span>
              <span className={`text-xl font-black font-mono ${stat.color}`}>{stat.count}</span>
            </div>
            <ShieldCheck className={`w-5 h-5 ${stat.color} opacity-60`} />
          </div>
        ))}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-3 shadow-lg">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by name, email, or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto text-xs">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">All Roles</option>
            <option value="OWNER">OWNER</option>
            <option value="HR_ADMIN">HR_ADMIN</option>
            <option value="MANAGER">MANAGER</option>
            <option value="EMPLOYEE">EMPLOYEE</option>
          </select>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl shadow-xl overflow-hidden">
        {loading ? (
          <div className="p-6">
            <CardSkeleton rows={5} />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No Directory Users Found"
              description="No user profiles matched your active filter parameters."
              actionText="Reset Filters"
              onAction={() => {
                setSearch('');
                setRoleFilter('ALL');
                setDepartmentFilter('ALL');
                setStatusFilter('ALL');
              }}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[var(--color-bg-card)] border-b border-[var(--color-border-subtle)] text-[var(--color-text-muted)] font-mono text-[11px] uppercase tracking-wider sticky top-0">
                  <th className="py-3 px-4">Member Name</th>
                  <th className="py-3 px-4">System Role</th>
                  <th className="py-3 px-4">Department & Job Title</th>
                  <th className="py-3 px-4">Assigned Manager</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {filteredUsers.map((usr) => (
                  <tr key={usr.id} className="hover:bg-[var(--color-bg-card)]/60 transition-colors group">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] flex items-center justify-center font-bold font-mono text-cyan-500 text-xs shrink-0">
                          {usr.full_name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-[var(--color-text-primary)] group-hover:text-cyan-500 transition-colors">
                            {usr.full_name}
                          </div>
                          <div className="text-[11px] text-[var(--color-text-muted)] font-mono">{usr.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border inline-flex items-center gap-1 ${
                        usr.role === 'OWNER' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-300 border-purple-500/30' :
                        usr.role === 'HR_ADMIN' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-300 border-blue-500/30' :
                        usr.role === 'MANAGER' ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/30' :
                        'bg-[var(--color-bg-card)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)]'
                      }`}>
                        <ShieldCheck className="w-3 h-3" />
                        <span>{usr.role}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="text-[var(--color-text-primary)] font-semibold">{usr.job_title || usr.designation_title || 'Team Member'}</div>
                      <div className="text-[11px] text-[var(--color-text-secondary)]">{usr.department_name || 'General Org'}</div>
                    </td>

                    <td className="py-3.5 px-4 text-[var(--color-text-secondary)] font-mono text-[11px]">
                      {usr.manager_name ? (
                        <span className="text-[var(--color-text-primary)]">{usr.manager_name}</span>
                      ) : (
                        <span className="text-[var(--color-text-muted)] italic">No Manager Assigned</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border inline-flex items-center gap-1 ${
                        usr.is_active !== false
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/30'
                      }`}>
                        <Check className="w-3 h-3" />
                        <span>{usr.is_active !== false ? 'ACTIVE' : 'INACTIVE'}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {(currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN') && (
                        <button
                          onClick={() => handleOpenEditDrawer(usr)}
                          className="px-3 py-1.5 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-xs font-bold text-cyan-600 dark:text-cyan-300 rounded-xl transition-all cursor-pointer inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Governance</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modern Edit Drawer */}
      <AnimatePresence>
        {isEditDrawerOpen && selectedUser && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditDrawerOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-md bg-[var(--color-bg-surface)] border-l border-[var(--color-border-subtle)] h-full p-6 shadow-2xl flex flex-col justify-between z-10 overflow-y-auto text-[var(--color-text-primary)]"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                  <div>
                    <h3 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-cyan-500" />
                      <span>User Governance Control</span>
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)]">Modify RBAC system permissions and management reporting structure</p>
                  </div>
                  <button
                    onClick={() => setIsEditDrawerOpen(false)}
                    className="p-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-bg-card)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 bg-[var(--color-bg-card)] rounded-2xl border border-[var(--color-border-subtle)] space-y-2">
                  <div className="font-bold text-[var(--color-text-primary)] text-sm">{selectedUser.full_name}</div>
                  <div className="text-xs font-mono text-[var(--color-text-secondary)]">{selectedUser.email}</div>
                  <div className="text-[11px] text-cyan-500 font-mono">Employee ID: {selectedUser.employee_code || selectedUser.id}</div>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Assigned RBAC System Role</label>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value)}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="EMPLOYEE">EMPLOYEE (Individual Contributor)</option>
                      <option value="MANAGER">MANAGER (People Leader)</option>
                      <option value="HR_ADMIN">HR_ADMIN (HR Administrator)</option>
                      <option value="OWNER">OWNER (Organization Admin)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Reporting Manager</label>
                    <select
                      value={editManagerId}
                      onChange={(e) => setEditManagerId(e.target.value)}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="">No Manager (Top-level Executive)</option>
                      {users.filter(u => u.id !== selectedUser.id).map(m => (
                        <option key={m.id} value={m.id}>{m.full_name} ({m.role})</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-[var(--color-border-subtle)] flex items-center justify-end gap-3">
                <button
                  onClick={() => setIsEditDrawerOpen(false)}
                  className="px-4 py-2 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] rounded-xl text-xs font-bold text-[var(--color-text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveUserPermissions}
                  disabled={savingUser}
                  className="px-4 py-2 bg-cyan-600 text-white font-bold rounded-xl text-xs hover:bg-cyan-500 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{savingUser ? 'Saving...' : 'Apply Governance Changes'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
