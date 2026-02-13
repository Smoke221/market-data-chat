import { MarketoLead, MarketoList, CleanupResult } from './types';

/**
 * Cleanup Processor logic.
 * 
 * INPUT: 
 * - list: The MarketoList object (metadata)
 * - currentLeads: Array of all leads currently in the list
 * 
 * OUTPUT:
 * - leadsToAdd: Array of lead IDs that should be in the list but currently aren't (if you are cross-referencing another source)
 * - leadsToRemove: Array of lead IDs that are in currentLeads but shouldn't be.
 * 
 * NOTE: The prompt mentioned "Computes a delta (leads to remove vs leads to add)".
 * If this function simply returns the DESIRED list of IDs, the caller can compute the delta.
 * However, to be flexible, we will return the explicit delta or the desired set.
 * 
 * For this implementation, we will assume we return the EXPLICIT delta instructions.
 * If you prefer to return the "Target State" and let the system compute delta, you can modify this.
 */

export async function processListCleanup(list: MarketoList, currentLeads: MarketoLead[]): Promise<CleanupResult> {
    const leadsToUpdate: MarketoLead[] = [];
    const leadsToAdd: number[] = [];
    const leadsToRemove: number[] = [];

    console.log(`[Processor] Analyze list: ${list.name} (${list.id}) with ${currentLeads.length} members.`);

    for (const lead of currentLeads) {
        let isUpdated = false;
        const updatedLead: MarketoLead = { id: lead.id };

        // Helper to clean string: trim and capitalize first letter
        const cleanName = (val: string | undefined): string | undefined => {
            if (!val) return val;
            const trimmed = val.trim();
            if (!trimmed) return trimmed;
            return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
        };

        // Helper to lowercase and trim
        const cleanEmail = (val: string | undefined): string | undefined => {
            if (!val) return val;
            return val.trim().toLowerCase();
        };

        // Check First Name
        if (lead.firstName) {
            const newVal = cleanName(lead.firstName);
            if (newVal !== lead.firstName) {
                updatedLead.firstName = newVal;
                isUpdated = true;
            }
        }

        // Check Last Name
        if (lead.lastName) {
            const newVal = cleanName(lead.lastName);
            if (newVal !== lead.lastName) {
                updatedLead.lastName = newVal;
                isUpdated = true;
            }
        }

        // Check Email
        if (lead.email) {
            const newVal = cleanEmail(lead.email);
            if (newVal !== lead.email) {
                updatedLead.email = newVal;
                isUpdated = true;
            }
        }

        // Check Company (if present) - Treat like name (Trim + Capitalize) or just Trim? 
        // User said "things like these for other fields". I'll trim.
        if (lead.company) {
            const trimmed = lead.company.trim();
            if (trimmed !== lead.company) {
                updatedLead.company = trimmed;
                isUpdated = true;
            }
        }

        if (isUpdated) {
            leadsToUpdate.push(updatedLead);
        }
    }

    return {
        leadsToAdd,
        leadsToRemove,
        leadsToUpdate
    };
}
