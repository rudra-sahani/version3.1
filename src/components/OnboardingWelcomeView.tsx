import React from 'react';
import { motion } from 'motion/react';
import { Building2, UserPlus, ArrowRight, ShieldCheck, Sparkles, CheckCircle2, Clock, Circle, FileText, Users, Upload, Send, Play } from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';

interface OnboardingWelcomeViewProps {
  currentUser: UserProfile;
  onCreateOrg: () => void;
  onJoinOrg: () => void;
  onLogout: () => void;
}

export const OnboardingWelcomeView: React.FC<OnboardingWelcomeViewProps> = ({
  currentUser,
  onCreateOrg,
  onJoinOrg,
  onLogout
}) => {
  // Onboarding steps with real status indicators
  const checklistSteps = [
    {
      id: 1,
      title: 'Email Address & Identity Verification',
      description: 'Account created & work email address verified.',
      status: 'completed',
      icon: CheckCircle2
    },
    {
      id: 2,
      title: 'Organization Setup',
      description: 'Create a new organization or enter an invitation code to join.',
      status: currentUser.organization_id ? 'completed' : 'current',
      icon: Building2
    },
    {
      id: 3,
      title: 'Configure Evaluation Preferences',
      description: 'Set default review frequency, report language, and AI guardrails.',
      status: currentUser.organization_id ? 'completed' : 'pending',
      icon: FileText
    },
    {
      id: 4,
      title: 'Define Department Structure',
      description: 'Organize teams and reporting relationships across your company.',
      status: 'pending',
      icon: Users
    },
    {
      id: 5,
      title: 'Import Workforce Roster',
      description: 'Upload employee data via CSV, Excel, or JSON.',
      status: 'pending',
      icon: Upload
    },
    {
      id: 6,
      title: 'Invite Leadership & Team',
      description: 'Dispatch role-based invitation codes to Managers and HR Admins.',
      status: 'pending',
      icon: Send
    },
    {
      id: 7,
      title: 'Launch Performance Review Cycle',
      description: 'Initiate continuous AI feedback pipelines and evaluation periods.',
      status: 'pending',
      icon: Play
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4 md:p-8 selection:bg-purple-500 selection:text-white">
      
      {/* Background Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_30%,rgba(120,119,198,0.12),rgba(255,255,255,0))] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-4xl w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-10 shadow-2xl space-y-8 relative z-10 my-8"
      >
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/80 border border-purple-800/80 text-purple-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Enterprise SaaS Onboarding Hub</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-400">VeriReview AI</span>
          </h1>

          <p className="text-sm text-slate-400 max-w-lg mx-auto">
            Logged in as <strong className="text-slate-200">{currentUser.full_name}</strong> (<span className="text-purple-300">{currentUser.email}</span>). Complete the onboarding steps below to launch your performance governance workspace.
          </p>
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* Create Organization Card */}
          <button
            onClick={onCreateOrg}
            className="group text-left p-6 rounded-2xl bg-gradient-to-br from-slate-800/80 to-purple-950/30 hover:from-slate-800 hover:to-purple-950/60 border border-purple-500/40 hover:border-purple-400 transition-all duration-200 space-y-4 hover:shadow-xl hover:shadow-purple-900/20 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center border border-purple-500/40 group-hover:scale-105 transition-transform">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-white group-hover:text-purple-300 transition-colors">
                  Create New Organization
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Set up a new company workspace, define departments, review preferences, and obtain full Organization Owner RBAC rights.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-300 pt-2">
              <span>Start Setup Wizard</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Join Organization Card */}
          <button
            onClick={onJoinOrg}
            className="group text-left p-6 rounded-2xl bg-gradient-to-br from-slate-800/80 to-indigo-950/30 hover:from-slate-800 hover:to-indigo-950/60 border border-indigo-500/40 hover:border-indigo-400 transition-all duration-200 space-y-4 hover:shadow-xl hover:shadow-indigo-900/20 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center border border-indigo-500/40 group-hover:scale-105 transition-transform">
                <UserPlus className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-white group-hover:text-indigo-300 transition-colors">
                  Join Existing Organization
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Have an invitation? Enter your 6-character invitation code or organization link provided by your HR team.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-300 pt-2">
              <span>Enter Code or Link</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

        </div>

        {/* Onboarding Progress Checklist */}
        <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-700/50">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Workspace Onboarding Checklist
              </h3>
            </div>
            <span className="text-[11px] font-mono text-purple-300 bg-purple-950/80 border border-purple-800/80 px-2.5 py-0.5 rounded-full font-bold">
              1 of 7 Completed
            </span>
          </div>

          <div className="space-y-2.5">
            {checklistSteps.map(step => {
              const IconComponent = step.icon;
              return (
                <div
                  key={step.id}
                  className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 text-xs ${
                    step.status === 'completed'
                      ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-200'
                      : step.status === 'current'
                      ? 'bg-purple-950/40 border-purple-700/80 text-purple-200'
                      : 'bg-slate-800/30 border-slate-700/40 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-1.5 rounded-lg shrink-0 ${
                      step.status === 'completed' ? 'bg-emerald-900/60 text-emerald-400' :
                      step.status === 'current' ? 'bg-purple-900/60 text-purple-400' :
                      'bg-slate-800 text-slate-500'
                    }`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-100 flex items-center gap-2">
                        <span>{step.id}. {step.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-400">{step.description}</p>
                    </div>
                  </div>

                  <div className="shrink-0 font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded">
                    {step.status === 'completed' && <span className="text-emerald-400 bg-emerald-950 border border-emerald-800 px-2 py-0.5 rounded">Verified</span>}
                    {step.status === 'current' && <span className="text-purple-300 bg-purple-950 border border-purple-800 px-2 py-0.5 rounded">Action Required</span>}
                    {step.status === 'pending' && <span className="text-slate-500 bg-slate-800 px-2 py-0.5 rounded">Pending</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer info & Logout */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2 text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>SOC2 Type II • Role-Based RBAC • Store-and-Forward AI Pipeline</span>
          </div>

          <button
            onClick={onLogout}
            className="text-slate-400 hover:text-white underline transition-colors"
          >
            Sign Out
          </button>
        </div>

      </motion.div>
    </div>
  );
};

