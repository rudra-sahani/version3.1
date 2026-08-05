import React from 'react';
import { Shield, Globe } from 'lucide-react';
import { Logo } from '../Logo.tsx';

export const LandingFooter: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-[#A28089]/20 py-16 px-4 sm:px-6 bg-[#080C14] text-xs text-slate-400 relative z-10">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
        
        {/* Column 1: Brand & Overview */}
        <div className="lg:col-span-2 space-y-4 pr-4">
          <div className="flex items-center gap-3">
            <Logo size={32} showWordmark={true} />
          </div>

          <p className="text-xs text-slate-300 leading-relaxed max-w-sm">
            The enterprise standard for evidence-grounded, bias-aware 360° performance intelligence. Uniting autonomous 5-Agent processing, line-item human oversight, and immutable audit logs.
          </p>

          <div className="pt-2 flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0E1626] border border-[#A28089]/20 text-[11px] font-mono text-slate-300">
              <Shield className="w-3.5 h-3.5 text-[#51E2F5]" /> Line-by-Line Evidence Grounding
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0E1626] border border-[#A28089]/20 text-[11px] font-mono text-slate-300">
              <Globe className="w-3 h-3 text-[#9DF9EF]" /> Immutable Audit Trail Stream
            </span>
          </div>

          <div className="text-[11px] text-slate-400 pt-2 font-mono">
            © 2026 VeriReview AI Inc. Version 3.0 Enterprise Governance Engine.
          </div>
        </div>

        {/* Column 2: Platform Modules */}
        <div className="space-y-3">
          <h4 className="font-bold text-xs text-white uppercase tracking-wider font-mono">Platform Modules</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#modules" className="hover:text-[#51E2F5] transition-colors">Executive Analytics</a></li>
            <li><a href="#modules" className="hover:text-[#51E2F5] transition-colors">HR Operations Hub</a></li>
            <li><a href="#modules" className="hover:text-[#51E2F5] transition-colors">Manager Evaluation Hub</a></li>
            <li><a href="#modules" className="hover:text-[#51E2F5] transition-colors">Employee Portal</a></li>
            <li><a href="#modules" className="hover:text-[#51E2F5] transition-colors">Administration Center</a></li>
          </ul>
        </div>

        {/* Column 3: Architecture & AI */}
        <div className="space-y-3">
          <h4 className="font-bold text-xs text-white uppercase tracking-wider font-mono">AI Architecture</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#pipeline" className="hover:text-[#51E2F5] transition-colors">5-Agent Pipeline</a></li>
            <li><a href="#pipeline" className="hover:text-[#51E2F5] transition-colors">Collector Fact Atomizer</a></li>
            <li><a href="#pipeline" className="hover:text-[#51E2F5] transition-colors">Bias Detection Guardrails</a></li>
            <li><a href="#pipeline" className="hover:text-[#51E2F5] transition-colors">Evidence Citation Map</a></li>
            <li><a href="#trust" className="hover:text-[#51E2F5] transition-colors">Trust & Governance</a></li>
          </ul>
        </div>

        {/* Column 4: Resources & Legal */}
        <div className="space-y-3">
          <h4 className="font-bold text-xs text-white uppercase tracking-wider font-mono">Resources & Legal</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#faq" className="hover:text-[#51E2F5] transition-colors">Governance FAQ</a></li>
            <li><span className="text-slate-400 cursor-default">Privacy & Data Policy</span></li>
            <li><span className="text-slate-500 cursor-default">Terms of Service</span></li>
            <li><span className="text-slate-400 cursor-default flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> System Status: Normal</span></li>
          </ul>
        </div>

      </div>
    </footer>
  );
};
