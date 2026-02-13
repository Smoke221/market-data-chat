import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from the root .env file
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const config = {
    marketo: {
        baseUrl: process.env.MARKETO_BASE_URL || '',
        clientId: process.env.MARKETO_CLIENT_ID || '',
        clientSecret: process.env.MARKETO_CLIENT_SECRET || '',
        accessToken: process.env.MARKETO_ACCESS_TOKEN || '',
    },
    batchSize: 300,
    rateLimitDelay: 200, // ms to wait between calls to be safe
};
