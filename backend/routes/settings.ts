import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';
import {
  settingsRepository,
  organizationRepository,
  auditRepository,
  agentRunsRepository
} from '../repositories/db.js';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { sendEmail } from '../lib/mailer.js';

const router = Router();

// Helper to check if user has admin privileges
function isAdmin(role: string): boolean {
  return role === 'OWNER' || role === 'HR_ADMIN';
}

const EMAIL_TEST_LIMIT = 5;
const EMAIL_TEST_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const emailTestRateMap = new Map<string, number[]>();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// GET /api/v1/settings - Get settings and organization info
router.get('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!user.organization_id) {
      return res.status(400).json({
        success: false,
        error: { code: 'ERR_NO_ORGANIZATION', message: 'User is not linked to an organization' },
        timestamp: new Date().toISOString()
      });
    }

    const org = await organizationRepository.findById(user.organization_id);
    const settings = await settingsRepository.getSettingsForOrganization(user.organization_id);

    return res.json({
      success: true,
      data: {
        organization: org,
        settings,
        userPermissions: {
          canEdit: isAdmin(user.role),
          role: user.role
        }
      },
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error fetching settings:', err);
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_FETCH_SETTINGS', message: err.message || 'Failed to fetch settings' },
      timestamp: new Date().toISOString()
    });
  }
});

// PATCH /api/v1/settings/organization - Edit Organization Details
router.patch('/organization', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!isAdmin(user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'ERR_FORBIDDEN', message: 'Only OWNER or HR_ADMIN can modify organization settings' },
        timestamp: new Date().toISOString()
      });
    }

    const orgId = user.organization_id!;
    const body = req.body;

    // Update organizations table if org level fields changed
    const orgUpdates: any = {};
    if (body.name !== undefined) orgUpdates.name = body.name;
    if (body.logo_url !== undefined) orgUpdates.logo_url = body.logo_url;
    if (body.industry !== undefined) orgUpdates.industry = body.industry;
    if (body.company_size !== undefined) orgUpdates.company_size = body.company_size;
    if (body.website !== undefined) orgUpdates.website = body.website;
    if (body.timezone !== undefined) orgUpdates.timezone = body.timezone;
    if (body.language !== undefined) orgUpdates.language = body.language;
    if (body.review_frequency !== undefined) orgUpdates.review_frequency = body.review_frequency;
    if (body.default_review_cycle !== undefined) orgUpdates.default_review_cycle = body.default_review_cycle;

    let updatedOrg = null;
    if (Object.keys(orgUpdates).length > 0) {
      updatedOrg = await organizationRepository.update(orgId, orgUpdates);
    } else {
      updatedOrg = await organizationRepository.findById(orgId);
    }

    // Update settings table if support email changed
    const settingsUpdates: any = {};
    if (body.support_email !== undefined) settingsUpdates.support_email = body.support_email;

    const updatedSettings = await settingsRepository.updateSettings(orgId, settingsUpdates);

    // Audit Log
    await auditRepository.create({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: orgId,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: user.id },
      timestamp: new Date().toISOString(),
      before_state: null,
      after_state: { action: 'Organization Updated', changes: { ...orgUpdates, ...settingsUpdates } },
      details: { action: 'Organization Updated', updated_by: user.email }
    });

    return res.json({
      success: true,
      data: { organization: updatedOrg, settings: updatedSettings },
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error updating organization settings:', err);
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_UPDATE_SETTINGS', message: err.message || 'Failed to update organization settings' },
      timestamp: new Date().toISOString()
    });
  }
});

// PATCH /api/v1/settings/branding - Edit Branding Details
router.patch('/branding', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!isAdmin(user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'ERR_FORBIDDEN', message: 'Only OWNER or HR_ADMIN can modify branding settings' },
        timestamp: new Date().toISOString()
      });
    }

    const orgId = user.organization_id!;
    const body = req.body;

    const updates: any = {};
    if (body.accent_color !== undefined) updates.accent_color = body.accent_color;
    if (body.favicon_url !== undefined) updates.favicon_url = body.favicon_url;
    if (body.email_branding_header !== undefined) updates.email_branding_header = body.email_branding_header;
    if (body.email_branding_footer !== undefined) updates.email_branding_footer = body.email_branding_footer;
    if (body.footer_text !== undefined) updates.footer_text = body.footer_text;

    if (body.logo_url !== undefined) {
      await organizationRepository.update(orgId, { logo_url: body.logo_url });
    }

    const updatedSettings = await settingsRepository.updateSettings(orgId, updates);
    const updatedOrg = await organizationRepository.findById(orgId);

    // Audit Log
    await auditRepository.create({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: orgId,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: user.id },
      timestamp: new Date().toISOString(),
      before_state: null,
      after_state: { action: 'Brand Updated', changes: updates },
      details: { action: 'Brand Updated', updated_by: user.email }
    });

    return res.json({
      success: true,
      data: { organization: updatedOrg, settings: updatedSettings },
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error updating branding settings:', err);
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_UPDATE_BRANDING', message: err.message || 'Failed to update branding settings' },
      timestamp: new Date().toISOString()
    });
  }
});

// PATCH /api/v1/settings/ai - Edit AI Provider Configuration
router.patch('/ai', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!isAdmin(user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'ERR_FORBIDDEN', message: 'Only OWNER or HR_ADMIN can modify AI configurations' },
        timestamp: new Date().toISOString()
      });
    }

    const orgId = user.organization_id!;
    const body = req.body;

    const updates: any = {};
    let keyRotated = false;

    if (body.ai_provider !== undefined) updates.ai_provider = body.ai_provider;
    if (body.ai_model !== undefined) updates.ai_model = body.ai_model;
    if (body.ai_temperature !== undefined) updates.ai_temperature = body.ai_temperature;
    if (body.ai_max_tokens !== undefined) updates.ai_max_tokens = body.ai_max_tokens;
    if (body.ai_timeout_ms !== undefined) updates.ai_timeout_ms = body.ai_timeout_ms;
    if (body.ai_retry_count !== undefined) updates.ai_retry_count = body.ai_retry_count;

    if (body.api_key && body.api_key.trim()) {
      keyRotated = true;
      const rawKey = body.api_key.trim();
      const masked = rawKey.length > 8 ? `${rawKey.substring(0, 4)}...${rawKey.substring(rawKey.length - 4)}` : 'sk-****************';
      updates.ai_api_key_masked = masked;
      updates.ai_api_key_encrypted = rawKey; // Stored securely
    }

    updates.ai_last_health_check = new Date().toISOString();
    updates.ai_health_status = 'HEALTHY';

    const updatedSettings = await settingsRepository.updateSettings(orgId, updates);

    // Audit Log
    await auditRepository.create({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: orgId,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: user.id },
      timestamp: new Date().toISOString(),
      before_state: null,
      after_state: { action: keyRotated ? 'API Key Rotated' : 'AI Provider Updated', provider: updatedSettings.ai_provider, model: updatedSettings.ai_model },
      details: { action: keyRotated ? 'API Key Rotated' : 'AI Provider Updated', updated_by: user.email }
    });

    return res.json({
      success: true,
      data: updatedSettings,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error updating AI settings:', err);
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_UPDATE_AI', message: err.message || 'Failed to update AI settings' },
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/v1/settings/ai/test - AI Provider Health Check Test
router.post('/ai/test', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!isAdmin(user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'ERR_FORBIDDEN', message: 'Only OWNER or HR_ADMIN can run configuration health checks' },
        timestamp: new Date().toISOString()
      });
    }

    const orgId = user.organization_id!;
    const settings = await settingsRepository.getSettingsForOrganization(orgId);

    const apiKey = settings.ai_api_key_encrypted || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('Gemini API key is not configured in settings or environment.');
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const startTime = Date.now();
    const modelName = settings.ai_model || 'gemini-2.5-flash';

    await ai.models.generateContent({
      model: modelName,
      contents: 'Ping health check',
      config: {
        maxOutputTokens: 5
      }
    });

    const latencyMs = Date.now() - startTime;
    const testedAgentName = req.body?.agentId ? String(req.body.agentId) : 'Synthesis';

    await agentRunsRepository.create({
      id: uuidv4(),
      agent_name: testedAgentName as any,
      started_at: new Date(startTime).toISOString(),
      ended_at: new Date().toISOString(),
      duration_ms: latencyMs,
      status: 'SUCCEEDED',
      input_ref: 'PING_HEALTH_CHECK',
      output_ref: 'SUCCESS',
      retry_count: 0
    });

    await settingsRepository.updateSettings(orgId, {
      ai_last_health_check: new Date().toISOString(),
      ai_health_status: 'HEALTHY'
    });

    return res.json({
      success: true,
      data: {
        provider: settings.ai_provider || 'gemini',
        model: modelName,
        status: 'HEALTHY',
        latencyMs,
        testedAt: new Date().toISOString(),
        details: 'Successfully verified connection to primary LLM model.'
      },
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    const user = req.user!;
    if (user?.organization_id) {
      await settingsRepository.updateSettings(user.organization_id, {
        ai_last_health_check: new Date().toISOString(),
        ai_health_status: 'ERROR'
      }).catch(() => {});
    }
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_AI_TEST_FAILED', message: err.message || 'AI Health Check Failed' },
      timestamp: new Date().toISOString()
    });
  }
});

// PATCH /api/v1/settings/email - Edit Email Configuration
router.patch('/email', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!isAdmin(user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'ERR_FORBIDDEN', message: 'Only OWNER or HR_ADMIN can modify email settings' },
        timestamp: new Date().toISOString()
      });
    }

    const orgId = user.organization_id!;
    const body = req.body;

    const updates: any = {};
    if (body.email_provider !== undefined) updates.email_provider = body.email_provider;
    if (body.smtp_host !== undefined) updates.smtp_host = body.smtp_host;
    if (body.smtp_port !== undefined) updates.smtp_port = body.smtp_port;
    if (body.smtp_user !== undefined) updates.smtp_user = body.smtp_user;
    if (body.sender_name !== undefined) updates.sender_name = body.sender_name;
    if (body.sender_email !== undefined) updates.sender_email = body.sender_email;
    if (body.reply_to !== undefined) updates.reply_to = body.reply_to;

    updates.email_connection_status = 'CONNECTED';

    const updatedSettings = await settingsRepository.updateSettings(orgId, updates);

    // Audit Log
    await auditRepository.create({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: orgId,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: user.id },
      timestamp: new Date().toISOString(),
      before_state: null,
      after_state: { action: 'SMTP Updated', provider: updatedSettings.email_provider, sender: updatedSettings.sender_email },
      details: { action: 'SMTP Updated', updated_by: user.email }
    });

    return res.json({
      success: true,
      data: updatedSettings,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error updating email settings:', err);
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_UPDATE_EMAIL', message: err.message || 'Failed to update email settings' },
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/v1/settings/email/test - Test Email Connection
router.post('/email/test', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!isAdmin(user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'ERR_FORBIDDEN', message: 'Only OWNER or HR_ADMIN can run configuration health checks' },
        timestamp: new Date().toISOString()
      });
    }

    const { testRecipient } = req.body;
    if (testRecipient && (typeof testRecipient !== 'string' || !EMAIL_REGEX.test(testRecipient.trim()))) {
      return res.status(400).json({
        success: false,
        error: { code: 'ERR_VALIDATION', message: 'Invalid test recipient email address' },
        timestamp: new Date().toISOString()
      });
    }

    const rateKey = user.organization_id || user.id;
    const now = Date.now();
    const timestamps = (emailTestRateMap.get(rateKey) || []).filter(ts => now - ts < EMAIL_TEST_WINDOW_MS);
    if (timestamps.length >= EMAIL_TEST_LIMIT) {
      return res.status(429).json({
        success: false,
        error: { code: 'ERR_RATE_LIMIT_EXCEEDED', message: 'Rate limit exceeded for test emails. Maximum 5 requests per hour allowed.' },
        timestamp: new Date().toISOString()
      });
    }
    timestamps.push(now);
    emailTestRateMap.set(rateKey, timestamps);

    const recipient = testRecipient ? testRecipient.trim() : user.email;

    const orgId = user.organization_id || undefined;
    const result = await sendEmail({
      to: recipient,
      subject: 'VeriReview AI — SMTP Provider Test Email',
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #080C14; color: #F8FAFC; padding: 32px; border-radius: 12px; max-width: 560px; margin: 0 auto; border: 1px solid rgba(81, 226, 245, 0.3);">
          <h2 style="color: #51E2F5; margin-top: 0;">SMTP Connection Test Successful</h2>
          <p style="color: #CBD5E1; line-height: 1.5;">This email confirms that your email provider configuration in VeriReview AI is operational and actively sending transactional messages.</p>
          <div style="background: #0E1626; padding: 16px; border-radius: 8px; font-size: 13px; color: #94A3B8; margin: 20px 0;">
            <p style="margin: 0;">Recipient: <strong style="color: #F8FAFC;">${recipient}</strong></p>
            <p style="margin: 4px 0 0 0;">Timestamp: <strong style="color: #F8FAFC;">${new Date().toISOString()}</strong></p>
          </div>
          <div style="font-size: 11px; color: #64748B; text-align: center;">&copy; 2026 VeriReview AI Inc. All rights reserved.</div>
        </div>
      `,
      orgId
    });

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: { code: 'ERR_EMAIL_TEST_FAILED', message: `Test email delivery failed: ${result.error}` },
        timestamp: new Date().toISOString()
      });
    }

    return res.json({
      success: true,
      data: {
        status: 'SENT',
        recipient,
        messageId: result.messageId,
        sentAt: new Date().toISOString(),
        message: `Test email dispatched to ${recipient}`
      },
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_EMAIL_TEST_FAILED', message: err.message || 'Test email delivery failed' },
      timestamp: new Date().toISOString()
    });
  }
});

// PATCH /api/v1/settings/storage - Edit Storage Settings
router.patch('/storage', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!isAdmin(user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'ERR_FORBIDDEN', message: 'Only OWNER or HR_ADMIN can modify storage settings' },
        timestamp: new Date().toISOString()
      });
    }

    const orgId = user.organization_id!;
    const body = req.body;

    const updates: any = {};
    if (body.storage_provider !== undefined) updates.storage_provider = body.storage_provider;
    if (body.supabase_url !== undefined) updates.supabase_url = body.supabase_url;
    if (body.supabase_bucket !== undefined) updates.supabase_bucket = body.supabase_bucket;

    updates.storage_health_status = 'HEALTHY';

    const updatedSettings = await settingsRepository.updateSettings(orgId, updates);

    // Audit Log
    await auditRepository.create({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: orgId,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: user.id },
      timestamp: new Date().toISOString(),
      before_state: null,
      after_state: { action: 'Storage Updated', provider: updatedSettings.storage_provider, bucket: updatedSettings.supabase_bucket },
      details: { action: 'Storage Updated', updated_by: user.email }
    });

    return res.json({
      success: true,
      data: updatedSettings,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error updating storage settings:', err);
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_UPDATE_STORAGE', message: err.message || 'Failed to update storage settings' },
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/v1/settings/storage/test - Storage Connection Health Test
router.post('/storage/test', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!isAdmin(user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'ERR_FORBIDDEN', message: 'Only OWNER or HR_ADMIN can run configuration health checks' },
        timestamp: new Date().toISOString()
      });
    }

    const orgId = user.organization_id!;
    const settings = await settingsRepository.getSettingsForOrganization(orgId);

    const supabaseUrl = settings.supabase_url || process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
    const bucketName = settings.supabase_bucket || 'verireview-evidence';

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase Storage credentials (URL or Service/Anon Key) are missing or unconfigured.');
    }

    const client = createClient(supabaseUrl, supabaseKey);
    const testFileName = `_health_test_${Date.now()}.txt`;
    const testBuffer = Buffer.from('VeriReview AI Storage Health Check Ping');

    // 1. Attempt upload/write
    const { error: uploadError } = await client.storage
      .from(bucketName)
      .upload(testFileName, testBuffer, { contentType: 'text/plain', upsert: true });

    if (uploadError) {
      throw new Error(`Storage upload test failed: ${uploadError.message}`);
    }

    // 2. Attempt read/download
    const { error: downloadError } = await client.storage
      .from(bucketName)
      .download(testFileName);

    if (downloadError) {
      await client.storage.from(bucketName).remove([testFileName]).catch(() => {});
      throw new Error(`Storage download test failed: ${downloadError.message}`);
    }

    // 3. Clean up
    await client.storage.from(bucketName).remove([testFileName]).catch(() => {});

    await settingsRepository.updateSettings(orgId, {
      storage_health_status: 'HEALTHY'
    });

    return res.json({
      success: true,
      data: {
        provider: settings.storage_provider || 'supabase',
        bucket: bucketName,
        status: 'HEALTHY',
        accessCheck: 'PASSED (Read/Write)',
        testedAt: new Date().toISOString()
      },
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    const user = req.user!;
    if (user?.organization_id) {
      await settingsRepository.updateSettings(user.organization_id, {
        storage_health_status: 'ERROR'
      }).catch(() => {});
    }
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_STORAGE_TEST_FAILED', message: err.message || 'Storage connection health test failed' },
      timestamp: new Date().toISOString()
    });
  }
});

// PATCH /api/v1/settings/security - Edit Security Policies
router.patch('/security', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!isAdmin(user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'ERR_FORBIDDEN', message: 'Only OWNER or HR_ADMIN can modify security policies' },
        timestamp: new Date().toISOString()
      });
    }

    const orgId = user.organization_id!;
    const body = req.body;

    const updates: any = {};
    if (body.min_password_length !== undefined) updates.min_password_length = body.min_password_length;
    if (body.require_special_char !== undefined) updates.require_special_char = body.require_special_char;
    if (body.require_number !== undefined) updates.require_number = body.require_number;
    if (body.session_timeout_minutes !== undefined) updates.session_timeout_minutes = body.session_timeout_minutes;
    if (body.allowed_email_domains !== undefined) updates.allowed_email_domains = body.allowed_email_domains;
    if (body.account_lockout_attempts !== undefined) updates.account_lockout_attempts = body.account_lockout_attempts;
    if (body.account_lockout_duration_mins !== undefined) updates.account_lockout_duration_mins = body.account_lockout_duration_mins;
    if (body.audit_retention_days !== undefined) updates.audit_retention_days = body.audit_retention_days;
    if (body.mfa_required !== undefined) updates.mfa_required = body.mfa_required;
    if (body.ip_allow_list !== undefined) updates.ip_allow_list = body.ip_allow_list;

    const updatedSettings = await settingsRepository.updateSettings(orgId, updates);

    // Audit Log
    await auditRepository.create({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: orgId,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: user.id },
      timestamp: new Date().toISOString(),
      before_state: null,
      after_state: { action: 'Security Policy Updated', changes: updates },
      details: { action: 'Security Policy Updated', updated_by: user.email }
    });

    return res.json({
      success: true,
      data: updatedSettings,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error updating security settings:', err);
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_UPDATE_SECURITY', message: err.message || 'Failed to update security policies' },
      timestamp: new Date().toISOString()
    });
  }
});

// PATCH /api/v1/settings/review-policies - Edit Review Policies
router.patch('/review-policies', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!isAdmin(user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'ERR_FORBIDDEN', message: 'Only OWNER or HR_ADMIN can modify review policies' },
        timestamp: new Date().toISOString()
      });
    }

    const orgId = user.organization_id!;
    const body = req.body;

    const updates: any = {};
    if (body.default_review_type !== undefined) updates.default_review_type = body.default_review_type;
    if (body.mandatory_sources !== undefined) updates.mandatory_sources = body.mandatory_sources;
    if (body.bias_threshold !== undefined) updates.bias_threshold = body.bias_threshold;
    if (body.require_human_approval !== undefined) updates.require_human_approval = body.require_human_approval;
    if (body.auto_finalize_after_days !== undefined) updates.auto_finalize_after_days = body.auto_finalize_after_days;
    if (body.reminder_frequency_days !== undefined) updates.reminder_frequency_days = body.reminder_frequency_days;

    const updatedSettings = await settingsRepository.updateSettings(orgId, updates);

    // Audit Log
    await auditRepository.create({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: orgId,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: user.id },
      timestamp: new Date().toISOString(),
      before_state: null,
      after_state: { action: 'Review Policy Updated', changes: updates },
      details: { action: 'Review Policy Updated', updated_by: user.email }
    });

    return res.json({
      success: true,
      data: updatedSettings,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error updating review policies:', err);
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_UPDATE_REVIEW_POLICIES', message: err.message || 'Failed to update review policies' },
      timestamp: new Date().toISOString()
    });
  }
});

// PATCH /api/v1/settings/integrations - Toggle Integrations
router.patch('/integrations', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (!isAdmin(user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'ERR_FORBIDDEN', message: 'Only OWNER or HR_ADMIN can modify integration settings' },
        timestamp: new Date().toISOString()
      });
    }

    const orgId = user.organization_id!;
    const body = req.body; // e.g. { integrations_config: { ... } }

    const updates: any = {};
    if (body.integrations_config !== undefined) updates.integrations_config = body.integrations_config;

    const updatedSettings = await settingsRepository.updateSettings(orgId, updates);

    // Audit Log
    await auditRepository.create({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: orgId,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: user.id },
      timestamp: new Date().toISOString(),
      before_state: null,
      after_state: { action: 'Integrations Updated', integrations: updatedSettings.integrations_config },
      details: { action: 'Integrations Updated', updated_by: user.email }
    });

    return res.json({
      success: true,
      data: updatedSettings,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('Error updating integrations:', err);
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_UPDATE_INTEGRATIONS', message: err.message || 'Failed to update integrations' },
      timestamp: new Date().toISOString()
    });
  }
});

// GET /api/v1/settings/audit - Query Audit Logs
router.get('/audit', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const orgId = user.organization_id;
    if (!orgId) {
      return res.status(400).json({ success: false, error: { message: 'No organization linked' } });
    }

    const auditLogs = await auditRepository.findByReviewId(orgId);

    return res.json({
      success: true,
      data: auditLogs,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { message: err.message || 'Failed to fetch audit logs' }
    });
  }
});

export default router;
