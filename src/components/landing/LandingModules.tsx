import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Layers, CheckCircle2 } from 'lucide-react';
import { Section, Eyebrow, HighlightText } from '../ui/index.ts';

interface PlatformModule {
  id: string;
  title: string;
  badge: string;
  category: string;
  icon: React.ElementType;
  description: string;
  features: string[];
}

interface LandingModulesProps {
  platformModules: PlatformModule[];
  activeModuleTour: string;
  setActiveModuleTour: React.Dispatch<React.SetStateAction<string>>;
}

export const LandingModules: React.FC<LandingModulesProps> = ({
  platformModules,
  activeModuleTour,
  setActiveModuleTour
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Section variant="light" id="modules" className="border-t border-[var(--color-border-subtle)]">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-3xl mx-auto space-y-4 mb-16"
      >
        <Eyebrow tone="cyan" surface="light">
          <Layers className="w-3.5 h-3.5" />
          <span>Complete Platform Architecture</span>
        </Eyebrow>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-[1.12] font-display">
          The 8 Implemented <HighlightText>Enterprise Modules</HighlightText>
        </h2>
        <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-[1.65] font-normal">
          VeriReview AI unites leadership, HR administrators, managers, employees, and AI governance into one connected workspace.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {platformModules.map((mod) => {
          const ModIcon = mod.icon;
          const isSelected = activeModuleTour === mod.id;
          return (
            <motion.div
              key={mod.id}
              whileHover={shouldReduceMotion ? undefined : { y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={() => setActiveModuleTour(mod.id)}
              className={`bg-[var(--color-bg-card)] border rounded-3xl p-6 space-y-4 cursor-pointer transition-all duration-200 ${
                isSelected
                  ? 'border-2 border-[var(--color-interactive-primary)] shadow-xl shadow-[var(--color-interactive-primary)]/15 bg-[var(--color-bg-surface)]'
                  : 'border-[var(--color-border-subtle)] hover:border-[var(--color-interactive-primary)]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] border border-[var(--color-border-subtle)]">
                  {mod.badge}
                </span>
                <span className="text-[10px] text-[var(--color-text-muted)] font-mono">{mod.category}</span>
              </div>

              <div className="w-10 h-10 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[var(--color-interactive-primary)]">
                <ModIcon className="w-5 h-5" />
              </div>

              <div>
                <h3 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)] font-display mb-1">{mod.title}</h3>
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.6] font-normal">{mod.description}</p>
              </div>

              <ul className="pt-2 space-y-1.5 border-t border-[var(--color-border-subtle)] text-[11px] sm:text-xs text-[var(--color-text-secondary)]">
                {mod.features.map((feat, fidx) => (
                  <li key={fidx} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--color-interactive-primary)] shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>
    </Section>
  );
};
