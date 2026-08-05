import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Activity } from 'lucide-react';
import { Section, Eyebrow, HighlightText } from '../ui/index.ts';

interface WorkflowStep {
  step: string;
  title: string;
  icon: React.ElementType;
  accentColor: string;
  badge: string;
  description: string;
}

interface LandingHowItWorksProps {
  workflowSteps: WorkflowStep[];
}

export const LandingHowItWorks: React.FC<LandingHowItWorksProps> = ({ workflowSteps }) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Section variant="dark" id="workflow" className="border-t border-[var(--color-border-subtle)]">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-3xl mx-auto space-y-4 mb-16"
      >
        <Eyebrow tone="cyan">
          <Activity className="w-3.5 h-3.5" />
          <span>End-to-End Enterprise Lifecycle</span>
        </Eyebrow>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-[1.12] font-display">
          How VeriReview AI <HighlightText>Works</HighlightText>
        </h2>
        <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-[1.65] font-normal">
          From organization tenant creation to final audit stream publication, follow the real platform workflow.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {workflowSteps.slice(0, 4).map((step, idx) => {
          const IconComp = step.icon;
          return (
            <motion.div
              key={idx}
              whileHover={shouldReduceMotion ? undefined : { y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="glass-level-2 border border-[var(--color-border-subtle)] rounded-3xl p-6 space-y-4 hover:border-[#51E2F5]/50 transition-all duration-200 flex flex-col justify-between group shadow-sm hover:shadow-lg"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#51E2F5] px-2.5 py-0.5 rounded bg-[#51E2F5]/10 border border-[#51E2F5]/30">
                    STEP {step.step}
                  </span>
                  <span className="text-[10px] font-mono font-medium text-[var(--color-text-muted)] bg-[var(--color-bg-card)] px-2 py-0.5 rounded border border-[var(--color-border-subtle)]">
                    {step.badge}
                  </span>
                </div>

                <div className="w-10 h-10 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[#51E2F5] group-hover:border-[#51E2F5]/50 transition-colors">
                  <IconComp className="w-5 h-5" style={{ color: step.accentColor }} />
                </div>

                <h3 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)] font-display">{step.title}</h3>
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.6] font-normal">{step.description}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
        {workflowSteps.slice(4, 7).map((step, idx) => {
          const IconComp = step.icon;
          return (
            <motion.div
              key={idx}
              whileHover={shouldReduceMotion ? undefined : { y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="glass-level-2 border border-[var(--color-border-subtle)] rounded-3xl p-6 space-y-4 hover:border-[#51E2F5]/50 transition-all duration-200 flex flex-col justify-between group shadow-sm hover:shadow-lg"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#51E2F5] px-2.5 py-0.5 rounded bg-[#51E2F5]/10 border border-[#51E2F5]/30">
                    STEP {step.step}
                  </span>
                  <span className="text-[10px] font-mono font-medium text-[var(--color-text-muted)] bg-[var(--color-bg-card)] px-2 py-0.5 rounded border border-[var(--color-border-subtle)]">
                    {step.badge}
                  </span>
                </div>

                <div className="w-10 h-10 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center group-hover:border-[#51E2F5]/50 transition-colors">
                  <IconComp className="w-5 h-5" style={{ color: step.accentColor }} />
                </div>

                <h3 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)] font-display">{step.title}</h3>
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.6] font-normal">{step.description}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </Section>
  );
};
