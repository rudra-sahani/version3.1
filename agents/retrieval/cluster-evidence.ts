import { GoogleGenAI, Type } from '@google/genai';
import fs from 'fs';
import path from 'path';
import { settingsRepository } from '../../backend/repositories/settings.repository.js';
import { generateWithGroq } from '../../backend/lib/groq-client.js';

export interface GeminiThemeCluster {
  theme: string;
  evidence_ids: string[];
  summary: string;
  generated_by?: string;
}

let promptCache: string | null = null;

function getRetrievalPrompt(): string {
  if (promptCache) return promptCache;
  try {
    const promptPath = path.join(process.cwd(), 'prompts', 'retrieval_v2.md');
    if (fs.existsSync(promptPath)) {
      promptCache = fs.readFileSync(promptPath, 'utf-8');
      return promptCache;
    }
  } catch (err) {
    console.warn('[Retrieval Agent] Could not load retrieval_v2.md, using default prompt instruction');
  }
  return `You are the Evidence Retrieval Agent in VeriReview AI. Group the provided evidence items into grounded performance themes. Every theme MUST be backed by evidence_ids from input. Return JSON with key "themes".`;
}

export async function clusterEvidenceWithGemini(
  evidenceNodes: Array<{
    evidence_id: string;
    source_type: string;
    author_role: string;
    submitted_at: string;
    text_unit: string;
    tags: string[];
  }>,
  options?: { simulateFailure?: boolean; simulateTimeout?: boolean; orgId?: string; organization_id?: string }
): Promise<GeminiThemeCluster[]> {
  if (evidenceNodes.length === 0) {
    return [];
  }

  const validIds = new Set(evidenceNodes.map(n => n.evidence_id));

  const orgId = options?.orgId || options?.organization_id;
  let settings: any = null;
  if (orgId) {
    try {
      settings = await settingsRepository.getSettingsForOrganization(orgId);
    } catch {
      // ignore
    }
  }

  const systemInstruction = getRetrievalPrompt();

  const formattedNodes = evidenceNodes.map(n => ({
    evidence_id: n.evidence_id,
    source_type: n.source_type,
    author_role: n.author_role,
    submitted_at: n.submitted_at,
    text_unit: n.text_unit,
    tags: n.tags
  }));

  const userPrompt = `Analyze the following performance evidence items and group them into coherent performance themes.\n\nEvidence Items:\n${JSON.stringify(formattedNodes, null, 2)}`;

  let geminiSuccess = false;
  let geminiErrMsg = '';
  let groqErrMsg = '';
  let groundedClusters: GeminiThemeCluster[] = [];

  // STEP 1: Primary Gemini Attempt
  try {
    if (options?.simulateFailure) {
      throw new Error('ERR_RETRIEVAL_SIMULATED_GEMINI_FAILURE: Simulated Gemini API failure for Retrieval Agent');
    }

    if (options?.simulateTimeout) {
      throw new Error('ERR_RETRIEVAL_TIMEOUT: Gemini API request timed out');
    }

    const apiKey = settings?.ai_api_key_encrypted || process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'AI_STUDIO_KEY_STUB') {
      throw new Error('Gemini API key unavailable or placeholder stub');
    }

    const modelName = settings?.ai_model || 'gemini-2.0-flash';
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const config: any = {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          themes: {
            type: Type.ARRAY,
            description: 'Array of performance theme clusters grounded in evidence.',
            items: {
              type: Type.OBJECT,
              properties: {
                theme: {
                  type: Type.STRING,
                  description: 'Coherent performance theme title (e.g. Leadership, Technical Execution).'
                },
                evidence_ids: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'List of supporting evidence_ids from input.'
                },
                summary: {
                  type: Type.STRING,
                  description: 'Concise summary of observation grounded in the supporting evidence.'
                }
              },
              required: ['theme', 'evidence_ids', 'summary']
            }
          }
        },
        required: ['themes']
      }
    };

    if (settings?.ai_temperature !== undefined && settings?.ai_temperature !== null) {
      config.temperature = Number(settings.ai_temperature);
    }
    if (settings?.ai_max_tokens !== undefined && settings?.ai_max_tokens !== null) {
      config.maxOutputTokens = Number(settings.ai_max_tokens);
    }

    const response = await ai.models.generateContent({
      model: modelName,
      contents: userPrompt,
      config
    });

    const responseText = response.text?.trim() || '';
    if (!responseText) {
      throw new Error('ERR_RETRIEVAL_EMPTY_GEMINI_RESPONSE: Gemini returned an empty response');
    }

    const parsed = JSON.parse(responseText);
    const rawThemes: GeminiThemeCluster[] = Array.isArray(parsed.themes) ? parsed.themes : [];

    for (const item of rawThemes) {
      if (!item.theme || !Array.isArray(item.evidence_ids)) continue;

      const groundedIds = item.evidence_ids.filter(id => validIds.has(id));
      if (groundedIds.length > 0) {
        groundedClusters.push({
          theme: item.theme.trim(),
          evidence_ids: groundedIds,
          summary: item.summary ? item.summary.trim() : item.theme.trim(),
          generated_by: 'gemini'
        });
      }
    }

    if (groundedClusters.length > 0) {
      geminiSuccess = true;
    } else {
      throw new Error('ERR_RETRIEVAL_NO_GROUNDED_THEMES: Gemini produced 0 grounded themes');
    }
  } catch (geminiErr: any) {
    geminiErrMsg = geminiErr.message;
    console.warn(`[Retrieval Agent] Gemini API call failed (${geminiErr.message}). Attempting failover retry via Groq (openai/gpt-oss-120b)...`);
  }

  if (geminiSuccess && groundedClusters.length > 0) {
    return groundedClusters;
  }

  // STEP 2: Failover Retry via Groq (openai/gpt-oss-120b)
  try {
    const groqSchema = {
      type: 'object',
      properties: {
        themes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              theme: { type: 'string' },
              evidence_ids: { type: 'array', items: { type: 'string' } },
              summary: { type: 'string' }
            },
            required: ['theme', 'evidence_ids', 'summary']
          }
        }
      },
      required: ['themes']
    };

    const groqRes = await generateWithGroq<{ themes: Array<{ theme: string; evidence_ids: string[]; summary: string }> }>(
      systemInstruction,
      userPrompt,
      groqSchema,
      { settings, model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b' }
    );

    const rawThemes = groqRes.data?.themes || [];
    const groqClusters: GeminiThemeCluster[] = [];
    for (const item of rawThemes) {
      if (!item.theme || !Array.isArray(item.evidence_ids)) continue;
      const groundedIds = item.evidence_ids.filter(id => validIds.has(id));
      if (groundedIds.length > 0) {
        groqClusters.push({
          theme: item.theme.trim(),
          evidence_ids: groundedIds,
          summary: item.summary ? item.summary.trim() : item.theme.trim(),
          generated_by: 'groq_failover'
        });
      }
    }

    if (groqClusters.length > 0) {
      console.log(`[Retrieval Agent] Groq failover retry succeeded (${groqClusters.length} grounded themes).`);
      return groqClusters;
    }
  } catch (groqErr: any) {
    groqErrMsg = groqErr.message;
    console.warn(`[Retrieval Agent] Groq failover retry failed (${groqErr.message}). Escalating to human operations queue...`);
  }

  // STEP 3: Fall back to heuristic clustering
  return heuristicClustering(evidenceNodes);
}

function heuristicClustering(
  nodes: Array<{
    evidence_id: string;
    source_type: string;
    author_role: string;
    submitted_at: string;
    text_unit: string;
    tags: string[];
  }>
): GeminiThemeCluster[] {
  const groups: Record<string, typeof nodes> = {};

  nodes.forEach(node => {
    const tagsStr = (node.tags || []).join(' ').toLowerCase();
    let themeName = 'Execution & Performance Impact';

    if (tagsStr.includes('lead') || tagsStr.includes('architect') || tagsStr.includes('ownership')) {
      themeName = 'Technical Leadership & Architecture';
    } else if (tagsStr.includes('collab') || tagsStr.includes('peer') || tagsStr.includes('mentor') || tagsStr.includes('communication')) {
      themeName = 'Collaboration & Team Impact';
    } else if (tagsStr.includes('deliver') || tagsStr.includes('technical') || tagsStr.includes('quality')) {
      themeName = 'Technical Execution & Quality';
    }

    if (!groups[themeName]) groups[themeName] = [];
    groups[themeName].push(node);
  });

  return Object.entries(groups).map(([theme, items]) => ({
    theme,
    evidence_ids: items.map(i => i.evidence_id),
    summary: items.map(i => i.text_unit).join(' '),
    generated_by: 'fallback_heuristic'
  }));
}
