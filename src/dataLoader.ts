import * as fs from 'fs';
import * as path from 'path';

export interface LeadActivityAttribute {
  name: string;
  value: string;
}

export interface LeadActivity {
  activityName: string;
  id: number;
  marketoGUID?: string;
  leadId: number;
  activityDate: string;
  activityTypeId: number;
  primaryAttributeValueId?: number;
  primaryAttributeValue?: string;
  attributes?: LeadActivityAttribute[];
  [key: string]: unknown;
}

export type MarketData = LeadActivity[];

/**
 * Load and parse the JSON file from the path in DATA_FILE_PATH env var.
 * Returns parsed market data or throws if path missing or file invalid.
 */
export function loadMarketData(): MarketData {
  const filePath = process.env.DATA_FILE_PATH;
  if (!filePath || filePath.trim() === '') {
    throw new Error('DATA_FILE_PATH environment variable is not set. Set it to the path of your Marketo lead activity JSON file.');
  }

  const resolvedPath = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Data file not found at: ${resolvedPath}. Check DATA_FILE_PATH.`);
  }

  const raw = fs.readFileSync(resolvedPath, 'utf-8');
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    throw new Error(`Invalid JSON in data file: ${(e as Error).message}`);
  }

  if (!Array.isArray(data)) {
    throw new Error('Data file must contain a JSON array of lead activities.');
  }

  return data as MarketData;
}

/**
 * Build a summarized text representation of the data for the AI context.
 * Keeps context size manageable while preserving key fields for analysis.
 */
export function summarizeForContext(activities: MarketData, maxItems = 500): string {
  const slice = activities.length > maxItems ? activities.slice(0, maxItems) : activities;
  const summary = slice.map((a) => ({
    activityName: a.activityName,
    leadId: a.leadId,
    activityDate: a.activityDate,
    primaryAttributeValue: a.primaryAttributeValue,
    attributes: a.attributes?.slice(0, 5),
  }));
  const meta = {
    totalActivities: activities.length,
    sampled: slice.length,
    uniqueLeadIds: [...new Set(activities.map((a) => a.leadId))].length,
    activityNames: [...new Set(activities.map((a) => a.activityName))],
  };
  return `Total activities in file: ${meta.totalActivities}. Sampled for context: ${meta.sampled}. Unique leads: ${meta.uniqueLeadIds}. Activity types: ${meta.activityNames.join(', ')}.\n\nSample activities (JSON):\n${JSON.stringify(summary, null, 0)}`;
}
