import Redis from "ioredis";
import { config } from "../config";

let redisInstance: Redis | null = null;
let redisAvailable = false;

// Check if Redis should be enabled (only if explicitly configured)
const REDIS_ENABLED = process.env.REDIS_ENABLED === "true";

if (REDIS_ENABLED) {
  try {
    redisInstance = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      maxRetriesPerRequest: null,
      retryStrategy: () => null,
      lazyConnect: true,
      showFriendlyErrorStack: false,
      enableOfflineQueue: false,
    });

    let errorLogged = false;
    redisInstance.on("error", (err) => {
      if (!errorLogged) {
        console.warn(
          "⚠️  Redis connection failed - background features disabled"
        );
        errorLogged = true;
      }
    });

    redisInstance.on("connect", () => {
      console.log("Connected to Redis");
      redisAvailable = true;
    });

    // Try to connect
    redisInstance.connect().catch(() => {
      console.warn(
        "⚠️  Redis not available - running without background processing"
      );
      redisAvailable = false;
    });
  } catch (error) {
    console.warn("Redis initialization failed");
  }
} else {
  console.log("Redis disabled - running without background job processing");
}

export const redis = redisInstance;
export const isRedisAvailable = () => redisAvailable;

export const blacklistToken = async (
  token: string,
  expirySeconds: number
): Promise<void> => {
  if (!redis || !redisAvailable) {
    console.warn("Redis not available - token blacklisting skipped");
    return;
  }
  try {
    await redis.setex(`blacklist:${token}`, expirySeconds, "1");
  } catch (error) {
    console.warn("Redis error during token blacklist:", error);
  }
};

export const isTokenBlacklisted = async (token: string): Promise<boolean> => {
  if (!redis || !redisAvailable) {
    return false; // Can't check, assume not blacklisted
  }
  try {
    const result = await redis.get(`blacklist:${token}`);
    return result !== null;
  } catch (error) {
    console.warn("Redis error checking blacklist:", error);
    return false;
  }
};
