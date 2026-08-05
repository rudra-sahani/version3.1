import React, { useState } from 'react';
import { motion, useScroll, useTransform, useSpring, useReducedMotion } from 'motion/react';
import {
  Shield,
  Brain,
  Cpu,
  ArrowRight,
  Lock,
  Database,
  ShieldAlert,
  FileText,
  Activity,
  UserCheck,
  BarChart3,
  Building2,
  UserPlus,
  FileSpreadsheet,
  FileCheck,
  Search,
  SlidersHorizontal,
  Users,
  Clock
} from 'lucide-react';
import { UserRole } from '../../shared/types/common.ts';
import { Logo } from './Logo.tsx';
import { ThemeToggle } from './ui/ThemeToggle.tsx';
import {
  LandingHero,
  LandingProblemSection,
  LandingHowItWorks,
  LandingRoleTabs,
  LandingPipeline,
  LandingModules,
  LandingShowcase,
  LandingTrust,
  LandingFaq,
  LandingFooter
} from './landing/index.ts';

interface PublicLandingViewProps {
  onSignIn?: () => void;
  onGetStarted?: () => void;
  onDemoLogin?: (email: string, role: UserRole) => void;
  onExploreDemo?: () => void;
}

export const PublicLandingView: React.FC<PublicLandingViewProps> = ({
  onSignIn,
  onGetStarted,
  onDemoLogin,
  onExploreDemo
}) => {
  const [activeTab, setActiveTab] = useState<'agents' | 'guardrails' | 'audit' | 'evidence'>('agents');
  const [activeRolePreview, setActiveRolePreview] = useState<'hr' | 'manager' | 'employee' | 'exec' | 'admin'>('hr');
  const [activeModuleTour, setActiveModuleTour] = useState<string>('exec_command');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [faqSearch, setFaqSearch] = useState<string>('');
  
  // State for interactive hero software simulator preview
  const [heroSimTab, setHeroSimTab] = useState<'command' | 'workspace' | 'citations' | 'analytics' | 'audit'>('command');
  
  // State for interactive pipeline node selection
  const [selectedPipelineNode, setSelectedPipelineNode] = useState<number>(0);

  // Motion & Scroll Choreography
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();

  // Smooth scroll springs
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  // Parallax Layering Transforms
  const ambientY1 = useTransform(smoothScroll, [0, 1], [0, -180]);
  const ambientY2 = useTransform(smoothScroll, [0, 1], [0, -320]);
  const ambientY3 = useTransform(smoothScroll, [0, 1], [0, 150]);
  const ambientRotate = useTransform(smoothScroll, [0, 1], [0, 45]);
  const lightBeamX = useTransform(smoothScroll, [0, 0.5, 1], ['-30%', '50%', '130%']);
  const lightBeamOpacity = useTransform(smoothScroll, [0, 0.2, 0.8, 1], [0.3, 0.8, 0.8, 0.2]);

  // Hero Hardware Scroll Transformation
  const heroScale = useTransform(smoothScroll, [0, 0.2], [1, 0.96]);
  const heroOpacity = useTransform(smoothScroll, [0, 0.25], [1, 0.9]);

  const handleRoleAction = (email: string, role: UserRole) => {
    if (onDemoLogin) {
      onDemoLogin(email, role);
    } else if (onExploreDemo) {
      onExploreDemo();
    }
  };

  // 1. Enterprise Real Workflow Steps
  const workflowSteps = [
    {
      step: '01',
      title: 'Create Organization',
      icon: Building2,
      accentColor: '#51E2F5',
      badge: 'Tenant Setup',
      description: 'Provision isolated enterprise organization workspace with custom governance thresholds, domain rules, and department structures.'
    },
    {
      step: '02',
      title: 'Invite Workforce',
      icon: UserPlus,
      accentColor: '#9DF9EF',
      badge: 'Directory Sync',
      description: 'Populate organization directory, manager-employee report hierarchies, and role assignments via bulk import or administration directory.'
    },
    {
      step: '03',
      title: 'Collect 360° Feedback',
      icon: FileSpreadsheet,
      accentColor: '#FFA8BE',
      badge: 'Multi-Source',
      description: 'Gather multi-directional peer feedback, self-assessments, manager observations, and quantifiable achievement evidence.'
    },
    {
      step: '04',
      title: '5-Agent AI Synthesis',
      icon: Cpu,
      accentColor: '#51E2F5',
      badge: 'Store-and-Forward',
      description: 'Collector atomizes raw text into evidence nodes; Retrieval clusters themes; Bias Agent applies 4 automated guardrail scans.'
    },
    {
      step: '05',
      title: 'Human Review & Override',
      icon: UserCheck,
      accentColor: '#FFA8BE',
      badge: 'Line-by-Line',
      description: 'Managers inspect claims sentence-by-sentence, edit draft prose, and explicitly acknowledge high-severity bias warnings.'
    },
    {
      step: '06',
      title: 'Executive Analytics',
      icon: BarChart3,
      accentColor: '#9DF9EF',
      badge: 'Intelligence',
      description: 'Execs monitor organization completion rates, departmental rating distributions, manager turnaround, and calibration risk alerts.'
    },
    {
      step: '07',
      title: 'Audit Trail & Publication',
      icon: FileCheck,
      accentColor: '#51E2F5',
      badge: 'Immutable Ledger',
      description: 'Publish transparent evaluations with line-item citations while permanently logging all AI drafts and human edits to audit stream.'
    }
  ];

  // 2. Implemented Platform Modules
  const platformModules = [
    {
      id: 'exec_command',
      title: 'Executive Command Center',
      category: 'Leadership & Strategy',
      icon: BarChart3,
      badge: 'Executive Level',
      description: 'High-level executive dashboard tracking organization-wide review cycle health, department completion, and calibration risk alerts.',
      features: ['KPI Summary Counters', 'Calibration Outlier Radar', 'Risk Severity Categorization', 'Department Heatmaps']
    },
    {
      id: 'exec_analytics',
      title: 'Executive Intelligence & Analytics',
      category: 'Analytics & Insights',
      icon: Activity,
      badge: 'Org-Wide Metrics',
      description: 'Deep analytical intelligence covering participation trends, rating distributions, manager turnaround speeds, and bias categories.',
      features: ['Bias Trend Radar', 'Department Rating Comparison', 'Manager Turnaround Metrics', 'CSV & JSON Data Export']
    },
    {
      id: 'hr_ops',
      title: 'HR Operations Hub',
      category: 'Program Management',
      icon: Shield,
      badge: 'HR Admin',
      description: 'Central operational workspace for setting up review cycles, managing workforce directories, tracking deadlines, and calibration queues.',
      features: ['Review Cycle Wizard', 'Bulk Workforce Import', 'Manager Re-assignment', 'Calibration Escalation Queue']
    },
    {
      id: 'manager_workspace',
      title: 'Manager Evaluation Hub',
      category: 'People Management',
      icon: UserCheck,
      badge: 'Manager Tooling',
      description: 'Dedicated workspace for managers to evaluate direct reports, review 360° evidence, and edit AI-synthesized draft reports.',
      features: ['Direct Report Progress Tracker', '360° Source Evidence Drawer', 'Claim-Level Accept/Edit/Reject', 'Mandatory Bias Acknowledgment']
    },
    {
      id: 'employee_portal',
      title: 'Employee Portal',
      category: 'Self-Service',
      icon: FileText,
      badge: 'Employee Access',
      description: 'Clean self-service portal for submitting self-assessments, providing peer feedback, and viewing finalized performance reviews.',
      features: ['Self-Assessment Submission', 'Peer Feedback Requests', 'Finalized Review Viewer', 'Line-Item Citation Drawer']
    },
    {
      id: 'ai_workspace',
      title: '5-Agent AI Review Pipeline',
      category: 'Core AI Engine',
      icon: Brain,
      badge: 'Autonomous AI',
      description: 'The core 5-agent pipeline that atomizes raw feedback, enforces source coverage, runs bias scans, and drafts cited reviews.',
      features: ['Collector Fact Atomizer', 'Retrieval Coverage Guard', 'Deterministic Bias Scans', 'Strict Citation Mapping']
    },
    {
      id: 'admin_governance',
      title: 'Enterprise Administration Center',
      category: 'Governance & Security',
      icon: SlidersHorizontal,
      badge: 'System Admin',
      description: 'Unified administrative center for managing organization policies, AI parameters, connection health tests, and user directory.',
      features: ['Org Profile & Identity', 'AI Provider Parameters', 'Live Connection Health Checks', 'User Access & RBAC Directory']
    },
    {
      id: 'audit_stream',
      title: 'Immutable Audit Stream',
      category: 'Compliance & Audit',
      icon: Lock,
      badge: 'Compliance Ledger',
      description: 'Append-only event logging system recording every AI run, prompt assertion, manager override, and policy modification.',
      features: ['Cryptographic Event Log', 'Actor & Timestamp Traceability', 'Original vs Edit Diff Inspector', 'CSV & JSON Audit Export']
    }
  ];

  // 3. Implemented Feature Showcase Items
  const featureShowcase = [
    {
      title: '360° Feedback Aggregation',
      description: 'Collects and synthesizes self-assessments, peer reviews, manager feedback, and achievement evidence into a unified record.',
      icon: Users
    },
    {
      title: '4 Automated Bias Guardrails',
      description: 'Scans every review draft for recency weight, source imbalance, sentiment extremity, and uncited claims before publishing.',
      icon: ShieldAlert
    },
    {
      title: 'Atomic Evidence Normalization',
      description: 'Breaks down unstructured feedback notes into discrete evidence nodes tagged with source type, timestamp, and sentiment.',
      icon: Database
    },
    {
      title: 'Line-by-Line Evidence Grounding',
      description: 'Every statement generated in a review draft links directly to clicked citation nodes from raw participant feedback.',
      icon: FileCheck
    },
    {
      title: 'Human-in-the-Loop Override',
      description: 'Managers retain full editing authority over AI prose while original AI drafts remain preserved for audit transparency.',
      icon: UserCheck
    },
    {
      title: 'Role-Based Workspace Isolation',
      description: 'Strict RBAC boundaries isolate HR Admins, Managers, and Employees to relevant views and permissions.',
      icon: Lock
    },
    {
      title: 'Executive & HR Analytics',
      description: 'Interactive analytics detailing review cycle progress, manager turnaround times, and department risk distributions.',
      icon: BarChart3
    },
    {
      title: 'Immutable Audit Trail',
      description: 'All system activities, AI runs, and human overrides are permanently logged to an append-only compliance ledger.',
      icon: Clock
    }
  ];

  // 4. Role Switching Data
  const rolePreviews = {
    hr: {
      role: 'HR_ADMIN' as UserRole,
      title: 'HR Governance Administrator',
      email: 'hr.admin@verireview.ai',
      badge: 'HR Admin Isolation',
      color: '#51E2F5',
      description: 'Full program management capabilities: set up review cycles, manage org directories, track deadlines, monitor compliance, and inspect audit logs.',
      capabilities: [
        'Create & Configure Review Cycles',
        'Bulk Import Workforce Roster',
        'Manage Departments & Teams',
        'Monitor Org-Wide Progress',
        'Inspect System Audit Logs'
      ]
    },
    manager: {
      role: 'MANAGER' as UserRole,
      title: 'Engineering Manager',
      email: 'marcus.manager@verireview.ai',
      badge: 'Manager Evaluation Workspace',
      color: '#9DF9EF',
      description: 'Focused evaluation workspace: review direct reports, inspect 360° evidence citations, edit AI-synthesized drafts, and acknowledge bias warnings.',
      capabilities: [
        'Track Direct Report Reviews',
        'Inspect 360° Evidence Drawer',
        'Line-by-Line Draft Editing',
        'Acknowledge High-Severity Bias Flags',
        'Submit Final Manager Reviews'
      ]
    },
    employee: {
      role: 'EMPLOYEE' as UserRole,
      title: 'Senior Software Engineer',
      email: 'alex.employee@verireview.ai',
      badge: 'Employee Self-Service Portal',
      color: '#FFA8BE',
      description: 'Self-service portal: complete self-assessments, submit peer feedback for colleagues, and view published reviews with transparent citation maps.',
      capabilities: [
        'Submit Self-Assessments',
        'Provide Peer Feedback',
        'View Published Performance Reviews',
        'Inspect Line-Item Citations',
        'Track Career Growth Goals'
      ]
    },
    exec: {
      role: 'HR_ADMIN' as UserRole,
      title: 'Executive / C-Suite Leader',
      email: 'hr.admin@verireview.ai',
      badge: 'Executive Command Center',
      color: '#51E2F5',
      description: 'Strategic intelligence suite: high-level dashboard metrics, department rating distribution radar, calibration risk alerts, and turnaround analytics.',
      capabilities: [
        'Executive KPI Summary',
        'Calibration Risk Radar',
        'Department Rating Comparison',
        'Manager Turnaround Speed',
        'Org Health Export Reports'
      ]
    },
    admin: {
      role: 'OWNER' as UserRole,
      title: 'System Owner / Admin',
      email: 'admin.owner@verireview.ai',
      badge: 'Tenant Admin & AI Control',
      color: '#9DF9EF',
      description: 'System-level administration: configure Gemini AI parameters, manage tenant settings, inspect connection health, and enforce global RBAC.',
      capabilities: [
        'Organization Tenant Profile',
        'AI Model & Prompt Configuration',
        'Live API Connection Health Checks',
        'Global User Role Assignment',
        'Compliance & Security Auditing'
      ]
    }
  };

  // 5. FAQ Items
  const faqList = [
    {
      q: 'How does VeriReview AI prevent AI hallucinations in performance reviews?',
      a: 'VeriReview AI uses a store-and-forward 5-agent pipeline with a strict Line-by-Line Evidence Grounding requirement. The Collector Agent atomizes raw feedback into verifiable evidence nodes. The Synthesis Agent is constrained to generate claims only if they link directly to indexed evidence citations.'
    },
    {
      q: 'What automated bias guardrails are enforced by the platform?',
      a: 'The Bias Detection Agent automatically runs four deterministic scans against every review draft: (1) Recency Weight (detects over-indexing on last 30 days), (2) Source Imbalance (flags missing peer or manager perspectives), (3) Sentiment Extremity (identifies emotive language without quantitative backing), and (4) Unsupported Claims (flags assertions lacking indexed citations).'
    },
    {
      q: 'Can managers edit or override AI-generated review text?',
      a: 'Yes. VeriReview AI enforces a strict Human-in-the-Loop policy. Managers can accept, edit, or reject individual draft assertions. If a high-severity bias flag is raised, the manager must explicitly acknowledge the flag and provide written justification before finalizing the review.'
    },
    {
      q: 'How does the Immutable Audit Stream function for compliance?',
      a: 'Every system event—including AI draft generation, prompt parameters, manager claim edits, bias flag acknowledgments, and final review publications—is recorded to an append-only audit stream. Authorized admins can inspect event logs or export them as CSV or JSON.'
    },
    {
      q: 'What role-based access controls (RBAC) are supported?',
      a: 'The platform supports four primary role levels: OWNER, HR_ADMIN, MANAGER, and EMPLOYEE. Permissions are enforced strictly on the backend to isolate sensitive review data, executive analytics, and administration controls.'
    },
    {
      q: 'Is self-serve online purchasing available?',
      a: 'Not currently. Enterprise deployments and dedicated tenant onboarding are managed directly with our solution architects.'
    }
  ];

  const filteredFaqs = faqList.filter(item =>
    faqSearch === '' ||
    item.q.toLowerCase().includes(faqSearch.toLowerCase()) ||
    item.a.toLowerCase().includes(faqSearch.toLowerCase())
  );

  // 6. Interactive 7-Stage Pipeline Nodes
  const pipelineNodes = [
    {
      id: 'node-01',
      title: '01. Collector Agent',
      subtitle: 'Fact Atomization',
      icon: Database,
      badge: 'Ingestion',
      description: 'Ingests unstructured 360° text notes and parses them into discrete, factual evidence statements tagged with date, source type, and sentiment score.',
      metrics: ['1,420 Nodes Extracted', '0.0% Structural Noise', 'Multi-Source Indexing']
    },
    {
      id: 'node-02',
      title: '02. Evidence Retrieval',
      subtitle: 'Coverage Guard',
      icon: Search,
      badge: 'Clustering',
      description: 'Clusters evidence nodes across time horizons and enforces a 0.3 minimum coverage floor across self, peer, and manager inputs to prevent cherry-picking.',
      metrics: ['360° Source Balance', 'Year-Round Temporal Index', 'Coverage Threshold Check']
    },
    {
      id: 'node-03',
      title: '03. Normalization Engine',
      subtitle: 'Structure & Tags',
      icon: SlidersHorizontal,
      badge: 'Standardization',
      description: 'Translates informal prose into standardized competency dimensions and quantitative metrics while maintaining full lineage to raw feedback.',
      metrics: ['Competency Mapping', 'Anonymity Preservation', 'Entity Disambiguation']
    },
    {
      id: 'node-04',
      title: '04. Bias Detection Agent',
      subtitle: '4 Guardrail Scans',
      icon: ShieldAlert,
      badge: 'Governance',
      description: 'Executes 4 automated guardrails: recency weight, source imbalance, sentiment extremity, and uncited claim flags before passing to synthesis.',
      metrics: ['4 Active Scans', 'Deterministic Rules', 'Severity Threshold Warnings']
    },
    {
      id: 'node-05',
      title: '05. Synthesis Agent',
      subtitle: 'Citation Mapping',
      icon: Brain,
      badge: 'Generation',
      description: 'Synthesizes objective, executive-ready review prose constrained strictly to claims that map directly to verified evidence citations [EVD-XXXX].',
      metrics: ['100% Citation Grounded', 'Zero Hallucinations', 'Executive Tone Control']
    },
    {
      id: 'node-06',
      title: '06. Human Oversight',
      subtitle: 'Line-by-Line Review',
      icon: UserCheck,
      badge: 'Human-in-the-Loop',
      description: 'Managers inspect every draft claim, accept or edit wording, and submit written justification if overriding high-severity bias warnings.',
      metrics: ['Line-by-Line Controls', 'Mandatory Flag Ack', 'Human Edit Diff Log']
    },
    {
      id: 'node-07',
      title: '07. Immutable Audit Stream',
      subtitle: 'Compliance Ledger',
      icon: Lock,
      badge: 'Verification',
      description: 'Permanently records all AI runs, prompt parameters, manager edit diffs, and publication events to an append-only cryptographic stream.',
      metrics: ['Append-Only Ledger', 'Actor Traceability', 'CSV/JSON Export Ready']
    }
  ];

  return (
    <div className="min-h-screen bg-[var(--color-bg-app)] text-[var(--color-text-primary)] flex flex-col font-sans selection:bg-[#51E2F5]/30 selection:text-white overflow-x-hidden relative bg-grid-pattern">

      {/* Dynamic Multi-Layer Ambient Lighting System */}
      <motion.div
        style={{ y: shouldReduceMotion ? 0 : ambientY1 }}
        className="fixed top-[-10%] left-[20%] w-[600px] h-[600px] bg-[#51E2F5]/10 blur-[160px] pointer-events-none rounded-full z-0"
      />
      <motion.div
        style={{ y: shouldReduceMotion ? 0 : ambientY2, rotate: shouldReduceMotion ? 0 : ambientRotate }}
        className="fixed top-[40%] right-[-10%] w-[700px] h-[700px] bg-[#9DF9EF]/08 blur-[200px] pointer-events-none rounded-full z-0"
      />
      <motion.div
        style={{ y: shouldReduceMotion ? 0 : ambientY3 }}
        className="fixed bottom-[-10%] left-[-5%] w-[600px] h-[600px] bg-[#FFA8BE]/06 blur-[180px] pointer-events-none rounded-full z-0"
      />

      {/* Dynamic Sweeping Cyan Light Beam */}
      <motion.div
        style={{
          left: shouldReduceMotion ? '50%' : lightBeamX,
          opacity: shouldReduceMotion ? 0.3 : lightBeamOpacity
        }}
        className="fixed top-0 w-[400px] h-full bg-gradient-to-r from-transparent via-[#51E2F5]/05 to-transparent skew-x-12 pointer-events-none z-0"
      />

      {/* MAIN NAVIGATION NAVBAR */}
      <nav className="border-b border-[var(--color-border-subtle)] bg-[var(--color-nav-bg)] backdrop-blur-xl sticky top-0 z-50 transition-all shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <Logo size={34} showWordmark={true} />
          </div>

          {/* Nav Anchors */}
          <div className="hidden lg:flex items-center gap-6 text-xs font-semibold text-[var(--color-text-secondary)]">
            {[
              { href: '#story', label: 'Product Story' },
              { href: '#workflow', label: 'How It Works' },
              { href: '#roles', label: 'Role View' },
              { href: '#pipeline', label: '5-Agent Engine' },
              { href: '#modules', label: 'Modules' },
              { href: '#showcase', label: 'Matrix' },
              { href: '#trust', label: 'Trust Center' },
              { href: '#faq', label: 'FAQ' }
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="relative py-1 transition-colors hover:text-[var(--color-text-primary)] group"
              >
                <span>{link.label}</span>
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#51E2F5] group-hover:w-full transition-all duration-200 ease-out rounded-full" />
              </a>
            ))}
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <motion.button
              whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
              onClick={() => onSignIn ? onSignIn() : handleRoleAction('hr.admin@verireview.ai', 'HR_ADMIN')}
              className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-[var(--color-bg-elevated)] hover:bg-[var(--color-bg-elevated-hover)] text-[var(--color-text-primary)] border border-[var(--color-border-subtle)] hover:border-[#51E2F5]/50 transition-all cursor-pointer focus-ring"
            >
              Sign In
            </motion.button>
            <motion.button
              whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
              onClick={() => onGetStarted ? onGetStarted() : handleRoleAction('hr.admin@verireview.ai', 'HR_ADMIN')}
              className="bg-[#51E2F5] hover:bg-[#38cbe0] text-slate-950 font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-[#51E2F5]/20 hover:shadow-[#51E2F5]/40 cursor-pointer focus-ring"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </div>
      </nav>

      <main className="relative z-10 flex-1">
        {/* HERO SECTION */}
        <LandingHero
          heroScale={heroScale}
          heroOpacity={heroOpacity}
          shouldReduceMotion={shouldReduceMotion}
          heroSimTab={heroSimTab}
          setHeroSimTab={setHeroSimTab}
          handleRoleAction={handleRoleAction}
        />

        {/* PROBLEM / SOLUTION SECTION (LIGHT) */}
        <LandingProblemSection />

        {/* HOW IT WORKS SECTION (DARK) */}
        <LandingHowItWorks workflowSteps={workflowSteps} />

        {/* ROLE TABS SECTION (LIGHT) */}
        <LandingRoleTabs
          activeRolePreview={activeRolePreview}
          setActiveRolePreview={setActiveRolePreview}
          rolePreviews={rolePreviews}
          handleRoleAction={handleRoleAction}
        />

        {/* PIPELINE SECTION (DARK) */}
        <LandingPipeline
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          selectedPipelineNode={selectedPipelineNode}
          setSelectedPipelineNode={setSelectedPipelineNode}
          pipelineNodes={pipelineNodes}
        />

        {/* MODULES SHOWCASE SECTION (LIGHT) */}
        <LandingModules
          platformModules={platformModules}
          activeModuleTour={activeModuleTour}
          setActiveModuleTour={setActiveModuleTour}
        />

        {/* CAPABILITY MATRIX SHOWCASE (DARK) */}
        <LandingShowcase featureShowcase={featureShowcase} />

        {/* TRUST CENTER SECTION (LIGHT) */}
        <LandingTrust />

        {/* FAQ SECTION (DARK) */}
        <LandingFaq
          filteredFaqs={filteredFaqs}
          openFaq={openFaq}
          setOpenFaq={setOpenFaq}
          faqSearch={faqSearch}
          setFaqSearch={setFaqSearch}
        />
      </main>

      {/* FOOTER */}
      <LandingFooter />

    </div>
  );
};
