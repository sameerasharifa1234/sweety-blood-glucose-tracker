import Redis from 'ioredis';
import { config } from '../../config';
import { Logger } from '../../shared/logger';

export class RedisCacheService {
  private client: Redis | null = null;
  private isConnected: boolean = false;

  constructor() {
    try {
      this.client = new Redis({
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password,
        lazyConnect: true,
        enableOfflineQueue: false,
        maxRetriesPerRequest: 1,
        retryStrategy: () => null, // Don't crash if Redis is unavailable in local dev
      });

      this.client.connect().then(() => {
        this.isConnected = true;
        Logger.info(`Connected to Redis at ${config.redis.host}:${config.redis.port}`);
      }).catch((err) => {
        this.isConnected = false;
        Logger.warn(`Redis cache unavailable (${err.message}). Falling back to live DB queries.`);
      });

      this.client.on('error', (err) => {
        this.isConnected = false;
        Logger.warn(`[Redis Cache Error]: ${err.message}`);
      });
    } catch (err: any) {
      Logger.warn(`Redis initialization notice: ${err.message}`);
    }
  }

  public async get<T>(key: string): Promise<T | null> {
    if (!this.isConnected || !this.client) return null;
    try {
      const data = await this.client.get(key);
      if (!data) return null;
      return JSON.parse(data) as T;
    } catch {
      return null;
    }
  }

  public async set(key: string, value: any, ttlSeconds: number = 3600): Promise<void> {
    if (!this.isConnected || !this.client) return;
    try {
      await this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch (err) {
      Logger.warn(`Failed to cache key "${key}" in Redis:`, err);
    }
  }

  public async clearUserReports(userId: string): Promise<void> {
    if (!this.isConnected || !this.client) return;
    try {
      const pattern = `report:${userId}:*`;
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(...keys);
        Logger.info(`Cleared ${keys.length} cached report(s) for user ${userId} in Redis.`);
      }
    } catch (err) {
      Logger.warn(`Failed to clear report cache for user ${userId}:`, err);
    }
  }
}

export const redisCache = new RedisCacheService();
