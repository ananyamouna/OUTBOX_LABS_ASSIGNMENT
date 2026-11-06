import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || 'file:./dev.db',
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  elasticsearchUrl: process.env.ELASTICSEARCH_URL || 'http://127.0.0.1:9200',
  workerConcurrency: parseInt(process.env.WORKER_CONCURRENCY || '5', 10),
  defaultDelaySeconds: parseInt(process.env.DEFAULT_DELAY_SECONDS || '2', 10),
  defaultHourlyLimit: parseInt(process.env.DEFAULT_HOURLY_LIMIT || '200', 10),
  jwtSecret: process.env.JWT_SECRET || 'reachinbox_default_secret_jwt_2026',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  ethereal: {
    user: process.env.ETHEREAL_USER || '',
    pass: process.env.ETHEREAL_PASS || '',
  },
  slackWebhookUrl: process.env.SLACK_WEBHOOK_URL || '',
};
