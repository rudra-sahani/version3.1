import assert from 'assert';
import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db, usersRepository } from '../repositories/db.js';
import { generateJWT } from '../lib/auth-crypto.js';
import settingsRouter from '../routes/settings.js';

async function testSettingsSecurity() {
  console.log('🧪 Starting Settings Security & Test Handlers Validation Suite...');

  // Setup express server for testing route handlers
  const app = express();
  app.use(express.json());
  app.use('/api/v1/settings', settingsRouter);

  const server = app.listen(0);
  const address = server.address() as any;
  const baseUrl = `http://127.0.0.1:${address.port}/api/v1/settings`;

  const testOrgId = uuidv4();

  await db.organizationRepo.create({
    id: testOrgId,
    name: 'Security Test Corp',
    org_code: 'SECTORG',
    industry: 'Technology',
    company_size: '100-500'
  });

  const employeeUser = await usersRepository.create({
    id: uuidv4(),
    employee_code: 'EMP-SEC-01',
    full_name: 'Plain Employee User',
    email: `employee_${Date.now()}@sectest.com`,
    role: 'EMPLOYEE',
    organization_id: testOrgId,
    is_active: true,
    is_archived: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  });

  const hrAdminUser = await usersRepository.create({
    id: uuidv4(),
    employee_code: 'EMP-SEC-02',
    full_name: 'HR Admin User',
    email: `hradmin_${Date.now()}@sectest.com`,
    role: 'HR_ADMIN',
    organization_id: testOrgId,
    is_active: true,
    is_archived: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  });

  const ownerUser = await usersRepository.create({
    id: uuidv4(),
    employee_code: 'EMP-SEC-03',
    full_name: 'Owner User',
    email: `owner_${Date.now()}@sectest.com`,
    role: 'OWNER',
    organization_id: testOrgId,
    is_active: true,
    is_archived: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  });

  const employeeToken = generateJWT({ sub: employeeUser.id, email: employeeUser.email, role: 'EMPLOYEE' });
  const hrAdminToken = generateJWT({ sub: hrAdminUser.id, email: hrAdminUser.email, role: 'HR_ADMIN' });
  const ownerToken = generateJWT({ sub: ownerUser.id, email: ownerUser.email, role: 'OWNER' });

  try {
    // Test 1: Assert EMPLOYEE receives 403 ERR_FORBIDDEN on all three test endpoints
    console.log('\n[Test 1] Verifying EMPLOYEE receives 403 ERR_FORBIDDEN on health test endpoints...');
    for (const endpoint of ['/ai/test', '/email/test', '/storage/test']) {
      const res = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${employeeToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ testRecipient: 'valid@example.com' })
      });

      assert.strictEqual(res.status, 403, `EMPLOYEE must receive 403 Forbidden on ${endpoint}`);
      const body = await res.json() as any;
      assert.strictEqual(body.success, false);
      assert.strictEqual(body.error.code, 'ERR_FORBIDDEN');
      assert.strictEqual(body.error.message, 'Only OWNER or HR_ADMIN can run configuration health checks');
      console.log(`   ✓ EMPLOYEE blocked with 403 on ${endpoint}`);
    }

    // Test 2: Assert HR_ADMIN and OWNER pass authorization check (do NOT receive 403)
    console.log('\n[Test 2] Verifying HR_ADMIN & OWNER pass admin authorization check...');
    for (const { name, token } of [{ name: 'HR_ADMIN', token: hrAdminToken }, { name: 'OWNER', token: ownerToken }]) {
      const res = await fetch(`${baseUrl}/email/test`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ testRecipient: 'test.admin@example.com' })
      });
      assert.notStrictEqual(res.status, 403, `${name} must not be rejected with 403 ERR_FORBIDDEN`);
      console.log(`   ✓ ${name} passed authorization check on /email/test (Status: ${res.status})`);
    }

    // Test 3: Validate invalid email format in testRecipient returns 400 ERR_VALIDATION
    console.log('\n[Test 3] Verifying invalid recipient email validation on /email/test...');
    const invalidEmailRes = await fetch(`${baseUrl}/email/test`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${hrAdminToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ testRecipient: 'not-an-email-address' })
    });
    assert.strictEqual(invalidEmailRes.status, 400, 'Invalid email recipient should return 400 status');
    const invalidEmailBody = await invalidEmailRes.json() as any;
    assert.strictEqual(invalidEmailBody.success, false);
    assert.strictEqual(invalidEmailBody.error.code, 'ERR_VALIDATION');
    console.log('   ✓ Invalid recipient email format rejected with 400 ERR_VALIDATION.');

    // Test 4: Rate limit enforcement on /email/test (max 5 requests per hour)
    console.log('\n[Test 4] Verifying per-organization rate limit enforcement on /email/test...');
    // Create a new org & admin to test rate limit cleanly from count 0
    const rateTestOrgId = uuidv4();
    await db.organizationRepo.create({
      id: rateTestOrgId,
      name: 'Rate Test Corp',
      org_code: 'RATETEST',
      industry: 'Technology',
      company_size: '10-50'
    });
    const rateAdmin = await usersRepository.create({
      id: uuidv4(),
      employee_code: 'EMP-RATE-01',
      full_name: 'Rate Limit Admin',
      email: `rateadmin_${Date.now()}@ratetest.com`,
      role: 'HR_ADMIN',
      organization_id: rateTestOrgId,
      is_active: true,
      is_archived: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
    const rateAdminToken = generateJWT({ sub: rateAdmin.id, email: rateAdmin.email, role: 'HR_ADMIN' });

    for (let i = 1; i <= 5; i++) {
      const res = await fetch(`${baseUrl}/email/test`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${rateAdminToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ testRecipient: 'rate.test@example.com' })
      });
      assert.notStrictEqual(res.status, 429, `Request ${i} should be within rate limit`);
    }

    // 6th request should trigger 429 ERR_RATE_LIMIT_EXCEEDED
    const rateExceededRes = await fetch(`${baseUrl}/email/test`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${rateAdminToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ testRecipient: 'rate.test@example.com' })
    });

    assert.strictEqual(rateExceededRes.status, 429, '6th request must trigger 429 Rate Limit Exceeded');
    const rateExceededBody = await rateExceededRes.json() as any;
    assert.strictEqual(rateExceededBody.success, false);
    assert.strictEqual(rateExceededBody.error.code, 'ERR_RATE_LIMIT_EXCEEDED');
    console.log('   ✓ 6th request correctly blocked with 429 ERR_RATE_LIMIT_EXCEEDED.');

    console.log('\n====================================================');
    console.log('ALL SETTINGS SECURITY & HEALTH CHECK TESTS PASSED!');
    console.log('====================================================\n');
  } finally {
    server.close();
  }
}

testSettingsSecurity().catch((err) => {
  console.error('❌ Settings Security Test Failed:', err);
  process.exit(1);
});
