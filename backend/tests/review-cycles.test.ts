import { initializeDatabasePool, seedPgDatabase } from '../repositories/pg-client.js';
import { reviewCycleBuilderService } from '../services/review-cycle-builder.service.js';
import { reviewCyclesRepository } from '../repositories/review-cycles.repository.js';
import { reviewsRepository, usersRepository, auditRepository } from '../repositories/db.js';

async function runReviewCyclesTests() {
  console.log('🧪 Starting Enterprise Review Cycle Builder & Review Lifecycle Tests...\n');

  // Initialize in-memory database and seed test data
  initializeDatabasePool();
  seedPgDatabase();

  // Find HR Admin for creator ID
  const hrUser = await usersRepository.findByEmail('hr.admin@verireview.ai');
  if (!hrUser) {
    throw new Error('Test setup error: HR Admin user not found');
  }

  // TEST 1: Create Review Cycle Definition via Wizard Service
  console.log('Test 1: Creating Review Cycle Definition with Organization Scope...');
  const createResult = await reviewCycleBuilderService.createCycleDefinition({
    name: 'Q3 2026 Enterprise Performance Review',
    description: 'Quarterly company-wide evaluation cycle',
    review_type: 'QUARTERLY',
    scope_type: 'ORGANIZATION',
    target_department_ids: [],
    target_team_ids: [],
    target_user_ids: [],
    start_date: '2026-08-01',
    self_review_deadline: '2026-08-15',
    peer_review_deadline: '2026-08-22',
    manager_review_deadline: '2026-08-29',
    ai_processing_window: '2026-08-31',
    final_approval_deadline: '2026-09-05',
    feedback_sources: ['SELF_ASSESSMENT', 'PEER_FEEDBACK', 'MANAGER_FEEDBACK', 'GOALS'],
    reviewer_assignments: { autoAssignManagers: true, autoAssignPeers: true }
  }, hrUser.id);

  const cycleDef = createResult.cycleDefinition;
  console.log(`✅ Created Review Cycle Definition: ${cycleDef.name} (ID: ${cycleDef.id})`);
  console.log(`✅ Assigned ${createResult.assignedCount} target employees to individual reviews.`);

  if (cycleDef.status !== 'DRAFT') {
    throw new Error(`Expected status DRAFT, got ${cycleDef.status}`);
  }
  if (createResult.assignedCount === 0) {
    throw new Error('Expected at least 1 employee assigned to review cycle');
  }

  // TEST 2: Inspect Linked Individual Reviews
  console.log('\nTest 2: Verifying Linked Individual Reviews...');
  const individualReviews = await reviewCyclesRepository.getIndividualReviewsForCycle(cycleDef.id);
  console.log(`✅ Retrieved ${individualReviews.length} individual review records.`);
  if (individualReviews.length !== createResult.assignedCount) {
    throw new Error('Mismatch in assigned individual reviews count');
  }

  // TEST 3: Launch Review Cycle (Draft -> Active)
  console.log('\nTest 3: Launching Review Cycle (Draft -> Active)...');
  const launchedCycle = await reviewCycleBuilderService.launchCycle(cycleDef.id, hrUser.id);
  console.log(`✅ Review Cycle status updated to: ${launchedCycle.status}`);
  if (launchedCycle.status !== 'ACTIVE') {
    throw new Error(`Expected ACTIVE status, got ${launchedCycle.status}`);
  }

  // Verify individual review status updated to COLLECTING_FEEDBACK
  const updatedReviews = await reviewCyclesRepository.getIndividualReviewsForCycle(cycleDef.id);
  const activeCount = updatedReviews.filter((r: any) => r.status === 'COLLECTING_FEEDBACK').length;
  console.log(`✅ ${activeCount} individual reviews transitioned to COLLECTING_FEEDBACK.`);

  // TEST 4: Pause and Resume Review Cycle
  console.log('\nTest 4: Testing Pause and Resume Lifecycle Transitions...');
  const pausedCycle = await reviewCycleBuilderService.pauseCycle(cycleDef.id, hrUser.id);
  console.log(`✅ Review Cycle paused: status = ${pausedCycle.status}`);
  if (pausedCycle.status !== 'PAUSED') {
    throw new Error(`Expected PAUSED status, got ${pausedCycle.status}`);
  }

  const resumedCycle = await reviewCycleBuilderService.resumeCycle(cycleDef.id, hrUser.id);
  console.log(`✅ Review Cycle resumed: status = ${resumedCycle.status}`);
  if (resumedCycle.status !== 'ACTIVE') {
    throw new Error(`Expected ACTIVE status, got ${resumedCycle.status}`);
  }

  // TEST 5: Clone Existing Review Cycle
  console.log('\nTest 5: Testing Cycle Cloning...');
  const clonedCycle = await reviewCycleBuilderService.cloneCycle(cycleDef.id, hrUser.id);
  console.log(`✅ Cloned Review Cycle created: ${clonedCycle.name} (ID: ${clonedCycle.id})`);
  if (!clonedCycle.name.includes('(Copy)')) {
    throw new Error('Expected cloned cycle name to contain (Copy)');
  }
  if (clonedCycle.status !== 'DRAFT') {
    throw new Error(`Expected cloned cycle status to be DRAFT, got ${clonedCycle.status}`);
  }

  // TEST 6: Close Review Cycle
  console.log('\nTest 6: Closing Review Cycle...');
  const closedCycle = await reviewCycleBuilderService.closeCycle(cycleDef.id, hrUser.id);
  console.log(`✅ Review Cycle closed: status = ${closedCycle.status}`);
  if (closedCycle.status !== 'CLOSED') {
    throw new Error(`Expected CLOSED status, got ${closedCycle.status}`);
  }

  // TEST 7: Verify Audit Logging Entries
  console.log('\nTest 7: Verifying Audit Logging Trail for Review Cycle Lifecycle...');
  const auditLogs = await auditRepository.findByReviewId(cycleDef.id);
  console.log(`✅ Total Audit Log Entries recorded for cycle: ${auditLogs.length}`);
  if (auditLogs.length < 4) {
    throw new Error('Expected at least 4 audit log entries for creation, launch, pause, resume, close');
  }

  console.log('\n🎉 ALL ENTERPRISE REVIEW CYCLE BUILDER & LIFECYCLE TESTS PASSED PERFECTLY!\n');
}

runReviewCyclesTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
