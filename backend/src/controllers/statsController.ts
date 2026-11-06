import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { prisma } from '../config/prisma';
import { emailQueue } from '../queues/emailQueue';
import { elasticService } from '../services/elasticService';
import { RateLimiter } from '../queues/rateLimiter';
import { config } from '../config/env';

export class StatsController {
  static async getDashboardStats(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });

      // Queue counts from BullMQ
      const [waiting, delayed, active, completed, failed] = await Promise.all([
        emailQueue.getWaitingCount(),
        emailQueue.getDelayedCount(),
        emailQueue.getActiveCount(),
        emailQueue.getCompletedCount(),
        emailQueue.getFailedCount(),
      ]);

      // DB counts for the user
      const [scheduledDbCount, sentDbCount, failedDbCount, rateLimitedDbCount] = await Promise.all([
        prisma.emailJob.count({
          where: { userId, status: { in: ['SCHEDULED', 'QUEUED'] } },
        }),
        prisma.emailJob.count({
          where: { userId, status: 'SENT' },
        }),
        prisma.emailJob.count({
          where: { userId, status: 'FAILED' },
        }),
        prisma.emailJob.count({
          where: { userId, status: 'RATE_LIMITED' },
        }),
      ]);

      const defaultSender = req.user?.email || 'reachinbox-sender@outboxlabs.com';
      const senderStats = await RateLimiter.getSenderStats(defaultSender, config.defaultHourlyLimit);

      return res.json({
        queue: {
          waiting,
          delayed,
          active,
          completed,
          failed,
        },
        database: {
          scheduled: scheduledDbCount,
          sent: sentDbCount,
          failed: failedDbCount,
          rateLimited: rateLimitedDbCount,
        },
        rateLimit: {
          sender: defaultSender,
          currentHourWindow: senderStats.hourWindow,
          sentThisHour: senderStats.count,
          hourlyLimit: senderStats.limit,
          remainingThisHour: senderStats.remaining,
        },
        system: {
          workerConcurrency: config.workerConcurrency,
          defaultDelaySeconds: config.defaultDelaySeconds,
          elasticsearchOnline: elasticService.getIsConnected(),
        },
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }
}
