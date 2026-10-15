import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import type Mail from 'nodemailer/lib/mailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';

import { env } from '@/env';
import { MailDeliveryError } from '@/shared/modules/email/utils';
import {
  EmailAddress,
  EmailMessage,
  MailDriverEnum,
  MailProvider,
  SendEmailResult,
} from '@/shared/types';

@Injectable()
export class NodemailerMailProvider implements MailProvider {
  private readonly logger = new Logger(NodemailerMailProvider.name);
  private readonly transporter?: Transporter<SMTPTransport.SentMessageInfo>;

  constructor() {
    // Nodemailer is the default driver, so a missing SMTP_HOST must not stop
    // the app from booting in environments that never send mail. It only
    // fails when something actually tries to send.
    if (!env.SMTP_HOST) {
      this.logger.warn(
        'SMTP_HOST is not set - emails cannot be sent until it is configured (MAIL_DRIVER=nodemailer)',
      );
      return;
    }

    // Unauthenticated SMTP (e.g. Mailpit locally) is supported, so both
    // credentials may be absent - but never only one of them.
    if (env.SMTP_USER && !env.SMTP_PASSWORD) {
      throw new Error(
        'SMTP_PASSWORD is required when SMTP_USER is set (MAIL_DRIVER=nodemailer)',
      );
    }

    if (env.SMTP_PASSWORD && !env.SMTP_USER) {
      throw new Error(
        'SMTP_USER is required when SMTP_PASSWORD is set (MAIL_DRIVER=nodemailer)',
      );
    }

    this.transporter = createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER
        ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
        : undefined,
    });
  }

  async send(message: EmailMessage): Promise<SendEmailResult> {
    if (!this.transporter) {
      throw new MailDeliveryError(
        MailDriverEnum.NODEMAILER,
        'SMTP_HOST is required when MAIL_DRIVER=nodemailer',
      );
    }

    try {
      const info = await this.transporter.sendMail({
        from: this.toAddress(message.from),
        to: message.to.map((address) => this.toAddress(address)),
        cc: message.cc.map((address) => this.toAddress(address)),
        bcc: message.bcc.map((address) => this.toAddress(address)),
        replyTo: message.replyTo && this.toAddress(message.replyTo),
        subject: message.subject,
        html: message.html,
        text: message.text,
        attachments: message.attachments,
      });

      return { messageId: info.messageId };
    } catch (error) {
      // SMTP errors can include server responses; keep only the error code.
      const code =
        error instanceof Error &&
        'code' in error &&
        typeof error.code === 'string'
          ? error.code
          : 'unknown';

      throw new MailDeliveryError(
        MailDriverEnum.NODEMAILER,
        `SMTP delivery failed (${code})`,
      );
    }
  }

  private toAddress({ email, name }: EmailAddress): Mail.Address | string {
    return name ? { name, address: email } : email;
  }
}
