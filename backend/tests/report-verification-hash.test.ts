import assert from 'assert';
import crypto from 'crypto';
import { initializeDatabasePool, seedPgDatabase } from '../repositories/pg-client.js';
import { reportsRepository, computeReportVerificationHash } from '../repositories/reports.repository.js';
import { analyticsService } from '../services/analytics.service.ts';
import { usersRepository } from '../repositories/db.js';
import { DraftReport, FinalReport } from '../../shared/types/reports.js';

async function testReportVerificationHash() {
  console.log('🧪 Starting Cryptographic Report Verification Hash Test Suite...\n');

  // Initialize in-memory database and seed test data
  initializeDatabasePool();
  seedPgDatabase();

  // Test 1: Verify computeReportVerificationHash produces deterministic SHA-256 hash
  console.log('[Test 1] Testing computeReportVerificationHash algorithm...');
  const mockReport: DraftReport = {
    schema_version: '1.0',
    report_id: 'a1000000-0000-4000-a000-000000000001',
    review_cycle_id: '30000000-0000-4000-a000-000000000001',
    subject_employee_id: '10000000-0000-4000-a000-000000000003',
    generated_at: '2026-08-01T12:00:00.000Z',
    status: 'DRAFT',
    sections: [
      {
        section_type: 'strengths',
        claims: [
          {
            claim_id: 'c1',
            text: 'Demonstrated technical excellence',
            evidence_ids: ['e1'],
            bias_flags: [],
            confidence: 0.9,
            reviewer_decision: 'ACCEPTED',
            reviewer_edit_text: null
          }
        ]
      }
    ]
  };

  const hash1 = computeReportVerificationHash(mockReport);
  const hash2 = computeReportVerificationHash(mockReport);

  assert.strictEqual(hash1.length, 64, 'Hash must be a 64-character SHA-256 hex string');
  assert.strictEqual(hash1, hash2, 'Repeated computation of identical report content must produce identical hash');
  assert(/^[a-f0-9]{64}$/.test(hash1), 'Hash must be valid lowercase hex format');
  console.log(`   ✓ Test 1 Passed: Generated valid SHA-256 hash: ${hash1}`);

  // Test 2: Save report to repository and verify hash is stored alongside record
  console.log('\n[Test 2] Saving report to repository and verifying DB hash persistence...');
  const savedReport = await reportsRepository.saveOrUpdate(mockReport);
  assert(savedReport.verification_hash, 'Saved report must contain verification_hash');
  assert.strictEqual(savedReport.verification_hash, hash1, 'Stored verification_hash must match computed hash');

  const fetchedReport = await reportsRepository.findByReviewId('30000000-0000-4000-a000-000000000001');
  assert(fetchedReport, 'Report should be retrievable by review_id');
  assert.strictEqual(fetchedReport.verification_hash, hash1, 'Retrieved report verification_hash must match');
  console.log(`   ✓ Test 2 Passed: Verification hash successfully persisted and loaded from DB.`);

  // Test 3: Test tamper detection (tampered report yields hash mismatch)
  console.log('\n[Test 3] Testing tamper detection on report content modifications...');
  const tamperedReport: DraftReport = JSON.parse(JSON.stringify(fetchedReport));
  tamperedReport.sections[0].claims[0].text = 'TAMPERED: Demonstrated fraudulent performance';

  const recomputedTamperedHash = computeReportVerificationHash(tamperedReport);
  assert.notStrictEqual(recomputedTamperedHash, fetchedReport.verification_hash, 'Tampered report must produce a different hash');
  console.log(`   ✓ Test 3 Passed: Tamper detection verified (Original: ${fetchedReport.verification_hash.slice(0, 10)}... vs Tampered: ${recomputedTamperedHash.slice(0, 10)}...)`);

  // Test 4: Verify Analytics Export HTML includes real SHA-256 hash (no Math.random)
  console.log('\n[Test 4] Verifying HTML report export contains SHA-256 verification hash...');
  const hrUser = await usersRepository.findByEmail('hr.admin@verireview.ai');
  assert(hrUser, 'HR Admin user must exist');

  const analyticsData = await analyticsService.getExecutiveAnalytics(hrUser, {
    reviewCycleId: '30000000-0000-4000-a000-000000000001'
  });

  const htmlExport = await analyticsService.generateExport(analyticsData, 'pdf', hrUser.id);
  
  assert(!htmlExport.content.includes('Math.random'), 'HTML export must not contain Math.random placeholder');
  assert(htmlExport.content.includes(hash1), 'HTML export footer must include stored SHA-256 report verification hash');
  console.log(`   ✓ Test 4 Passed: HTML export correctly contains stored SHA-256 verification hash.`);

  // Test 5: Verify report hash auto-recomputation on claim modification
  console.log('\n[Test 5] Verifying report hash recomputation upon claim mutation...');
  const initialReport: DraftReport = {
    schema_version: '1.0',
    report_id: 'a2000000-0000-4000-a000-000000000002',
    review_cycle_id: '30000000-0000-4000-a000-000000000002',
    subject_employee_id: '10000000-0000-4000-a000-000000000003',
    generated_at: '2026-08-01T14:00:00.000Z',
    status: 'DRAFT',
    sections: [
      {
        section_type: 'strengths',
        claims: [
          {
            claim_id: 'c5_1',
            text: 'Exceeded sales targets by 15%',
            evidence_ids: ['e5_1'],
            bias_flags: [],
            confidence: 0.85,
            reviewer_decision: 'PENDING',
            reviewer_edit_text: null
          }
        ]
      }
    ]
  };

  const savedDraft = await reportsRepository.saveOrUpdate(initialReport);
  const H1 = savedDraft.verification_hash;
  assert(H1, 'Initial saved report must have a verification_hash H1');

  // Fetch report, mutate claim's reviewer_decision to ACCEPTED, and saveOrUpdate
  const reportToMutate = await reportsRepository.findByReviewId('30000000-0000-4000-a000-000000000002');
  assert(reportToMutate, 'Report must be fetched');
  assert.strictEqual(reportToMutate.verification_hash, H1, 'Fetched report should have hash H1');

  // Mutate claim reviewer_decision to ACCEPTED
  reportToMutate.sections[0].claims[0].reviewer_decision = 'ACCEPTED';

  const updatedSavedReport = await reportsRepository.saveOrUpdate(reportToMutate);
  const H2 = updatedSavedReport.verification_hash;

  assert(H2, 'Updated report must have a verification_hash H2');
  assert.notStrictEqual(H1, H2, 'Re-saved mutated report verification_hash H2 must differ from H1');

  // Verify stored verification_hash matches recomputed hash over current content
  const recomputedForUpdated = computeReportVerificationHash(updatedSavedReport);
  assert.strictEqual(updatedSavedReport.verification_hash, recomputedForUpdated, 'Stored verification_hash must equal recomputed hash');

  const refetched = await reportsRepository.findByReviewId('30000000-0000-4000-a000-000000000002');
  assert(refetched, 'Refetched report must exist');
  assert.strictEqual(refetched.verification_hash, recomputedForUpdated, 'Refetched report hash must equal fresh recomputed hash');
  assert.strictEqual(refetched.verification_hash === computeReportVerificationHash(refetched), true, 'Verification returns is_valid true');
  console.log(`   ✓ Test 5 Passed: Mutated claim updated hash H1 (${H1.slice(0, 10)}...) to H2 (${H2.slice(0, 10)}...) and verification returned is_valid: true.`);

  console.log('\n====================================================');
  console.log('ALL CRYPTOGRAPHIC REPORT VERIFICATION TESTS PASSED!');
  console.log('====================================================\n');
}

testReportVerificationHash().catch(err => {
  console.error('❌ Test Failure:', err);
  process.exit(1);
});
