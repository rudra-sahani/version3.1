import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Users, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Section, Eyebrow, HighlightText } from '../ui/index.ts';
import { UserRole } from '../../../shared/types/common.js';

interface RolePreviewInfo {
  title: string;
  badge: string;
  email: string;
  role: UserRole;
  description: string;
  capabilities: string[];
}

interface LandingRoleTabsProps {
  activeRolePreview: 'hr' | 'manager' | 'employee' | 'exec' | 'admin';
  setActiveRolePreview: React.Dispatch<React.SetStateAction<'hr' | 'manager' | 'employee' | 'exec' | 'admin'>>;
  rolePreviews: Record<string, RolePreviewInfo>;
  handleRoleAction: (email: string, role: UserRole) => void;
}

export const LandingRoleTabs: React.FC<LandingRoleTabsProps> = ({
  activeRolePreview,
  setActiveRolePreview,
  rolePreviews,
  handleRoleAction
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Section variant="light" id="roles" className="border-t border-[var(--color-border-subtle)]">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-3xl mx-auto space-y-4 mb-12"
      >
        <Eyebrow tone="mint" surface="light">
          <Users className="w-3.5 h-3.5" />
          <span>Role-Based Preview Simulator</span>
        </Eyebrow>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-[1.12] font-display">
          Tailored Experiences per <HighlightText>RBAC Role</HighlightText>
        </h2>
        <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-[1.65] font-normal">
          Switch roles below to inspect how VeriReview AI adapts interface views, permissions, and tools for each stakeholder.
        </p>

        {/* Segmented Role Buttons */}
        <div className="pt-2 flex items-center justify-center gap-2 flex-wrap">
          {(['hr', 'manager', 'employee', 'exec', 'admin'] as const).map((rKey) => {
            const info = rolePreviews[rKey];
            const isSelected = activeRolePreview === rKey;
            return (
              <motion.button
                key={rKey}
                whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                onClick={() => setActiveRolePreview(rKey)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer focus-ring ${
                  isSelected
                    ? 'bg-[#0B1220] text-white shadow-md font-extrabold'
                    : 'bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)]'
                }`}
              >
                {info.title}
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* Active Role Card View */}
      {(() => {
        const current = rolePreviews[activeRolePreview];
        return (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRolePreview}
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 sm:p-8 max-w-4xl mx-auto shadow-xl relative overflow-hidden text-[var(--color-text-primary)]"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[var(--color-border-subtle)]">
                <div>
                  <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-[#51E2F5]/15 text-[#51E2F5] border border-[#51E2F5]/30 uppercase">
                    {current.badge}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--color-text-primary)] font-display mt-2">{current.title}</h3>
                  <p className="text-xs font-mono text-[var(--color-text-muted)] mt-0.5">{current.email}</p>
                </div>

                <motion.button
                  whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                  onClick={() => handleRoleAction(current.email, current.role)}
                  className="bg-[#0B1220] dark:bg-[#51E2F5] dark:text-slate-950 hover:bg-slate-800 text-white font-bold text-xs px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-md cursor-pointer focus-ring"
                >
                  <span>Launch {current.title} Demo</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#51E2F5] dark:text-slate-950" />
                </motion.button>
              </div>

              <div className="pt-6 space-y-4">
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.65] font-normal">{current.description}</p>

                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold text-[#51E2F5] uppercase tracking-wider block">
                    Core View Capabilities & Tooling:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {current.capabilities.map((cap, cidx) => (
                      <div key={cidx} className="p-3 bg-[var(--color-bg-card)] rounded-xl border border-[var(--color-border-subtle)] text-xs text-[var(--color-text-primary)] flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#51E2F5] shrink-0" />
                        <span>{cap}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        );
      })()}
    </Section>
  );
};
