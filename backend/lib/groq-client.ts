import Groq from 'groq-sdk';
import { OrganizationSettingsRecord } from '../repositories/settings.repository.js';

/**
 * Retrieves a Groq SDK client instance.
 * Reads API key from per-org settings (settings.groq_api_key_encrypted) or environment variable (GROQ_API_KEY).
 * If no key is found, logs a message and returns null so Groq is treated as an optional provider.
 */
export function getGroqClient(
  settingsOrApiKey?: OrganizationSettingsRecord | { groq_api_key_encrypted?: string | null } | string | null
): Groq | null {
  let apiKey: string | undefined | null = null;

  if (typeof settingsOrApiKey === 'string') {
    apiKey = settingsOrApiKey;
  } else if (settingsOrApiKey && typeof settingsOrApiKey === 'object') {
    apiKey = settingsOrApiKey.groq_api_key_encrypted;
  }

  if (!apiKey) {
    apiKey = process.env.GROQ_API_KEY;
  }

  if (!apiKey) {
    console.warn('[GROQ_CLIENT] GROQ_API_KEY is not configured (env or org settings). Groq functionality will be operating in reduced/disabled state.');
    return null;
  }

  return new Groq({ apiKey });
}

export interface GenerateWithGroqOptions {
  settings?: OrganizationSettingsRecord | { groq_api_key_encrypted?: string | null } | null;
  apiKey?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface GroqGenerationResult<T = any> {
  text: string;
  data?: T;
}

/**
 * Helper to generate text or structured JSON using Groq LLM.
 * Default model is read from GROQ_MODEL env var (defaulting to 'openai/gpt-oss-120b').
 */
export async function generateWithGroq<T = any>(
  systemPrompt: string,
  userPrompt: string,
  jsonSchema?: Record<string, any> | null,
  options?: GenerateWithGroqOptions
): Promise<GroqGenerationResult<T>> {
  const client = getGroqClient(options?.apiKey || options?.settings);
  if (!client) {
    console.warn('[GROQ_CLIENT] generateWithGroq called but Groq API key is unavailable. Falling back or throwing.');
    throw new Error('Groq API key is missing. Ensure GROQ_API_KEY is set in environment or organization settings.');
  }

  const model = options?.model || process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

  let sysPrompt = systemPrompt;
  if (jsonSchema) {
    sysPrompt += `\n\nCRITICAL INSTRUCTION: You must respond ONLY with a valid JSON object matching this schema:\n${JSON.stringify(jsonSchema, null, 2)}`;
  }

  const completion = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: sysPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: options?.temperature ?? 0.2,
    ...(options?.maxTokens ? { max_tokens: options.maxTokens } : {}),
    ...(jsonSchema ? { response_format: { type: 'json_object' } } : {})
  });

  const text = completion.choices[0]?.message?.content || '';

  if (jsonSchema) {
    try {
      const data = JSON.parse(text) as T;
      return { text, data };
    } catch (parseErr) {
      console.error('[GROQ_CLIENT] Failed to parse JSON response from Groq:', parseErr, 'Raw text:', text);
      return { text };
    }
  }

  return { text };
}
