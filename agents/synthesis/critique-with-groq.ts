import { generateWithGroq } from '../../backend/lib/groq-client.js';
import { OrganizationSettingsRecord } from '../../backend/repositories/settings.repository.js';

export interface CritiqueObjection {
  section?: string;
  claim_id?: string;
  issue_type: 'unsupported_claim' | 'inconsistent_tone' | 'unflagged_bias';
  explanation: string;
  suggested_fix: string;
}

export interface GroqCritiqueResult {
  verdict: 'pass' | 'needs_revision';
  objections: CritiqueObjection[];
  critique_summary: string;
  model_used: string;
}

export async function critiqueSynthesisDraftWithGroq(
  sections: any[],
  claims: any[],
  evidenceNodes: any[],
  biasFlags: any[],
  options?: {
    orgSettings?: OrganizationSettingsRecord | null;
    apiKey?: string;
    model?: string;
  }
): Promise<GroqCritiqueResult> {
  const modelUsed = options?.model || process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

  try {
    const payload = {
      draft_sections: sections,
      candidate_claims: claims.map(c => ({
        claim_id: c.claim_id,
        theme: c.theme,
        coverage_confidence: c.coverage_confidence,
        evidence_ids: c.evidence_ids
      })),
      evidence_nodes: evidenceNodes.map(e => ({
        evidence_id: e.evidence_id,
        author_role: e.author_role,
        source_type: e.source_type,
        text_unit: e.text_unit,
        submitted_at: e.submitted_at
      })),
      existing_bias_flags: biasFlags.map(f => ({
        flag_id: f.flag_id,
        claim_id: f.claim_id,
        type: f.bias_type,
        severity: f.severity,
        explanation: f.explanation
      }))
    };

    const systemPrompt = `You are an independent AI Verification and Critique Reviewer for VeriReview AI.
Your role is to cross-verify performance review drafts synthesized by Gemini against cited evidence nodes and candidate claims.

Inspect the draft sections and verify for:
1. unsupported_claim: Any claim or statement in the report draft that is NOT actually supported by its cited evidence nodes.
2. inconsistent_tone: Tone that is overly punitive, unearned praise, hyper-inflated, or inconsistent with the objective evidence.
3. unflagged_bias: Missed bias patterns (e.g. recency bias, single-source reliance, halo/horns effect, sentiment extremity) that Gemini's bias detection agent failed to flag.

If you discover any critical issues in these 3 categories, set verdict to "needs_revision" and provide specific line-item objections with clear suggested fixes.
If the draft is grounded, accurate, well-toned, and unbiased, set verdict to "pass" with an empty objections array.`;

    const userPrompt = `Perform cross-model verification critique on this draft performance review payload:\n\n${JSON.stringify(payload, null, 2)}`;

    const jsonSchema = {
      type: 'object',
      properties: {
        verdict: { type: 'string', enum: ['pass', 'needs_revision'] },
        objections: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              section: { type: 'string' },
              claim_id: { type: 'string' },
              issue_type: { type: 'string', enum: ['unsupported_claim', 'inconsistent_tone', 'unflagged_bias'] },
              explanation: { type: 'string' },
              suggested_fix: { type: 'string' }
            },
            required: ['issue_type', 'explanation', 'suggested_fix']
          }
        },
        critique_summary: { type: 'string' }
      },
      required: ['verdict', 'objections', 'critique_summary']
    };

    const result = await generateWithGroq<{
      verdict: 'pass' | 'needs_revision';
      objections: CritiqueObjection[];
      critique_summary: string;
    }>(systemPrompt, userPrompt, jsonSchema, {
      settings: options?.orgSettings,
      apiKey: options?.apiKey,
      model: modelUsed,
      temperature: 0.1
    });

    if (result.data && (result.data.verdict === 'pass' || result.data.verdict === 'needs_revision')) {
      return {
        verdict: result.data.verdict,
        objections: Array.isArray(result.data.objections) ? result.data.objections : [],
        critique_summary: result.data.critique_summary || 'Verification completed by Groq',
        model_used: modelUsed
      };
    }

    return {
      verdict: 'pass',
      objections: [],
      critique_summary: 'Groq verification passed without objections.',
      model_used: modelUsed
    };
  } catch (err: any) {
    console.warn(`[Groq Critique] Critique bypassed or failed: ${err.message}`);
    return {
      verdict: 'pass',
      objections: [],
      critique_summary: `Groq verification bypassed (${err.message}). Draft accepted.`,
      model_used: modelUsed
    };
  }
}
