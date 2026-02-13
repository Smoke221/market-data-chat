import { MarketoClient } from './api';
import { processListCleanup } from './cleanup-processor';
import { runCleanupForLists } from './cleanup-service';
import { config } from './config';

async function main() {
    console.log('Starting Marketo Static List Cleanup Utility...');

    if (!config.marketo.baseUrl || (!config.marketo.accessToken && !config.marketo.clientId)) {
        console.error('Configuration missing. Please check .env or config.ts');
        process.exit(1);
    }

    const client = new MarketoClient();

    try {
        console.log('Fetching all static lists...');
        const lists = await client.getStaticLists();
        console.log(`Found ${lists.length} static lists.`);

        await runCleanupForLists(client, lists);

        console.log('All lists processing completed successfully.');
        console.log('All lists processing completed successfully.');

    } catch (error) {
        console.error('An error occurred during execution:', error);
        process.exit(1);
    }
}

main().catch(err => {
    console.error('Unhandled Rejection:', err);
    process.exit(1);
});
