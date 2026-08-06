import { reportsRepository, reviewsRepository, auditRepository, settingsRepository, usersRepository, claimsRepository, evidenceRepository, withTransaction } from '../../backend/repositories/db.js';
import { DraftReport, FinalReport } from '../../shared/types/reports.js';
import { FinalReportSchema } from '../../shared/schemas/index.js';
import { v4 as uuidv4 } from 'uuid';

export async function assembleFinalReport(reviewCycleId: string, finalizedByUserId: string): Promise<FinalReport> {
  const existingReport = await reportsRepository.findByReviewId(reviewCycleId);
  if (!existingReport) {
    throw new Error(`ERR_GOVERNANCE_NOT_FOUND: Draft report for review cycle ${reviewCycleId} not found`);
  }

  const draft = existingReport as DraftReport;

  // Check GEMINI_API_KEY and heuristic fallback tagging to block finalization if AI synthesis was unavailable
  const cycle = await reviewsRepository.findById(reviewCycleId);
  const employee = cycle ? await usersRepository.findById(cycle.employee_id) : null;
  const orgId = employee?.organization_id;
  let settings: any = null;
  if (orgId) {
    try {
      settings = await settingsRepository.getSettingsForOrganization(orgId);
    } catch {}
  }
  const apiKey = settings?.ai_api_key_encrypted || process.env.GEMINI_API_KEY;
  const isKeyMissingOrStub = !apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'AI_STUDIO_KEY_STUB';

  let hasFallbackHeuristic = (draft as any).generated_by === 'fallback_heuristic';
  if (!hasFallbackHeuristic && draft.sections) {
    for (const sec of draft.sections) {
      for (const claim of sec.claims) {
        if ((claim as any).generated_by === 'fallback_heuristic') {
          hasFallbackHeuristic = true;
          break;
        }
      }
    }
  }

  if (!hasFallbackHeuristic) {
    const evidenceNodes = await evidenceRepository.findByReviewId(reviewCycleId);
    if (evidenceNodes.some((e: any) => e.generated_by === 'fallback_heuristic')) {
      hasFallbackHeuristic = true;
    }
  }

  if (!hasFallbackHeuristic) {
    const claimsList = await claimsRepository.findByReviewId(reviewCycleId);
    if (claimsList.some((c: any) => c.generated_by === 'fallback_heuristic')) {
      hasFallbackHeuristic = true;
    }
  }

  if (isKeyMissingOrStub || hasFallbackHeuristic) {
    throw new Error('AI synthesis unavailable — configure GEMINI_API_KEY');
  }

  let hasGroqFailover = (draft as any).generated_by === 'groq_failover';
  if (!hasGroqFailover && draft.sections) {
    for (const sec of draft.sections) {
      for (const claim of sec.claims) {
        if ((claim as any).generated_by === 'groq_failover') {
          hasGroqFailover = true;
          break;
        }
      }
    }
  }

  if (!hasGroqFailover) {
    const evidenceNodes = await evidenceRepository.findByReviewId(reviewCycleId);
    if (evidenceNodes.some((e: any) => e.generated_by === 'groq_failover')) {
      hasGroqFailover = true;
    }
  }

  if (!hasGroqFailover) {
    const claimsList = await claimsRepository.findByReviewId(reviewCycleId);
    if (claimsList.some((c: any) => c.generated_by === 'groq_failover')) {
      hasGroqFailover = true;
    }
  }

  for (const sec of draft.sections) {
    for (const claim of sec.claims) {
      if (claim.reviewer_decision === 'PENDING') {
        throw new Error('ERR_GOVERNANCE_INCOMPLETE_REVIEW: Cannot finalize report while claims remain pending review');
      }
    }
  }

  const finalReport: FinalReport = {
    schema_version: '1.0',
    report_id: draft.report_id,
    review_cycle_id: reviewCycleId,
    review_id: reviewCycleId,
    subject_employee_id: draft.subject_employee_id,
    status: 'FINALIZED',
    finalized_at: new Date().toISOString(),
    finalized_by: finalizedByUserId,
    sections: draft.sections,
    overall_confidence: draft.overall_confidence,
    generated_by: draft.generated_by,
    critique: draft.critique,
    ...(hasGroqFailover ? { provenance_note: 'Processed with Groq (openai/gpt-oss-120b) failover.' } : {})
  };

  FinalReportSchema.parse(finalReport);

  await withTransaction(async (client) => {
    await reportsRepository.saveOrUpdate(finalReport, client);
    await reviewsRepository.finalize(reviewCycleId, finalizedByUserId, client);
  });

  await auditRepository.addEntry({
    schema_version: '1.0',
    log_id: uuidv4(),
    report_id: draft.report_id,
    review_cycle_id: reviewCycleId,
    claim_id: null,
    event_type: 'finalization' as any,
    actor: { actor_type: 'human', actor_id: finalizedByUserId },
    timestamp: new Date().toISOString(),
    before_state: { status: 'DRAFT' },
    after_state: { status: 'FINALIZED' },
    details: { action: 'Report finalized and published' }
  });

  return finalReport;
}
