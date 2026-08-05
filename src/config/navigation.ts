import React from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Users,
  Building2,
  UserCheck,
  Upload,
  FileText,
  MessageSquarePlus,
  Search,
  ShieldCheck,
  History,
  AlertTriangle,
  Layers,
  Settings,
  LucideIcon
} from 'lucide-react';
import { UserRole } from '../../shared/types/common.js';

export type Permission =
  | 'dashboard:view'
  | 'analytics:view'
  | 'organization:view'
  | 'organization:manage'
  | 'review_cycles:view'
  | 'review_cycles:manage'
  | 'employees:view'
  | 'departments:view'
  | 'teams:view'
  | 'workforce:import'
  | 'workspace:access'
  | 'feedback:submit'
  | 'evidence:view'
  | 'bias:view'
  | 'audit:view'
  | 'ops_queue:view'
  | 'agents_health:view'
  | 'settings:manage';

export type VisibilityMode = 'VISIBLE' | 'DISABLED' | 'HIDDEN';

export interface NavigationItem {
  id: string;
  title: string;
  icon: LucideIcon;
  route: string;
  sectionId: string;
  requiredPermissions: Permission[];
  disabledMode?: 'DISABLED' | 'HIDDEN';
  badge?: {
    text: string;
    className: string;
  };
  description?: string;
  requiredRoleLabel?: string;
}

export interface NavigationSection {
  id: string;
  title: string;
  items: NavigationItem[];
}

// Centralized RBAC Permission Matrix per Role
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  OWNER: [
    'dashboard:view',
    'analytics:view',
    'organization:view',
    'organization:manage',
    'review_cycles:view',
    'review_cycles:manage',
    'employees:view',
    'departments:view',
    'teams:view',
    'workforce:import',
    'workspace:access',
    'feedback:submit',
    'evidence:view',
    'bias:view',
    'audit:view',
    'ops_queue:view',
    'agents_health:view',
    'settings:manage'
  ],
  HR_ADMIN: [
    'dashboard:view',
    'analytics:view',
    'organization:view',
    'organization:manage',
    'review_cycles:view',
    'review_cycles:manage',
    'employees:view',
    'departments:view',
    'teams:view',
    'workforce:import',
    'workspace:access',
    'feedback:submit',
    'evidence:view',
    'bias:view',
    'audit:view',
    'ops_queue:view',
    'agents_health:view',
    'settings:manage'
  ],
  MANAGER: [
    'dashboard:view',
    'analytics:view',
    'organization:view',
    'review_cycles:view',
    'employees:view',
    'departments:view',
    'teams:view',
    'workspace:access',
    'feedback:submit',
    'evidence:view',
    'bias:view'
  ],
  EMPLOYEE: [
    'dashboard:view',
    'analytics:view',
    'organization:view',
    'review_cycles:view',
    'employees:view',
    'departments:view',
    'teams:view',
    'feedback:submit',
    'evidence:view',
    'bias:view'
  ],
  SYSTEM: [
    'dashboard:view',
    'analytics:view',
    'organization:view',
    'organization:manage',
    'review_cycles:view',
    'review_cycles:manage',
    'employees:view',
    'departments:view',
    'teams:view',
    'workforce:import',
    'workspace:access',
    'feedback:submit',
    'evidence:view',
    'bias:view',
    'audit:view',
    'ops_queue:view',
    'agents_health:view',
    'settings:manage'
  ]
};

// Centralized Navigation Registry
export const NAVIGATION_REGISTRY: NavigationItem[] = [
  // 1. Group: Workspace
  {
    id: 'dashboard',
    title: 'Dashboard',
    icon: LayoutDashboard,
    route: 'dashboard',
    sectionId: 'workspace',
    requiredPermissions: ['dashboard:view'],
    description: 'Central overview of active review cycles, pending tasks, and performance scorecards.'
  },
  {
    id: 'executive-analytics',
    title: 'Executive Analytics',
    icon: Sparkles,
    route: 'executive-analytics',
    sectionId: 'workspace',
    requiredPermissions: ['analytics:view'],
    badge: {
      text: 'Intel',
      className: 'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded badge-cyan'
    },
    description: 'High-level workforce intelligence, completion benchmarks, rating calibration distributions, and AI synthesis metrics.'
  },

  // 2. Group: Reviews
  {
    id: 'review-cycles',
    title: 'Review Cycles',
    icon: Sparkles,
    route: 'review-cycles',
    sectionId: 'reviews',
    requiredPermissions: ['review_cycles:view'],
    badge: {
      text: 'Wizard',
      className: 'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded badge-cyan'
    },
    description: 'Configure multi-directional review cycles, feedback windows, and participant assignments.'
  },
  {
    id: 'reviews',
    title: 'Review Workspace',
    icon: FileText,
    route: 'reviews',
    sectionId: 'reviews',
    requiredPermissions: ['workspace:access'],
    disabledMode: 'DISABLED',
    requiredRoleLabel: 'Manager, HR Admin, or Owner',
    badge: {
      text: 'Active',
      className: 'text-[10px] font-mono font-bold px-2 py-0.5 rounded-full badge-mint'
    },
    description: 'Managerial evaluation workspace for drafting, calibrating, and finalizing performance reviews.'
  },
  {
    id: 'feedback',
    title: 'Submit Feedback',
    icon: MessageSquarePlus,
    route: 'feedback',
    sectionId: 'reviews',
    requiredPermissions: ['feedback:submit'],
    badge: {
      text: 'Atomic',
      className: 'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800'
    },
    description: 'Submit continuous, timestamped feedback nodes for peers, direct reports, or managers.'
  },

  // 3. Group: Workforce
  {
    id: 'organization',
    title: 'Organization',
    icon: Building2,
    route: 'organization',
    sectionId: 'workforce',
    requiredPermissions: ['organization:view'],
    badge: {
      text: 'SaaS',
      className: 'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded badge-pink'
    },
    description: 'Organization structure, corporate metadata, and subscription management.'
  },
  {
    id: 'employees',
    title: 'Employees',
    icon: Users,
    route: 'employees',
    sectionId: 'workforce',
    requiredPermissions: ['employees:view'],
    description: 'Directory of company personnel, active designations, manager mappings, and profiles.'
  },
  {
    id: 'departments',
    title: 'Departments',
    icon: Building2,
    route: 'departments',
    sectionId: 'workforce',
    requiredPermissions: ['departments:view'],
    description: 'Departmental hierarchies, head-counts, and managerial assignments.'
  },
  {
    id: 'teams',
    title: 'Teams',
    icon: UserCheck,
    route: 'teams',
    sectionId: 'workforce',
    requiredPermissions: ['teams:view'],
    description: 'Functional cross-departmental teams and direct reporting lines.'
  },
  {
    id: 'workforce-import',
    title: 'Bulk Import',
    icon: Upload,
    route: 'workforce-import',
    sectionId: 'workforce',
    requiredPermissions: ['workforce:import'],
    disabledMode: 'DISABLED',
    requiredRoleLabel: 'HR Admin or Owner',
    badge: {
      text: 'CSV/XLS',
      className: 'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded badge-cyan'
    },
    description: 'Batch upload organizational personnel via CSV/Excel spreadsheets with automated validation.'
  },

  // 4. Group: Intelligence
  {
    id: 'evidence',
    title: 'Evidence Explorer',
    icon: Search,
    route: 'evidence',
    sectionId: 'intelligence',
    requiredPermissions: ['evidence:view'],
    description: 'Query and audit underlying evidence nodes, feedback quotes, and verifiable claims.'
  },
  {
    id: 'bias',
    title: 'Bias Guardrails',
    icon: ShieldCheck,
    route: 'bias',
    sectionId: 'intelligence',
    requiredPermissions: ['bias:view'],
    badge: {
      text: '4 Rules',
      className: 'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800'
    },
    description: 'Real-time detection of recency bias, sentiment polarity, source imbalance, and unsupported claims.'
  },

  // 5. Group: Administration
  {
    id: 'audit',
    title: 'Audit Center',
    icon: History,
    route: 'audit',
    sectionId: 'administration',
    requiredPermissions: ['audit:view'],
    disabledMode: 'DISABLED',
    requiredRoleLabel: 'HR Admin or Owner',
    badge: {
      text: 'Ledger',
      className: 'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded badge-cyan'
    },
    description: 'Immutable, cryptographically hash-chained audit trail logging all human overrides and system events.'
  },
  {
    id: 'ops-queue',
    title: 'Operations Queue',
    icon: AlertTriangle,
    route: 'ops-queue',
    sectionId: 'administration',
    requiredPermissions: ['ops_queue:view'],
    disabledMode: 'DISABLED',
    requiredRoleLabel: 'HR Admin or Owner',
    description: 'System queue tracking pending manager reviews, compliance alerts, and cycle bottlenecks.'
  },
  {
    id: 'agents-health',
    title: '5-Agent Matrix',
    icon: Layers,
    route: 'agents-health',
    sectionId: 'administration',
    requiredPermissions: ['agents_health:view'],
    disabledMode: 'DISABLED',
    requiredRoleLabel: 'HR Admin or Owner',
    description: 'Monitor health, token consumption, latency, and output quality across all 5 AI reasoning agents.'
  },
  {
    id: 'settings',
    title: 'Admin Settings',
    icon: Settings,
    route: 'settings',
    sectionId: 'administration',
    requiredPermissions: ['settings:manage'],
    disabledMode: 'DISABLED',
    requiredRoleLabel: 'HR Admin or Owner',
    badge: {
      text: 'Center',
      className: 'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded badge-cyan'
    },
    description: 'Enterprise security policy, SSO configuration, database controls, and system parameters.'
  }
];

export const NAVIGATION_SECTIONS: NavigationSection[] = [
  {
    id: 'workspace',
    title: 'Workspace',
    items: NAVIGATION_REGISTRY.filter((item) => item.sectionId === 'workspace')
  },
  {
    id: 'reviews',
    title: 'Reviews',
    items: NAVIGATION_REGISTRY.filter((item) => item.sectionId === 'reviews')
  },
  {
    id: 'workforce',
    title: 'Workforce',
    items: NAVIGATION_REGISTRY.filter((item) => item.sectionId === 'workforce')
  },
  {
    id: 'intelligence',
    title: 'Intelligence',
    items: NAVIGATION_REGISTRY.filter((item) => item.sectionId === 'intelligence')
  },
  {
    id: 'administration',
    title: 'Administration',
    items: NAVIGATION_REGISTRY.filter((item) => item.sectionId === 'administration')
  }
];

/**
 * Checks if a given role possesses all required permissions.
 */
export function hasPermissions(role: UserRole, permissions: Permission[]): boolean {
  const rolePerms = ROLE_PERMISSIONS[role] || [];
  return permissions.every((p) => rolePerms.includes(p));
}

/**
 * Computes the visibility mode for a navigation item based on the user's role.
 */
export function getNavItemVisibility(item: NavigationItem, role: UserRole): VisibilityMode {
  const isGranted = hasPermissions(role, item.requiredPermissions);
  if (isGranted) {
    return 'VISIBLE';
  }
  return item.disabledMode || 'DISABLED';
}

/**
 * Gets a navigation item by its route or ID.
 */
export function getNavItemByRoute(route: string): NavigationItem | undefined {
  return NAVIGATION_REGISTRY.find((item) => item.route === route || item.id === route);
}
