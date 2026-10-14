import { Injectable } from '@nestjs/common';

import { env } from '@/env';
import { BREVO_API_URL } from '@/shared/constants';
import { postJson } from '@/shared/modules/email/utils';
import {
  EmailMessage,
  MailDriverEnum,
  MailProvider,
  SendEmailResult,
} from '@/shared/types';

@Injectable()
export class BrevoMailProvider implements MailProvider {
  private readonly apiKey: string;

  constructor() {
    if (!env.BREVO_API_KEY) {
      throw new Error('BREVO_API_KEY is required when MAIL_DRIVER=brevo');
    }

    this.apiKey = env.BREVO_API_KEY;
  }

  async send(message: EmailMessage): Promise<SendEmailResult> {
    const response = await postJson(
      MailDriverEnum.BREVO,
      BREVO_API_URL,
      { 'api-key': this.apiKey, Accept: 'application/json' },
      {
        sender: message.from,
        to: message.to,
        // Brevo rejects empty cc/bcc arrays.
        cc: message.cc.length ? message.cc : undefined,
        bcc: message.bcc.length ? message.bcc : undefined,
        replyTo: message.replyTo,
        subject: message.subject,
        htmlContent: message.html,
        textContent: message.text,
        attachment: message.attachments.length
          ? message.attachments.map((attachment) => ({
              name: attachment.filename,
              content: attachment.content.toString('base64'),
            }))
          : undefined,
      },
    );

    const body = (await response.json().catch(() => null)) as {
      messageId?: string;
    } | null;

    return { messageId: body?.messageId };
  }
}
