import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { HelpCircle, Search, ChevronDown } from 'lucide-react';
import { Section, Eyebrow, HighlightText } from '../ui/index.ts';

interface FaqItem {
  q: string;
  a: string;
}

interface LandingFaqProps {
  filteredFaqs: FaqItem[];
  openFaq: number | null;
  setOpenFaq: React.Dispatch<React.SetStateAction<number | null>>;
  faqSearch: string;
  setFaqSearch: (val: string) => void;
}

export const LandingFaq: React.FC<LandingFaqProps> = ({
  filteredFaqs,
  openFaq,
  setOpenFaq,
  faqSearch,
  setFaqSearch
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Section variant="dark" id="faq" className="border-t border-[var(--color-border-subtle)]">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-3xl mx-auto space-y-4 mb-12"
      >
        <Eyebrow tone="cyan">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Frequently Asked Questions</span>
        </Eyebrow>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-[1.12] font-display">
          Architecture & <HighlightText>Governance FAQ</HighlightText>
        </h2>
        <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-[1.65] font-normal">
          Technical and operational answers strictly reflecting implemented platform behavior.
        </p>

        <div className="pt-2 relative max-w-md mx-auto">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search FAQ..."
            value={faqSearch}
            onChange={(e) => setFaqSearch(e.target.value)}
            className="w-full bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] rounded-xl pl-10 pr-3.5 py-2 text-xs sm:text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[#51E2F5] focus:outline-none font-sans transition-colors"
          />
        </div>
      </motion.div>

      <div className="space-y-3 max-w-4xl mx-auto">
        {filteredFaqs.map((faq, idx) => {
          const isOpen = openFaq === idx;
          return (
            <div
              key={idx}
              className="glass-level-2 border border-[var(--color-border-subtle)] rounded-2xl overflow-hidden transition-colors shadow-sm hover:border-[#51E2F5]/40"
            >
              <button
                onClick={() => setOpenFaq(isOpen ? null : idx)}
                className="w-full p-4 sm:p-5 text-left font-bold text-sm sm:text-base text-[var(--color-text-primary)] flex items-center justify-between gap-4 cursor-pointer hover:text-[#51E2F5] transition-colors focus-ring"
              >
                <span>{faq.q}</span>
                <ChevronDown className={`w-4 h-4 text-[#51E2F5] transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 sm:px-5 pb-5 text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.65] font-normal border-t border-[var(--color-border-subtle)] pt-3">
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </Section>
  );
};
