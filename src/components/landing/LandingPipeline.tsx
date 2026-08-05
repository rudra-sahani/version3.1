import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Network,
  CheckCircle2,
  AlertTriangle,
  Shield,
  Lock,
  Database
} from 'lucide-react';
import { Section, Eyebrow, HighlightText } from '../ui/index.ts';

interface PipelineNode {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  badge: string;
  description: string;
  metrics: string[];
}

interface LandingPipelineProps {
  activeTab: 'agents' | 'guardrails' | 'audit' | 'evidence';
  setActiveTab: React.Dispatch<React.SetStateAction<'agents' | 'guardrails' | 'audit' | 'evidence'>>;
  selectedPipelineNode: number;
  setSelectedPipelineNode: React.Dispatch<React.SetStateAction<number>>;
  pipelineNodes: PipelineNode[];
}

export const LandingPipeline: React.FC<LandingPipelineProps> = ({
  activeTab,
  setActiveTab,
  selectedPipelineNode,
  setSelectedPipelineNode,
  pipelineNodes
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Section variant="dark" id="pipeline" className="border-t border-[var(--color-border-subtle)]">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{ duration: 0.6 }}
        className="glass-level-3 border border-[#51E2F5]/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-8 relative overflow-hidden"
      >
        {/* Ambient Pipeline Header */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border-b border-[var(--color-border-subtle)] pb-6">
          <div>
            <Eyebrow tone="cyan" className="mb-2">
              <Network className="w-3.5 h-3.5" />
              <span>Interactive Pipeline Architecture</span>
            </Eyebrow>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-[1.12] font-display">
              Autonomous <HighlightText>5-Agent Review Pipeline</HighlightText>
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.65] font-normal mt-1">
              Click or hover any pipeline node below to inspect execution details and data transformations.
            </p>
          </div>

          {/* Pillar Selector Tabs */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 bg-[#080C14] dark:bg-[#080C14] p-1.5 rounded-xl border border-[var(--color-border-subtle)] text-xs max-w-full">
            {[
              { id: 'agents', label: '5-Agent Workflow' },
              { id: 'guardrails', label: 'Bias Guardrails' },
              { id: 'audit', label: 'Immutable Audit Stream' },
              { id: 'evidence', label: 'Evidence Atomization' }
            ].map((tab) => (
              <motion.button
                key={tab.id}
                whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id ? 'bg-[#51E2F5] text-slate-950 shadow-md' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {tab.label}
              </motion.button>
            ))}
          </div>
        </div>

        {/* ANIMATED PIPELINE VISUAL CONNECTOR NODES */}
        <div className="py-4 overflow-x-auto custom-scrollbar">
          <div className="min-w-[850px] flex items-center justify-between relative px-2">
            
            {/* Horizontal Connecting Pulse Line */}
            <div className="absolute top-1/2 left-8 right-8 h-1 bg-[var(--color-bg-elevated)] -translate-y-1/2 z-0 rounded-full overflow-hidden">
              <motion.div
                animate={shouldReduceMotion ? undefined : { x: ['-100%', '100%'] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'linear' }}
                className="w-1/3 h-full bg-gradient-to-r from-transparent via-[#51E2F5] to-transparent"
              />
            </div>

            {pipelineNodes.map((node, index) => {
              const IconComp = node.icon;
              const isSelected = selectedPipelineNode === index;
              return (
                <motion.div
                  key={node.id}
                  whileHover={shouldReduceMotion ? undefined : { scale: 1.05 }}
                  onClick={() => setSelectedPipelineNode(index)}
                  className={`relative z-10 flex flex-col items-center gap-2 cursor-pointer group ${
                    isSelected ? 'scale-105' : ''
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-lg ${
                      isSelected
                        ? 'bg-[#51E2F5] text-slate-950 ring-4 ring-[#51E2F5]/30'
                        : 'bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:border-[#51E2F5]'
                    }`}
                  >
                    <IconComp className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-mono font-bold text-[var(--color-text-primary)] whitespace-nowrap">
                    {node.subtitle}
                  </span>
                  <span className="text-[9px] font-mono text-[var(--color-text-muted)] bg-[var(--color-bg-card)] px-1.5 py-0.5 rounded border border-[var(--color-border-subtle)]">
                    {node.badge}
                  </span>
                </motion.div>
              );
            })}

          </div>
        </div>

        {/* PIPELINE NODE DETAIL INSPECTOR CARD */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedPipelineNode}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
            className="p-6 bg-[var(--color-bg-surface)] rounded-2xl border border-[#51E2F5]/30 space-y-4 shadow-lg"
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#51E2F5]/10 text-[#51E2F5] border border-[#51E2F5]/30 flex items-center justify-center font-bold text-xs font-mono">
                  0{selectedPipelineNode + 1}
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)] font-display">
                    {pipelineNodes[selectedPipelineNode].title}
                  </h3>
                  <span className="text-xs text-[#51E2F5] font-mono font-semibold">
                    {pipelineNodes[selectedPipelineNode].subtitle}
                  </span>
                </div>
              </div>

              <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-[#51E2F5]/10 text-[#51E2F5] border border-[#51E2F5]/30">
                {pipelineNodes[selectedPipelineNode].badge}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.65] font-normal">
              {pipelineNodes[selectedPipelineNode].description}
            </p>

            <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[var(--color-border-subtle)]">
              {pipelineNodes[selectedPipelineNode].metrics.map((metric, mIdx) => (
                <div key={mIdx} className="p-3 bg-[var(--color-bg-card)] rounded-xl border border-[var(--color-border-subtle)] text-xs font-mono text-[var(--color-text-secondary)] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#51E2F5] shrink-0" />
                  <span>{metric}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Active Pillar Content View */}
        {activeTab === 'agents' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 pt-2">
            {[
              { num: '01', color: '#51E2F5', title: 'Collector Agent', desc: 'Atomizes peer, manager, and self-assessment notes into normalized, queryable evidence nodes.' },
              { num: '02', color: '#9DF9EF', title: 'Retrieval Agent', desc: 'Enforces a minimum 0.3 coverage floor across source feedback to prevent cherry-picking.' },
              { num: '03', color: '#FFA8BE', title: 'Bias Detection', desc: 'Scans for recency weight, source imbalance, sentiment spikes, and uncited assertions.' },
              { num: '04', color: '#51E2F5', title: 'Synthesis Agent', desc: 'Generates objective review drafts with strict citation mapping to evidence nodes.' },
              { num: '05', color: '#9DF9EF', title: 'Human Oversight', desc: 'Allows managers to edit drafts while recording immutable human override diffs.' }
            ].map((ag, i) => (
              <motion.div
                key={i}
                whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="p-5 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl space-y-3 hover:border-[#51E2F5]/50 transition-all shadow-sm hover:shadow-md"
              >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs font-mono" style={{ backgroundColor: `${ag.color}15`, color: ag.color, border: `1px solid ${ag.color}40` }}>
                  {ag.num}
                </div>
                <h3 className="font-bold text-sm text-[var(--color-text-primary)] font-display">{ag.title}</h3>
                <p className="text-xs text-[var(--color-text-secondary)] leading-[1.6] font-normal">{ag.desc}</p>
              </motion.div>
            ))}
          </div>
        )}

        {activeTab === 'guardrails' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <motion.div
              whileHover={shouldReduceMotion ? undefined : { y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="p-6 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl space-y-4 shadow-sm"
            >
              <div className="flex items-center gap-2 text-[#FFA8BE] font-bold text-sm sm:text-base font-display">
                <AlertTriangle className="w-5 h-5 text-[#FFA8BE]" />
                <span>Automated Bias Flags & Severity Categorization</span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.65]">
                The Bias Detection Agent runs 4 deterministic and LLM-assisted guardrails against every draft assertion:
              </p>
              <ul className="space-y-3 text-xs sm:text-sm text-[var(--color-text-secondary)]">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#51E2F5] shrink-0" />
                  <span><strong className="text-[var(--color-text-primary)]">Recency Weight:</strong> Flags evaluations over-indexing on recent 30-day feedback.</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#51E2F5] shrink-0" />
                  <span><strong className="text-[var(--color-text-primary)]">Source Imbalance:</strong> Detects missing peer perspective or manager dominance.</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#51E2F5] shrink-0" />
                  <span><strong className="text-[var(--color-text-primary)]">Sentiment Extremity:</strong> Highlights emotive adjectives lacking quantitative backup.</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#51E2F5] shrink-0" />
                  <span><strong className="text-[var(--color-text-primary)]">Unsupported Claims:</strong> Blocks claims that lack indexed atomic evidence nodes.</span>
                </li>
              </ul>
            </motion.div>

            <motion.div
              whileHover={shouldReduceMotion ? undefined : { y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="p-6 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl space-y-4 shadow-sm"
            >
              <div className="flex items-center gap-2 text-[#51E2F5] font-bold text-sm sm:text-base font-display">
                <Shield className="w-5 h-5 text-[#51E2F5]" />
                <span>Mandatory Human Override Acknowledgment</span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.65]">
                High-severity bias flags cannot be ignored. Managers must explicitly acknowledge the flag and provide justification before finalizing the report.
              </p>
              <div className="p-4 bg-[var(--color-bg-card)] border border-amber-500/40 rounded-xl text-xs font-mono text-amber-500 space-y-1">
                <div className="text-[10px] uppercase font-bold text-amber-500">ACK_REQUIRED: High Severity Flag</div>
                <div>`Source Imbalance: 85% manager input vs 15% peer notes. Justification required.`</div>
              </div>
            </motion.div>
          </div>
        )}

        {activeTab === 'audit' && (
          <motion.div
            whileHover={shouldReduceMotion ? undefined : { y: -4 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="p-6 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl space-y-4 pt-2 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#51E2F5] font-bold text-sm sm:text-base font-display">
                <Lock className="w-5 h-5 text-[#51E2F5]" />
                <span>Immutable Cryptographic Audit Trail</span>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#51E2F5]/10 text-[#51E2F5] border border-[#51E2F5]/30 uppercase">
                Append-Only Ledger
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.65]">
              Every state transition, AI draft modification, manager edit, and feedback submission is permanently written to an append-only audit stream. No records can ever be altered or purged.
            </p>
          </motion.div>
        )}

        {activeTab === 'evidence' && (
          <motion.div
            whileHover={shouldReduceMotion ? undefined : { y: -4 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="p-6 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl space-y-4 pt-2 shadow-sm"
          >
            <div className="flex items-center gap-2 text-[#9DF9EF] font-bold text-sm sm:text-base font-display">
              <Database className="w-5 h-5 text-[#9DF9EF]" />
              <span>Atomic Evidence Extraction & Citation Map</span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-[1.65]">
              Feedback isn't just processed as raw text. The Collector Agent segments inputs into distinct atomic facts tagged with sentiment, date, and source type, providing traceable line-by-line citations for every review assertion.
            </p>
          </motion.div>
        )}

      </motion.div>
    </Section>
  );
};
