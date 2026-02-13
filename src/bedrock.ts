import axios, { AxiosRequestConfig } from 'axios';
import { getDefaultEnv, settings } from './config';
import { loadMarketData, summarizeForContext } from './dataLoader';

let cachedContext: string | null = null;

function getDataContext(): string {
  if (cachedContext) return cachedContext;
  const data = loadMarketData();
  cachedContext = summarizeForContext(data);
  return cachedContext;
}

const SYSTEM_PROMPT = `You are an analyst for Marketo lead activity data. You will be given a JSON dataset of lead activities (activities like "Visit Webpage", emails, etc.) with fields such as activityName, leadId, activityDate, primaryAttributeValue, and attributes.

Your task is to answer the user's questions accurately based ONLY on the provided data. If the data is summarized or sampled, say so and base counts/aggregations on the sample when exact totals aren't provided. Prefer answering with specific numbers, dates, and names when available. If the answer cannot be derived from the data, say so clearly. Keep answers concise but informative.`;

/** Extract plain text from microservice response (handles common shapes) */
function extractResponseText(data: unknown): string {
  if (typeof data === 'string') return data;
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.content === 'string') return obj.content;
    if (typeof obj.message === 'string') return obj.message;
    if (typeof obj.text === 'string') return obj.text;
    if (Array.isArray(obj.content)) {
      const first = obj.content[0];
      if (first && typeof first === 'object' && typeof (first as { text?: string }).text === 'string') {
        return (first as { text: string }).text;
      }
    }
  }
  return 'No text in response.';
}

export async function chat(userMessage: string, customContext?: unknown[]): Promise<string> {
  const defaultEnv = getDefaultEnv();

  let dataContext: string;
  if (customContext && customContext.length > 0) {
    // If custom data is provided (e.g. from real-time fetch), summarize it
    // We need to cast it to MarketData to use summarizeForContext, or just use it if compatible
    // imported summarizeForContext expects MarketData (LeadActivity[])
    dataContext = summarizeForContext(customContext as any);
  } else {
    dataContext = getDataContext();
  }

  const fullPrompt = `${SYSTEM_PROMPT}\n\n---\n\nContext - Marketo lead activity data:\n${dataContext}\n\n---\nUser question: ${userMessage}`;

  const modelBody = {
    ...defaultEnv,
    anthropic_version: settings.AI_MODEL_VERSION,
    messages: [
      {
        role: 'user' as const,
        content: [{ type: 'text' as const, text: fullPrompt }],
      },
    ],
  };

  const bedrockPayload = {
    modelBody,
    modelId: settings.BEDROCK_MODEL_ID,
    responseType: 'JSON',
  };

  const baseUrl = settings.AWS_MICROSERVICE_URL.replace(/\/?$/, '');
  const url = `${baseUrl}/Bedrock/invoke-model`;
  const options: AxiosRequestConfig = {
    url,
    method: 'POST',
    data: bedrockPayload,
    timeout: 60000,
  };

  const res = await axios(options);
  console.log(res.data);
  if (res.status !== 200) {
    throw new Error('AI service returned an error.');
  }
  return extractResponseText(res.data);
}
