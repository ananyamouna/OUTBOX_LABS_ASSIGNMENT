import { prisma } from '../config/prisma';
import { emailQueue, addEmailJobToQueue, EmailJobData } from './emailQueue';
import { elasticService } from '../services/elasticService';

export async function recoverScheduledJobsOnRestart() {
  console.log('[Recovery] Running job persistence recovery on server startup...');

  try {
    const pendingJobs = await prisma.emailJob.findMany({
      where: {
        status: { in: ['SCHEDULED', 'RATE_LIMITED', 'QUEUED'] },
      },
    });

    console.log(`[Recovery] Found ${pendingJobs.length} pending/scheduled email jobs in DB.`);

    let recoveredCount = 0;
    let existingCount = 0;

    for (const job of pendingJobs) {
      // Index in Elasticsearch
      await elasticService.indexEmail({
        id: job.id,
        userId: job.userId,
        recipientEmail: job.recipientEmail,
        senderEmail: job.senderEmail,
        subject: job.subject,
        body: job.body,
        status: job.status,
        scheduledAt: job.scheduledAt.toISOString(),
        sentAt: job.sentAt?.toISOString(),
        etherealPreviewUrl: job.etherealPreviewUrl,
        createdAt: job.createdAt.toISOString(),
      });

      // Check if job exists in BullMQ
      const existingBullJob = await emailQueue.getJob(job.id);

      if (existingBullJob) {
        existingCount++;
        continue;
      }

      // If not in BullMQ, calculate delay until scheduled time
      const now = Date.now();
      const scheduledTime = new Date(job.scheduledAt).getTime();
      const delayMs = Math.max(0, scheduledTime - now);

      const jobData: EmailJobData = {
        emailJobId: job.id,
        userId: job.userId,
        recipientEmail: job.recipientEmail,
        senderEmail: job.senderEmail,
        subject: job.subject,
        body: job.body,
        delaySeconds: job.delaySeconds,
        hourlyLimit: job.hourlyLimit,
        scheduledAt: job.scheduledAt.toISOString(),
        idempotencyKey: job.idempotencyKey,
      };

      await addEmailJobToQueue(jobData, delayMs, job.id);
      recoveredCount++;
    }

    console.log(
      `[Recovery] Completed! Re-enqueued: ${recoveredCount}, Already active in Redis: ${existingCount}.`
    );
  } catch (err: any) {
    console.error(`[Recovery] Error during startup job recovery: ${err.message}`);
  }
}
