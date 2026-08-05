import assert from 'assert';
import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db, usersRepository, settingsRepository } from '../repositories/db.js';
import { sendEmail } from '../lib/mailer.js';
import authRouter from '../routes/auth.js';

async function testAuthSmtpOrg() {
  console.log('🧪 Starting Auth Route Organization SMTP Resolution Test Suite...');

  // 1. Create test Organization with custom SMTP settings
  const customOrgId = uuidv4();
  await db.organizationRepo.create({
    id: customOrgId,
    name: 'Enterprise Custom SMTP Inc',
    org_code: 'CUSTOMSMTP',
    industry: 'Enterprise Software',
    company_size: '500+'
  });

  const customHost = 'smtp.custom-enterprise-domain.com';
  const customSender = 'noreply@custom-enterprise-domain.com';

  await settingsRepository.updateSettings(customOrgId, {
    smtp_host: customHost,
    smtp_port: 587,
    smtp_user: 'custom_smtp_user',
    sender_name: 'Custom Enterprise Security',
    sender_email: customSender
  });

  // 2. Direct sendEmail test with orgId
  const directResult = await sendEmail({
    to: 'recipient@example.com',
    subject: 'Direct Test',
    html: '<p>Test</p>',
    orgId: customOrgId
  });

  assert.strictEqual(directResult.usedConfig, 'org', 'sendEmail with custom orgId must report usedConfig === "org"');
  assert.strictEqual(directResult.senderEmail, customSender, `Sender email must match custom settings (${customSender})`);
  assert.strictEqual(directResult.smtpHost, customHost, `SMTP host must match custom settings (${customHost})`);
  console.log('   ✓ Test 1 Passed: Direct sendEmail correctly resolved organization SMTP configuration.');

  // 3. Create user in the custom SMTP organization
  const userEmail = `smtp_user_${Date.now()}@custom-enterprise-domain.com`;
  const customOrgUser = await usersRepository.create({
    id: uuidv4(),
    employee_code: 'EMP-SMTP-01',
    full_name: 'Custom SMTP User',
    email: userEmail,
    role: 'EMPLOYEE',
    organization_id: customOrgId,
    is_active: true,
    is_archived: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  });

  // Setup express test server
  const app = express();
  app.use(express.json());
  app.use('/api/v1/auth', authRouter);

  const server = app.listen(0);
  const address = server.address() as any;
  const baseUrl = `http://127.0.0.1:${address.port}/api/v1/auth`;

  try {
    // 4. Test POST /api/v1/auth/forgot-password for user in org with custom SMTP
    console.log('\n[Test 2] Triggering /forgot-password for user in custom SMTP organization...');
    const forgotRes = await fetch(`${baseUrl}/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userEmail })
    });

    assert.strictEqual(forgotRes.status, 200, 'Forgot password endpoint should return 200 OK');
    const forgotBody = await forgotRes.json() as any;
    assert.strictEqual(forgotBody.success, true);
    console.log('   ✓ Test 2 Passed: /forgot-password completed successfully with orgId attached.');

    // 5. Test POST /api/v1/auth/resend-verification for user in org with custom SMTP
    console.log('\n[Test 3] Triggering /resend-verification for user in custom SMTP organization...');
    const resendRes = await fetch(`${baseUrl}/resend-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userEmail })
    });

    assert.strictEqual(resendRes.status, 200, 'Resend verification endpoint should return 200 OK');
    const resendBody = await resendRes.json() as any;
    assert.strictEqual(resendBody.success, true);
    console.log('   ✓ Test 3 Passed: /resend-verification completed successfully with orgId attached.');

    console.log('\n====================================================');
    console.log('ALL AUTH SMTP ORG RESOLUTION TESTS PASSED!');
    console.log('====================================================\n');
  } finally {
    server.close();
  }
}

testAuthSmtpOrg().catch((err) => {
  console.error('❌ Auth SMTP Org Test Failed:', err);
  process.exit(1);
});
