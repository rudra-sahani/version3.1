import { v4 as uuidv4 } from 'uuid';
import {
  reviewsRepository,
  feedbackRepository,
  operationsQueueRepository,
  usersRepository,
  agentRunsRepository,
  auditRepository
} from '../../backend/repositories/db.js';
import { processCollectorJob } from '../collector/collector.agent.js';
import { processRetrievalJob } from '../retrieval/retrieval.agent.js';
import { processBiasDetectionJob } from '../bias_detection/bias-detection.agent.js';
import { processSynthesisJob } from '../synthesis/synthesis.agent.js';
import { runPlannerForReviewCycle } from './planner.agent.js';

export async function runFullPipelineForReviewCycleDeterministic(reviewCycleId: string): Promise<void> {
  const startTime = Date.now();
  const cycle = await reviewsRepository.findById(reviewCycleId);
  if (!cycle) {
    throw new Error(`Review cycle ${reviewCycleId} not found`);
  }

  const employee = await usersRepository.findById(cycle.employee_id);
  const organizationId = employee?.organization_id || undefined;

  // Log deterministic fallback start in audit log & agent_runs
  await agentRunsRepository.create({
    id: uuidv4(),
    agent_name: 'Planner',
    review_cycle_id: reviewCycleId,
    input_ref: 'mode: deterministic_fallback',
    output_ref: 'deterministic_pipeline_execution',
    status: 'RUNNING',
    duration_ms: 0,
    started_at: new Date(startTime).toISOString(),
    retry_count: 0
  });

  await auditRepository.addEntry({
    schema_version: '1.0',
    log_id: uuidv4(),
    review_cycle_id: reviewCycleId,
    event_type: 'agent_run',
    actor: { actor_type: 'agent', actor_id: 'Planner' },
    timestamp: new Date().toISOString(),
    before_state: null,
    after_state: { mode: 'deterministic_fallback' },
    details: { mode: 'deterministic_fallback', reason: 'Planner Agent fallback engaged' }
  });

  try {
    // Stage 1: COLLECTING
    await reviewsRepository.updateStatus(reviewCycleId, 'PIPELINE_RUNNING', 'COLLECTOR');

    const rawItems = await feedbackRepository.findByReviewId(reviewCycleId);
    for (const item of rawItems) {
      await processCollectorJob({
        review_id: reviewCycleId,
        organization_id: organizationId,
        raw_feedback_id: item.id,
        subject_employee_id: cycle.employee_id,
        source_type: item.source_type,
        author_role: item.submitted_by === cycle.employee_id ? 'self' : (item.submitted_by === cycle.manager_id ? 'manager' : 'peer'),
        author_id: item.submitted_by,
        submitted_at: item.submitted_at,
        raw_text: item.content
      });
    }

    // Stage 2: RETRIEVAL
    await reviewsRepository.updateStatus(reviewCycleId, 'PIPELINE_RUNNING', 'RETRIEVAL');
    await processRetrievalJob(reviewCycleId, cycle.employee_id, { organization_id: organizationId });

    // Stage 3: BIAS_CHECKING
    await reviewsRepository.updateStatus(reviewCycleId, 'PIPELINE_RUNNING', 'BIAS');
    await processBiasDetectionJob(reviewCycleId, cycle.employee_id, { organization_id: organizationId });

    // Stage 4: SYNTHESIS
    await reviewsRepository.updateStatus(reviewCycleId, 'PIPELINE_RUNNING', 'SYNTHESIS');
    await processSynthesisJob(reviewCycleId, cycle.employee_id, { organization_id: organizationId });

    // Stage 5: HUMAN_REVIEW
    await reviewsRepository.updateStatus(reviewCycleId, 'HUMAN_REVIEW', 'SYNTHESIS');

    await agentRunsRepository.create({
      id: uuidv4(),
      agent_name: 'Planner',
      review_cycle_id: reviewCycleId,
      input_ref: 'mode: deterministic_fallback',
      output_ref: 'deterministic_pipeline_completed',
      status: 'SUCCEEDED',
      duration_ms: Date.now() - startTime,
      started_at: new Date(startTime).toISOString(),
      ended_at: new Date().toISOString(),
      retry_count: 0
    });
  } catch (err: any) {
    console.error(`[Deterministic Fallback Pipeline Error] Cycle ${reviewCycleId} failed:`, err);
    await reviewsRepository.updateStatus(reviewCycleId, 'ESCALATED', 'FAILED');

    await operationsQueueRepository.create({
      id: `op-${Date.now()}`,
      review_id: reviewCycleId,
      failed_stage: cycle.pipeline_stage || 'UNKNOWN',
      failure_reason: err.message || 'Deterministic pipeline processing error',
      retry_count: 1,
      assigned_to: null,
      status: 'OPEN',
      created_at: new Date().toISOString()
    });

    throw err;
  }
}

export async function runFullPipelineForReviewCycle(reviewCycleId: string): Promise<void> {
  try {
    await runPlannerForReviewCycle(reviewCycleId);
  } catch (err: any) {
    console.warn(`[Orchestration State Machine] Planner Agent execution failed for cycle ${reviewCycleId}: ${err?.message || err}. Falling back to deterministic pipeline.`);
    await runFullPipelineForReviewCycleDeterministic(reviewCycleId);
  }
}
