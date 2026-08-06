import { v4 as uuidv4 } from 'uuid';
import { runFullPipelineForReviewCycle } from '../../agents/orchestration/state-machine.js';
import {
  reviewsRepository,
  usersRepository,
  feedbackRepository,
  agentRunsRepository,
  auditRepository,
  evidenceRequestsRepository
} from '../repositories/db.js';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

export async function runPlannerTests() {
  console.log('🧪 Running VeriReview AI Planner Agent & State Machine Test Suite...\n');

  const testReviewId = '50000000-0000-4000-a000-000000000001';
  const testEmployeeId = '10000000-0000-4000-a000-000000000003';

  // 1. Setup test review cycle
  try {
    await reviewsRepository.create({
      id: testReviewId,
      employee_id: testEmployeeId,
      manager_id: '10000000-0000-4000-a000-000000000002',
      review_period: 'Q3 2026',
      status: 'READY_FOR_AI',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
  } catch {
    // Review cycle already exists
  }

  // 2. Add sample raw feedback
  await feedbackRepository.create({
    id: uuidv4(),
    review_id: testReviewId,
    submitted_by: testEmployeeId,
    source_type: 'SELF_ASSESSMENT',
    content: 'Led the backend API refactoring for microservices architecture.',
    submitted_at: new Date().toISOString(),
    created_at: new Date().toISOString()
  });

  // 3. Execute pipeline on review cycle (triggers Planner or Fallback)
  console.log('Test 1: Executing Review Cycle Pipeline...');
  await runFullPipelineForReviewCycle(testReviewId);

  // 4. Verify review cycle transitioned to HUMAN_REVIEW
  const review = await reviewsRepository.findById(testReviewId);
  assert(review !== null, 'Review cycle must exist');
  assert(review?.status === 'HUMAN_REVIEW', `Expected status HUMAN_REVIEW, got ${review?.status}`);
  console.log('   ✅ Review cycle status transitioned to HUMAN_REVIEW successfully.');

  // 5. Verify agent_runs logged
  console.log('Test 2: Verifying Agent Run Telemetry...');
  const runs = await agentRunsRepository.findByReviewCycleId(testReviewId);
  assert(runs.length > 0, 'Should record agent runs for the pipeline execution');
  const plannerRun = runs.find(r => r.agent_name === 'Planner');
  assert(!!plannerRun, 'Planner agent run record must exist');
  console.log(`   ✅ Planner agent run logged with status: ${plannerRun?.status}, ref: ${plannerRun?.input_ref}`);

  // 6. Verify audit log entries
  console.log('Test 3: Verifying Audit Trail Log Entries...');
  const auditEntries = await auditRepository.findByReviewId(testReviewId);
  assert(auditEntries.length > 0, 'Audit entries must be recorded for the review cycle');
  console.log(`   ✅ Recorded ${auditEntries.length} audit entries for review cycle ${testReviewId}.`);

  // 7. Verify evidence requests repository & consequential decisions
  console.log('Test 4: Verifying Evidence Request Repository & Decision Flow...');
  const evidenceReqId = uuidv4();
  await evidenceRequestsRepository.create({
    id: evidenceReqId,
    review_id: testReviewId,
    requested_by: 'Planner',
    target_role: 'MANAGER',
    note: 'Additional peer feedback required for system architecture claim.',
    status: 'PENDING'
  });
  const reqs = await evidenceRequestsRepository.findByReviewId(testReviewId);
  assert(reqs.length > 0, 'Evidence request record must be created and retrievable');
  assert(reqs[0].status === 'PENDING', 'Evidence request status must be PENDING');
  console.log('   ✅ Evidence request created and retrieved successfully.');

  console.log('\n🎉 ALL PLANNER AGENT & STATE MACHINE TESTS PASSED PERFECTLY!\n');
}
