import { Queue } from 'bullmq';
import { redisConnectionOptions } from '../config/redis';

export const EMAIL_QUEUE_NAME = 'email-queue';

export interface EmailJobData {
  emailJobId: string;
  userId: string;
  recipientEmail: string;
  senderEmail: string;
  subject: string;
  body: string;
  delaySeconds: number;
  hourlyLimit: number;
  scheduledAt: string;
  idempotencyKey: string;
  rescheduleAttempt?: number;
}

export const emailQueue = new Queue<EmailJobData>(EMAIL_QUEUE_NAME, {
  connection: redisConnectionOptions,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: false, // Keep in completed set for visibility in Bull-board
    removeOnFail: false,     // Keep in failed set for inspection
  },
});

export async function addEmailJobToQueue(
  data: EmailJobData,
  delayMs: number = 0,
  customJobId?: string
) {
  // Use emailJobId as BullMQ jobId to guarantee uniqueness and idempotency in the queue
  const jobId = customJobId || data.emailJobId;

  // If delay is negative (e.g. past time), set delay to 0 (execute immediately)
  const safeDelay = Math.max(0, Math.floor(delayMs));

  const job = await emailQueue.add('send-email', data, {
    delay: safeDelay,
    jobId,
  });

  return job;
}
