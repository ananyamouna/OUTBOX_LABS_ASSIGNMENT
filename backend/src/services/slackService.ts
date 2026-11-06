import axios from 'axios';
import { prisma } from '../config/prisma';
import { config } from '../config/env';

interface SlackAlertParams {
  userId?: string;
  senderEmail: string;
  hourWindow: string;
  hourlyLimit: number;
  currentCount: number;
  rescheduledCount?: number;
  nextAvailableWindow?: string;
}

class SlackService {
  async sendRateLimitAlert(params: SlackAlertParams): Promise<boolean> {
    try {
      // Find the user's slack webhook or default global webhook
      let webhookUrl = config.slackWebhookUrl;

      if (params.userId) {
        const user = await prisma.user.findUnique({
          where: { id: params.userId },
          select: { slackWebhookUrl: true, slackAccessToken: true, slackChannel: true },
        });

        if (user?.slackWebhookUrl) {
          webhookUrl = user.slackWebhookUrl;
        }
      }

      if (!webhookUrl) {
        console.log(`[Slack] No Slack webhook configured for user/system. Skipping notification for ${params.senderEmail}.`);
        return false;
      }

      const payload = {
        text: `🚨 ReachInbox Rate Limit Alert: Sender ${params.senderEmail} reached ${params.currentCount}/${params.hourlyLimit} emails for window ${params.hourWindow}`,
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: '🚨 ReachInbox Rate Limit Alert',
              emoji: true,
            },
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*Sender:*\n\`${params.senderEmail}\``,
              },
              {
                type: 'mrkdwn',
                text: `*Hourly Window:*\n${params.hourWindow}`,
              },
              {
                type: 'mrkdwn',
                text: `*Hourly Limit:*\n${params.hourlyLimit} emails/hour`,
              },
              {
                type: 'mrkdwn',
                text: `*Action Taken:*\n⏳ Rescheduled to next hour window (${params.nextAvailableWindow || 'next window'})`,
              },
            ],
          },
          {
            type: 'context',
            elements: [
              {
                type: 'mrkdwn',
                text: `*ReachInbox Scheduler Engine* • Jobs preserved safely with idempotency (no dropped emails).`,
              },
            ],
          },
        ],
      };

      console.log(`[Slack] Dispatching live rate-limit notification to Slack webhook...`);
      const response = await axios.post(webhookUrl, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 5000,
      });

      console.log(`[Slack] Notification dispatched successfully. Status: ${response.status}`);
      return true;
    } catch (err: any) {
      console.warn(`[Slack] Failed to dispatch Slack notification: ${err.message}`);
      // Do not crash the application if Slack fails
      return false;
    }
  }

  async sendCustomMessage(webhookUrl: string, text: string): Promise<boolean> {
    try {
      const response = await axios.post(
        webhookUrl,
        {
          text,
          blocks: [
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: `🎉 *ReachInbox Integration Verified!*\n${text}`,
              },
            },
          ],
        },
        { headers: { 'Content-Type': 'application/json' }, timeout: 5000 }
      );
      return response.status >= 200 && response.status < 300;
    } catch (err: any) {
      console.error(`[Slack] Error sending custom message: ${err.message}`);
      throw new Error(`Slack delivery failed: ${err.response?.data || err.message}`);
    }
  }
}

export const slackService = new SlackService();
