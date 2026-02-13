import { MarketoClient } from './api';
import { processListCleanup } from './cleanup-processor';
import { MarketoList } from './types';

export const runCleanupForLists = async (client: MarketoClient, lists: MarketoList[]) => {
    for (const list of lists) {
        console.log(`\n--------------------------------------------------`);
        console.log(`Processing List: ${list.name} (ID: ${list.id})`);

        // 1. Fetch Members (include fields needed for cleanup logic)
        console.log(`Fetching members...`);
        const currentLeads = await client.getListLeads(list.id);
        console.log(`Fetched ${currentLeads.length} existing members.`);

        // 2. Pass to Cleanup Module
        console.log(`Running cleanup logic...`);
        const result = await processListCleanup(list, currentLeads);

        const toAddCount = result.leadsToAdd.length;
        const toRemoveCount = result.leadsToRemove.length;
        const toUpdateCount = result.leadsToUpdate ? result.leadsToUpdate.length : 0;

        console.log(`Analysis Complete. Delta:`);
        console.log(` - Leads to ADD: ${toAddCount}`);
        console.log(` - Leads to REMOVE: ${toRemoveCount}`);
        console.log(` - Leads to UPDATE: ${toUpdateCount}`);

        // 3. Apply Changes
        if (toAddCount > 0) {
            console.log(`Adding ${toAddCount} leads...`);
            await client.addLeadsToList(list.id, result.leadsToAdd);
            console.log(`Successfully added leads.`);
        }

        if (toRemoveCount > 0) {
            console.log(`Removing ${toRemoveCount} leads...`);
            await client.removeLeadsFromList(list.id, result.leadsToRemove);
            console.log(`Successfully removed leads.`);
        }

        if (toUpdateCount > 0) {
            console.log(`Updating ${toUpdateCount} leads...`);
            await client.updateLeads(result.leadsToUpdate);
            console.log(`Successfully updated leads.`);
        }

        if (toAddCount === 0 && toRemoveCount === 0 && toUpdateCount === 0) {
            console.log(`No changes needed for this list.`);
        }
    }
    console.log(`\n--------------------------------------------------`);
}
