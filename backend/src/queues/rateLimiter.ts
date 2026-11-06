import { redisClient } from '../config/redis';

export interface RateLimitCheckResult {
  allowed: boolean;
  currentCount: number;
  limit: number;
  hourWindow: string;
  delayToNextWindowMs: number;
  shouldAlertSlack: boolean;
  nextAvailableWindow: string;
}

export class RateLimiter {
  static getHourWindow(date: Date = new Date()): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    const h = String(date.getUTCHours()).padStart(2, '0');
    return `${y}-${m}-${d}-${h}`;
  }

  static getNextHourDate(date: Date = new Date()): Date {
    const nextHour = new Date(date);
    nextHour.setUTCHours(nextHour.getUTCHours() + 1);
    nextHour.setUTCMinutes(0, 0, 0);
    return nextHour;
  }

  static getMsUntilNextHour(date: Date = new Date()): number {
    const nextHour = this.getNextHourDate(date);
    const ms = nextHour.getTime() - date.getTime();
    return Math.max(ms, 1000);
  }

  static async checkAndIncrement(
    senderEmail: string,
    hourlyLimit: number
  ): Promise<RateLimitCheckResult> {
    const now = new Date();
    const hourWindow = this.getHourWindow(now);
    const redisKey = `ratelimit:${senderEmail}:${hourWindow}`;
    const alertKey = `ratealert:${senderEmail}:${hourWindow}`;

    // Atomic increment
    const currentCount = await redisClient.incr(redisKey);
    if (currentCount === 1) {
      // Set 3-hour expiry for automatic cleanup
      await redisClient.expire(redisKey, 3 * 3600);
    }

    const nextHour = this.getNextHourDate(now);
    const nextAvailableWindow = this.getHourWindow(nextHour);
    const delayToNextWindowMs = this.getMsUntilNextHour(now);

    if (currentCount > hourlyLimit) {
      // Hourly limit exceeded! Check if we already alerted Slack for this hour window
      const alertAlreadySent = await redisClient.set(alertKey, '1', 'EX', 3 * 3600, 'NX');
      const shouldAlertSlack = alertAlreadySent === 'OK'; // true if we set it first time

      return {
        allowed: false,
        currentCount,
        limit: hourlyLimit,
        hourWindow,
        delayToNextWindowMs,
        shouldAlertSlack,
        nextAvailableWindow,
      };
    }

    return {
      allowed: true,
      currentCount,
      limit: hourlyLimit,
      hourWindow,
      delayToNextWindowMs: 0,
      shouldAlertSlack: false,
      nextAvailableWindow,
    };
  }

  static async getSenderStats(senderEmail: string, hourlyLimit: number): Promise<{ count: number; limit: number; hourWindow: string; remaining: number }> {
    const hourWindow = this.getHourWindow();
    const redisKey = `ratelimit:${senderEmail}:${hourWindow}`;
    const rawCount = await redisClient.get(redisKey);
    const count = rawCount ? parseInt(rawCount, 10) : 0;
    return {
      count,
      limit: hourlyLimit,
      hourWindow,
      remaining: Math.max(0, hourlyLimit - count),
    };
  }
}
