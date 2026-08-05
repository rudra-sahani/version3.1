import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useTheme } from '../../contexts/ThemeContext.tsx';
import {
  Shield,
  ArrowRight,
  UserCheck,
  FileText,
  Monitor,
  BarChart3,
  FileCheck,
  PieChart,
  Lock,
  Activity
} from 'lucide-react';
import { Section, Eyebrow, HighlightText, TiltedMockup, AnimatedCounter } from '../ui/index.ts';
import { AgentPipeline } from '../ui/AgentPipeline.tsx';
import { UserRole } from '../../../shared/types/common.js';

interface LandingHeroProps {
  heroScale: any;
  heroOpacity: any;
  shouldReduceMotion: boolean;
  heroSimTab: 'command' | 'workspace' | 'citations' | 'analytics' | 'audit';
  setHeroSimTab: React.Dispatch<React.SetStateAction<'command' | 'workspace' | 'citations' | 'analytics' | 'audit'>>;
  handleRoleAction: (email: string, role: UserRole) => void;
}

export const LandingHero: React.FC<LandingHeroProps> = ({
  heroScale,
  heroOpacity,
  shouldReduceMotion,
  heroSimTab,
  setHeroSimTab,
  handleRoleAction
}) => {
  const { theme } = useTheme();

  return (
    <Section variant="dark" className="pt-8 pb-16 text-center overflow-hidden relative">
      {/* Soft animated gradient background mesh */}
      {(
        <div
          className="absolute inset-x-0 top-0 h-[700px] pointer-events-none overflow-hidden z-0"
          style={{
            maskImage: 'linear-gradient(to bottom, black 0%, black 55%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 55%, transparent 100%)'
          }}
        >
          {/* Upper-Left Blob: Cyan / Brand Primary */}
          <motion.div
            className={`absolute -top-16 -left-16 w-[550px] h-[550px] rounded-full blur-[90px] ${theme === 'light' ? 'mix-blend-multiply' : 'mix-blend-screen'} opacity-[0.35]`}
            style={{ backgroundColor: 'var(--color-brand-primary)' }}
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    x: [0, 45, -30, 0],
                    y: [0, 50, -20, 0],
                  }
            }
            transition={{
              duration: 22,
              ease: 'easeInOut',
              repeat: Infinity,
              repeatType: 'reverse',
            }}
          />

          {/* Upper-Right Blob: Mint / Brand Secondary */}
          <motion.div
            className={`absolute -top-20 -right-16 w-[600px] h-[600px] rounded-full blur-[90px] ${theme === 'light' ? 'mix-blend-multiply' : 'mix-blend-screen'} opacity-[0.35]`}
            style={{ backgroundColor: 'var(--color-brand-secondary)' }}
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    x: [0, -50, 35, 0],
                    y: [0, 40, -30, 0],
                  }
            }
            transition={{
              duration: 26,
              ease: 'easeInOut',
              repeat: Infinity,
              repeatType: 'reverse',
            }}
          />

          {/* Center-Bottom Blob: Coral / Brand Highlight */}
          <motion.div
            className={`absolute top-[260px] left-1/2 -translate-x-1/2 w-[650px] h-[650px] rounded-full blur-[90px] ${theme === 'light' ? 'mix-blend-multiply' : 'mix-blend-screen'} opacity-[0.3]`}
            style={{ backgroundColor: 'var(--color-brand-highlight)' }}
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    x: ['-50%', 'calc(-50% + 40px)', 'calc(-50% - 40px)', '-50%'],
                    y: [0, -45, 25, 0],
                  }
            }
            transition={{
              duration: 20,
              ease: 'easeInOut',
              repeat: Infinity,
              repeatType: 'reverse',
            }}
          />
        </div>
      )}

      <motion.div
        style={{
          scale: shouldReduceMotion ? 1 : heroScale,
          opacity: shouldReduceMotion ? 1 : heroOpacity
        }}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-6 max-w-4xl mx-auto relative z-10"
      >
        {/* Eyebrow */}
        <AgentPipeline className="mb-2" />

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-medium text-[var(--color-text-primary)] tracking-tight leading-[1.08] font-display">
          Bias-Aware Performance Intelligence with{' '}
          <span className="inline-block whitespace-nowrap">Line-by-Line</span>{' '}
          <HighlightText className="font-extrabold">Evidence Grounding</HighlightText>
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-lg text-[var(--color-text-secondary)] max-w-3xl mx-auto leading-[1.65] font-normal">
          An autonomous 5-agent pipeline that eliminates bias, grounds every claim in evidence, and locks it in an immutable audit trail.
        </p>

        {/* CTA Group */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <motion.button
            whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            onClick={() => handleRoleAction('hr.admin@verireview.ai', 'HR_ADMIN')}
            className="bg-[#51E2F5] hover:bg-[#38cbe0] text-slate-950 font-bold text-sm px-6 py-3 rounded-xl flex items-center gap-2 transition-all shadow-xl shadow-[#51E2F5]/25 cursor-pointer focus-ring"
          >
            <Shield className="w-4 h-4 text-slate-950" />
            <span>Explore HR Governance Admin</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>

          <motion.button
            whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            onClick={() => handleRoleAction('marcus.manager@verireview.ai', 'MANAGER')}
            className="glass-level-2 hover:bg-[#182842] text-[var(--color-text-primary)] border border-[#51E2F5]/30 text-sm font-semibold px-5 py-3 rounded-xl flex items-center gap-2 transition-all cursor-pointer focus-ring"
          >
            <UserCheck className="w-4 h-4 text-[#51E2F5]" />
            <span>Demo Manager Workspace</span>
          </motion.button>

          <motion.button
            whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            onClick={() => handleRoleAction('alex.employee@verireview.ai', 'EMPLOYEE')}
            className="bg-[var(--color-bg-elevated)] hover:bg-[#131F33] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)] text-sm font-semibold px-5 py-3 rounded-xl flex items-center gap-2 transition-all cursor-pointer focus-ring"
          >
            <FileText className="w-4 h-4 text-[#9DF9EF]" />
            <span>Employee Portal View</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Interactive Floating Software Device Preview Wrapped in TiltedMockup */}
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.97 }}
        animate={{
          opacity: 1,
          y: shouldReduceMotion ? 0 : [0, -8, 0],
          scale: 1
        }}
        transition={{
          opacity: { duration: 0.8, delay: 0.2 },
          scale: { duration: 0.8, delay: 0.2 },
          y: shouldReduceMotion ? {} : { duration: 6, repeat: Infinity, ease: 'easeInOut' }
        }}
        className="mt-12 max-w-5xl mx-auto text-left relative group"
      >
        {/* Ambient Cyan Backdrop Glow */}
        <div className="absolute -inset-1 bg-gradient-to-r from-[#51E2F5]/30 via-[#9DF9EF]/20 to-[#FFA8BE]/20 rounded-3xl blur-2xl opacity-60 group-hover:opacity-85 transition duration-1000 pointer-events-none" />

        <TiltedMockup>
          {/* Device Hardware Frame */}
          <div className="relative glass-level-3 border border-[#51E2F5]/40 rounded-2xl overflow-hidden shadow-2xl shadow-[#080C14]">
            
            {/* Hardware Glass Reflection Overlay */}
            <div className="absolute top-0 right-0 left-0 h-16 bg-gradient-to-b from-white/10 to-transparent pointer-events-none z-20" />

            {/* Window Title Bar */}
            <div className="bg-[#0E1626] border-b border-[#A28089]/20 px-4 py-3 flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#ff5f56] inline-block shadow-sm" />
                <span className="w-3 h-3 rounded-full bg-[#ffbd2e] inline-block shadow-sm" />
                <span className="w-3 h-3 rounded-full bg-[#27c939] inline-block shadow-sm" />
                <span className="ml-2 text-xs font-mono font-bold text-slate-300 flex items-center gap-2">
                  <Monitor className="w-3.5 h-3.5 text-[#51E2F5]" />
                  <span>VeriReview AI Enterprise Workspace</span>
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#51E2F5]/10 text-[#51E2F5] border border-[#51E2F5]/30 text-[10px] font-mono font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#51E2F5] animate-ping" />
                  5-Agent Pipeline Active
                </span>
              </div>
            </div>

            {/* Live Simulator Header Tabs */}
            <div className="bg-[#131F33]/90 border-b border-[#A28089]/20 px-4 py-2 flex items-center gap-2 overflow-x-auto custom-scrollbar relative z-10">
              {[
                { id: 'command', label: 'Command Center', icon: BarChart3 },
                { id: 'workspace', label: 'Manager Workspace', icon: UserCheck },
                { id: 'citations', label: 'Evidence & Citations', icon: FileCheck },
                { id: 'analytics', label: 'Exec Analytics', icon: PieChart },
                { id: 'audit', label: 'Audit Stream', icon: Lock }
              ].map((tab) => {
                const IconComp = tab.icon;
                const isActive = heroSimTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setHeroSimTab(tab.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer relative ${
                      isActive
                        ? 'bg-[#51E2F5] text-slate-950 shadow-sm font-bold'
                        : 'text-slate-300 hover:bg-[#182842]'
                    }`}
                  >
                    <IconComp className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Simulated Tab Content View */}
            <div className="p-5 bg-[#080C14]/90 min-h-[340px] flex flex-col justify-between space-y-4 relative z-10">
              <AnimatePresence mode="wait">
                {heroSimTab === 'command' && (
                  <motion.div
                    key="command"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-[#131F33] p-3.5 rounded-xl border border-[#A28089]/20">
                        <span className="text-[10px] text-slate-400 font-mono uppercase block">Active Review Cycle</span>
                        <div className="text-xl font-bold text-white mt-1 font-display">2026 Q3 Annual</div>
                        <span className="text-[10px] text-[#51E2F5] font-mono">92% Completion Rate</span>
                      </div>
                      <div className="bg-[#131F33] p-3.5 rounded-xl border border-[#A28089]/20">
                        <span className="text-[10px] text-slate-400 font-mono uppercase block">Evidence Indexed</span>
                        <div className="text-xl font-bold text-[#9DF9EF] mt-1 font-display">1,420 Nodes</div>
                        <span className="text-[10px] text-emerald-400 font-mono">100% Grounded Claims</span>
                      </div>
                      <div className="bg-[#131F33] p-3.5 rounded-xl border border-[#A28089]/20">
                        <span className="text-[10px] text-slate-400 font-mono uppercase block">Bias Guardrails</span>
                        <div className="text-xl font-bold text-amber-300 mt-1 font-display">4 Active Scans</div>
                        <span className="text-[10px] text-amber-400 font-mono">0 High Unresolved</span>
                      </div>
                      <div className="bg-[#131F33] p-3.5 rounded-xl border border-[#A28089]/20">
                        <span className="text-[10px] text-slate-400 font-mono uppercase block">Audit Ledger</span>
                        <div className="text-xl font-bold text-slate-200 mt-1 font-display">Verified</div>
                        <span className="text-[10px] text-slate-400 font-mono">Append-Only Stream</span>
                      </div>
                    </div>

                    <div className="p-4 bg-[#0E1626] rounded-xl border border-[#51E2F5]/25 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white font-display flex items-center gap-2">
                          <Activity className="w-4 h-4 text-[#51E2F5]" />
                          Org Completion Breakdown
                        </span>
                        <span className="text-slate-400 font-mono text-[11px]">Departmental Status</span>
                      </div>
                      <div className="space-y-2 pt-1 text-xs">
                        <div className="flex items-center justify-between text-slate-300">
                          <span>Engineering (42 Direct Reports)</span>
                          <span className="font-mono text-[#51E2F5] font-bold">98%</span>
                        </div>
                        <div className="w-full h-1.5 bg-[#131F33] rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: '98%' }}
                            transition={{ duration: 0.8 }}
                            className="h-full bg-[#51E2F5] rounded-full"
                          />
                        </div>

                        <div className="flex items-center justify-between text-slate-300 pt-1">
                          <span>Product & Design (18 Direct Reports)</span>
                          <span className="font-mono text-[#9DF9EF] font-bold">88%</span>
                        </div>
                        <div className="w-full h-1.5 bg-[#131F33] rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: '88%' }}
                            transition={{ duration: 0.8, delay: 0.1 }}
                            className="h-full bg-[#9DF9EF] rounded-full"
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {heroSimTab === 'workspace' && (
                  <motion.div
                    key="workspace"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-[#A28089]/20">
                      <div>
                        <div className="text-xs font-bold text-white font-display">Evaluation Draft: Alex Employee (Senior Engineer)</div>
                        <div className="text-[11px] text-slate-400">Evaluator: Marcus Manager • Q3 Performance Synthesis</div>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                        1 Bias Flag Flagged
                      </span>
                    </div>

                    <div className="p-3 bg-[#131F33] rounded-xl border border-[#51E2F5]/30 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-[#51E2F5] text-[11px]">AI DRAFT ASSERTION #1</span>
                        <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30 font-mono">
                          Citation [EVD-1042] Attached
                        </span>
                      </div>
                      <p className="text-slate-200 leading-relaxed">
                        "Alex spearheaded the database migration to Cloud SQL, reducing query latency by 42% while maintaining zero downtime during peak deployment traffic."
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <button className="px-2.5 py-1 rounded bg-[#51E2F5]/20 text-[#51E2F5] border border-[#51E2F5]/40 text-[10px] font-bold hover:bg-[#51E2F5]/30 transition-colors">
                          Accept Claim
                        </button>
                        <button className="px-2.5 py-1 rounded bg-[#182842] text-slate-300 text-[10px] font-semibold hover:text-white transition-colors">
                          Edit Claim Text
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {heroSimTab === 'citations' && (
                  <motion.div
                    key="citations"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <div className="text-xs font-bold text-white font-display">Indexed Evidence Citation Inspector</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 bg-[#131F33] rounded-xl border border-[#51E2F5]/30 text-xs space-y-1">
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className="text-[#51E2F5] font-bold">[EVD-1042] Peer Review</span>
                          <span className="text-slate-400">2026-07-14</span>
                        </div>
                        <div className="text-slate-200 text-[11px]">"Alex's work on the database indexing optimization sped up analytics load times dramatically."</div>
                      </div>

                      <div className="p-3 bg-[#131F33] rounded-xl border border-[#9DF9EF]/30 text-xs space-y-1">
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className="text-[#9DF9EF] font-bold">[EVD-1088] Self-Assessment</span>
                          <span className="text-slate-400">2026-07-18</span>
                        </div>
                        <div className="text-slate-200 text-[11px]">"Led technical design review for microservices decoupling and mentored junior engineers."</div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {heroSimTab === 'analytics' && (
                  <motion.div
                    key="analytics"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <div className="text-xs font-bold text-white font-display">Executive Rating Distribution & Calibration</div>
                    <div className="p-4 bg-[#131F33] rounded-xl border border-[#A28089]/20 space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-300">
                        <span>Exceeds Expectations (18%)</span>
                        <span>Meets Expectations (72%)</span>
                        <span>Needs Improvement (10%)</span>
                      </div>
                      <div className="w-full h-3 bg-[#080C14] rounded-full overflow-hidden flex">
                        <div className="h-full bg-[#51E2F5]" style={{ width: '18%' }} title="Exceeds 18%" />
                        <div className="h-full bg-[#9DF9EF]" style={{ width: '72%' }} title="Meets 72%" />
                        <div className="h-full bg-[#FFA8BE]" style={{ width: '10%' }} title="Needs Imp 10%" />
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono text-center">
                        Balanced bell-curve distribution compliant with org calibration policies.
                      </div>
                    </div>
                  </motion.div>
                )}

                {heroSimTab === 'audit' && (
                  <motion.div
                    key="audit"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-2 font-mono text-[11px]"
                  >
                    <div className="text-xs font-bold text-white font-sans mb-2">Cryptographic Append-Only Event Stream</div>
                    <div className="p-2.5 bg-[#131F33] rounded-lg border border-[#A28089]/20 text-slate-300 space-y-1">
                      <div className="text-[#51E2F5]">[EVT-90412] AI_DRAFT_GENERATED • 2026-08-04T03:40:12Z</div>
                      <div className="text-slate-400">Target: alex.employee@verireview.ai | Model: Gemini-Pro | Tokens: 842</div>
                    </div>
                    <div className="p-2.5 bg-[#131F33] rounded-lg border border-[#A28089]/20 text-slate-300 space-y-1">
                      <div className="text-[#9DF9EF]">[EVT-90415] HUMAN_EDIT_SAVED • 2026-08-04T03:45:00Z</div>
                      <div className="text-slate-400">Actor: marcus.manager@verireview.ai | Modified Assertion #1 Prose</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Bottom Bar inside Simulator */}
              <div className="pt-2 border-t border-[#A28089]/20 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Interactive Live Preview</span>
                <button
                  onClick={() => handleRoleAction('hr.admin@verireview.ai', 'HR_ADMIN')}
                  className="text-[#51E2F5] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span>Launch Full App Experience</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

            </div>

          </div>
        </TiltedMockup>
      </motion.div>

      {/* Floating Enterprise Metrics Summary */}
      <div className="pt-12 grid grid-cols-2 md:grid-cols-4 gap-4 text-left max-w-4xl mx-auto">
        {[
          { val: '100%', label: 'Evidence Grounded Claims', color: 'var(--color-brand-primary)' },
          { val: '4 Guardrails', label: 'Automated Bias Scans', color: 'var(--color-brand-secondary)' },
          { val: 'Immutable', label: 'Audit Trail Stream', color: 'var(--color-brand-highlight)' },
          { val: 'Zero', label: 'Ungrounded Hallucinations', color: 'var(--color-text-primary)' }
        ].map((m, idx) => (
          <motion.div
            key={idx}
            whileHover={shouldReduceMotion ? undefined : { y: -4, scale: 1.02 }}
            transition={{ type: 'spring', stiffness: 300 }}
            className="p-4 rounded-2xl glass-level-2 border border-[#51E2F5]/25 shadow-md"
          >
            <div className="text-2xl font-extrabold font-display" style={{ color: m.color }}>
              <AnimatedCounter value={m.val} />
            </div>
            <div className="text-xs text-[var(--color-text-secondary)] font-medium mt-0.5">{m.label}</div>
          </motion.div>
        ))}
      </div>
    </Section>
  );
};
