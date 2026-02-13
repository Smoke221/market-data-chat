export interface MarketoLead {
    id: number;
    email?: string;
    firstName?: string;
    lastName?: string;
    [key: string]: any;
}

export interface MarketoList {
    id: number;
    name: string;
    workspaceName?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface CleanupResult {
    leadsToAdd: number[];
    leadsToRemove: number[];
    leadsToUpdate: MarketoLead[];
}

export interface CleanupProcessor {
    (list: MarketoList, currentLeads: MarketoLead[]): Promise<CleanupResult>;
}

export interface ApiConfig {
    baseUrl: string;
    clientId: string;
    clientSecret: string;
    accessToken?: string; // Optional if you just want to use a token
}

// Pro Features Interfaces
export interface ApiUsageStats {
    total: number;
    remaining: number;
    percentage: number;
    errors: number;
    lastReset: string;
}

export interface LeadActivity {
    id: number;
    leadId: number;
    activityDate: string;
    activityTypeId: number;
    primaryAttributeValue?: string;
    primaryAttributeValueId?: number;
    attributes?: Array<{
        name: string;
        value: any;
    }>;
}

export interface LeadInspectionResult {
    lead: MarketoLead;
    activities: LeadActivity[];
    fieldCount: number;
    populatedFields: number;
    emptyFields: number;
}

export interface FieldHealthResult {
    fieldName: string;
    apiName: string;
    dataType: string;
    populationRate: number; // percentage of leads with this field populated
    sampleValues: any[];
    isEmpty: boolean;
}

export interface FieldHealthAnalysis {
    totalFields: number;
    analyzedLeads: number;
    fields: FieldHealthResult[];
    emptyFields: string[];
    underutilizedFields: string[]; // < 10% population
}
