import { Injectable } from '@nestjs/common';

import { env } from '@/env';
import { MailDeliveryError, postJson } from '@/shared/modules/email/utils';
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
      env.BREVO_API_URL,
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

    // postJson has already rejected non-2xx responses, so the message was
    // accepted. A parse failure here is reported separately from an API
    // rejection, and the raw body is never included in the error.
    const raw = await response.text();

    if (!raw.trim()) {
      return { messageId: undefined };
    }

    let body: unknown;

    try {
      body = JSON.parse(raw);
    } catch {
      throw new MailDeliveryError(
        MailDriverEnum.BREVO,
        `brevo returned an invalid JSON response with status ${response.status}`,
        response.status,
      );
    }

    const messageId =
      body && typeof body === 'object' && 'messageId' in body
        ? body.messageId
        : undefined;

    return {
      messageId: typeof messageId === 'string' ? messageId : undefined,
    };
  }
}
