import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Zap } from 'lucide-react';
import { Section, Eyebrow, HighlightText } from '../ui/index.ts';

interface FeatureShowcaseItem {
  title: string;
  icon: React.ElementType;
  description: string;
}

interface LandingShowcaseProps {
  featureShowcase: FeatureShowcaseItem[];
}

export const LandingShowcase: React.FC<LandingShowcaseProps> = ({ featureShowcase }) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Section variant="dark" id="showcase" className="border-t border-[var(--color-border-subtle)]">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-3xl mx-auto space-y-4 mb-16"
      >
        <Eyebrow tone="cyan">
          <Zap className="w-3.5 h-3.5" />
          <span>Capability Matrix</span>
        </Eyebrow>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-[1.12] font-display">
          Built for <HighlightText>Enterprise Review Governance</HighlightText>
        </h2>
        <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-[1.65] font-normal">
          Every feature in VeriReview AI is implemented and verified against real backend API routes and database models.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {featureShowcase.map((feat, idx) => {
          const IconComponent = feat.icon;
          return (
            <motion.div
              key={idx}
              whileHover={shouldReduceMotion ? undefined : { y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="glass-level-2 border border-[var(--color-border-subtle)] rounded-3xl p-6 space-y-3 hover:border-[#51E2F5]/50 transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <div className="w-10 h-10 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[#51E2F5]">
                <IconComponent className="w-5 h-5" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)] font-display">{feat.title}</h3>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.6] font-normal">{feat.description}</p>
            </motion.div>
          );
        })}
      </div>
    </Section>
  );
};
