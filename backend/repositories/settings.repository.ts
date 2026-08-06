import { query } from './pg-client.js';
import { v4 as uuidv4 } from 'uuid';

export interface OrganizationSettingsRecord {
  id: string;
  organization_id: string;
  support_email: string;
  accent_color: string;
  favicon_url: string | null;
  email_branding_header: string;
  email_branding_footer: string;
  footer_text: string;
  ai_provider: string;
  ai_api_key_masked: string;
  ai_api_key_encrypted: string | null;
  groq_api_key_encrypted?: string | null;
  ai_model: string;
  ai_temperature: number;
  ai_max_tokens: number;
  ai_timeout_ms: number;
  ai_retry_count: number;
  ai_last_health_check: string;
  ai_health_status: string;
  email_provider: string;
  smtp_host: string;
  smtp_port: number;
  smtp_user: string;
  sender_name: string;
  sender_email: string;
  reply_to: string;
  email_connection_status: string;
  storage_provider: string;
  supabase_url: string;
  supabase_bucket: string;
  storage_health_status: string;
  min_password_length: number;
  require_special_char: boolean;
  require_number: boolean;
  session_timeout_minutes: number;
  allowed_email_domains: string;
  account_lockout_attempts: number;
  account_lockout_duration_mins: number;
  audit_retention_days: number;
  mfa_required: boolean;
  ip_allow_list: string;
  default_review_type: string;
  mandatory_sources: string[];
  bias_threshold: number;
  require_human_approval: boolean;
  auto_finalize_after_days: number;
  reminder_frequency_days: number;
  integrations_config: any;
  created_at: string;
  updated_at: string;
}

export class SettingsRepository {
  async getSettingsForOrganization(orgId: string): Promise<OrganizationSettingsRecord> {
    const res = await query(
      'SELECT * FROM organization_settings WHERE organization_id = $1',
      [orgId]
    );

    if (res.rows.length > 0) {
      return this.mapRowToSettings(res.rows[0]);
    }

    // Auto-create default settings record if none exists for this organization
    const newId = uuidv4();
    const insertRes = await query(
      `INSERT INTO organization_settings (
        id, organization_id, support_email, accent_color, favicon_url,
        email_branding_header, email_branding_footer, footer_text,
        ai_provider, ai_api_key_masked, ai_model, ai_temperature, ai_max_tokens,
        ai_timeout_ms, ai_retry_count, ai_last_health_check, ai_health_status,
        email_provider, smtp_host, smtp_port, smtp_user, sender_name, sender_email,
        reply_to, email_connection_status, storage_provider, supabase_url, supabase_bucket,
        storage_health_status, min_password_length, require_special_char, require_number,
        session_timeout_minutes, allowed_email_domains, account_lockout_attempts,
        account_lockout_duration_mins, audit_retention_days, mfa_required, ip_allow_list,
        default_review_type, mandatory_sources, bias_threshold, require_human_approval,
        auto_finalize_after_days, reminder_frequency_days, integrations_config,
        created_at, updated_at
      )
      VALUES (
        $1, $2, 'support@verireview.ai', '#51E2F5', NULL,
        'VeriReview AI Evaluation Notification',
        'VeriReview AI - Enterprise Store-and-Forward Performance Governance',
        '© 2026 VeriReview AI Inc. All rights reserved.',
        'gemini', 'sk-****************', 'gemini-2.5-flash', 0.2, 8192,
        30000, 3, NOW(), 'HEALTHY',
        'smtp', 'smtp.resend.com', 587, 'resend', 'VeriReview AI', 'notifications@verireview.ai',
        'support@verireview.ai', 'CONNECTED', 'supabase', 'https://verireview-storage.supabase.co', 'verireview-evidence',
        'HEALTHY', 12, true, true,
        60, 'verireview.ai, company.com', 5,
        15, 365, false, '',
        'QUARTERLY', '["SELF_ASSESSMENT", "MANAGER_FEEDBACK"]'::jsonb, 0.70, true,
        14, 3, '{"google_workspace":{"enabled":false,"status":"Coming Soon"}, "slack":{"enabled":false,"status":"Coming Soon"}, "teams":{"enabled":false,"status":"Coming Soon"}, "github":{"enabled":false,"status":"Coming Soon"}, "jira":{"enabled":false,"status":"Coming Soon"}, "linear":{"enabled":false,"status":"Coming Soon"}}'::jsonb,
        NOW(), NOW()
      )
      RETURNING *`,
      [newId, orgId]
    );

    return this.mapRowToSettings(insertRes.rows[0]);
  }

  async updateSettings(orgId: string, updates: Record<string, any>): Promise<OrganizationSettingsRecord> {
    // Ensure record exists
    await this.getSettingsForOrganization(orgId);

    const fields: string[] = [];
    const values: any[] = [];
    let idx = 1;

    for (const [key, val] of Object.entries(updates)) {
      if (key === 'id' || key === 'organization_id' || key === 'created_at') continue;
      
      if (key === 'mandatory_sources' || key === 'integrations_config') {
        fields.push(`${key} = $${idx}::jsonb`);
        values.push(typeof val === 'string' ? val : JSON.stringify(val));
      } else {
        fields.push(`${key} = $${idx}`);
        values.push(val);
      }
      idx++;
    }

    if (fields.length === 0) {
      return this.getSettingsForOrganization(orgId);
    }

    fields.push(`updated_at = $${idx}`);
    values.push(new Date().toISOString());
    idx++;

    values.push(orgId);

    const sql = `UPDATE organization_settings SET ${fields.join(', ')} WHERE organization_id = $${idx} RETURNING *`;
    const res = await query(sql, values);
    return this.mapRowToSettings(res.rows[0]);
  }

  private mapRowToSettings(row: any): OrganizationSettingsRecord {
    return {
      id: row.id,
      organization_id: row.organization_id,
      support_email: row.support_email || 'support@verireview.ai',
      accent_color: row.accent_color || '#51E2F5',
      favicon_url: row.favicon_url || null,
      email_branding_header: row.email_branding_header || 'VeriReview AI Evaluation Notification',
      email_branding_footer: row.email_branding_footer || 'VeriReview AI - Enterprise Store-and-Forward Performance Governance',
      footer_text: row.footer_text || '© 2026 VeriReview AI Inc. All rights reserved.',
      ai_provider: row.ai_provider || 'gemini',
      ai_api_key_masked: row.ai_api_key_masked || 'sk-****************',
      ai_api_key_encrypted: row.ai_api_key_encrypted || null,
      groq_api_key_encrypted: row.groq_api_key_encrypted || null,
      ai_model: row.ai_model || 'gemini-2.5-flash',
      ai_temperature: parseFloat(row.ai_temperature) || 0.2,
      ai_max_tokens: parseInt(row.ai_max_tokens, 10) || 8192,
      ai_timeout_ms: parseInt(row.ai_timeout_ms, 10) || 30000,
      ai_retry_count: parseInt(row.ai_retry_count, 10) || 3,
      ai_last_health_check: row.ai_last_health_check ? new Date(row.ai_last_health_check).toISOString() : new Date().toISOString(),
      ai_health_status: row.ai_health_status || 'HEALTHY',
      email_provider: row.email_provider || 'smtp',
      smtp_host: row.smtp_host || 'smtp.resend.com',
      smtp_port: parseInt(row.smtp_port, 10) || 587,
      smtp_user: row.smtp_user || 'resend',
      sender_name: row.sender_name || 'VeriReview AI',
      sender_email: row.sender_email || 'notifications@verireview.ai',
      reply_to: row.reply_to || 'support@verireview.ai',
      email_connection_status: row.email_connection_status || 'CONNECTED',
      storage_provider: row.storage_provider || 'supabase',
      supabase_url: row.supabase_url || 'https://verireview-storage.supabase.co',
      supabase_bucket: row.supabase_bucket || 'verireview-evidence',
      storage_health_status: row.storage_health_status || 'HEALTHY',
      min_password_length: parseInt(row.min_password_length, 10) || 12,
      require_special_char: Boolean(row.require_special_char),
      require_number: Boolean(row.require_number),
      session_timeout_minutes: parseInt(row.session_timeout_minutes, 10) || 60,
      allowed_email_domains: row.allowed_email_domains || 'verireview.ai, company.com',
      account_lockout_attempts: parseInt(row.account_lockout_attempts, 10) || 5,
      account_lockout_duration_mins: parseInt(row.account_lockout_duration_mins, 10) || 15,
      audit_retention_days: parseInt(row.audit_retention_days, 10) || 365,
      mfa_required: Boolean(row.mfa_required),
      ip_allow_list: row.ip_allow_list || '',
      default_review_type: row.default_review_type || 'QUARTERLY',
      mandatory_sources: typeof row.mandatory_sources === 'string' ? JSON.parse(row.mandatory_sources) : (row.mandatory_sources || ['SELF_ASSESSMENT', 'MANAGER_FEEDBACK']),
      bias_threshold: parseFloat(row.bias_threshold) || 0.70,
      require_human_approval: Boolean(row.require_human_approval),
      auto_finalize_after_days: parseInt(row.auto_finalize_after_days, 10) || 14,
      reminder_frequency_days: parseInt(row.reminder_frequency_days, 10) || 3,
      integrations_config: typeof row.integrations_config === 'string' ? JSON.parse(row.integrations_config) : (row.integrations_config || {}),
      created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString()
    };
  }
}

export const settingsRepository = new SettingsRepository();
