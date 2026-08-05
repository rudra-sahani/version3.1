import { v4 as uuidv4 } from 'uuid';
import { reviewCyclesRepository, DbReviewCycleDefinition } from '../repositories/review-cycles.repository.js';
import { reviewsRepository, usersRepository, auditRepository, withTransaction } from '../repositories/db.js';
import { runFullPipelineForReviewCycle } from '../../agents/orchestration/state-machine.js';

export class ReviewCycleBuilderService {
  /**
   * Create master review cycle definition and auto-generate individual employee reviews based on scope
   */
  async createCycleDefinition(
    data: Omit<DbReviewCycleDefinition, 'id' | 'created_at' | 'updated_at' | 'status'>,
    creatorId: string
  ): Promise<{ cycleDefinition: DbReviewCycleDefinition; assignedCount: number }> {
    return await withTransaction(async (client) => {
      // 1. Create Cycle Definition
      const cycleDefinition = await reviewCyclesRepository.create({
        ...data,
        created_by: creatorId,
        status: 'DRAFT'
      }, client);

      // 2. Resolve Users in Scope
      const targetUserIds = await this.resolveUsersForScope(
        data.scope_type,
        data.target_department_ids || [],
        data.target_team_ids || [],
        data.target_user_ids || [],
        client
      );

      // 3. Create individual review_cycles for each target user
      let assignedCount = 0;
      const period = `${data.name} (${data.start_date})`;

      for (const userId of targetUserIds) {
        const userRes = await client.query('SELECT * FROM users WHERE id = $1', [userId]);
        if (userRes.rows.length === 0) continue;
        const targetUser = userRes.rows[0];

        // Manager assignment: Target user's manager, or default to creator / system HR
        const managerId = targetUser.manager_id || creatorId;

        // Check if individual review already exists for this cycle definition & employee
        const existingRes = await client.query(
          'SELECT id FROM review_cycles WHERE employee_id = $1 AND cycle_definition_id = $2',
          [userId, cycleDefinition.id]
        );

        if (existingRes.rows.length === 0) {
          const reviewId = uuidv4();
          await client.query(
            `INSERT INTO review_cycles (
              id, cycle_definition_id, employee_id, manager_id, review_period,
              status, self_review_status, peer_review_status, manager_review_status,
              created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())`,
            [
              reviewId,
              cycleDefinition.id,
              userId,
              managerId,
              period,
              'DRAFT',
              'PENDING',
              'PENDING',
              'PENDING'
            ]
          );
          assignedCount++;
        }
      }

      // 4. Audit Trail
      await auditRepository.addEntry({
        schema_version: '1.0',
        log_id: uuidv4(),
        report_id: cycleDefinition.id,
        review_cycle_id: null,
        claim_id: null,
        event_type: 'agent_run' as any,
        actor: { actor_type: 'human', actor_id: creatorId },
        timestamp: new Date().toISOString(),
        before_state: null,
        after_state: { status: 'DRAFT', scope: data.scope_type, assigned_count: assignedCount },
        details: { action: 'REVIEW_CYCLE_CREATED', name: data.name, cycle_definition_id: cycleDefinition.id }
      });

      return { cycleDefinition, assignedCount };
    });
  }

  /**
   * Launch review cycle: Change status to ACTIVE and update linked reviews to COLLECTING_FEEDBACK
   */
  async launchCycle(id: string, actorId: string): Promise<DbReviewCycleDefinition> {
    const cycle = await reviewCyclesRepository.findById(id);
    if (!cycle) throw new Error('Review cycle definition not found');

    const updated = await reviewCyclesRepository.updateStatus(id, 'ACTIVE');

    // Update all linked individual reviews from DRAFT to COLLECTING_FEEDBACK
    await reviewsRepository.findAll().then(async (all) => {
      const linked = all.filter(r => (r as any).cycle_definition_id === id && r.status === 'DRAFT');
      for (const r of linked) {
        await reviewsRepository.updateStatus(r.id, 'COLLECTING_FEEDBACK', 'COLLECTOR');
      }
    });

    await auditRepository.addEntry({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: id,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: actorId },
      timestamp: new Date().toISOString(),
      before_state: { status: cycle.status },
      after_state: { status: 'ACTIVE' },
      details: { action: 'REVIEW_CYCLE_STARTED', name: cycle.name, cycle_definition_id: id }
    });

    return updated!;
  }

  /**
   * Pause review cycle
   */
  async pauseCycle(id: string, actorId: string): Promise<DbReviewCycleDefinition> {
    const cycle = await reviewCyclesRepository.findById(id);
    if (!cycle) throw new Error('Review cycle definition not found');

    const updated = await reviewCyclesRepository.updateStatus(id, 'PAUSED');

    await auditRepository.addEntry({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: id,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: actorId },
      timestamp: new Date().toISOString(),
      before_state: { status: cycle.status },
      after_state: { status: 'PAUSED' },
      details: { action: 'REVIEW_CYCLE_PAUSED', name: cycle.name, cycle_definition_id: id }
    });

    return updated!;
  }

  /**
   * Resume review cycle
   */
  async resumeCycle(id: string, actorId: string): Promise<DbReviewCycleDefinition> {
    const cycle = await reviewCyclesRepository.findById(id);
    if (!cycle) throw new Error('Review cycle definition not found');

    const updated = await reviewCyclesRepository.updateStatus(id, 'ACTIVE');

    await auditRepository.addEntry({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: id,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: actorId },
      timestamp: new Date().toISOString(),
      before_state: { status: cycle.status },
      after_state: { status: 'ACTIVE' },
      details: { action: 'REVIEW_CYCLE_RESUMED', name: cycle.name, cycle_definition_id: id }
    });

    return updated!;
  }

  /**
   * Close review cycle
   */
  async closeCycle(id: string, actorId: string): Promise<DbReviewCycleDefinition> {
    const cycle = await reviewCyclesRepository.findById(id);
    if (!cycle) throw new Error('Review cycle definition not found');

    const updated = await reviewCyclesRepository.updateStatus(id, 'CLOSED');

    await auditRepository.addEntry({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: id,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: actorId },
      timestamp: new Date().toISOString(),
      before_state: { status: cycle.status },
      after_state: { status: 'CLOSED' },
      details: { action: 'REVIEW_CYCLE_CLOSED', name: cycle.name, cycle_definition_id: id }
    });

    return updated!;
  }

  /**
   * Archive review cycle
   */
  async archiveCycle(id: string, actorId: string): Promise<DbReviewCycleDefinition> {
    const cycle = await reviewCyclesRepository.findById(id);
    if (!cycle) throw new Error('Review cycle definition not found');

    const updated = await reviewCyclesRepository.updateStatus(id, 'ARCHIVED');

    await auditRepository.addEntry({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: id,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: actorId },
      timestamp: new Date().toISOString(),
      before_state: { status: cycle.status },
      after_state: { status: 'ARCHIVED' },
      details: { action: 'REVIEW_CYCLE_ARCHIVED', name: cycle.name, cycle_definition_id: id }
    });

    return updated!;
  }

  /**
   * Clone existing cycle definition
   */
  async cloneCycle(id: string, actorId: string): Promise<DbReviewCycleDefinition> {
    const existing = await reviewCyclesRepository.findById(id);
    if (!existing) throw new Error('Source review cycle definition not found');

    const clonedName = `${existing.name} (Copy)`;
    const result = await this.createCycleDefinition({
      name: clonedName,
      description: existing.description,
      review_type: existing.review_type,
      scope_type: existing.scope_type,
      target_department_ids: existing.target_department_ids,
      target_team_ids: existing.target_team_ids,
      target_user_ids: existing.target_user_ids,
      start_date: new Date().toISOString().split('T')[0],
      self_review_deadline: existing.self_review_deadline,
      peer_review_deadline: existing.peer_review_deadline,
      manager_review_deadline: existing.manager_review_deadline,
      ai_processing_window: existing.ai_processing_window,
      final_approval_deadline: existing.final_approval_deadline,
      feedback_sources: existing.feedback_sources,
      reviewer_assignments: existing.reviewer_assignments
    }, actorId);

    return result.cycleDefinition;
  }

  /**
   * Trigger AI Pipeline for eligible reviews in cycle
   */
  async triggerAIPipelineForCycle(cycleDefinitionId: string, actorId: string): Promise<{ triggeredCount: number; errors: any[] }> {
    const reviews = await reviewCyclesRepository.getIndividualReviewsForCycle(cycleDefinitionId);
    let triggeredCount = 0;
    const errors: any[] = [];

    for (const r of reviews) {
      if (r.status === 'COLLECTING_FEEDBACK' || r.status === 'READY_FOR_AI' || r.status === 'DRAFT') {
        try {
          await runFullPipelineForReviewCycle(r.id);
          triggeredCount++;
        } catch (err: any) {
          errors.push({ reviewId: r.id, employeeName: r.employee_name, message: err.message });
        }
      }
    }

    await auditRepository.addEntry({
      schema_version: '1.0',
      log_id: uuidv4(),
      report_id: cycleDefinitionId,
      review_cycle_id: null,
      claim_id: null,
      event_type: 'agent_run' as any,
      actor: { actor_type: 'human', actor_id: actorId },
      timestamp: new Date().toISOString(),
      before_state: null,
      after_state: { triggered_count: triggeredCount, errors_count: errors.length },
      details: { action: 'AI_PIPELINE_TRIGGERED_BATCH', cycle_definition_id: cycleDefinitionId }
    });

    return { triggeredCount, errors };
  }

  /**
   * Helper: Resolve user IDs based on scope selection
   */
  private async resolveUsersForScope(
    scopeType: string,
    deptIds: string[],
    teamIds: string[],
    userIds: string[],
    client: any
  ): Promise<string[]> {
    const allUsersRes = await client.query(
      'SELECT id, department_id, team_id FROM users WHERE is_active = true AND is_archived = false'
    );
    const users = allUsersRes.rows;

    if (scopeType === 'ORGANIZATION') {
      return users.map((u: any) => u.id);
    } else if (scopeType === 'DEPARTMENTS') {
      const deptSet = new Set(deptIds);
      return users.filter((u: any) => u.department_id && deptSet.has(u.department_id)).map((u: any) => u.id);
    } else if (scopeType === 'TEAMS') {
      const teamSet = new Set(teamIds);
      return users.filter((u: any) => u.team_id && teamSet.has(u.team_id)).map((u: any) => u.id);
    } else if (scopeType === 'EMPLOYEES') {
      return userIds;
    }

    return users.map((u: any) => u.id);
  }
}

export const reviewCycleBuilderService = new ReviewCycleBuilderService();
