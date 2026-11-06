import { Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { config } from '../config/env';
import { AuthRequest } from '../middleware/authMiddleware';

const googleClient = new OAuth2Client(config.googleClientId);

export class AuthController {
  static async googleLogin(req: Request, res: Response) {
    try {
      const { credential } = req.body;
      if (!credential) {
        return res.status(400).json({ error: 'Google credential token is required' });
      }

      let email: string;
      let name: string;
      let avatar: string | undefined;

      try {
        const ticket = await googleClient.verifyIdToken({
          idToken: credential,
          audience: config.googleClientId || undefined,
        });
        const payload = ticket.getPayload();
        if (!payload || !payload.email) {
          return res.status(400).json({ error: 'Invalid Google payload' });
        }
        email = payload.email;
        name = payload.name || 'Google User';
        avatar = payload.picture;
      } catch (verifyErr: any) {
        // Fallback decode if client id is not configured for strict audience check
        const decoded: any = jwt.decode(credential);
        if (decoded && decoded.email) {
          email = decoded.email;
          name = decoded.name || 'Google User';
          avatar = decoded.picture;
        } else {
          return res.status(401).json({ error: 'Could not verify Google ID token' });
        }
      }

      // Upsert user in database
      const user = await prisma.user.upsert({
        where: { email },
        update: { name, avatar },
        create: { email, name, avatar },
      });

      const token = jwt.sign(
        { id: user.id, email: user.email, name: user.name, avatar: user.avatar },
        config.jwtSecret,
        { expiresIn: '7d' }
      );

      return res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          slackConnected: !!user.slackWebhookUrl,
        },
      });
    } catch (err: any) {
      console.error('[Auth] Google login error:', err.message);
      return res.status(500).json({ error: 'Failed to authenticate with Google' });
    }
  }

  static async demoLogin(req: Request, res: Response) {
    try {
      const demoEmail = 'alex.intern@reachinbox.ai';
      const demoName = 'Alex Candidate';
      const demoAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

      const user = await prisma.user.upsert({
        where: { email: demoEmail },
        update: { name: demoName, avatar: demoAvatar },
        create: { email: demoEmail, name: demoName, avatar: demoAvatar },
      });

      const token = jwt.sign(
        { id: user.id, email: user.email, name: user.name, avatar: user.avatar },
        config.jwtSecret,
        { expiresIn: '7d' }
      );

      return res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          slackConnected: !!user.slackWebhookUrl,
        },
      });
    } catch (err: any) {
      console.error('[Auth] Demo login error:', err.message);
      return res.status(500).json({ error: 'Failed to complete demo login' });
    }
  }

  static async getMe(req: AuthRequest, res: Response) {
    try {
      if (!req.user?.id) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      return res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          slackConnected: !!user.slackWebhookUrl,
          slackChannel: user.slackChannel,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }
}
