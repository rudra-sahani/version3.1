import assert from 'assert';
import { initializeDatabasePool, seedPgDatabase } from '../repositories/pg-client.js';

async function testPgClientProduction() {
  console.log('🧪 Starting pg-client Production Strictness & Seed Separation Test Suite...\n');

  // Test 1: In NODE_ENV=production without DATABASE_URL, initializeDatabasePool must throw
  console.log('[Test 1] Verifying production environment throws when no connection string is provided...');
  const originalNodeEnv = process.env.NODE_ENV;
  const originalDbUrl = process.env.DATABASE_URL;
  const originalPgUrl = process.env.POSTGRES_URL;
  const originalSupaUrl = process.env.SUPABASE_DB_URL;

  delete process.env.DATABASE_URL;
  delete process.env.POSTGRES_URL;
  delete process.env.SUPABASE_DB_URL;
  process.env.NODE_ENV = 'production';

  let threwError = false;
  let errorMessage = '';
  try {
    // Note: activePool state in pg-client might be cleared or tested in isolation
    // We import initializeDatabasePool
    initializeDatabasePool();
  } catch (err: any) {
    threwError = true;
    errorMessage = err.message;
  } finally {
    process.env.NODE_ENV = originalNodeEnv;
    if (originalDbUrl) process.env.DATABASE_URL = originalDbUrl;
    if (originalPgUrl) process.env.POSTGRES_URL = originalPgUrl;
    if (originalSupaUrl) process.env.SUPABASE_DB_URL = originalSupaUrl;
  }

  assert.strictEqual(threwError, true, 'initializeDatabasePool must throw in NODE_ENV=production when connection string is missing');
  assert.ok(errorMessage.includes('FATAL: Database connection string'), `Error message should be FATAL: Database connection string... got: ${errorMessage}`);
  console.log('   ✓ Test 1 Passed: Production mode correctly throws on missing connection string.');

  // Test 2: Seed function export check
  console.log('\n[Test 2] Verifying seedPgDatabase is exported and callable explicitly...');
  assert.strictEqual(typeof seedPgDatabase, 'function', 'seedPgDatabase must be an exported function');
  console.log('   ✓ Test 2 Passed: seedPgDatabase is an exported function.');

  console.log('\n====================================================');
  console.log('ALL PG-CLIENT PRODUCTION STRICTNESS TESTS PASSED!');
  console.log('====================================================\n');
}

testPgClientProduction().catch((err) => {
  console.error('❌ pg-client Production Test Failed:', err);
  process.exit(1);
});
