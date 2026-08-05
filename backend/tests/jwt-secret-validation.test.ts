import assert from 'assert';
import { generateJWT, verifyJWT } from '../lib/auth-crypto.js';

async function testJwtSecretValidation() {
  console.log('🧪 Starting JWT Secret Validation & Security Test Suite...');

  // Test 1: Verify active JWT secret length
  assert(process.env.JWT_SECRET, 'process.env.JWT_SECRET must be defined');
  assert(process.env.JWT_SECRET.length >= 32, 'process.env.JWT_SECRET must be at least 32 characters long');
  console.log(`   ✓ Test 1 Passed: JWT_SECRET configured with valid length (${process.env.JWT_SECRET.length} chars).`);

  // Test 2: Verify JWT generation and verification works with valid secret
  const token = generateJWT({
    sub: 'usr_test_123',
    email: 'security@example.com',
    role: 'HR_ADMIN'
  });

  assert(token && token.split('.').length === 3, 'JWT token must be a valid 3-part signed JWT string');
  const verification = verifyJWT(token);
  assert.strictEqual(verification.valid, true, 'JWT verification must succeed for valid token');
  assert.strictEqual(verification.payload?.sub, 'usr_test_123');
  console.log('   ✓ Test 2 Passed: JWT generation and cryptographic verification operating correctly.');

  console.log('====================================================');
  console.log('ALL JWT SECRET VALIDATION TESTS PASSED SUCCESSFULLY!');
  console.log('====================================================');
}

testJwtSecretValidation().catch((err) => {
  console.error('❌ JWT Secret Validation Test Failed:', err);
  process.exit(1);
});
