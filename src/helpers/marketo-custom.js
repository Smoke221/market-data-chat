/**
 * Marketo Activity Fetcher - Custom Activity Types Version
 * 
 * A robust script to fetch activities for specific activity type IDs from Marketo with:
 * - Custom activity type IDs input (no need to fetch all types)
 * - API call counter and tracking
 * - Automatic retry with exponential backoff
 * - Resume capability after failures
 * - Batch-wise JSON storage
 * 
 * Usage:
 *   node marketo-activity-fetcher-custom.js
 */

const fs = require('fs');
const path = require('path');

// =============================================================================
// ⚙️ CONFIGURATION - EDIT THESE VALUES
// =============================================================================
const CONFIG = {
    // Marketo REST API base URL (e.g., https://123-ABC-456.mktorest.com)
    baseUrl: 'https://243-DKH-914.mktorest.com',
    
    // Access token (get from your seniors)
    accessToken: 'b268bac5-1688-470c-820c-edb501e90c74:ab',
    
    // Lead ID to fetch activities for
    leadId: 39452626,
    
    // Fetch activities since this date (ISO 8601 format)
    sinceDatetime: '2026-01-01T00:00:00Z',
    
    // Add the specific activity type IDs you want to fetch
    // Example: [1, 6, 7, 12, 13] for specific activities
    activityTypeIds: [155,47,104,123,113,152],
    
    // Output directories and files
    outputDir: './marketo_output_custom',
    batchesDir: './marketo_output_custom/batches',
    outputFile: './marketo_output_custom/lead_activities.json',
    statsFile: './marketo_output_custom/api_stats.json',
    
    // Resume from batch number (0 to start fresh)
    resumeFromBatch: 0,
    
    // API settings
    batchSize: 10,              // Max activity types per request (Marketo limit)
    rateLimit: {
        maxCalls: 100,          // Max 100 calls per 20 seconds
        windowMs: 20000,        // 20 seconds window
        delayBetweenBatches: 500 // 500ms delay between batches
    }
};

// =============================================================================
// GLOBAL STATE
// =============================================================================
const STATE = {
    apiCallCount: 0,
    apiCallLog: [],
    startTime: null,
    typeMap: {}
};

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Ensure directories exist
 */
function ensureDirectories() {
    const dirs = [CONFIG.outputDir, CONFIG.batchesDir];
    dirs.forEach(dir => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    });
}

/**
 * Load API stats from previous runs
 */
function loadApiStats() {
    if (fs.existsSync(CONFIG.statsFile)) {
        try {
            const stats = JSON.parse(fs.readFileSync(CONFIG.statsFile, 'utf8'));
            console.log(`📊 Loaded previous stats: ${stats.totalApiCalls} API calls from ${stats.totalRuns} runs`);
            return stats;
        } catch (err) {
            console.warn('⚠️  Could not load previous stats:', err.message);
        }
    }
    return {
        totalApiCalls: 0,
        totalRuns: 0,
        runs: []
    };
}

/**
 * Save API stats
 */
function saveApiStats(previousStats) {
    const currentRun = {
        timestamp: STATE.startTime,
        duration: Date.now() - new Date(STATE.startTime).getTime(),
        apiCalls: STATE.apiCallCount,
        callLog: STATE.apiCallLog,
        leadId: CONFIG.leadId,
        activityTypeIds: CONFIG.activityTypeIds,
        sinceDatetime: CONFIG.sinceDatetime,
        success: true
    };
    
    const stats = {
        totalApiCalls: previousStats.totalApiCalls + STATE.apiCallCount,
        totalRuns: previousStats.totalRuns + 1,
        lastRun: currentRun,
        runs: [...previousStats.runs, currentRun].slice(-10) // Keep last 10 runs
    };
    
    fs.writeFileSync(CONFIG.statsFile, JSON.stringify(stats, null, 2));
    console.log(`\n📊 API Stats saved to: ${CONFIG.statsFile}`);
}

/**
 * Log API call
 */
function logApiCall(endpoint, success = true, error = null) {
    STATE.apiCallCount++;
    STATE.apiCallLog.push({
        callNumber: STATE.apiCallCount,
        timestamp: new Date().toISOString(),
        endpoint,
        success,
        error
    });
}

/**
 * Get access token
 */
function getAccessToken() {
    if (!CONFIG.accessToken || CONFIG.accessToken === 'PASTE_YOUR_ACCESS_TOKEN_HERE') {
        throw new Error('❌ Please paste your access token in CONFIG.accessToken');
    }
    return CONFIG.accessToken;
}

/**
 * Sleep helper
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Make API call with retry logic
 */
async function apiCall(endpoint, retries = 3, retryDelay = 1000) {
    const token = getAccessToken();
    const url = `${CONFIG.baseUrl}/rest${endpoint}`;
    
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            const response = await fetch(url, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            const data = await response.json();
            
            // Check for rate limit error (606)
            if (data.errors && data.errors.some(e => e.code === '606')) {
                console.warn(`      ⚠️  Rate limit hit (attempt ${attempt}/${retries}), waiting ${retryDelay}ms...`);
                if (attempt < retries) {
                    await sleep(retryDelay * attempt); // Exponential backoff
                    continue;
                }
            }
            
            // Check for token errors (601, 602)
            if (data.errors && data.errors.some(e => e.code === '601' || e.code === '602')) {
                logApiCall(endpoint, false, 'Token expired');
                throw new Error('TOKEN_EXPIRED');
            }
            
            // Log successful call
            if (data.success) {
                logApiCall(endpoint, true);
            } else {
                logApiCall(endpoint, false, JSON.stringify(data.errors));
            }
            
            return data;
            
        } catch (error) {
            if (error.message === 'TOKEN_EXPIRED') {
                throw error;
            }
            
            console.error(`      ❌ Network error (attempt ${attempt}/${retries}):`, error.message);
            if (attempt < retries) {
                await sleep(retryDelay * attempt);
            } else {
                logApiCall(endpoint, false, error.message);
                throw error;
            }
        }
    }
}

// =============================================================================
// ACTIVITY TYPE NAME RESOLUTION
// =============================================================================

/**
 * Fetch activity type names for the provided IDs
 * This helps us display readable names in the output
 */
async function getActivityTypeNames(activityTypeIds) {
    console.log('📋 Fetching activity type names from Marketo API...');
    const data = await apiCall('/v1/activities/types.json');
    
    if (!data.success) {
        console.warn('⚠️  Could not fetch activity type names, will use IDs instead');
        return {};
    }
    
    const typeMap = {};
    data.result.forEach(t => {
        if (activityTypeIds.includes(t.id)) {
            typeMap[t.id] = t.name;
        }
    });
    
    console.log(`✅ Found names for ${Object.keys(typeMap).length}/${activityTypeIds.length} activity types`);
    
    // Log which IDs don't have names
    const missingNames = activityTypeIds.filter(id => !typeMap[id]);
    if (missingNames.length > 0) {
        console.log(`   ℹ️  No names found for IDs: [${missingNames.join(', ')}]`);
    }
    
    return typeMap;
}

// =============================================================================
// PAGING TOKEN FUNCTIONS
// =============================================================================

/**
 * Get paging token for date range
 */
async function getPagingToken() {
    console.log(`🔑 Getting paging token (since ${CONFIG.sinceDatetime})...`);
    const data = await apiCall(`/v1/activities/pagingtoken.json?sinceDatetime=${encodeURIComponent(CONFIG.sinceDatetime)}`);
    
    if (!data.success) {
        throw new Error('Failed to get paging token: ' + JSON.stringify(data.errors));
    }
    
    console.log('✅ Paging token obtained');
    return data.nextPageToken;
}

// =============================================================================
// ACTIVITY FETCHING FUNCTIONS
// =============================================================================

/**
 * Split array into chunks
 */
function chunkArray(array, chunkSize) {
    const chunks = [];
    for (let i = 0; i < array.length; i += chunkSize) {
        chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
}

/**
 * Fetch activities for a single batch of activity types
 */
async function fetchActivitiesForBatch(activityTypeIds, batchIndex, totalBatches) {
    const batchActivities = [];
    
    console.log(`\n📦 Batch ${batchIndex + 1}/${totalBatches}: Activity types [${activityTypeIds.join(', ')}]`);
    
    // Get fresh paging token for this batch
    const pagingTokenData = await apiCall(`/v1/activities/pagingtoken.json?sinceDatetime=${encodeURIComponent(CONFIG.sinceDatetime)}`);
    
    if (!pagingTokenData.success) {
        throw new Error('Failed to get paging token for batch: ' + JSON.stringify(pagingTokenData.errors));
    }
    
    let nextPageToken = pagingTokenData.nextPageToken;
    let page = 0;
    
    // Paginate through results
    while (nextPageToken) {
        page++;
        const params = new URLSearchParams({
            nextPageToken: nextPageToken,
            leadIds: CONFIG.leadId,
            activityTypeIds: activityTypeIds.join(',')
        });
        
        console.log(`   📄 Page ${page}...`);
        const data = await apiCall(`/v1/activities.json?${params}`);
        
        if (!data.success) {
            console.error(`   ❌ Error:`, data.errors);
            throw new Error('Failed to fetch activities: ' + JSON.stringify(data.errors));
        }
        
        if (data.result && data.result.length > 0) {
            batchActivities.push(...data.result);
            console.log(`   ✅ Got ${data.result.length} activities (batch total: ${batchActivities.length})`);
        } else {
            console.log(`   ℹ️  No activities found`);
        }
        
        // Check for more results
        if (data.moreResult && data.nextPageToken) {
            nextPageToken = data.nextPageToken;
            await sleep(300); // Rate limiting between pages
        } else {
            nextPageToken = null;
        }
    }
    
    console.log(`   ✅ Batch ${batchIndex + 1} complete: ${page} pages, ${batchActivities.length} activities`);
    return batchActivities;
}

/**
 * Format activities with type names and structured attributes
 */
function formatActivities(activities, typeMap) {
    return activities.map(a => {
        const typeName = typeMap[a.activityTypeId] || `Unknown (${a.activityTypeId})`;
        
        // Keep attributes as array of objects with name and value
        const attrs = a.attributes ? a.attributes.map(attr => ({
            name: attr.name,
            value: attr.value
        })) : [];
        
        return {
            id: a.id,
            activityTypeId: a.activityTypeId,
            activityTypeName: typeName,
            activityDate: a.activityDate,
            primaryAttributeValue: a.primaryAttributeValue,
            attributes: attrs,
            campaignId: a.campaignId || null
        };
    });
}

/**
 * Save batch to file
 */
function saveBatch(batchIndex, totalBatches, activityTypeIds, activities) {
    const batchFile = path.join(
        CONFIG.batchesDir,
        `batch_${String(batchIndex + 1).padStart(3, '0')}_lead_${CONFIG.leadId}.json`
    );
    
    const batchOutput = {
        batchNumber: batchIndex + 1,
        totalBatches: totalBatches,
        leadId: CONFIG.leadId,
        activityTypeIds: activityTypeIds,
        fetchedAt: new Date().toISOString(),
        activityCount: activities.length,
        activities: activities
    };
    
    fs.writeFileSync(batchFile, JSON.stringify(batchOutput, null, 2));
    console.log(`   💾 Saved to: ${batchFile} (${activities.length} activities)`);
    
    return batchFile;
}

/**
 * Fetch all lead activities in batches
 */
async function fetchAllActivities(activityTypeIds, typeMap) {
    console.log(`\n🔍 Fetching activities for lead ${CONFIG.leadId}...`);
    console.log(`   📦 Processing ${activityTypeIds.length} activity types in batches of ${CONFIG.batchSize}`);
    console.log(`   📋 Activity Type IDs: [${activityTypeIds.join(', ')}]`);
    
    // Split into batches (Marketo allows max 10 activity type IDs per request)
    const activityTypeBatches = chunkArray(activityTypeIds, CONFIG.batchSize);
    console.log(`   📊 Total batches: ${activityTypeBatches.length}`);
    
    // Resume support
    const startBatch = CONFIG.resumeFromBatch || 0;
    if (startBatch > 0) {
        console.log(`   ⏩ Resuming from batch ${startBatch + 1} (skipping first ${startBatch} batches)`);
    }
    
    const allActivities = [];
    
    // Process each batch
    for (let batchIndex = startBatch; batchIndex < activityTypeBatches.length; batchIndex++) {
        const activityTypeBatch = activityTypeBatches[batchIndex];
        
        try {
            // Fetch activities for this batch
            const batchActivities = await fetchActivitiesForBatch(
                activityTypeBatch,
                batchIndex,
                activityTypeBatches.length
            );
            
            // Format activities
            const formattedActivities = formatActivities(batchActivities, typeMap);
            
            // Save batch to file
            saveBatch(batchIndex, activityTypeBatches.length, activityTypeBatch, formattedActivities);
            
            allActivities.push(...formattedActivities);
            
            // Delay between batches to respect rate limits
            if (batchIndex < activityTypeBatches.length - 1) {
                await sleep(CONFIG.rateLimit.delayBetweenBatches);
            }
            
        } catch (error) {
            if (error.message === 'TOKEN_EXPIRED') {
                console.error(`\n⚠️  TOKEN EXPIRED at batch ${batchIndex + 1}!`);
                console.error(`📋 To resume:`);
                console.error(`   1. Get a new token from your seniors`);
                console.error(`   2. Update CONFIG.accessToken`);
                console.error(`   3. Set resumeFromBatch: ${batchIndex}`);
                console.error(`   4. Run the script again\n`);
                throw error;
            }
            throw error;
        }
    }
    
    console.log(`\n📈 Total activities fetched: ${allActivities.length}`);
    return allActivities;
}

// =============================================================================
// COMBINE AND FINALIZE
// =============================================================================

/**
 * Combine all batch files into final output
 */
function combineAndFinalize() {
    console.log('\n🔄 Combining batch files...');
    
    // Read all batch files
    const batchFiles = fs.readdirSync(CONFIG.batchesDir)
        .filter(f => f.startsWith('batch_') && f.endsWith('.json'))
        .sort();
    
    console.log(`   📁 Found ${batchFiles.length} batch files`);
    
    let allActivities = [];
    
    // Combine activities from all batches
    for (const file of batchFiles) {
        const batchData = JSON.parse(fs.readFileSync(path.join(CONFIG.batchesDir, file), 'utf8'));
        allActivities.push(...batchData.activities);
    }
    
    // Sort by date
    allActivities.sort((a, b) => new Date(a.activityDate) - new Date(b.activityDate));
    
    // Build summary
    const activitySummary = {};
    allActivities.forEach(a => {
        activitySummary[a.activityTypeName] = (activitySummary[a.activityTypeName] || 0) + 1;
    });
    
    // Create final output
    const output = {
        leadId: CONFIG.leadId,
        fetchedAt: new Date().toISOString(),
        sinceDatetime: CONFIG.sinceDatetime,
        requestedActivityTypeIds: CONFIG.activityTypeIds,
        totalBatchFiles: batchFiles.length,
        totalActivities: allActivities.length,
        apiCallsUsed: STATE.apiCallCount,
        activitySummary: activitySummary,
        activities: allActivities
    };
    
    // Save final combined file
    fs.writeFileSync(CONFIG.outputFile, JSON.stringify(output, null, 2));
    console.log(`   💾 Saved combined output to: ${CONFIG.outputFile}`);
    
    return output;
}

/**
 * Print summary
 */
function printSummary(output) {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║              ACTIVITY SUMMARY                          ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
    
    console.log(`Requested Activity Type IDs: [${CONFIG.activityTypeIds.join(', ')}]`);
    console.log('');
    
    // Sort by count (descending)
    const sortedSummary = Object.entries(output.activitySummary)
        .sort((a, b) => b[1] - a[1]);
    
    console.log('Activity Type                                      Count');
    console.log('─'.repeat(60));
    
    sortedSummary.forEach(([type, count]) => {
        const paddedType = type.padEnd(50);
        const paddedCount = String(count).padStart(6);
        console.log(`${paddedType}${paddedCount}`);
    });
    
    console.log('─'.repeat(60));
    console.log(`${'TOTAL'.padEnd(50)}${String(output.totalActivities).padStart(6)}`);
}

// =============================================================================
// VALIDATION
// =============================================================================

/**
 * Validate configuration
 */
function validateConfig() {
    if (!CONFIG.activityTypeIds || CONFIG.activityTypeIds.length === 0) {
        throw new Error('❌ Please specify activity type IDs in CONFIG.activityTypeIds array');
    }
    
    // Check if all IDs are numbers
    const invalidIds = CONFIG.activityTypeIds.filter(id => typeof id !== 'number');
    if (invalidIds.length > 0) {
        throw new Error(`❌ Invalid activity type IDs (must be numbers): [${invalidIds.join(', ')}]`);
    }
    
    console.log(`✅ Configuration validated: ${CONFIG.activityTypeIds.length} activity type IDs provided`);
}

// =============================================================================
// MAIN FUNCTION
// =============================================================================

async function main() {
    STATE.startTime = new Date().toISOString();
    
    console.log('╔════════════════════════════════════════════════════════╗');
    console.log('║    MARKETO ACTIVITY FETCHER v2.0 - Custom Types        ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
    
    console.log(`Lead ID:        ${CONFIG.leadId}`);
    console.log(`Since:          ${CONFIG.sinceDatetime}`);
    console.log(`Activity IDs:   [${CONFIG.activityTypeIds.join(', ')}]`);
    console.log(`Output Dir:     ${CONFIG.outputDir}`);
    console.log(`Resume From:    Batch ${CONFIG.resumeFromBatch || 1}\n`);
    
    // Load previous stats
    const previousStats = loadApiStats();
    
    try {
        // Validate configuration
        validateConfig();
        
        // Ensure directories exist
        ensureDirectories();
        
        // Step 1: Get activity type names (optional, for better readability)
        console.log('\n📋 Step 1: Loading Activity Type Names');
        console.log('═'.repeat(60));
        STATE.typeMap = await getActivityTypeNames(CONFIG.activityTypeIds);
        
        // Step 2: Get initial paging token
        console.log('\n🔑 Step 2: Getting Paging Token');
        console.log('═'.repeat(60));
        await getPagingToken();
        
        // Step 3: Fetch all activities
        console.log('\n🔍 Step 3: Fetching Activities');
        console.log('═'.repeat(60));
        const activities = await fetchAllActivities(CONFIG.activityTypeIds, STATE.typeMap);
        
        // Step 4: Combine and finalize
        console.log('\n📊 Step 4: Finalizing Output');
        console.log('═'.repeat(60));
        const output = combineAndFinalize();
        
        // Print summary
        printSummary(output);
        
        // Save API stats
        saveApiStats(previousStats);
        
        // Success message
        console.log('\n╔════════════════════════════════════════════════════════╗');
        console.log('║                   ✅ COMPLETED                         ║');
        console.log('╚════════════════════════════════════════════════════════╝\n');
        
        console.log(`📊 Statistics:`);
        console.log(`   • Total Activities:     ${output.totalActivities}`);
        console.log(`   • Batch Files:          ${output.totalBatchFiles}`);
        console.log(`   • API Calls (this run): ${STATE.apiCallCount}`);
        console.log(`   • Total API Calls:      ${previousStats.totalApiCalls + STATE.apiCallCount}`);
        console.log(`\n💾 Output Files:`);
        console.log(`   • Combined:  ${CONFIG.outputFile}`);
        console.log(`   • Batches:   ${CONFIG.batchesDir}`);
        console.log(`   • Stats:     ${CONFIG.statsFile}\n`);
        
    } catch (error) {
        console.error('\n╔════════════════════════════════════════════════════════╗');
        console.error('║                   ❌ ERROR                             ║');
        console.error('╚════════════════════════════════════════════════════════╝\n');
        console.error('Error:', error.message);
        
        // Save stats even on failure
        try {
            saveApiStats(previousStats);
        } catch (statsError) {
            console.error('Could not save stats:', statsError.message);
        }
        
        process.exit(1);
    }
}

// Run the script
main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});