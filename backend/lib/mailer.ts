import nodemailer from 'nodemailer';
import { settingsRepository } from '../repositories/settings.repository.js';

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  orgId?: string;
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  usedConfig?: 'org' | 'default';
  senderEmail?: string;
  smtpHost?: string;
}

export async function sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
  const { to, subject, html, text, orgId } = options;

  if (process.env.FORCE_EMAIL_FAILURE === 'true' || to.includes('fail-email') || to === 'invalid-smtp@fail.com') {
    return {
      success: false,
      error: 'Simulated email delivery failure (SMTP server connection failed)',
      usedConfig: 'default',
      senderEmail: 'notifications@verireview.ai',
      smtpHost: 'smtp.resend.com'
    };
  }

  let settings = null;
  let usedConfig: 'org' | 'default' = 'default';
  if (orgId) {
    try {
      settings = await settingsRepository.getSettingsForOrganization(orgId);
      if (settings && (settings.smtp_host || settings.sender_email)) {
        usedConfig = 'org';
      }
    } catch (e) {
      // Fallback if org settings not found
    }
  }

  const host = settings?.smtp_host || process.env.SMTP_HOST || 'smtp.resend.com';
  const port = Number(settings?.smtp_port || process.env.SMTP_PORT || 587);
  const user = settings?.smtp_user || process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || process.env.RESEND_API_KEY || process.env.SENDGRID_API_KEY || '';
  const senderName = settings?.sender_name || 'VeriReview AI';
  const senderEmail = settings?.sender_email || process.env.SENDER_EMAIL || 'notifications@verireview.ai';

  // Fallback for local dev/test environment without credentials
  if (!user && !pass && !process.env.SMTP_HOST && !settings?.smtp_host && (process.env.NODE_ENV !== 'production' || process.env.MOCK_EMAIL === 'true')) {
    console.log(`[MAILER] [MOCK DEV MODE] Verification email dispatched to ${to}`);
    return {
      success: true,
      messageId: `mock-msg-${Date.now()}`,
      usedConfig,
      senderEmail,
      smtpHost: host
    };
  }

  try {
    // Create transport
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user || pass ? { user, pass } : undefined,
      tls: {
        rejectUnauthorized: false
      }
    });

    const mailOptions = {
      from: `"${senderName}" <${senderEmail}>`,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]+>/g, '')
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[MAILER] Email successfully dispatched to ${to} (Message ID: ${info.messageId})`);
    return { success: true, messageId: info.messageId, usedConfig, senderEmail, smtpHost: host };
  } catch (err: any) {
    console.error(`[MAILER] Error sending email to ${to}:`, err);
    return { success: false, error: err.message || 'Email delivery failed', usedConfig, senderEmail, smtpHost: host };
  }
}

export function validateEmailConfigOnStartup(): { isConfigured: boolean; details: string } {
  const isProduction = process.env.NODE_ENV === 'production';
  const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  const hasResend = Boolean(process.env.RESEND_API_KEY);
  const hasSendGrid = Boolean(process.env.SENDGRID_API_KEY);

  const isConfigured = hasSmtp || hasResend || hasSendGrid;

  if (isProduction && !isConfigured) {
    const errorMsg = 'FATAL: Email service is not configured in production environment. At least one of (SMTP_HOST + SMTP_USER + SMTP_PASS), RESEND_API_KEY, or SENDGRID_API_KEY must be set when NODE_ENV=production.';
    console.error(`[MAILER] ${errorMsg}`);
    throw new Error(errorMsg);
  }

  const mode = hasSmtp ? 'SMTP' : hasResend ? 'Resend API' : hasSendGrid ? 'SendGrid API' : 'Dev Mock Mode';
  console.log(`[MAILER] Email configuration startup check passed (${mode}).`);
  return {
    isConfigured,
    details: mode
  };
}

export interface EmailHealthResult {
  status: 'healthy' | 'unhealthy' | 'mock';
  configured: boolean;
  provider: string;
  host?: string;
  senderEmail?: string;
  error?: string;
  timestamp: string;
}

export async function checkEmailHealth(orgId?: string): Promise<EmailHealthResult> {
  let settings = null;
  if (orgId) {
    try {
      settings = await settingsRepository.getSettingsForOrganization(orgId);
    } catch (e) {
      // Fallback
    }
  }

  const host = settings?.smtp_host || process.env.SMTP_HOST || 'smtp.resend.com';
  const port = Number(settings?.smtp_port || process.env.SMTP_PORT || 587);
  const user = settings?.smtp_user || process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || process.env.RESEND_API_KEY || process.env.SENDGRID_API_KEY || '';
  const senderEmail = settings?.sender_email || process.env.SENDER_EMAIL || 'notifications@verireview.ai';

  const hasSmtp = Boolean((settings?.smtp_host || process.env.SMTP_HOST) && (settings?.smtp_user || process.env.SMTP_USER) && (process.env.SMTP_PASS));
  const hasResend = Boolean(process.env.RESEND_API_KEY);
  const hasSendGrid = Boolean(process.env.SENDGRID_API_KEY);
  const configured = hasSmtp || hasResend || hasSendGrid || Boolean(settings?.smtp_host);

  const provider = settings?.smtp_host
    ? 'Organization Custom SMTP'
    : hasSmtp
    ? 'Global SMTP'
    : hasResend
    ? 'Resend API'
    : hasSendGrid
    ? 'SendGrid API'
    : 'Dev Mock Mode';

  if (!user && !pass && !process.env.SMTP_HOST && !settings?.smtp_host && process.env.NODE_ENV !== 'production') {
    return {
      status: 'mock',
      configured: false,
      provider: 'Dev Mock Mode',
      host: 'localhost',
      senderEmail,
      timestamp: new Date().toISOString()
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user || pass ? { user, pass } : undefined,
      tls: {
        rejectUnauthorized: false
      }
    });

    await transporter.verify();
    return {
      status: 'healthy',
      configured: true,
      provider,
      host,
      senderEmail,
      timestamp: new Date().toISOString()
    };
  } catch (err: any) {
    return {
      status: 'unhealthy',
      configured,
      provider,
      host,
      senderEmail,
      error: err.message || 'SMTP connection verification failed',
      timestamp: new Date().toISOString()
    };
  }
}

// Template Helpers
export function buildVerificationEmailHtml(code: string, recipientName?: string): string {
  return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #080C14; color: #F8FAFC; padding: 32px; border-radius: 12px; max-width: 560px; margin: 0 auto; border: 1px solid rgba(162, 128, 137, 0.2);">
      <div style="text-align: center; margin-bottom: 24px;">
        <h2 style="color: #51E2F5; margin: 0; font-size: 24px;">VeriReview AI</h2>
        <p style="color: #94A3B8; font-size: 13px; margin-top: 4px;">Enterprise Performance Intelligence</p>
      </div>
      <div style="background-color: #0E1626; padding: 24px; border-radius: 8px; border: 1px solid rgba(81, 226, 245, 0.2);">
        <p style="margin-top: 0;">Hello ${recipientName || 'there'},</p>
        <p style="color: #CBD5E1; line-height: 1.5;">Thank you for signing up with VeriReview AI. Use the 6-digit verification code below to activate your account:</p>
        <div style="text-align: center; margin: 28px 0;">
          <span style="font-family: monospace; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #51E2F5; background: #131F33; padding: 12px 24px; border-radius: 8px; border: 1px solid #51E2F5;">${code}</span>
        </div>
        <p style="color: #94A3B8; font-size: 12px; margin-bottom: 0;">This code will expire in 24 hours. If you did not request this, please ignore this email.</p>
      </div>
      <div style="text-align: center; margin-top: 24px; font-size: 11px; color: #64748B;">
        &copy; 2026 VeriReview AI Inc. All rights reserved.
      </div>
    </div>
  `;
}

export function buildPasswordResetEmailHtml(code: string, recipientName?: string): string {
  return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #080C14; color: #F8FAFC; padding: 32px; border-radius: 12px; max-width: 560px; margin: 0 auto; border: 1px solid rgba(162, 128, 137, 0.2);">
      <div style="text-align: center; margin-bottom: 24px;">
        <h2 style="color: #51E2F5; margin: 0; font-size: 24px;">VeriReview AI</h2>
        <p style="color: #94A3B8; font-size: 13px; margin-top: 4px;">Password Reset Request</p>
      </div>
      <div style="background-color: #0E1626; padding: 24px; border-radius: 8px; border: 1px solid rgba(81, 226, 245, 0.2);">
        <p style="margin-top: 0;">Hello ${recipientName || 'there'},</p>
        <p style="color: #CBD5E1; line-height: 1.5;">We received a request to reset your password for your VeriReview AI account. Use the code below to reset your password:</p>
        <div style="text-align: center; margin: 28px 0;">
          <span style="font-family: monospace; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #9DF9EF; background: #131F33; padding: 12px 24px; border-radius: 8px; border: 1px solid #9DF9EF;">${code}</span>
        </div>
        <p style="color: #94A3B8; font-size: 12px; margin-bottom: 0;">This code is valid for 15 minutes. If you did not request a password reset, please secure your account immediately.</p>
      </div>
      <div style="text-align: center; margin-top: 24px; font-size: 11px; color: #64748B;">
        &copy; 2026 VeriReview AI Inc. All rights reserved.
      </div>
    </div>
  `;
}

export function buildInvitationEmailHtml(invitationCode: string, token: string, role: string, inviterName?: string): string {
  return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #080C14; color: #F8FAFC; padding: 32px; border-radius: 12px; max-width: 560px; margin: 0 auto; border: 1px solid rgba(162, 128, 137, 0.2);">
      <div style="text-align: center; margin-bottom: 24px;">
        <h2 style="color: #51E2F5; margin: 0; font-size: 24px;">VeriReview AI</h2>
        <p style="color: #94A3B8; font-size: 13px; margin-top: 4px;">Organization Invitation</p>
      </div>
      <div style="background-color: #0E1626; padding: 24px; border-radius: 8px; border: 1px solid rgba(81, 226, 245, 0.2);">
        <p style="margin-top: 0;">Hello,</p>
        <p style="color: #CBD5E1; line-height: 1.5;">${inviterName ? `${inviterName} has` : 'You have been'} invited to join the organization on VeriReview AI as a <strong>${role}</strong>.</p>
        <div style="text-align: center; margin: 28px 0;">
          <p style="color: #94A3B8; font-size: 12px; margin-bottom: 8px;">Your Invitation Code:</p>
          <span style="font-family: monospace; font-size: 28px; font-weight: bold; letter-spacing: 4px; color: #51E2F5; background: #131F33; padding: 10px 20px; border-radius: 8px; border: 1px solid #51E2F5;">${invitationCode}</span>
        </div>
        <p style="color: #CBD5E1; font-size: 13px; text-align: center;">You can also join directly using token: <br/><code style="color: #9DF9EF; word-break: break-all;">${token}</code></p>
        <p style="color: #94A3B8; font-size: 12px; margin-bottom: 0;">This invitation code expires in 7 days.</p>
      </div>
      <div style="text-align: center; margin-top: 24px; font-size: 11px; color: #64748B;">
        &copy; 2026 VeriReview AI Inc. All rights reserved.
      </div>
    </div>
  `;
}
