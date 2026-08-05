# Pre-Implementation ADR: Phase 7 — HR Operations & Executive Intelligence Experience

## 1. Context & Architecture Analysis

VeriReview AI Experience 3.0 enters Phase 7 focusing on modernizing the HR Operations and Executive Intelligence workspaces into high-density "Enterprise Command Centers". The fundamental philosophy is that every screen must visually and interactively communicate: *"This organization is under control."*

### Analyzed Target Components
1. `src/components/HrDashboard.tsx`: Primary entry hub for HR Administrators and System Owners.
2. `src/components/ExecutiveAnalyticsView.tsx`: C-Suite and Executive analytics dashboard containing complex chart visualization, sentiment analysis, equity calibration, and filtering logic.
3. `src/components/ReviewCycleDashboardView.tsx`: Control plane for performance review cycles, state transitions, and milestone tracking.
4. `src/components/WorkforceImportView.tsx`: Batch processing wizard for CSV/Excel employee onboarding and organizational roster updates.
5. `src/components/EmployeeDirectoryView.tsx`: Workforce directory with search, filter, active/archived state management, and profile drawers.
6. `src/components/DepartmentDirectoryView.tsx`: Organizational hierarchy viewer and department manager mapping tool.
7. `src/components/TeamDirectoryView.tsx`: Cross-functional team directory with manager assignments and roster slide-over drawers.
8. `src/components/DesignationDirectoryView.tsx`: Job family and seniority matrix management system.

### Preservation Scope (Strict Boundaries)
- **Zero modification to business logic**: API client integration (`apiClient`), state reducer pipelines, query parameters, authorization checks (`currentUser.role`), modals, triggers, and export handlers MUST remain 100% intact.
- **Zero modification to backend contracts**: Shared types (`UserProfile`, `DepartmentRecord`, `TeamRecord`, `DesignationRecord`, `ReviewCycle`, etc.) will be respected without altering property names or types.
- **Presentation Layer Elevation**: All layout, glass surface rendering, typography hierarchy, status badges, telemetry headers, and motion transitions will be upgraded to the Cyan/Matte Command Center design system.

---

## 2. Dependency Graph

```
[ HrDashboard.tsx ]
   ├──> [ ExecutiveAnalyticsView.tsx ] (Charts, Recharts, Filters)
   ├──> [ ReviewCycleDashboardView.tsx ] (Cycle Wizards, Milestones)
   ├──> [ WorkforceImportView.tsx ] (File Drop, Column Mapping, Telemetry)
   ├──> [ EmployeeDirectoryView.tsx ] (Modals, Drawers, Profile View)
   ├──> [ DepartmentDirectoryView.tsx ] (Modals, Dept Hierarchy)
   ├──> [ TeamDirectoryView.tsx ] (Roster Drawers, Team Modals)
   └──> [ DesignationDirectoryView.tsx ] (Seniority Levels, Job Families)
```

### Shared UI Dependencies
- `motion/react`: Smooth layout transitions (`AnimatePresence`, `motion.div`).
- `lucide-react`: Operational command icons (Cyan/Emerald/Amber status indicators, `Activity`, `ShieldCheck`, `Cpu`, `Layers`, `Building2`, `Users`, `TrendingUp`, `Sparkles`).
- `recharts`: Responsive charts for executive performance distribution, calibration curves, and sentiment analysis.
- `src/lib/api.ts` (`apiClient`): Unchanged data fetching layer.

---

## 3. Risk Assessment & Mitigation Strategy

| Risk Scenario | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| Breaking callback signatures or prop interfaces | High | Maintain exact interface definitions (`interface HrDashboardProps`, etc.) across all 8 files. |
| Misaligning state in complex wizards (WorkforceImport / ReviewCycle) | High | Keep all `useState` and handler logic identical; only wrap UI elements in upgraded Command Center containers. |
| Recharts responsive resizing glitches inside glass containers | Medium | Ensure `ResponsiveContainer` maintains parent width constraints with `min-h` and flexible flexbox containers. |
| Dark theme contrast issues for dense tables | Medium | Use WCAG AA compliant slate tones (`text-slate-100`, `text-slate-300`, `text-slate-400`) over matte glass surfaces (`bg-slate-900/80`, `bg-slate-950/90`, `border-slate-800`). |

---

## 4. Implementation Strategy & Design System Specifications

### Design Language (Cyan/Matte Command Center)
1. **Surfaces**: Glass Level 2 (`bg-slate-950/80 backdrop-blur-md border border-slate-800/80 hover:border-cyan-500/30 transition-all`).
2. **Accents**: Cyan glow lighting (`text-cyan-400`, `bg-cyan-500/10`, `border-cyan-500/20`, shadow halos `shadow-lg shadow-cyan-950/30`).
3. **Telemetry Headers**: High-density operational status badges (System Status: Nominal, Live Metrics, Active Cycle Status, Sync Telemetry).
4. **Spacing & Typography**: Compact, readable monospace metadata (`font-mono text-[11px]`), crisp hierarchy (`font-black text-white`), mathematical gap ratios (gap-3, gap-4, gap-6).
