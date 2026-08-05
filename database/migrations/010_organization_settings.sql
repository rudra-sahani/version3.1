-- Migration: 010_organization_settings.sql
-- Description: Table for Enterprise Organization Administration & Settings
-- Author: VeriReview Engineering

CREATE TABLE IF NOT EXISTS organization_settings (
  id UUID PRIMARY KEY,
  organization_id UUID UNIQUE NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Organization extra
  support_email TEXT DEFAULT 'support@verireview.ai',
  
  -- Branding
  accent_color TEXT DEFAULT '#51E2F5',
  favicon_url TEXT,
  email_branding_header TEXT DEFAULT 'VeriReview AI Evaluation Notification',
  email_branding_footer TEXT DEFAULT 'VeriReview AI - Enterprise Store-and-Forward Performance Governance',
  footer_text TEXT DEFAULT '© 2026 VeriReview AI Inc. All rights reserved.',
  
  -- AI Configuration
  ai_provider TEXT DEFAULT 'gemini',
  ai_api_key_masked TEXT DEFAULT 'sk-****************',
  ai_api_key_encrypted TEXT,
  ai_model TEXT DEFAULT 'gemini-2.5-flash',
  ai_temperature NUMERIC DEFAULT 0.2,
  ai_max_tokens INT DEFAULT 8192,
  ai_timeout_ms INT DEFAULT 30000,
  ai_retry_count INT DEFAULT 3,
  ai_last_health_check TIMESTAMPTZ DEFAULT now(),
  ai_health_status TEXT DEFAULT 'HEALTHY',
  
  -- Email Configuration
  email_provider TEXT DEFAULT 'smtp',
  smtp_host TEXT DEFAULT 'smtp.resend.com',
  smtp_port INT DEFAULT 587,
  smtp_user TEXT DEFAULT 'resend',
  sender_name TEXT DEFAULT 'VeriReview AI',
  sender_email TEXT DEFAULT 'notifications@verireview.ai',
  reply_to TEXT DEFAULT 'support@verireview.ai',
  email_connection_status TEXT DEFAULT 'CONNECTED',
  
  -- Storage
  storage_provider TEXT DEFAULT 'supabase',
  supabase_url TEXT DEFAULT 'https://verireview-storage.supabase.co',
  supabase_bucket TEXT DEFAULT 'verireview-evidence',
  storage_health_status TEXT DEFAULT 'HEALTHY',
  
  -- Security
  min_password_length INT DEFAULT 12,
  require_special_char BOOLEAN DEFAULT true,
  require_number BOOLEAN DEFAULT true,
  session_timeout_minutes INT DEFAULT 60,
  allowed_email_domains TEXT DEFAULT 'verireview.ai, company.com',
  account_lockout_attempts INT DEFAULT 5,
  account_lockout_duration_mins INT DEFAULT 15,
  audit_retention_days INT DEFAULT 365,
  mfa_required BOOLEAN DEFAULT false,
  ip_allow_list TEXT DEFAULT '',
  
  -- Review Policies
  default_review_type TEXT DEFAULT 'QUARTERLY',
  mandatory_sources JSONB DEFAULT '["SELF_ASSESSMENT", "MANAGER_FEEDBACK"]'::jsonb,
  bias_threshold NUMERIC DEFAULT 0.70,
  require_human_approval BOOLEAN DEFAULT true,
  auto_finalize_after_days INT DEFAULT 14,
  reminder_frequency_days INT DEFAULT 3,
  
  -- Integrations
  integrations_config JSONB DEFAULT '{"google_workspace":{"enabled":false,"status":"Coming Soon"}, "slack":{"enabled":false,"status":"Coming Soon"}, "teams":{"enabled":false,"status":"Coming Soon"}, "github":{"enabled":false,"status":"Coming Soon"}, "jira":{"enabled":false,"status":"Coming Soon"}, "linear":{"enabled":false,"status":"Coming Soon"}}'::jsonb,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_settings_org_id ON organization_settings(organization_id);
