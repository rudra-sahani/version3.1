import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { settingsRepository } from '../../backend/repositories/settings.repository.js';
import { generateWithGroq } from '../../backend/lib/groq-client.js';

let cachedPrompt: string | null = null;
function getCollectorPrompt(): string {
  if (cachedPrompt) return cachedPrompt;
  try {
    const promptPath = path.join(process.cwd(), 'prompts', 'collector_v2.md');
    if (fs.existsSync(promptPath)) {
      cachedPrompt = fs.readFileSync(promptPath, 'utf-8');
      return cachedPrompt;
    }
  } catch {
    // fallback if file not readable
  }
  return `You are the Collector Agent in VeriReview AI. Normalize raw employee performance feedback into atomic, claim-worthy text units (<=2000 chars each) and tags. Do NOT summarize or evaluate. Preserve original meaning. Return a JSON array.`;
}

export interface SegmentContext {
  source_type?: string;
  author_role?: string;
  simulateFailure?: boolean;
  orgId?: string;
  organization_id?: string;
}

export async function segmentTextIntoUnits(
  rawText: string,
  context?: SegmentContext
): Promise<Array<{ text_unit: string; tags: string[]; generated_by?: string }>> {
  if (!rawText || rawText.trim() === '') {
    throw new Error('ERR_COLLECTOR_EMPTY_TEXT: Cannot segment empty text');
  }

  const orgId = context?.orgId || context?.organization_id;
  let settings: any = null;
  if (orgId) {
    try {
      settings = await settingsRepository.getSettingsForOrganization(orgId);
    } catch {
      // ignore if settings cannot be loaded
    }
  }

  const systemInstruction = getCollectorPrompt();
  const userPrompt = `Normalize the following employee performance feedback into atomic evidence text units according to the rules.\n\nContext:\n- Source Type: ${context?.source_type || 'unspecified'}\n- Author Role: ${context?.author_role || 'unspecified'}\n\nFeedback Text:\n"${rawText}"`;

  let geminiSuccess = false;
  let geminiErrMsg = '';
  let groqErrMsg = '';
  const geminiResults: Array<{ text_unit: string; tags: string[]; generated_by?: string }> = [];

  // STEP 1: Primary Gemini Attempt
  try {
    if (context?.simulateFailure) {
      throw new Error('ERR_COLLECTOR_SIMULATED_GEMINI_FAILURE: Simulated Gemini API failure');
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
        type: Type.ARRAY,
        description: 'Array of normalized atomic evidence units extracted directly from feedback text.',
        items: {
          type: Type.OBJECT,
          properties: {
            text_unit: {
              type: Type.STRING,
              description: 'Atomic performance claim or observation extracted directly from feedback (<=2000 chars).'
            },
            tags: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING
              },
              description: 'Applicable tags (e.g. leadership, technical, collaboration, delivery, communication, general).'
            }
          },
          required: ['text_unit', 'tags']
        }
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
      throw new Error('ERR_COLLECTOR_EMPTY_GEMINI_RESPONSE: Gemini returned empty response');
    }

    const parsed = JSON.parse(responseText);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('ERR_COLLECTOR_INVALID_SCHEMA: Gemini response is not a valid non-empty array');
    }

    for (const item of parsed) {
      if (!item || typeof item.text_unit !== 'string' || item.text_unit.trim() === '') {
        throw new Error('ERR_COLLECTOR_INVALID_UNIT: Extracted text_unit is missing or empty');
      }
      const text_unit = item.text_unit.trim().slice(0, 1999);
      const tags = Array.isArray(item.tags) && item.tags.length > 0
        ? item.tags.map((t: any) => String(t).trim()).filter(Boolean)
        : ['general'];

      geminiResults.push({
        text_unit,
        tags: tags.length > 0 ? tags : ['general'],
        generated_by: 'gemini'
      });
    }

    geminiSuccess = true;
  } catch (geminiErr: any) {
    geminiErrMsg = geminiErr.message;
    console.warn(`[Collector Segment] Gemini API call failed (${geminiErr.message}). Attempting failover retry via Groq (openai/gpt-oss-120b)...`);
  }

  if (geminiSuccess && geminiResults.length > 0) {
    return geminiResults;
  }

  // STEP 2: Failover Retry via Groq (openai/gpt-oss-120b)
  try {
    const groqSchema = {
      type: 'object',
      properties: {
        units: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text_unit: { type: 'string' },
              tags: { type: 'array', items: { type: 'string' } }
            },
            required: ['text_unit', 'tags']
          }
        }
      },
      required: ['units']
    };

    const groqRes = await generateWithGroq<{ units: Array<{ text_unit: string; tags: string[] }> }>(
      systemInstruction,
      userPrompt,
      groqSchema,
      {
        settings,
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b'
      }
    );

    const rawUnits = groqRes.data?.units || (Array.isArray(groqRes.data) ? groqRes.data : []);
    if (Array.isArray(rawUnits) && rawUnits.length > 0) {
      const groqResults: Array<{ text_unit: string; tags: string[]; generated_by?: string }> = [];
      for (const item of rawUnits) {
        if (!item || typeof item.text_unit !== 'string' || item.text_unit.trim() === '') continue;
        const text_unit = item.text_unit.trim().slice(0, 1999);
        const tags = Array.isArray(item.tags) && item.tags.length > 0
          ? item.tags.map((t: any) => String(t).trim()).filter(Boolean)
          : ['general'];

        groqResults.push({
          text_unit,
          tags: tags.length > 0 ? tags : ['general'],
          generated_by: 'groq_failover'
        });
      }

      if (groqResults.length > 0) {
        console.log(`[Collector Segment] Groq failover retry succeeded (${groqResults.length} text units extracted).`);
        return groqResults;
      }
    }
  } catch (groqErr: any) {
    groqErrMsg = groqErr.message;
    console.warn(`[Collector Segment] Groq failover retry failed (${groqErr.message}). Escalating to human operations queue...`);
  }

  // STEP 3: Fall back to heuristic segmentation
  const sentences = rawText.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  const units = sentences.length > 0 ? sentences : [rawText.trim()];
  return units.map(u => ({
    text_unit: u.slice(0, 1999),
    tags: ['performance', 'general'],
    generated_by: 'fallback_heuristic'
  }));
}
