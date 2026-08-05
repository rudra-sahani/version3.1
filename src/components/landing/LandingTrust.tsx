import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Shield, Lock, Eye, FileCheck } from 'lucide-react';
import { Section, Eyebrow, HighlightText } from '../ui/index.ts';

export const LandingTrust: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Section variant="light" id="trust" className="border-t border-[var(--color-border-subtle)]">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{ duration: 0.6 }}
        className="bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-3xl p-6 sm:p-8 shadow-xl space-y-8"
      >
        <div className="max-w-3xl space-y-3">
          <Eyebrow tone="mint" surface="light">
            <Shield className="w-3.5 h-3.5" />
            <span>Trust & Governance Architecture</span>
          </Eyebrow>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-[1.12] font-display">
            Enterprise Privacy & <HighlightText>Security Guardrails</HighlightText>
          </h2>
          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.65] font-normal">
            VeriReview AI is engineered around strict data protection, human oversight, role-based isolation, and append-only auditability.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div
            whileHover={shouldReduceMotion ? undefined : { y: -4 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="p-6 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl space-y-3 shadow-sm hover:shadow-md"
          >
            <Lock className="w-5 h-5 text-[var(--color-interactive-primary)]" />
            <h3 className="text-sm sm:text-base font-bold text-[var(--color-text-primary)] font-display">Role-Based Data Isolation</h3>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.6] font-normal">
              Strict backend RBAC policies ensure employees, managers, and HR administrators access only authorized evaluation data.
            </p>
          </motion.div>

          <motion.div
            whileHover={shouldReduceMotion ? undefined : { y: -4 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="p-6 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl space-y-3 shadow-sm hover:shadow-md"
          >
            <Eye className="w-5 h-5 text-[var(--color-interactive-primary)]" />
            <h3 className="text-sm sm:text-base font-bold text-[var(--color-text-primary)] font-display">Human-in-the-Loop Oversight</h3>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.6] font-normal">
              AI never finalizes a performance review autonomously. Managers inspect assertions line-by-line and acknowledge bias warnings.
            </p>
          </motion.div>

          <motion.div
            whileHover={shouldReduceMotion ? undefined : { y: -4 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="p-6 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl space-y-3 shadow-sm hover:shadow-md"
          >
            <FileCheck className="w-5 h-5 text-[#d93856]" />
            <h3 className="text-sm sm:text-base font-bold text-[var(--color-text-primary)] font-display">Cryptographic Audit Ledger</h3>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.6] font-normal">
              Every state modification, prompt execution, and manager edit is logged to an immutable audit trail for full transparency.
            </p>
          </motion.div>
        </div>
      </motion.div>
    </Section>
  );
};
