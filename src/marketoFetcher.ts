import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

// Types
interface MarketoActivity {
    id: number;
    leadId: number;
    activityDate: string;
    activityTypeId: number;
    primaryAttributeValueId: number;
    primaryAttributeValue: string;
    attributes?: { name: string; value: string }[];
    campaignId?: number;
    [key: string]: any;
}

const CONFIG = {
    baseUrl: process.env.MARKETO_BASE_URL,
    accessToken: process.env.MARKETO_ACCESS_TOKEN,
    leadId: process.env.MARKETO_LEAD_ID,
    sinceDatetime: process.env.MARKETO_SINCE_DATETIME || '',
    batchSize: 10,
};

// Cache for activity names
let typeMap: Record<number, string> = {};

async function apiCall(endpoint: string): Promise<any> {
    const url = `${CONFIG.baseUrl}/rest${endpoint}`;
    try {
        const response = await axios.get(url, {
            headers: { Authorization: `Bearer ${CONFIG.accessToken}` },
        });
        return response.data;
    } catch (error) {
        console.error(`API Call failed: ${endpoint}`, error);
        throw error;
    }
}

async function getActivityTypeNames(ids: number[]) {
    // Only fetch if we miss some
    const missing = ids.filter((id) => !typeMap[id]);
    if (missing.length === 0) return;

    const data = await apiCall('/v1/activities/types.json');
    if (data.success && data.result) {
        data.result.forEach((t: any) => {
            typeMap[t.id] = t.name;
        });
    }
}

export async function fetchMarketoActivities(activityTypeIds: number[]): Promise<any[]> {
    // 1. Ensure Names
    await getActivityTypeNames(activityTypeIds);

    // 2. Get Initial Paging Token
    const tokenResp = await apiCall(
        `/v1/activities/pagingtoken.json?sinceDatetime=${encodeURIComponent(CONFIG.sinceDatetime)}`
    );

    if (!tokenResp.success || !tokenResp.nextPageToken) {
        throw new Error('Failed to get paging token: ' + JSON.stringify(tokenResp.errors));
    }

    const initialToken = tokenResp.nextPageToken;

    // 3. Parallel Batches
    const batches = [];
    for (let i = 0; i < activityTypeIds.length; i += CONFIG.batchSize) {
        batches.push(activityTypeIds.slice(i, i + CONFIG.batchSize));
    }

    const batchPromises = batches.map(async (batchIds) => {
        let token = initialToken;
        let keepGoing = true;
        const batchActivities: MarketoActivity[] = [];

        while (keepGoing && token) {
            const idsParam = batchIds.join(',');
            const url = `/v1/activities.json?nextPageToken=${token}&leadIds=${CONFIG.leadId}&activityTypeIds=${idsParam}`;
            const data = await apiCall(url);

            if (data.success && Array.isArray(data.result)) {
                batchActivities.push(...data.result);
            } else if (!data.success) {
                console.error('Error fetching batch:', data.errors);
                keepGoing = false;
            }

            if (data.moreResult) {
                token = data.nextPageToken;
            } else {
                keepGoing = false;
            }
        }
        return batchActivities;
    });

    const results = await Promise.all(batchPromises);
    const allActivities = results.flat();

    // 4. Format for consumption (add activityName)
    return allActivities.map((a) => ({
        ...a,
        activityName: typeMap[a.activityTypeId] || `Unknown (${a.activityTypeId})`,
    }));
}
