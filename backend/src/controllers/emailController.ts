import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { prisma } from '../config/prisma';
import { addEmailJobToQueue, EmailJobData, emailQueue } from '../queues/emailQueue';
import { elasticService } from '../services/elasticService';
import { config } from '../config/env';

export class EmailController {
  static async scheduleEmails(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const {
        senderEmail,
        recipients,
        subject,
        body,
        startTime,
        delaySeconds = config.defaultDelaySeconds,
        hourlyLimit = config.defaultHourlyLimit,
      } = req.body;

      if (!senderEmail || !recipients || !Array.isArray(recipients) || recipients.length === 0) {
        return res.status(400).json({ error: 'senderEmail and recipients array are required' });
      }

      if (!subject || !body) {
        return res.status(400).json({ error: 'subject and body are required' });
      }

      const parsedDelaySeconds = Math.max(0, parseInt(delaySeconds, 10) || 2);
      const parsedHourlyLimit = Math.max(1, parseInt(hourlyLimit, 10) || 200);

      const baseStartTime = startTime ? new Date(startTime) : new Date();
      const now = Date.now();

      // Deduplicate recipients
      const uniqueRecipients = Array.from(
        new Set(
          recipients
            .map((r: string) => r.trim().toLowerCase())
            .filter((r: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r))
        )
      );

      if (uniqueRecipients.length === 0) {
        return res.status(400).json({ error: 'No valid recipient email addresses found' });
      }

      const scheduledJobs = [];

      for (let i = 0; i < uniqueRecipients.length; i++) {
        const recipient = uniqueRecipients[i];

        // Smooth spacing: stagger subsequent recipients by delaySeconds
        const jobScheduledTime = new Date(
          baseStartTime.getTime() + i * parsedDelaySeconds * 1000
        );

        const delayMs = Math.max(0, jobScheduledTime.getTime() - now);

        // Generate Idempotency Key
        const idempotencyKey = `${userId}:${senderEmail}:${recipient}:${subject.slice(0, 30)}:${jobScheduledTime.getTime()}`;

        // Create DB record
        const emailJob = await prisma.emailJob.create({
          data: {
            userId,
            senderEmail,
            recipientEmail: recipient,
            subject,
            body,
            scheduledAt: jobScheduledTime,
            delaySeconds: parsedDelaySeconds,
            hourlyLimit: parsedHourlyLimit,
            status: 'SCHEDULED',
            idempotencyKey,
          },
        });

        const jobData: EmailJobData = {
          emailJobId: emailJob.id,
          userId,
          recipientEmail: recipient,
          senderEmail,
          subject,
          body,
          delaySeconds: parsedDelaySeconds,
          hourlyLimit: parsedHourlyLimit,
          scheduledAt: jobScheduledTime.toISOString(),
          idempotencyKey,
        };

        // Add to BullMQ with delay
        await addEmailJobToQueue(jobData, delayMs, emailJob.id);

        // Index in Elasticsearch
        await elasticService.indexEmail({
          id: emailJob.id,
          userId,
          recipientEmail: recipient,
          senderEmail,
          subject,
          body,
          status: 'SCHEDULED',
          scheduledAt: jobScheduledTime.toISOString(),
          createdAt: emailJob.createdAt.toISOString(),
        });

        scheduledJobs.push({
          id: emailJob.id,
          recipient,
          scheduledAt: jobScheduledTime,
          delayMs,
        });
      }

      return res.status(201).json({
        message: `Successfully scheduled ${scheduledJobs.length} emails`,
        totalScheduled: scheduledJobs.length,
        firstScheduledAt: scheduledJobs[0].scheduledAt,
        lastScheduledAt: scheduledJobs[scheduledJobs.length - 1].scheduledAt,
        jobs: scheduledJobs.slice(0, 50), // Return first 50 for preview
      });
    } catch (err: any) {
      console.error('[EmailController] Schedule error:', err.message);
      return res.status(500).json({ error: err.message || 'Failed to schedule emails' });
    }
  }

  static async getScheduledEmails(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });

      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 50;
      const skip = (page - 1) * limit;

      const [emails, total] = await Promise.all([
        prisma.emailJob.findMany({
          where: {
            userId,
            status: { in: ['SCHEDULED', 'RATE_LIMITED', 'QUEUED', 'PROCESSING'] },
          },
          orderBy: { scheduledAt: 'asc' },
          skip,
          take: limit,
        }),
        prisma.emailJob.count({
          where: {
            userId,
            status: { in: ['SCHEDULED', 'RATE_LIMITED', 'QUEUED', 'PROCESSING'] },
          },
        }),
      ]);

      return res.json({ emails, total, page, limit });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }

  static async getSentEmails(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });

      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 50;
      const skip = (page - 1) * limit;

      const [emails, total] = await Promise.all([
        prisma.emailJob.findMany({
          where: {
            userId,
            status: { in: ['SENT', 'FAILED'] },
          },
          orderBy: { sentAt: 'desc' },
          skip,
          take: limit,
        }),
        prisma.emailJob.count({
          where: {
            userId,
            status: { in: ['SENT', 'FAILED'] },
          },
        }),
      ]);

      return res.json({ emails, total, page, limit });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }

  static async searchEmails(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });

      const query = (req.query.q as string) || '';
      const status = (req.query.status as string) || undefined;

      const { results, provider } = await elasticService.searchEmails(query, userId, status);

      return res.json({
        query,
        count: results.length,
        searchEngine: provider,
        results,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }

  static async cancelEmail(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { id } = req.params;

      const email = await prisma.emailJob.findFirst({
        where: { id, userId },
      });

      if (!email) {
        return res.status(404).json({ error: 'Email job not found' });
      }

      if (email.status === 'SENT') {
        return res.status(400).json({ error: 'Cannot cancel an already sent email' });
      }

      await prisma.emailJob.update({
        where: { id },
        data: { status: 'CANCELLED' },
      });

      // Attempt to remove from BullMQ
      const job = await emailQueue.getJob(id);
      if (job) {
        await job.remove();
      }

      return res.json({ message: 'Email scheduled job cancelled successfully', id });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }
}
