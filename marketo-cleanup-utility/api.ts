import axios, { AxiosInstance, AxiosError } from 'axios';
import { config } from './config';
import { MarketoLead, MarketoList } from './types';

export class MarketoClient {
    private axiosInstance: AxiosInstance;
    private token: string | null = null;
    private tokenExpiresAt: number = 0;
    private baseUrl: string;

    constructor() {
        this.baseUrl = config.marketo.baseUrl;
        this.axiosInstance = axios.create({
            timeout: 30000,
        });
        // Initialize with existing token if provided
        if (config.marketo.accessToken) {
            this.token = config.marketo.accessToken;
            // Assume valid for a long time if manually provided, or until 401
            this.tokenExpiresAt = Date.now() + 24 * 60 * 60 * 1000;
        }
    }

    setBaseUrl(url: string) {
        this.baseUrl = url;
    }

    private async getAccessToken(): Promise<string> {
        if (this.token && Date.now() < this.tokenExpiresAt) {
            return this.token;
        }

        if (!config.marketo.clientId || !config.marketo.clientSecret) {
            throw new Error('Missing Client ID/Secret for token generation, and no valid Access Token provided.');
        }

        try {
            const response = await axios.get(`${config.marketo.baseUrl}/identity/oauth/token`, {
                params: {
                    grant_type: 'client_credentials',
                    client_id: config.marketo.clientId,
                    client_secret: config.marketo.clientSecret,
                },
            });

            if (response.data.access_token) {
                this.token = response.data.access_token;
                this.tokenExpiresAt = Date.now() + (response.data.expires_in - 60) * 1000;
                return this.token!;
            } else {
                throw new Error('Failed to obtain access token');
            }
        } catch (error) {
            console.error('Error fetching access token:', error);
            throw error;
        }
    }

    private async request<T>(method: 'GET' | 'POST' | 'DELETE', url: string, data?: any, params?: any): Promise<T> {
        const token = await this.getAccessToken();
        console.log(token)
        console.log(`[MarketoClient] Request: ${method} ${this.baseUrl}${url} with token ${token ? token.substring(0, 10) + '...' : 'null'}`);

        try {
            await new Promise(resolve => setTimeout(resolve, config.rateLimitDelay)); // Basic rate limit spacing

            const response = await this.axiosInstance.request({
                method,
                url: `${this.baseUrl}${url}`,
                data,
                params,
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.data.success) {
                // Handle Marketo specific errors
                const errors = response.data.errors || [];
                if (errors.some((e: any) => e.code === '602' || e.code === '601')) {
                    // Token expired
                    this.token = null;
                    return this.request(method, url, data, params); // Retry once
                }
                if (errors.some((e: any) => e.code === '606')) {
                    // Rate limit exceeded
                    console.warn('Rate limit exceeded (606). Waiting 20 seconds...');
                    await new Promise(resolve => setTimeout(resolve, 20000));
                    return this.request(method, url, data, params);
                }
                throw new Error(`Marketo API Error: ${JSON.stringify(errors)}`);
            }

            return response.data;
        } catch (error: any) {
            // Retry logic for network errors could go here
            if (error.response && error.response.status === 401) {
                this.token = null;
                // avoid infinite loop if credentials are bad
                // simplified for this example
                throw error;
            }
            throw error;
        }
    }

    async getStaticLists(): Promise<MarketoList[]> {
        let lists: MarketoList[] = [];
        let nextPageToken: string | undefined;

        do {
            const response: any = await this.request('GET', '/rest/v1/lists.json', undefined, {
                maxReturn: 200,
                nextPageToken,
            });
            if (response.result) {
                lists = lists.concat(response.result);
                console.log(`Fetched ${lists.length} static lists - `, lists);
            }
            nextPageToken = response.nextPageToken;
        } while (nextPageToken);

        return lists;
    }

    async getListLeads(listId: number): Promise<MarketoLead[]> {
        let leads: MarketoLead[] = [];
        let nextPageToken: string | undefined;

        do {
            const response: any = await this.request('GET', `/rest/v1/lists/${listId}/leads.json`, undefined, {
                batchSize: 300,
                nextPageToken,
                fields: 'email,firstName,lastName,company'
            });
            if (response.result) {
                leads = leads.concat(response.result);
            }
            nextPageToken = response.nextPageToken;
        } while (nextPageToken);

        return leads;
    }

    async addLeadsToList(listId: number, leadIds: number[]): Promise<void> {
        for (let i = 0; i < leadIds.length; i += config.batchSize) {
            const batch = leadIds.slice(i, i + config.batchSize);
            const payload = {
                input: batch.map(id => ({ id }))
            };
            await this.request('POST', `/rest/v1/lists/${listId}/leads.json`, payload);
        }
    }

    async removeLeadsFromList(listId: number, leadIds: number[]): Promise<void> {
        for (let i = 0; i < leadIds.length; i += config.batchSize) {
            const batch = leadIds.slice(i, i + config.batchSize);
            const payload = {
                input: batch.map(id => ({ id }))
            };

            await this.request('DELETE', `/rest/v1/lists/${listId}/leads.json`, payload);
        }
    }

    async updateLeads(leads: MarketoLead[]): Promise<void> {
        for (let i = 0; i < leads.length; i += config.batchSize) {
            const batch = leads.slice(i, i + config.batchSize);
            const payload = {
                action: 'updateOnly', // We only want to update existing leads, not create new ones
                lookupField: 'id',
                input: batch
            };
            await this.request('POST', '/rest/v1/leads.json', payload);
        }
    }

    async getPrograms(): Promise<any[]> {
        let programs: any[] = [];
        let offset = 0;
        const maxReturn = 200;
        let total = 0;

        // Asset API uses offset/maxReturn, not nextPageToken usually, checking docs... 
        // Actually, some Asset APIs use offset. Let's assume offset for now or check if response has output.
        // Marketo Asset API usually returns 'result' and 'total'.
        // Let's loop until result is empty or total reached.

        // Safety: Limit to a few pages for verification app
        do {
            const response: any = await this.request('GET', '/rest/asset/v1/programs.json', undefined, {
                maxReturn,
                offset,
            });
            if (response.result) {
                programs = programs.concat(response.result);
                // Asset API pagination: check if result length < maxReturn to stop?
                if (response.result.length < maxReturn) break;
            } else {
                break;
            }
            offset += maxReturn;
            // Safety break
            if (offset > 1000) break;
        } while (true);

        return programs;
    }

    async getSmartLists(): Promise<any[]> {
        let smartLists: any[] = [];
        let offset = 0;
        const maxReturn = 200;

        do {
            const response: any = await this.request('GET', '/rest/asset/v1/smartLists.json', undefined, {
                maxReturn,
                offset,
            });
            if (response.result) {
                smartLists = smartLists.concat(response.result);
                if (response.result.length < maxReturn) break;
            } else {
                break;
            }
            offset += maxReturn;
            if (offset > 1000) break;
        } while (true);

        return smartLists;
    }

    // Allow setting token manually for OAuth flow
    setAccessToken(token: string) {
        this.token = token;
        // Assume valid for some time or until error
        this.tokenExpiresAt = Date.now() + 3600 * 1000;
    }

    // ========== PRO FEATURES ==========

    /**
     * Get daily API usage statistics
     * Returns the current API usage and limits
     */
    async getDailyUsage(): Promise<any> {
        const response: any = await this.request('GET', '/rest/v1/stats/usage.json');
        return response.result?.[0] || {};
    }

    /**
     * Get the schema for lead fields
     * Returns all available fields and their metadata
     */
    async getFieldSchema(): Promise<any[]> {
        let fields: any[] = [];
        let nextPageToken: string | undefined;

        do {
            const response: any = await this.request('GET', '/rest/v1/leads/describe2.json', undefined, {
                nextPageToken,
            });

            if (response.result && response.result[0]?.fields) {
                fields = fields.concat(response.result[0].fields);
                break; // describe endpoint returns all fields at once
            }

            nextPageToken = response.nextPageToken;
        } while (nextPageToken);
        return fields;
    }

    /**
     * Get complete lead field schema using describe2
     * Returns detailed field information for data dictionary
     */
    async getLeadFieldsDescribe2(): Promise<any> {
        const response: any = await this.request('GET', '/rest/v1/leads/describe2.json');
        return response.result || [];
    }

    /**
     * Get all activity types
     * Returns list of all available activity types
     */
    async getActivityTypes(): Promise<any[]> {
        const response: any = await this.request('GET', '/rest/v1/activities/types.json');
        return response.result || [];
    }

    /**
     * Get all custom objects
     * Returns list of custom objects in the instance
     */
    async getCustomObjects(): Promise<any[]> {
        const response: any = await this.request('GET', '/rest/v1/customobjects.json');
        return response.result || [];
    }

    /**
     * Get a sample of leads for field health analysis
     * Returns a limited number of leads with all fields
     */
    async getSampleLeads(limit: number = 100): Promise<MarketoLead[]> {
        // Marketo requires a filterType, we'll use 'id' with a range
        // This gives us a sample of leads

        try {
            // Use 'id' filter with a range of IDs
            // const idRange = Array.from({ length: Math.min(limit, 300) }, (_, i) => i + 1).join(',');
            const filterValues = [
                3248634,
                8275288,
                15866814,
                15866815,
                15866816,
                15866817,
                15866818,
                15866819,
                15866820,
                15866821,
                15862419,
                15862420,
                15862421,
                15862422,
                15862423,
                15862424,
                15862425,
                15862426,
                15862427,
                15862428,
            ].join(',');

            const response: any = await this.request('GET', '/rest/v1/leads.json', undefined, {
                filterType: 'id',
                filterValues: filterValues,
            });

            // console.log('Sample leads:', response);

            // If we got some leads, return them
            if (response.result && response.result.length > 0) {
                return response.result;
            }

            // Fallback: try to get leads from the last 7 days
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

            const fallbackResponse: any = await this.request('GET', '/rest/v1/leads.json', undefined, {
                filterType: 'updatedAt',
                filterValues: sevenDaysAgo.toISOString().split('T')[0],
                batchSize: Math.min(limit, 300),
            });

            return fallbackResponse.result || [];
        } catch (error) {
            console.error('Error fetching sample leads:', error);
            // Last resort: try to get any leads from a static list
            // This is a fallback and may not work if no lists exist
            return [];
        }
    }

    /**
     * Get details (describe) of a specific custom object
     * This includes fields, searchable fields, and dedupe fields
     */
    async getCustomObjectDescribe(objectName: string): Promise<any> { // objectName is the API name
        const response: any = await this.request('GET', `/rest/v1/customobjects/${objectName}/describe.json`);
        return response.result?.[0] || null;
    }

    /**
     * Query a custom object for records
     */
    async queryCustomObject(objectName: string, filterType: string, filterValues: string[]): Promise<any[]> {
        // filterValues should be comma separated
        const response: any = await this.request('GET', `/rest/v1/customobjects/${objectName}.json`, undefined, {
            filterType,
            filterValues: filterValues.join(',')
        });
        return response.result || [];
    }
}
