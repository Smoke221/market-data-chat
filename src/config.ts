/**
 * App config from environment variables.
 * For Bedrock, we use the microservice URL and optional model/env overrides.
 */
const env = process.env;

export const settings = {
  /** Base URL of the AWS microservice (e.g. https://api.example.com/) – must end with / if path is relative */
  AWS_MICROSERVICE_URL:
    env.AWS_MICROSERVICE_URL || 'http://localhost:3001/',

  /** Bedrock model id (e.g. anthropic.claude-3-5-sonnet-20240620-v1:0) */
  BEDROCK_MODEL_ID:
    env.BEDROCK_MODEL_ID || 'anthropic.claude-3-5-sonnet-20240620-v1:0',

  /** Anthropic API version for model body */
  AI_MODEL_VERSION:
    env.AI_MODEL_VERSION || 'bedrock-2023-05-31',

  /** JSON string for default inference env: max_tokens, temperature, top_p */
  DEFAULT_ENVIRONMENT:
    env.DEFAULT_ENVIRONMENT || '{"max_tokens":1000,"temperature":1,"top_p":0.9}',

  PORT: parseInt(env.PORT || '3000', 10),
  DATA_FILE_PATH: env.DATA_FILE_PATH || '',
};

/** Parsed default environment for model body */
export function getDefaultEnv(): { max_tokens?: number; temperature?: number; top_p?: number } {
  try {
    return JSON.parse(settings.DEFAULT_ENVIRONMENT) as {
      max_tokens?: number;
      temperature?: number;
      top_p?: number;
    };
  } catch {
    return { max_tokens: 1000, temperature: 1, top_p: 0.9 };
  }
}
