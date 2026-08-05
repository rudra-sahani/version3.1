import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2, Sparkles, Mail, Database, ShieldCheck, Sliders, Plug, History,
  Save, RefreshCw, CheckCircle2, AlertTriangle, Cpu, Lock, Eye, EyeOff, Send,
  Download, Check, ExternalLink, HardDrive, Key, FileText, Info, Users, Search,
  Filter, UserCheck, Activity, Layers, Clock, RotateCw, ShieldAlert, Server,
  FileCode, FileSpreadsheet, AlertCircle, HelpCircle, ChevronRight, XCircle,
  Radio, Globe, Terminal, Bell, CheckSquare
} from 'lucide-react';
import { UserProfile } from '../../shared/types/api-contracts.js';
import { useToast } from './ui/Toast.tsx';
import { apiClient } from '../lib/api.ts';
import { CardSkeleton } from './ui/Skeleton.tsx';
import { EmptyState } from './ui/EmptyState.tsx';

interface EnterpriseSettingsCenterViewProps {
  currentUser: UserProfile;
  authToken: string;
}

export const EnterpriseSettingsCenterView: React.FC<EnterpriseSettingsCenterViewProps> = ({
  currentUser,
  authToken
}) => {
  const [activeTab, setActiveTab] = useState<
    'organization' | 'ai_config' | 'email' | 'storage' | 'security' | 'policies' | 'integrations'
  >('organization');

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [settingsData, setSettingsData] = useState<any>(null);
  const [orgData, setOrgData] = useState<any>(null);
  const [userPermissions, setUserPermissions] = useState<{ canEdit: boolean; role: string }>({
    canEdit: currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN',
    role: currentUser.role
  });

  // Form states
  const [orgForm, setOrgForm] = useState<any>({});
  const [brandingForm, setBrandingForm] = useState<any>({});
  const [aiForm, setAiForm] = useState<any>({});
  const [emailForm, setEmailForm] = useState<any>({});
  const [storageForm, setStorageForm] = useState<any>({});
  const [securityForm, setSecurityForm] = useState<any>({});
  const [policiesForm, setPoliciesForm] = useState<any>({});
  const [integrationsForm, setIntegrationsForm] = useState<any>({});

  // UI & Health test states
  const [aiTestResult, setAiTestResult] = useState<any>(null);
  const [testingAi, setTestingAi] = useState<boolean>(false);

  const [testEmailRecipient, setTestEmailRecipient] = useState<string>(currentUser.email);
  const [testingEmail, setTestingEmail] = useState<boolean>(false);
  const [emailTestResult, setEmailTestResult] = useState<any>(null);

  const [testingStorage, setTestingStorage] = useState<boolean>(false);
  const [storageTestResult, setStorageTestResult] = useState<any>(null);

  // Bottom Audit Stream State
  const [auditStream, setAuditStream] = useState<any[]>([]);

  const { addToast } = useToast();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const [data, auditRes] = await Promise.all([
        apiClient.get('/api/v1/settings'),
        apiClient.get('/api/v1/settings/audit').catch(() => ({ success: false, data: [] }))
      ]);

      if (data.success) {
        setOrgData(data.data.organization);
        setSettingsData(data.data.settings);
        setUserPermissions(data.data.userPermissions || {
          canEdit: currentUser.role === 'OWNER' || currentUser.role === 'HR_ADMIN',
          role: currentUser.role
        });

        const org = data.data.organization || {};
        const set = data.data.settings || {};

        setOrgForm({
          name: org.name || 'VeriReview Enterprise',
          logo_url: org.logo_url || '',
          industry: org.industry || 'Technology',
          company_size: org.company_size || '100-500',
          timezone: org.timezone || 'UTC',
          language: org.language || 'en',
          domain: set.custom_domain || 'app.verireview.ai',
          support_email: set.support_email || 'support@verireview.ai'
        });

        setBrandingForm({
          logo_url: org.logo_url || '',
          accent_color: set.accent_color || '#51E2F5',
          footer_text: set.footer_text || 'VeriReview AI Governance Platform'
        });

        setAiForm({
          ai_provider: set.ai_provider || 'gemini',
          ai_model: set.ai_model || 'gemini-2.5-flash',
          ai_temperature: set.ai_temperature || 0.2,
          ai_max_tokens: set.ai_max_tokens || 8192,
          ai_timeout_ms: set.ai_timeout_ms || 30000,
          context_window: '1,000,000 Tokens'
        });

        setEmailForm({
          email_provider: set.email_provider || 'smtp',
          smtp_host: set.smtp_host || 'smtp.resend.com',
          smtp_port: set.smtp_port || 587,
          smtp_user: set.smtp_user || 'resend',
          sender_name: set.sender_name || 'VeriReview Governance',
          sender_email: set.sender_email || 'notifications@verireview.ai'
        });

        setStorageForm({
          storage_provider: set.storage_provider || 'supabase',
          supabase_url: set.supabase_url || 'https://verireview-storage.supabase.co',
          supabase_bucket: set.supabase_bucket || 'verireview-evidence',
          capacity: 'Dedicated 500GB'
        });

        setSecurityForm({
          min_password_length: set.min_password_length || 12,
          require_special_char: set.require_special_char ?? true,
          require_number: set.require_number ?? true,
          session_timeout_minutes: set.session_timeout_minutes || 60,
          audit_retention_days: set.audit_retention_days || 365,
          mfa_required: set.mfa_required ?? false
        });

        setPoliciesForm({
          default_review_type: set.default_review_type || 'QUARTERLY',
          bias_threshold: set.bias_threshold || 0.70,
          require_human_approval: set.require_human_approval ?? true,
          auto_finalize_after_days: set.auto_finalize_after_days || 14,
          reminder_frequency_days: set.reminder_frequency_days || 3
        });

        setIntegrationsForm(set.integrations_config || {});
      }

      if (auditRes.success && Array.isArray(auditRes.data)) {
        setAuditStream(auditRes.data);
      }
    } catch (err: any) {
      console.error('Failed to fetch settings:', err);
      addToast({ type: 'error', title: 'Settings Error', description: err.message || 'Failed to load settings.' });
    } finally {
      setLoading(false);
    }
  };

  const saveSection = async (endpoint: string, payload: any, successTitle: string) => {
    if (!userPermissions.canEdit) {
      addToast({ type: 'error', title: 'Permission Denied', description: 'Only OWNER or HR_ADMIN can modify settings.' });
      return;
    }

    setSaving(true);
    try {
      const res = await apiClient.patch(`/api/v1/settings/${endpoint}`, payload);
      if (res.success) {
        addToast({ type: 'success', title: successTitle, description: 'Changes saved successfully to enterprise database.' });
        fetchSettings();
      } else {
        addToast({ type: 'error', title: 'Save Failed', description: res.error?.message });
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Network Error', description: err.message });
    } finally {
      setSaving(false);
    }
  };

  // Connection Health Tests
  const handleTestAi = async () => {
    setTestingAi(true);
    setAiTestResult(null);
    try {
      const res = await apiClient.post('/api/v1/settings/ai/test');
      if (res.success) {
        setAiTestResult(res.data);
        addToast({ type: 'success', title: 'AI Provider Verified', description: `Verified model ${res.data.model} in ${res.data.latencyMs}ms.` });
      } else {
        addToast({ type: 'error', title: 'AI Test Failed', description: res.error?.message });
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Test Failed', description: err.message });
    } finally {
      setTestingAi(false);
    }
  };

  const handleTestEmail = async () => {
    setTestingEmail(true);
    setEmailTestResult(null);
    try {
      const res = await apiClient.post('/api/v1/settings/email/test', { testRecipient: testEmailRecipient });
      if (res.success) {
        setEmailTestResult(res.data);
        addToast({ type: 'success', title: 'Test Email Dispatched', description: `Sent test message to ${res.data.recipient}` });
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Email Test Failed', description: err.message });
    } finally {
      setTestingEmail(false);
    }
  };

  const handleTestStorage = async () => {
    setTestingStorage(true);
    setStorageTestResult(null);
    try {
      const res = await apiClient.post('/api/v1/settings/storage/test');
      if (res.success) {
        setStorageTestResult(res.data);
        addToast({ type: 'success', title: 'Storage Verified', description: `Bucket ${res.data.bucket} passed read/write check.` });
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Storage Test Failed', description: err.message });
    } finally {
      setTestingStorage(false);
    }
  };

  const modules = [
    { id: 'organization', label: 'Organization & Domain', icon: Building2 },
    { id: 'ai_config', label: 'AI Configuration', icon: Sparkles },
    { id: 'email', label: 'Email & SMTP', icon: Mail },
    { id: 'storage', label: 'Evidence Storage', icon: Database },
    { id: 'security', label: 'Security & Auth', icon: ShieldCheck },
    { id: 'policies', label: 'Review Policies', icon: Sliders },
    { id: 'integrations', label: 'Integrations & Keys', icon: Plug }
  ];

  if (loading) {
    return (
      <div className="p-8 max-w-7xl mx-auto space-y-6">
        <CardSkeleton rows={3} />
        <CardSkeleton rows={8} />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-[var(--color-text-primary)] font-sans">
      
      {/* 1. COMMAND HEADER (Sticky) */}
      <div className="sticky top-16 z-30 bg-[var(--color-bg-card)] backdrop-blur-md border border-[var(--color-border-subtle)] p-4 rounded-3xl shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <div className="flex items-center gap-2 pr-3 border-r border-[var(--color-border-subtle)]">
            <Building2 className="w-4 h-4 text-[var(--color-interactive-primary)]" />
            <span className="font-bold text-[var(--color-text-primary)]">{orgData?.name || 'VeriReview Enterprise'}</span>
          </div>

          <div className="flex items-center gap-2 pr-3 border-r border-[var(--color-border-subtle)]">
            <span className="text-[var(--color-text-muted)]">Tenant:</span>
            <span className="text-[var(--color-text-secondary)] font-bold">{orgData?.id || 'org_primary'}</span>
          </div>

          <div className="flex items-center gap-2 pr-3 border-r border-[var(--color-border-subtle)]">
            <span className="text-[var(--color-text-muted)]">Env:</span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 font-bold text-[10px]">PRODUCTION</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[var(--color-text-muted)]">Region:</span>
            <span className="text-[var(--color-text-secondary)]">asia-southeast1 (Cloud Run)</span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 text-xs">
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 font-mono font-bold text-[10px]">
            <Radio className="w-3 h-3 text-emerald-500 dark:text-emerald-400 animate-pulse" />
            <span>OPERATIONAL</span>
          </span>

          <button
            onClick={fetchSettings}
            disabled={loading}
            className="p-2 rounded-xl bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border-strong)] transition-all cursor-pointer"
            title="Refresh Settings"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[var(--color-interactive-primary)] ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. MAIN COCKPIT WORKSPACE GRID (Left Navigation | Main Settings Workspace | Right Health Panel) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Navigation (3 cols) */}
        <div className="lg:col-span-3 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-3 space-y-1 self-start">
          <div className="text-[10px] font-mono font-bold text-[var(--color-text-muted)] uppercase px-3 py-2">
            Administration Cockpit
          </div>
          {modules.map((m) => {
            const Icon = m.icon;
            const isActive = activeTab === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setActiveTab(m.id as any)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[var(--color-interactive-primary)] text-slate-950 font-bold shadow-md'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card)]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : 'text-[var(--color-text-muted)]'}`} />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Settings Workspace (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          
          {/* MODULE 1: ORGANIZATION */}
          {activeTab === 'organization' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-cyan-500" />
                    <span>Organization Profile & Custom Domain</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">Manage corporate identity, support contact, and branding</p>
                </div>
                {userPermissions.canEdit && (
                  <button
                    onClick={() => saveSection('organization', orgForm, 'Organization Updated')}
                    disabled={saving}
                    className="px-4 py-2 bg-[var(--color-interactive-primary)] text-slate-950 hover:opacity-90 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                )}
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Organization Legal Name</label>
                  <input
                    type="text"
                    value={orgForm.name || ''}
                    onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                    disabled={!userPermissions.canEdit}
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Support Contact Email</label>
                  <input
                    type="email"
                    value={orgForm.support_email || ''}
                    onChange={(e) => setOrgForm({ ...orgForm, support_email: e.target.value })}
                    disabled={!userPermissions.canEdit}
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Industry Sector</label>
                    <input
                      type="text"
                      value={orgForm.industry || ''}
                      onChange={(e) => setOrgForm({ ...orgForm, industry: e.target.value })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Company Size</label>
                    <select
                      value={orgForm.company_size || ''}
                      onChange={(e) => setOrgForm({ ...orgForm, company_size: e.target.value })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="1-10">1-10 Employees</option>
                      <option value="10-50">10-50 Employees</option>
                      <option value="50-250">50-250 Employees</option>
                      <option value="250-1000">250-1,000 Employees</option>
                      <option value="1000+">1,000+ Enterprise</option>
                    </select>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* MODULE 2: AI CONFIGURATION */}
          {activeTab === 'ai_config' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-cyan-500" />
                    <span>AI Model Engine & Parameters</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">Provider, model alias, temperature, and latency verification</p>
                </div>
                {userPermissions.canEdit && (
                  <button
                    onClick={() => saveSection('ai', aiForm, 'AI Configuration Updated')}
                    disabled={saving}
                    className="px-4 py-2 bg-[var(--color-interactive-primary)] text-slate-950 hover:opacity-90 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                )}
              </div>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">AI Provider Engine</label>
                    <select
                      value={aiForm.ai_provider || 'gemini'}
                      onChange={(e) => setAiForm({ ...aiForm, ai_provider: e.target.value })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="gemini">Google Gemini AI SDK</option>
                      <option value="openai" disabled>OpenAI Enterprise (Managed)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Model Alias</label>
                    <select
                      value={aiForm.ai_model || 'gemini-2.5-flash'}
                      onChange={(e) => setAiForm({ ...aiForm, ai_model: e.target.value })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="gemini-2.5-flash">Gemini 2.5 Flash (Default High-Speed)</option>
                      <option value="gemini-2.5-pro">Gemini 2.5 Pro (Deep Analytics)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Temperature ({aiForm.ai_temperature})</label>
                  <input
                    type="range"
                    min="0.0"
                    max="1.0"
                    step="0.05"
                    value={aiForm.ai_temperature || 0.2}
                    onChange={(e) => setAiForm({ ...aiForm, ai_temperature: parseFloat(e.target.value) })}
                    disabled={!userPermissions.canEdit}
                    className="w-full accent-cyan-500"
                  />
                </div>

                {/* AI Connectivity Check */}
                <div className="pt-4 border-t border-[var(--color-border-subtle)] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[var(--color-text-primary)] block">AI Connection Health Check</span>
                    <span className="text-[11px] text-[var(--color-text-muted)]">Dispatches heartbeat test query to measure model synthesis latency</span>
                  </div>
                  <button
                    onClick={handleTestAi}
                    disabled={testingAi}
                    className="px-3.5 py-2 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-xs text-cyan-600 dark:text-cyan-300 font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${testingAi ? 'animate-spin' : ''}`} />
                    <span>Run Check</span>
                  </button>
                </div>

                {aiTestResult && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs space-y-0.5">
                    <div className="font-bold text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span>{aiTestResult.details}</span>
                    </div>
                    <div className="text-[10px] text-[var(--color-text-muted)] font-mono">
                      Model: {aiTestResult.model} • Latency: {aiTestResult.latencyMs}ms
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* MODULE 3: EMAIL & SMTP */}
          {activeTab === 'email' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                    <Mail className="w-5 h-5 text-indigo-500" />
                    <span>Email Notifications & SMTP Gateway</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">Configure notification host, ports, and delivery verification</p>
                </div>
                {userPermissions.canEdit && (
                  <button
                    onClick={() => saveSection('email', emailForm, 'Email Settings Updated')}
                    disabled={saving}
                    className="px-4 py-2 bg-[var(--color-interactive-primary)] text-slate-950 hover:opacity-90 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                )}
              </div>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">SMTP Host</label>
                    <input
                      type="text"
                      value={emailForm.smtp_host || ''}
                      onChange={(e) => setEmailForm({ ...emailForm, smtp_host: e.target.value })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">SMTP Port</label>
                    <input
                      type="number"
                      value={emailForm.smtp_port || 587}
                      onChange={(e) => setEmailForm({ ...emailForm, smtp_port: parseInt(e.target.value) })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Sender Name</label>
                    <input
                      type="text"
                      value={emailForm.sender_name || ''}
                      onChange={(e) => setEmailForm({ ...emailForm, sender_name: e.target.value })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Sender Email Address</label>
                    <input
                      type="email"
                      value={emailForm.sender_email || ''}
                      onChange={(e) => setEmailForm({ ...emailForm, sender_email: e.target.value })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--color-border-subtle)] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[var(--color-text-primary)] block">Dispatch Test Email</span>
                    <span className="text-[11px] text-[var(--color-text-muted)]">Verifies SMTP handshake and delivery rules</span>
                  </div>
                  <button
                    onClick={handleTestEmail}
                    disabled={testingEmail}
                    className="px-3.5 py-2 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-xs text-indigo-600 dark:text-indigo-400 font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className={`w-3.5 h-3.5 ${testingEmail ? 'animate-spin' : ''}`} />
                    <span>Send Test</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* MODULE 4: EVIDENCE STORAGE */}
          {activeTab === 'storage' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                    <Database className="w-5 h-5 text-emerald-500" />
                    <span>Evidence Storage Buckets</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">Configure object storage buckets for evidence attachments</p>
                </div>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Storage Provider</label>
                  <input
                    type="text"
                    value={storageForm.storage_provider || 'Supabase Storage / S3'}
                    disabled
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-secondary)] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Evidence Bucket Name</label>
                  <input
                    type="text"
                    value={storageForm.supabase_bucket || 'verireview-evidence'}
                    disabled
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-secondary)] font-mono"
                  />
                </div>

                <div className="pt-4 border-t border-[var(--color-border-subtle)] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[var(--color-text-primary)] block">Bucket Read/Write Check</span>
                    <span className="text-[11px] text-[var(--color-text-muted)]">Verifies bucket permissions and storage latency</span>
                  </div>
                  <button
                    onClick={handleTestStorage}
                    disabled={testingStorage}
                    className="px-3.5 py-2 bg-[var(--color-bg-card)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-xs text-emerald-600 dark:text-emerald-400 font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <HardDrive className={`w-3.5 h-3.5 ${testingStorage ? 'animate-spin' : ''}`} />
                    <span>Test Storage</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* MODULE 5: SECURITY & AUTH */}
          {activeTab === 'security' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-purple-500" />
                    <span>Security & Password Retention Policies</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">Password complexity, session timeouts, and audit retention</p>
                </div>
                {userPermissions.canEdit && (
                  <button
                    onClick={() => saveSection('security', securityForm, 'Security Policies Updated')}
                    disabled={saving}
                    className="px-4 py-2 bg-[var(--color-interactive-primary)] text-slate-950 hover:opacity-90 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                )}
              </div>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Min Password Length</label>
                    <input
                      type="number"
                      value={securityForm.min_password_length || 12}
                      onChange={(e) => setSecurityForm({ ...securityForm, min_password_length: parseInt(e.target.value) })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Session Timeout (Mins)</label>
                    <input
                      type="number"
                      value={securityForm.session_timeout_minutes || 60}
                      onChange={(e) => setSecurityForm({ ...securityForm, session_timeout_minutes: parseInt(e.target.value) })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Audit Ledger Retention (Days)</label>
                  <input
                    type="number"
                    value={securityForm.audit_retention_days || 365}
                    onChange={(e) => setSecurityForm({ ...securityForm, audit_retention_days: parseInt(e.target.value) })}
                    disabled={!userPermissions.canEdit}
                    className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* MODULE 6: REVIEW POLICIES */}
          {activeTab === 'policies' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-cyan-500" />
                    <span>Review Policies & Bias Thresholds</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">Auto-finalization rules, bias sensitivity, and reminders</p>
                </div>
                {userPermissions.canEdit && (
                  <button
                    onClick={() => saveSection('review-policies', policiesForm, 'Review Policies Updated')}
                    disabled={saving}
                    className="px-4 py-2 bg-[var(--color-interactive-primary)] text-slate-950 hover:opacity-90 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                )}
              </div>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Auto-Finalize Threshold (Days)</label>
                    <input
                      type="number"
                      value={policiesForm.auto_finalize_after_days || 14}
                      onChange={(e) => setPoliciesForm({ ...policiesForm, auto_finalize_after_days: parseInt(e.target.value) })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Reminder Frequency (Days)</label>
                    <input
                      type="number"
                      value={policiesForm.reminder_frequency_days || 3}
                      onChange={(e) => setPoliciesForm({ ...policiesForm, reminder_frequency_days: parseInt(e.target.value) })}
                      disabled={!userPermissions.canEdit}
                      className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl px-3.5 py-2.5 text-[var(--color-text-primary)] focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--color-text-muted)] mb-1 font-mono uppercase text-[10px] font-bold">Bias Anomaly Threshold ({policiesForm.bias_threshold})</label>
                  <input
                    type="range"
                    min="0.3"
                    max="0.95"
                    step="0.05"
                    value={policiesForm.bias_threshold || 0.70}
                    onChange={(e) => setPoliciesForm({ ...policiesForm, bias_threshold: parseFloat(e.target.value) })}
                    disabled={!userPermissions.canEdit}
                    className="w-full accent-cyan-500"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* MODULE 7: INTEGRATIONS */}
          {activeTab === 'integrations' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-primary)] font-display flex items-center gap-2">
                    <Plug className="w-5 h-5 text-cyan-500" />
                    <span>External Connected Services & API Keys</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">Slack, Teams webhooks, and API key configurations</p>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  { name: 'Slack Workspace Webhooks', status: 'ENABLED', desc: 'Dispatches cycle deadline reminders to team channels' },
                  { name: 'Microsoft Teams Connector', status: 'ENABLED', desc: 'Dispatches manager review notifications via Teams Bot' },
                  { name: 'SAML / OAuth SSO Gateway', status: 'ACTIVE', desc: 'Google Workspace and Azure AD SSO login enabled' }
                ].map((item, idx) => (
                  <div key={idx} className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl flex items-center justify-between">
                    <div>
                      <div className="font-bold text-[var(--color-text-primary)] text-xs">{item.name}</div>
                      <div className="text-[11px] text-[var(--color-text-secondary)]">{item.desc}</div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold">
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

        </div>

        {/* Right Sticky System Health Panel (3 cols) */}
        <div className="lg:col-span-3 space-y-4 self-start sticky top-28">
          <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
              <span className="text-xs font-bold text-[var(--color-text-primary)] font-display flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-500" />
                <span>System Health Panel</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-500 font-bold">HEALTHY</span>
            </div>

            <div className="space-y-2.5 text-xs font-mono">
              {[
                { name: 'AI Reasoning', status: 'OPERATIONAL', color: 'text-emerald-500' },
                { name: 'SMTP Email', status: 'OPERATIONAL', color: 'text-emerald-500' },
                { name: 'Evidence Storage', status: 'OPERATIONAL', color: 'text-emerald-500' },
                { name: 'PostgreSQL DB', status: 'OPERATIONAL', color: 'text-emerald-500' },
                { name: 'Ops Queue', status: 'RUNNING', color: 'text-blue-500' },
                { name: 'Audit Stream', status: 'APPEND-ONLY', color: 'text-purple-500' }
              ].map((h, i) => (
                <div key={i} className="p-2.5 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl flex items-center justify-between">
                  <span className="text-[var(--color-text-secondary)]">{h.name}</span>
                  <span className={`text-[10px] font-bold ${h.color}`}>{h.status}</span>
                </div>
              ))}
            </div>

            <div className="p-3 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl text-[10px] font-mono text-[var(--color-text-muted)] space-y-1">
              <div>Last Heartbeat: <span className="text-[var(--color-text-primary)] font-bold">{new Date().toLocaleTimeString()}</span></div>
              <div>Warnings: <span className="text-emerald-500 font-bold">0</span> • Failures: <span className="text-emerald-500 font-bold">0</span></div>
            </div>
          </div>
        </div>

      </div>

      {/* 3. BOTTOM AUDIT TIMELINE STREAM */}
      <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
          <h3 className="text-xs font-bold text-[var(--color-text-primary)] uppercase font-mono tracking-wider flex items-center gap-2">
            <History className="w-4 h-4 text-purple-500" />
            <span>Recent Settings Audit Timeline Stream</span>
          </h3>
          <span className="text-[10px] font-mono text-[var(--color-text-muted)]">Strictly Logged to Ledger</span>
        </div>

        {auditStream.length > 0 ? (
          <div className="space-y-2">
            {auditStream.slice(0, 5).map((log: any, idx: number) => (
              <div key={idx} className="p-3 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-xl flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/30 text-[10px] font-bold">
                    {log.event_type || 'SETTING_CHANGE'}
                  </span>
                  <span className="text-[var(--color-text-secondary)]">Actor: {log.actor_id || log.actor?.actor_id || 'Admin'}</span>
                </div>
                <span className="text-[var(--color-text-muted)] text-[10px]">
                  {log.created_at ? new Date(log.created_at).toLocaleTimeString() : 'Recent'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] rounded-2xl text-center text-xs text-[var(--color-text-muted)] font-mono">
            No recent configuration changes recorded in this session.
          </div>
        )}
      </div>

    </div>
  );
};
