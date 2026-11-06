export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  slackConnected?: boolean;
  slackChannel?: string;
}

export interface EmailJob {
  id: string;
  userId: string;
  bullJobId?: string | null;
  recipientEmail: string;
  senderEmail: string;
  subject: string;
  body: string;
  scheduledAt: string;
  sentAt?: string | null;
  status: 'SCHEDULED' | 'QUEUED' | 'PROCESSING' | 'SENT' | 'FAILED' | 'RATE_LIMITED' | 'CANCELLED';
  delaySeconds: number;
  hourlyLimit: number;
  etherealPreviewUrl?: string | null;
  etherealMessageId?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface DashboardStats {
  queue: {
    waiting: number;
    delayed: number;
    active: number;
    completed: number;
    failed: number;
  };
  database: {
    scheduled: number;
    sent: number;
    failed: number;
    rateLimited: number;
  };
  rateLimit: {
    sender: string;
    currentHourWindow: string;
    sentThisHour: number;
    hourlyLimit: number;
    remainingThisHour: number;
  };
  system: {
    workerConcurrency: number;
    defaultDelaySeconds: number;
    elasticsearchOnline: boolean;
  };
}

export interface SchedulePayload {
  senderEmail: string;
  recipients: string[];
  subject: string;
  body: string;
  startTime?: string;
  delaySeconds: number;
  hourlyLimit: number;
}
