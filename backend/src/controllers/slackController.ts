import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { prisma } from '../config/prisma';
import { slackService } from '../services/slackService';

export class SlackController {
  static async getSlackStatus(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { slackWebhookUrl: true, slackChannel: true },
      });

      const isConnected = !!user?.slackWebhookUrl;

      return res.json({
        connected: isConnected,
        channel: user?.slackChannel || (isConnected ? '#general' : null),
        webhookConfigured: isConnected,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }

  static async connectSlack(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });

      const { webhookUrl, channel } = req.body;

      if (!webhookUrl || typeof webhookUrl !== 'string' || !webhookUrl.startsWith('https://hooks.slack.com/')) {
        return res.status(400).json({
          error: 'Please provide a valid Slack webhook URL starting with https://hooks.slack.com/',
        });
      }

      await prisma.user.update({
        where: { id: userId },
        data: {
          slackWebhookUrl: webhookUrl.trim(),
          slackChannel: channel || '#email-alerts',
        },
      });

      console.log(`[Slack] Connected Slack webhook for user ${userId}`);

      return res.json({
        message: 'Slack successfully connected! Rate limit alerts will now be dispatched live to this channel.',
        connected: true,
        channel: channel || '#email-alerts',
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }

  static async disconnectSlack(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });

      await prisma.user.update({
        where: { id: userId },
        data: {
          slackWebhookUrl: null,
          slackChannel: null,
          slackAccessToken: null,
        },
      });

      console.log(`[Slack] Disconnected Slack for user ${userId}`);

      return res.json({
        message: 'Slack disconnected successfully.',
        connected: false,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }

  static async sendTestNotification(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ error: 'Unauthorized' });

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user?.slackWebhookUrl) {
        return res.status(400).json({
          error: 'Slack is not connected. Please connect a Slack webhook URL first.',
        });
      }

      await slackService.sendCustomMessage(
        user.slackWebhookUrl,
        `🚀 ReachInbox test alert dispatched at ${new Date().toLocaleTimeString()}! Your Slack webhook integration is working flawlessly.`
      );

      return res.json({
        message: 'Live test notification sent to Slack successfully!',
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Failed to dispatch Slack message' });
    }
  }
}
