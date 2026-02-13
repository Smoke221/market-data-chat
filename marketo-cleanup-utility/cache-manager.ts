// File-based persistent cache manager
import * as fs from 'fs';
import * as path from 'path';

interface CacheEntry<T> {
    data: T;
    timestamp: number;
    ttl: number; // Time to live in milliseconds
}

interface CacheStore {
    [key: string]: CacheEntry<any>;
}

export class CacheManager {
    private cache: Map<string, CacheEntry<any>> = new Map();
    private cacheDir: string;
    private cacheFile: string;

    constructor(cacheDir: string = '.cache') {
        this.cacheDir = cacheDir;
        this.cacheFile = path.join(cacheDir, 'marketo-cache.json');
        this.ensureCacheDir();
        this.loadFromDisk();
    }

    private ensureCacheDir(): void {
        if (!fs.existsSync(this.cacheDir)) {
            fs.mkdirSync(this.cacheDir, { recursive: true });
        }
    }

    private loadFromDisk(): void {
        try {
            if (fs.existsSync(this.cacheFile)) {
                const data = fs.readFileSync(this.cacheFile, 'utf-8');
                const store: CacheStore = JSON.parse(data);
                
                // Load into memory and validate expiration
                Object.entries(store).forEach(([key, entry]) => {
                    // Check if expired
                    if (Date.now() - entry.timestamp <= entry.ttl) {
                        this.cache.set(key, entry);
                    }
                });
                
                console.log(`[CacheManager] Loaded ${this.cache.size} valid cache entries from disk`);
            }
        } catch (error) {
            console.error('[CacheManager] Error loading cache from disk:', error);
            // If cache file is corrupted, start fresh
            this.cache.clear();
        }
    }

    private saveToDisk(): void {
        try {
            const store: CacheStore = {};
            this.cache.forEach((value, key) => {
                store[key] = value;
            });
            
            fs.writeFileSync(this.cacheFile, JSON.stringify(store, null, 2), 'utf-8');
            console.log(`[CacheManager] Saved ${this.cache.size} cache entries to disk`);
        } catch (error) {
            console.error('[CacheManager] Error saving cache to disk:', error);
        }
    }

    set<T>(key: string, data: T, ttlMinutes: number = 30): void {
        this.cache.set(key, {
            data,
            timestamp: Date.now(),
            ttl: ttlMinutes * 60 * 1000,
        });
        
        // Save to disk asynchronously
        setImmediate(() => this.saveToDisk());
    }

    get<T>(key: string): T | null {
        const entry = this.cache.get(key);

        if (!entry) {
            return null;
        }

        // Check if expired
        if (Date.now() - entry.timestamp > entry.ttl) {
            this.cache.delete(key);
            setImmediate(() => this.saveToDisk());
            return null;
        }

        return entry.data as T;
    }

    invalidate(key: string): void {
        this.cache.delete(key);
        setImmediate(() => this.saveToDisk());
    }

    invalidateAll(): void {
        this.cache.clear();
        setImmediate(() => this.saveToDisk());
    }

    has(key: string): boolean {
        const entry = this.cache.get(key);
        if (!entry) return false;

        // Check if expired
        if (Date.now() - entry.timestamp > entry.ttl) {
            this.cache.delete(key);
            setImmediate(() => this.saveToDisk());
            return false;
        }

        return true;
    }

    // Get cache statistics
    getStats(): { totalEntries: number; keys: string[]; cacheFile: string } {
        return {
            totalEntries: this.cache.size,
            keys: Array.from(this.cache.keys()),
            cacheFile: this.cacheFile
        };
    }

    // Get cache entry metadata including last updated time
    getMetadata(key: string): { timestamp: number; age: number; ttl: number; lastUpdated: string } | null {
        const entry = this.cache.get(key);
        if (!entry) return null;

        const lastUpdated = new Date(entry.timestamp).toLocaleString();

        return {
            timestamp: entry.timestamp,
            age: Date.now() - entry.timestamp,
            ttl: entry.ttl,
            lastUpdated
        };
    }
}
