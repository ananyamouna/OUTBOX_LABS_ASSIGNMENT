import { Worker, Job } from 'bullmq';
import { redisConnectionOptions } from '../config/redis';
import { EMAIL_QUEUE_NAME, EmailJobData, addEmailJobToQueue } from './emailQueue';
import { prisma } from '../config/prisma';
import { RateLimiter } from './rateLimiter';
import { smtpService } from '../services/smtpService';
import { slackService } from '../services/slackService';
import { elasticService } from '../services/elasticService';
import { config } from '../config/env';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function createEmailWorker() {
  const worker = new Worker<EmailJobData>(
    EMAIL_QUEUE_NAME,
    async (job: Job<EmailJobData>) => {
      const data = job.data;
      console.log(`[Worker] Picked up job ${job.id} for recipient: ${data.recipientEmail} from sender: ${data.senderEmail}`);

      // 1. Idempotency Check: Fetch latest DB record
      const dbJob = await prisma.emailJob.findUnique({
        where: { id: data.emailJobId },
      });

      if (!dbJob) {
        console.warn(`[Worker] Job ${data.emailJobId} not found in database. Skipping.`);
        return { status: 'SKIPPED_NOT_FOUND' };
      }

      if (dbJob.status === 'SENT') {
        console.log(`[Worker] Job ${data.emailJobId} is already marked as SENT. Skipping to preserve idempotency.`);
        return { status: 'ALREADY_SENT' };
      }

      if (dbJob.status === 'CANCELLED') {
        console.log(`[Worker] Job ${data.emailJobId} was cancelled by user. Skipping.`);
        return { status: 'CANCELLED' };
      }

      // 2. Rate Limiting Check (per-sender per-hour)
      const rateLimitResult = await RateLimiter.checkAndIncrement(
        data.senderEmail,
        data.hourlyLimit || config.defaultHourlyLimit
      );

      if (!rateLimitResult.allowed) {
        console.warn(
          `[Worker] Rate limit EXCEEDED for sender ${data.senderEmail} (${rateLimitResult.currentCount}/${rateLimitResult.limit}). Rescheduling...`
        );

        const nextRunDate = new Date(Date.now() + rateLimitResult.delayToNextWindowMs);

        // Update DB record
        await prisma.emailJob.update({
          where: { id: data.emailJobId },
          data: {
            status: 'RATE_LIMITED',
            scheduledAt: nextRunDate,
          },
        });

        // Trigger Slack Alert if this is the first time the limit was crossed in this hour
        if (rateLimitResult.shouldAlertSlack) {
          await slackService.sendRateLimitAlert({
            userId: data.userId,
            senderEmail: data.senderEmail,
            hourWindow: rateLimitResult.hourWindow,
            hourlyLimit: rateLimitResult.limit,
            currentCount: rateLimitResult.currentCount,
            nextAvailableWindow: rateLimitResult.nextAvailableWindow,
          });
        }

        // Reschedule job in BullMQ to next hour window
        const nextAttempt = (data.rescheduleAttempt || 0) + 1;
        // Stagger slightly (+100ms per attempt) to avoid a stampede at :00
        const delayWithStagger = rateLimitResult.delayToNextWindowMs + (nextAttempt * 150);

        // Remove old job ID if needed or create new unique job token
        await addEmailJobToQueue(
          {
            ...data,
            rescheduleAttempt: nextAttempt,
            scheduledAt: nextRunDate.toISOString(),
          },
          delayWithStagger,
          `${data.emailJobId}-reschedule-${nextAttempt}`
        );

        return {
          status: 'RATE_LIMITED',
          rescheduledTo: nextRunDate.toISOString(),
          window: rateLimitResult.nextAvailableWindow,
        };
      }

      // 3. Mark as PROCESSING in DB
      await prisma.emailJob.update({
        where: { id: data.emailJobId },
        data: { status: 'PROCESSING' },
      });

      // 4. Provider Throttling: Delay between each email send
      const delayMs = (data.delaySeconds ?? config.defaultDelaySeconds) * 1000;
      if (delayMs > 0) {
        console.log(`[Worker] Applying configured throttling delay of ${data.delaySeconds}s...`);
        await sleep(delayMs);
      }

      // 5. Send Email via Ethereal SMTP
      try {
        const sendResult = await smtpService.sendEmail({
          from: data.senderEmail,
          to: data.recipientEmail,
          subject: data.subject,
          html: data.body,
        });

        const sentAt = new Date();

        // 6. Update DB record to SENT
        const updated = await prisma.emailJob.update({
          where: { id: data.emailJobId },
          data: {
            status: 'SENT',
            sentAt,
            etherealPreviewUrl: sendResult.previewUrl,
            etherealMessageId: sendResult.messageId,
          },
        });

        // 7. Index in Elasticsearch
        await elasticService.indexEmail({
          id: updated.id,
          userId: updated.userId,
          recipientEmail: updated.recipientEmail,
          senderEmail: updated.senderEmail,
          subject: updated.subject,
          body: updated.body,
          status: 'SENT',
          scheduledAt: updated.scheduledAt.toISOString(),
          sentAt: sentAt.toISOString(),
          etherealPreviewUrl: updated.etherealPreviewUrl,
          createdAt: updated.createdAt.toISOString(),
        });

        console.log(`[Worker] Email job ${data.emailJobId} completed successfully! Preview: ${sendResult.previewUrl}`);
        return {
          status: 'SENT',
          previewUrl: sendResult.previewUrl,
          messageId: sendResult.messageId,
        };
      } catch (sendErr: any) {
        console.error(`[Worker] SMTP sending error for job ${data.emailJobId}:`, sendErr.message);

        await prisma.emailJob.update({
          where: { id: data.emailJobId },
          data: {
            status: 'FAILED',
            errorMessage: sendErr.message,
          },
        });

        throw sendErr;
      }
    },
    {
      connection: redisConnectionOptions,
      concurrency: config.workerConcurrency,
    }
  );

  worker.on('ready', () => {
    console.log(`[Worker] BullMQ worker ready with concurrency = ${config.workerConcurrency}`);
  });

  worker.on('completed', (job) => {
    console.log(`[Worker] BullMQ job ${job.id} completed.`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[Worker] BullMQ job ${job?.id} failed with error: ${err.message}`);
  });

  return worker;
}
