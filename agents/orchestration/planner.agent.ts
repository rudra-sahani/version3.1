import { GoogleGenAI, Type } from '@google/genai';
import { v4 as uuidv4 } from 'uuid';
import {
  reviewsRepository,
  feedbackRepository,
  evidenceRepository,
  claimsRepository,
  biasRepository,
  agentRunsRepository,
  auditRepository,
  operationsQueueRepository,
  usersRepository,
  settingsRepository,
  evidenceRequestsRepository,
  notificationsRepository
} from '../../backend/repositories/db.js';
import { processCollectorJob } from '../collector/collector.agent.js';
import { processRetrievalJob } from '../retrieval/retrieval.agent.js';
import { processBiasDetectionJob } from '../bias_detection/bias-detection.agent.js';
import { processSynthesisJob } from '../synthesis/synthesis.agent.js';

export const PLANNER_TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'run_collector',
        description: 'Stage 1: Aggregate and normalize raw feedback items into evidence nodes for the review cycle.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            reasoning: {
              type: Type.STRING,
              description: 'Brief rationale for executing collector stage.'
            }
          },
          required: ['reasoning']
        }
      },
      {
        name: 'run_retrieval',
        description: 'Stage 2: Perform semantic search and extract claim candidates from evidence nodes.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            reasoning: {
              type: Type.STRING,
              description: 'Brief rationale for executing retrieval stage.'
            }
          },
          required: ['reasoning']
        }
      },
      {
        name: 'run_bias_detection',
        description: 'Stage 3: Run 4-rule bias detection guardrails on extracted claim candidates.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            reasoning: {
              type: Type.STRING,
              description: 'Brief rationale for executing bias detection stage.'
            }
          },
          required: ['reasoning']
        }
      },
      {
        name: 'run_synthesis',
        description: 'Stage 4: Synthesize claims, evidence, and bias checks into a calibrated performance review draft. Can include explicit remediation instructions if high-severity bias flags were detected.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            reasoning: {
              type: Type.STRING,
              description: 'Brief rationale for executing synthesis stage.'
            },
            remediation_instruction: {
              type: Type.STRING,
              description: 'Explicit remediation instructions appended to the synthesis prompt (e.g. address the following flagged claims before drafting: [...]).'
            }
          },
          required: ['reasoning']
        }
      },
      {
        name: 'request_more_evidence',
        description: 'Stage 5: Request additional evidence or feedback when current coverage for a claim is insufficient, pausing the pipeline rather than drafting a report with missing evidence.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            reasoning: {
              type: Type.STRING,
              description: 'Brief rationale for requesting more evidence.'
            },
            note: {
              type: Type.STRING,
              description: 'Detailed explanation of what additional evidence or feedback is needed.'
            },
            claim_id: {
              type: Type.STRING,
              description: 'Optional ID of the claim candidate that lacks sufficient evidence.'
            },
            target_role: {
              type: Type.STRING,
              description: 'Target role from whom additional evidence is requested (MANAGER, PEER, EMPLOYEE).'
            }
          },
          required: ['reasoning', 'note']
        }
      },
      {
        name: 'escalate_to_human',
        description: 'Stage 6: Escalate review cycle to human review / operations queue due to unrecoverable issues.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            reasoning: {
              type: Type.STRING,
              description: 'Brief rationale for escalating to human.'
            },
            issue_summary: {
              type: Type.STRING,
              description: 'Summary of the issues requiring human intervention.'
            }
          },
          required: ['reasoning']
        }
      }
    ]
  }
];

async function executeCollectorTool(reviewCycleId: string, subjectEmployeeId: string, organizationId?: string) {
  await reviewsRepository.updateStatus(reviewCycleId, 'PIPELINE_RUNNING', 'COLLECTOR');
  const rawItems = await feedbackRepository.findByReviewId(reviewCycleId);
  for (const item of rawItems) {
    await processCollectorJob({
      review_id: reviewCycleId,
      organization_id: organizationId,
      raw_feedback_id: item.id,
      subject_employee_id: subjectEmployeeId,
      source_type: item.source_type,
      author_role: item.submitted_by === subjectEmployeeId ? 'self' : 'peer',
      author_id: item.submitted_by,
      submitted_at: item.submitted_at,
      raw_text: item.content
    });
  }
  const evidenceNodes = await evidenceRepository.findByReviewId(reviewCycleId);
  return {
    status: 'SUCCESS',
    stage: 'COLLECTOR',
    raw_items_processed: rawItems.length,
    evidence_count: evidenceNodes.length
  };
}

async function executeRetrievalTool(reviewCycleId: string, subjectEmployeeId: string, organizationId?: string) {
  await reviewsRepository.updateStatus(reviewCycleId, 'PIPELINE_RUNNING', 'RETRIEVAL');
  await processRetrievalJob(reviewCycleId, subjectEmployeeId, { organization_id: organizationId });
  const claims = await claimsRepository.findByReviewId(reviewCycleId);
  return {
    status: 'SUCCESS',
    stage: 'RETRIEVAL',
    claims_extracted_count: claims.length,
    coverage_confidences: claims.map(c => c.coverage_confidence),
    insufficient_claims: claims.filter(c => c.status === 'INSUFFICIENT_EVIDENCE' || (c.coverage_confidence || 0) < 0.30)
  };
}

async function executeBiasDetectionTool(reviewCycleId: string, subjectEmployeeId: string, organizationId?: string) {
  await reviewsRepository.updateStatus(reviewCycleId, 'PIPELINE_RUNNING', 'BIAS');
  await processBiasDetectionJob(reviewCycleId, subjectEmployeeId, { organization_id: organizationId });
  const flags = await biasRepository.findByReviewId(reviewCycleId);
  return {
    status: 'SUCCESS',
    stage: 'BIAS_DETECTION',
    bias_flags_count: flags.length,
    severities: flags.map(f => f.severity),
    high_severity_flags: flags.filter(f => (f.severity as string).toLowerCase() === 'high' || f.severity === 'critical')
  };
}

async function executeSynthesisTool(
  reviewCycleId: string,
  subjectEmployeeId: string,
  organizationId?: string,
  remediationInstruction?: string,
  revisionCount: number = 0
) {
  await reviewsRepository.updateStatus(reviewCycleId, 'PIPELINE_RUNNING', 'SYNTHESIS');
  const draft = await processSynthesisJob(reviewCycleId, subjectEmployeeId, {
    organization_id: organizationId,
    remediationInstruction,
    revisionCount
  });

  const critique = draft.critique;

  if (critique?.verdict === 'needs_revision') {
    if (revisionCount < 2) {
      const objectionsStr = critique.objections?.map((o: any) => `[${o.issue_type}] ${o.explanation} (Fix: ${o.suggested_fix})`).join('; ') || 'Revise draft for grounding and tone';
      return {
        status: 'NEEDS_REVISION',
        stage: 'SYNTHESIS',
        revision_count: revisionCount,
        critique_summary: critique.critique_summary,
        objections: critique.objections,
        recommended_remediation: objectionsStr,
        terminal: false,
        message: `Groq critique requested revision (Attempt ${revisionCount + 1}/2). Call run_synthesis with remediation_instruction containing recommended fixes.`
      };
    } else {
      await reviewsRepository.updateStatus(reviewCycleId, 'HUMAN_REVIEW', 'SYNTHESIS');
      return {
        status: 'ESCALATED_TO_HUMAN',
        stage: 'SYNTHESIS',
        revision_count: revisionCount,
        critique_summary: critique.critique_summary,
        objections: critique.objections,
        terminal: true,
        message: `Groq critique requested revision after max 2 revision cycles. Placed in human review workspace with critique objections.`
      };
    }
  }

  await reviewsRepository.updateStatus(reviewCycleId, 'HUMAN_REVIEW', 'SYNTHESIS');
  return {
    status: 'SUCCESS',
    stage: 'SYNTHESIS',
    remediation_applied: Boolean(remediationInstruction),
    verified_by: critique?.model_used || 'groq',
    revision_count: revisionCount,
    message: 'Draft performance review synthesized, verified by Groq critique, and placed in human review.',
    terminal: true
  };
}

async function executeRequestMoreEvidenceTool(
  reviewCycleId: string,
  reasoning: string,
  note?: string,
  claimId?: string,
  targetRole?: string
) {
  const cycle = await reviewsRepository.findById(reviewCycleId);
  const managerId = cycle?.manager_id;
  const requestId = uuidv4();

  // 1. Create entry in evidence_requests table
  await evidenceRequestsRepository.create({
    id: requestId,
    review_id: reviewCycleId,
    claim_id: claimId || null,
    requested_by: 'Planner',
    target_role: targetRole || 'MANAGER',
    target_user_id: managerId || null,
    note: note || reasoning,
    status: 'PENDING'
  });

  // 2. Notify manager / org via existing notification pathway
  if (managerId) {
    await notificationsRepository.create({
      id: uuidv4(),
      user_id: managerId,
      type: 'EVIDENCE_REQUEST',
      title: 'Action Required: Additional Feedback Needed',
      message: `Review cycle requires additional evidence: ${note || reasoning}`,
      is_read: false,
      metadata: { review_id: reviewCycleId, claim_id: claimId, evidence_request_id: requestId },
      created_at: new Date().toISOString()
    });
  }

  // 3. Pause pipeline for that review cycle / claim
  await reviewsRepository.updateStatus(reviewCycleId, 'NEEDS_EVIDENCE', 'COLLECTOR');

  return {
    status: 'EVIDENCE_REQUESTED',
    stage: 'COLLECTOR',
    evidence_request_id: requestId,
    note: note || reasoning,
    paused: true,
    terminal: true
  };
}

async function executeEscalateToHumanTool(reviewCycleId: string, reasoning: string, issueSummary?: string) {
  await reviewsRepository.updateStatus(reviewCycleId, 'ESCALATED', 'FAILED');
  const opId = `op-${Date.now()}`;
  await operationsQueueRepository.create({
    id: opId,
    review_id: reviewCycleId,
    failed_stage: 'PLANNER_ESCALATION',
    failure_reason: issueSummary || reasoning,
    retry_count: 1,
    assigned_to: null,
    status: 'OPEN',
    created_at: new Date().toISOString()
  });
  return {
    status: 'ESCALATED',
    operations_queue_id: opId,
    issue_summary: issueSummary || reasoning,
    terminal: true
  };
}

export async function runPlannerForReviewCycle(reviewCycleId: string): Promise<void> {
  const startTime = Date.now();
  const cycle = await reviewsRepository.findById(reviewCycleId);
  if (!cycle) {
    throw new Error(`Review cycle ${reviewCycleId} not found`);
  }

  const employee = await usersRepository.findById(cycle.employee_id);
  const organizationId = employee?.organization_id || undefined;

  let settings: any = null;
  if (organizationId) {
    try {
      settings = await settingsRepository.getSettingsForOrganization(organizationId);
    } catch {}
  }

  const apiKey = settings?.ai_api_key_encrypted || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key is missing for Planner agent');
  }

  const modelName = settings?.ai_model || 'gemini-2.5-flash';
  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = `You are the Orchestration Planner Agent for VeriReview AI.
Your task is to dynamically plan and execute the review cycle pipeline by analyzing the current state and making consequential orchestration decisions.

Consequential Decision Guidelines:
1. If any claim candidate reports INSUFFICIENT_EVIDENCE or has coverage confidence < 0.30, call request_more_evidence with a clear note describing what additional feedback is needed. This creates an evidence request, notifies the manager, and pauses the pipeline rather than writing insufficient evidence into the final draft report.
2. If bias detection identifies any HIGH severity flags, you should call run_synthesis again with an explicit instruction appended in remediation_instruction (e.g., "address the following flagged claims before drafting: [flag details]") to ensure biased claims are explicitly addressed before finalizing the draft.
3. If run_synthesis returns status NEEDS_REVISION due to Groq verification critique objections, you MUST call run_synthesis again with the recommended fixes provided in remediation_instruction (max 2 revision cycles allowed before escalating to human review).
4. Execute tools in sequence based on current state.`;

  const conversationContents: any[] = [];
  let turnNumber = 1;
  const MAX_TURNS = 8;
  let isTerminal = false;
  let synthesisRevisionCount = 0;

  while (turnNumber <= MAX_TURNS && !isTerminal) {
    // Gather current state
    const evidenceNodes = await evidenceRepository.findByReviewId(reviewCycleId);
    const claims = await claimsRepository.findByReviewId(reviewCycleId);
    const biasFlags = await biasRepository.findByReviewId(reviewCycleId);
    const priorAgentRuns = await agentRunsRepository.findByReviewCycleId(reviewCycleId);
    const evidenceRequests = await evidenceRequestsRepository.findByReviewId(reviewCycleId);

    const avgCoverageConfidence = claims.length > 0
      ? claims.reduce((acc, c) => acc + (c.coverage_confidence || 0), 0) / claims.length
      : 0;

    const highBiasFlags = biasFlags.filter(f => (f.severity as string).toLowerCase() === 'high' || f.severity === 'critical');
    const insufficientClaims = claims.filter(c => c.status === 'INSUFFICIENT_EVIDENCE' || (c.coverage_confidence || 0) < 0.30);

    const stateSummary = {
      review_cycle_id: reviewCycleId,
      evidence_count: evidenceNodes.length,
      claims_count: claims.length,
      avg_claim_coverage_confidence: parseFloat(avgCoverageConfidence.toFixed(2)),
      has_insufficient_evidence_claims: insufficientClaims.length > 0,
      insufficient_claims: insufficientClaims.map(c => ({ claim_id: c.claim_id, theme: c.theme, confidence: c.coverage_confidence })),
      has_high_severity_bias: highBiasFlags.length > 0,
      high_severity_bias_flags: highBiasFlags.map(f => ({ flag_id: f.flag_id, claim_id: f.claim_id, type: f.bias_type, explanation: f.explanation })),
      pending_evidence_requests: evidenceRequests.filter(r => r.status === 'PENDING').length,
      claim_coverage_confidences: claims.map(c => ({ claim_id: c.claim_id, confidence: c.coverage_confidence, status: c.status })),
      bias_flag_severities: biasFlags.map(f => ({ flag_id: f.flag_id, type: f.bias_type, severity: f.severity })),
      prior_agent_runs: priorAgentRuns.map(r => ({ agent_name: r.agent_name, status: r.status, duration_ms: r.duration_ms }))
    };

    const userTurnPrompt = `[Turn ${turnNumber}/${MAX_TURNS}] Current Review Cycle State:
${JSON.stringify(stateSummary, null, 2)}

Analyze state and call the next appropriate tool function.`;

    conversationContents.push({
      role: 'user',
      parts: [{ text: userTurnPrompt }]
    });

    const response = await ai.models.generateContent({
      model: modelName,
      contents: conversationContents,
      config: {
        systemInstruction,
        tools: PLANNER_TOOLS,
        temperature: 0.1
      }
    });

    const candidateContent = response.candidates?.[0]?.content;
    if (candidateContent) {
      conversationContents.push(candidateContent);
    }

    const fnCalls = response.functionCalls;
    if (!fnCalls || fnCalls.length === 0) {
      console.log(`[Planner Agent] Turn ${turnNumber}: No function call returned by model. Concluding planning loop.`);
      break;
    }

    const fnCall = fnCalls[0];
    const chosenTool = fnCall.name;
    const rawReasoning = (fnCall.args as any)?.reasoning || (fnCall.args as any)?.issue_summary || (fnCall.args as any)?.note || 'Executing planned stage';
    const reasoningSummary = String(rawReasoning).slice(0, 200);

    // EXECUTE SELECTED TOOL FIRST TO CAPTURE RESULT
    let toolResult: any = {};
    if (chosenTool === 'run_collector') {
      toolResult = await executeCollectorTool(reviewCycleId, cycle.employee_id, organizationId);
    } else if (chosenTool === 'run_retrieval') {
      toolResult = await executeRetrievalTool(reviewCycleId, cycle.employee_id, organizationId);
    } else if (chosenTool === 'run_bias_detection') {
      toolResult = await executeBiasDetectionTool(reviewCycleId, cycle.employee_id, organizationId);
    } else if (chosenTool === 'run_synthesis') {
      const remediationInstruction = (fnCall.args as any)?.remediation_instruction;
      toolResult = await executeSynthesisTool(reviewCycleId, cycle.employee_id, organizationId, remediationInstruction, synthesisRevisionCount);
      if (toolResult.status === 'NEEDS_REVISION') {
        synthesisRevisionCount++;
      }
      if (toolResult.terminal) isTerminal = true;
    } else if (chosenTool === 'request_more_evidence') {
      const note = (fnCall.args as any)?.note || reasoningSummary;
      const claimId = (fnCall.args as any)?.claim_id;
      const targetRole = (fnCall.args as any)?.target_role;
      toolResult = await executeRequestMoreEvidenceTool(reviewCycleId, reasoningSummary, note, claimId, targetRole);
      if (toolResult.terminal) isTerminal = true;
    } else if (chosenTool === 'escalate_to_human') {
      toolResult = await executeEscalateToHumanTool(reviewCycleId, reasoningSummary, (fnCall.args as any)?.issue_summary);
      if (toolResult.terminal) isTerminal = true;
    } else {
      toolResult = { error: `Unknown tool name: ${chosenTool}` };
    }

    // LOG DECISION TO AUDIT TABLE (with tool arguments & outcome)
    await auditRepository.addEntry({
      schema_version: '1.0',
      log_id: uuidv4(),
      review_cycle_id: reviewCycleId,
      event_type: 'agent_decision',
      actor: { actor_type: 'agent', actor_id: 'Planner' },
      timestamp: new Date().toISOString(),
      before_state: null,
      after_state: { chosen_tool: chosenTool, turn_number: turnNumber, result_status: toolResult?.status },
      details: {
        chosen_tool: chosenTool,
        reasoning_summary: reasoningSummary,
        review_cycle_id: reviewCycleId,
        turn_number: turnNumber,
        tool_args: fnCall.args,
        tool_result: toolResult
      }
    });

    // APPEND TOOL RESPONSE TO CONVERSATION
    conversationContents.push({
      role: 'user',
      parts: [
        {
          functionResponse: {
            name: chosenTool,
            response: toolResult
          }
        }
      ]
    });

    turnNumber++;
  }

  const duration_ms = Date.now() - startTime;
  await agentRunsRepository.create({
    id: uuidv4(),
    agent_name: 'Planner',
    review_cycle_id: reviewCycleId,
    input_ref: `planner_turns:${turnNumber - 1}`,
    output_ref: isTerminal ? 'TERMINAL_STATE_REACHED' : 'MAX_TURNS_EXCEEDED',
    status: 'SUCCEEDED',
    duration_ms,
    started_at: new Date(startTime).toISOString(),
    ended_at: new Date().toISOString(),
    retry_count: 0
  });
}
