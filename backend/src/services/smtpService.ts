import nodemailer, { Transporter } from 'nodemailer';
import { config } from '../config/env';

interface SendEmailParams {
  from: string;
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

interface SendEmailResult {
  messageId: string;
  previewUrl: string | null;
  response: string;
}

class SmtpService {
  private transporter: Transporter | null = null;
  private etherealAccount: { user: string; pass: string } | null = null;

  async init(): Promise<Transporter> {
    if (this.transporter) {
      return this.transporter;
    }

    try {
      if (config.ethereal.user && config.ethereal.pass) {
        console.log(`[SMTP] Using configured Ethereal credentials for: ${config.ethereal.user}`);
        this.etherealAccount = {
          user: config.ethereal.user,
          pass: config.ethereal.pass,
        };
      } else {
        console.log('[SMTP] Generating ephemeral Ethereal test account...');
        const testAccount = await nodemailer.createTestAccount();
        this.etherealAccount = {
          user: testAccount.user,
          pass: testAccount.pass,
        };
        console.log(`[SMTP] Ethereal test account created: ${testAccount.user}`);
      }

      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
          user: this.etherealAccount.user,
          pass: this.etherealAccount.pass,
        },
      });

      return this.transporter;
    } catch (err: any) {
      console.error('[SMTP] Failed to initialize Ethereal SMTP transporter:', err.message);
      throw err;
    }
  }

  async sendEmail(params: SendEmailParams): Promise<SendEmailResult> {
    const transporter = await this.init();

    const mailOptions = {
      from: params.from,
      to: params.to,
      subject: params.subject,
      text: params.text || params.html || '',
      html: params.html || (params.text ? `<p>${params.text.replace(/\n/g, '<br>')}</p>` : ''),
    };

    const info = await transporter.sendMail(mailOptions);
    const previewUrl = nodemailer.getTestMessageUrl(info) || null;

    console.log(`[SMTP] Email sent to ${params.to}. MessageId: ${info.messageId}`);
    if (previewUrl) {
      console.log(`[SMTP] Ethereal Preview URL: ${previewUrl}`);
    }

    return {
      messageId: info.messageId,
      previewUrl: typeof previewUrl === 'string' ? previewUrl : null,
      response: info.response,
    };
  }

  getCredentials() {
    return this.etherealAccount;
  }
}

export const smtpService = new SmtpService();
