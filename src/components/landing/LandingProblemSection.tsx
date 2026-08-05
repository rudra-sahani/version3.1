import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, X, Check } from 'lucide-react';
import { Section, Eyebrow, HighlightText } from '../ui/index.ts';

export const LandingProblemSection: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Section variant="light" id="story" className="border-t border-[var(--color-border-subtle)]">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-3xl mx-auto space-y-4 mb-16"
      >
        <Eyebrow tone="pink" surface="light">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>The Enterprise Performance Challenge</span>
        </Eyebrow>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-[1.12] font-display">
          Why <HighlightText>Unstructured Reviews</HighlightText> & Vague AI Tools Fail
        </h2>
        <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-[1.65] font-normal">
          Traditional performance reviews suffer from recency bias, source imbalance, and subjective opinion. Early AI tools compounded the problem by generating ungrounded prose.
        </p>
      </motion.div>

      {/* Side-by-Side Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Traditional & Vague AI Card */}
        <motion.div
          whileHover={shouldReduceMotion ? undefined : { y: -4 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="p-8 rounded-3xl bg-[var(--color-bg-surface)] border border-rose-500/30 shadow-md space-y-6"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-2 text-rose-500 font-bold text-base sm:text-lg font-display">
              <X className="w-5 h-5" />
              <span>Traditional & Unchecked AI Reviews</span>
            </div>
            <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/30 uppercase font-bold">
              High Risk
            </span>
          </div>

          <ul className="space-y-4 text-xs sm:text-sm text-[var(--color-text-secondary)]">
            <li className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0 text-xs font-bold">1</span>
              <div>
                <strong className="text-[var(--color-text-primary)] block font-semibold mb-0.5">Recency Bias Dominance:</strong>
                <span className="leading-[1.6]">Evaluations over-index on recent 30-day memory while ignoring the preceding months of achievement.</span>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0 text-xs font-bold">2</span>
              <div>
                <strong className="text-[var(--color-text-primary)] block font-semibold mb-0.5">Source Imbalance:</strong>
                <span className="leading-[1.6]">Over-relies on a single manager perspective, discounting peer feedback and employee self-assessments.</span>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0 text-xs font-bold">3</span>
              <div>
                <strong className="text-[var(--color-text-primary)] block font-semibold mb-0.5">Vague Prose & Hallucinations:</strong>
                <span className="leading-[1.6]">Generic LLM review tools generate flowery sentences without referencing verifiable evidence notes.</span>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0 text-xs font-bold">4</span>
              <div>
                <strong className="text-[var(--color-text-primary)] block font-semibold mb-0.5">Unauditable Black Box:</strong>
                <span className="leading-[1.6]">Zero historical record of what the AI originally drafted versus what managers manually edited or overrode.</span>
              </div>
            </li>
          </ul>
        </motion.div>

        {/* VeriReview AI Solution Card */}
        <motion.div
          whileHover={shouldReduceMotion ? undefined : { y: -4 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="p-8 rounded-3xl bg-[var(--color-bg-surface)] border-2 border-[#51E2F5] shadow-xl shadow-[#51E2F5]/10 space-y-6"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-2 text-[#51E2F5] font-bold text-base sm:text-lg font-display">
              <Check className="w-5 h-5 text-[#51E2F5]" />
              <span>VeriReview AI Governance Standard</span>
            </div>
            <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-[#51E2F5]/15 text-[#51E2F5] border border-[#51E2F5]/40 uppercase font-bold">
              Enterprise Standard
            </span>
          </div>

          <ul className="space-y-4 text-xs sm:text-sm text-[var(--color-text-secondary)]">
            <li className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-[#51E2F5]/20 text-[#51E2F5] flex items-center justify-center shrink-0 text-xs font-bold">1</span>
              <div>
                <strong className="text-[var(--color-text-primary)] block font-semibold mb-0.5">360° Time & Source Weighting:</strong>
                <span className="leading-[1.6]">Retrieval Agent balances peer, manager, and self-assessments across the entire annual cycle.</span>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-[#51E2F5]/20 text-[#51E2F5] flex items-center justify-center shrink-0 text-xs font-bold">2</span>
              <div>
                <strong className="text-[var(--color-text-primary)] block font-semibold mb-0.5">4 Automated Bias Guardrails:</strong>
                <span className="leading-[1.6]">Scans for recency weight, source imbalance, sentiment extremity, and uncited assertions.</span>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-[#51E2F5]/20 text-[#51E2F5] flex items-center justify-center shrink-0 text-xs font-bold">3</span>
              <div>
                <strong className="text-[var(--color-text-primary)] block font-semibold mb-0.5">Line-by-Line Evidence Grounding:</strong>
                <span className="leading-[1.6]">Every single review statement includes explicit clickable citations pointing to raw feedback nodes.</span>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-[#51E2F5]/20 text-[#51E2F5] flex items-center justify-center shrink-0 text-xs font-bold">4</span>
              <div>
                <strong className="text-[var(--color-text-primary)] block font-semibold mb-0.5">Immutable Audit Stream:</strong>
                <span className="leading-[1.6]">Every agent run, manager edit, claim rejection, and human override is recorded to an append-only ledger.</span>
              </div>
            </li>
          </ul>
        </motion.div>

      </div>
    </Section>
  );
};
