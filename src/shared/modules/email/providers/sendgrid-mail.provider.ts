import { Injectable } from '@nestjs/common';

import { env } from '@/env';
import { SENDGRID_API_URL } from '@/shared/constants';
import { postJson } from '@/shared/modules/email/utils';
import {
  EmailMessage,
  MailDriverEnum,
  MailProvider,
  SendEmailResult,
} from '@/shared/types';

@Injectable()
export class SendgridMailProvider implements MailProvider {
  private readonly apiKey: string;

  constructor() {
    if (!env.SENDGRID_API_KEY) {
      throw new Error('SENDGRID_API_KEY is required when MAIL_DRIVER=sendgrid');
    }

    this.apiKey = env.SENDGRID_API_KEY;
  }

  async send(message: EmailMessage): Promise<SendEmailResult> {
    const content = [];

    // SendGrid requires text/plain to come before text/html.
    if (message.text) {
      content.push({ type: 'text/plain', value: message.text });
    }

    if (message.html) {
      content.push({ type: 'text/html', value: message.html });
    }

    const response = await postJson(
      MailDriverEnum.SENDGRID,
      SENDGRID_API_URL,
      { Authorization: `Bearer ${this.apiKey}` },
      {
        personalizations: [
          {
            to: message.to,
            // SendGrid rejects empty cc/bcc arrays.
            cc: message.cc.length ? message.cc : undefined,
            bcc: message.bcc.length ? message.bcc : undefined,
          },
        ],
        from: message.from,
        reply_to: message.replyTo,
        subject: message.subject,
        content,
        attachments: message.attachments.length
          ? message.attachments.map((attachment) => ({
              filename: attachment.filename,
              content: attachment.content.toString('base64'),
              type: attachment.contentType,
              disposition: 'attachment',
            }))
          : undefined,
      },
    );

    return { messageId: response.headers.get('x-message-id') ?? undefined };
  }
}
