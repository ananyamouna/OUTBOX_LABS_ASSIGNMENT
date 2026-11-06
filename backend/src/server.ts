import express from 'express';
import cors from 'cors';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';

import { config } from './config/env';
import { emailQueue } from './queues/emailQueue';
import { createEmailWorker } from './queues/emailWorker';
import { recoverScheduledJobsOnRestart } from './queues/recoveryService';
import { elasticService } from './services/elasticService';
import { smtpService } from './services/smtpService';

import authRoutes from './routes/authRoutes';
import emailRoutes from './routes/emailRoutes';
import slackRoutes from './routes/slackRoutes';
import statsRoutes from './routes/statsRoutes';

import path from 'path';
import fs from 'fs';

const app = express();

// Middlewares
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Setup Bull-Board Live Queue Visualizer
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  queues: [new BullMQAdapter(emailQueue)],
  serverAdapter: serverAdapter,
});

app.use('/admin/queues', serverAdapter.getRouter());

// Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    concurrency: config.workerConcurrency,
    elasticsearchOnline: elasticService.getIsConnected(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/emails', emailRoutes);
app.use('/api/slack', slackRoutes);
app.use('/api/stats', statsRoutes);

// Static frontend serving if built
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/admin')) {
      return next();
    }
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

// Start Server
async function startServer() {
  try {
    console.log('----------------------------------------------------');
    console.log('🚀 Starting ReachInbox Email Job Scheduler Backend...');
    console.log('----------------------------------------------------');

    // 1. Initialize Ethereal SMTP transporter
    await smtpService.init();

    // 2. Initialize Elasticsearch (with fallback)
    await elasticService.init();

    // 3. Start BullMQ Worker
    createEmailWorker();

    // 4. Recover persisted jobs from DB if server restarted
    await recoverScheduledJobsOnRestart();

    // 5. Start listening
    app.listen(config.port, () => {
      console.log(`[Express] Server running on http://localhost:${config.port}`);
      console.log(`[Bull-Board] Live queue visualizer at http://localhost:${config.port}/admin/queues`);
      console.log('----------------------------------------------------');
    });
  } catch (err: any) {
    console.error('[Server] Fatal bootstrap error:', err.message);
    process.exit(1);
  }
}

startServer();
