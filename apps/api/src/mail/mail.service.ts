import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type { Env } from '../config/env';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Sends transactional email.
 * - log: writes only the recipient and subject to the log (tests, CI). Never the body,
 *   because it can contain a reset link.
 * - smtp: local Mailpit (http://localhost:8025).
 * - resend: Resend HTTP API (staging/production).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private smtp?: Transporter;
  /** Last message per recipient, kept only with the log transport so e2e tests can read it. */
  readonly outbox = new Map<string, MailMessage>();

  constructor(private readonly config: ConfigService<Env, true>) {}

  async send(message: MailMessage): Promise<void> {
    const transport = this.config.get('MAIL_TRANSPORT', { infer: true });
    const from = this.config.get('EMAIL_FROM', { infer: true });

    if (transport === 'log') {
      this.outbox.set(message.to, message);
      this.logger.log(`Email (log transport) subject="${message.subject}"`);
      return;
    }

    if (transport === 'smtp') {
      this.smtp ??= createTransport(this.config.get('SMTP_URL', { infer: true }) as string);
      await this.smtp.sendMail({ from, ...message });
      return;
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.get('RESEND_API_KEY', { infer: true })}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, ...message }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      throw new Error(`Resend responded ${res.status}`);
    }
  }
}
