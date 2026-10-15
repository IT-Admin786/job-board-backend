import {
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

import { EmailTemplatesService } from '@/common/email-templates/service';
import { env } from '@/env';
import { MAIL_PROVIDER } from '@/shared/constants';
import type {
  EmailAddress,
  EmailAttachment,
  EmailMessage,
  EmailRecipients,
  MailProvider,
  SendEmailOptions,
  SendEmailResult,
  SendTemplateEmailOptions,
} from '@/shared/types';
import { MailDeliveryError, renderTemplate } from './utils';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    @Inject(MAIL_PROVIDER)
    private readonly provider: MailProvider,
    private readonly emailTemplatesService: EmailTemplatesService,
  ) {}

  async send(options: SendEmailOptions): Promise<SendEmailResult> {
    const message = this.buildMessage(options);

    try {
      const result = await this.provider.send(message);

      this.logger.log({
        event: 'email_sent',
        driver: env.MAIL_DRIVER,
        messageId: result.messageId,
        recipients: message.to.length + message.cc.length + message.bcc.length,
      });

      return result;
    } catch (error) {
      // Log only the sanitized provider message server-side; clients get a
      // generic error so provider details/credentials never leak.
      this.logger.error({
        event: 'email_failed',
        driver: env.MAIL_DRIVER,
        reason:
          error instanceof MailDeliveryError
            ? error.message
            : 'unexpected provider error',
        statusCode:
          error instanceof MailDeliveryError ? error.statusCode : undefined,
      });

      throw new ServiceUnavailableException('Failed to send email');
    }
  }

  async sendTemplate({
    template,
    variables,
    ...options
  }: SendTemplateEmailOptions): Promise<SendEmailResult> {
    const emailTemplate =
      await this.emailTemplatesService.findActiveByName(template);
    const optionalVariables = emailTemplate.variables
      .filter(({ isRequired }) => !isRequired)
      .map(({ name }) => name);

    return this.send({
      ...options,
      ...renderTemplate(
        {
          subject: emailTemplate.subject,
          html: emailTemplate.html ?? undefined,
          text: emailTemplate.text ?? undefined,
        },
        variables,
        optionalVariables,
      ),
    });
  }

  private buildMessage(options: SendEmailOptions): EmailMessage {
    const from = options.from ?? this.defaultFrom();
    // Shared across to -> cc -> bcc so an address is only kept in the first
    // list it appears in - SendGrid rejects the whole message otherwise.
    const seen = new Set<string>();
    const to = this.uniqueAddresses(this.toAddresses(options.to), seen);

    if (!from) {
      throw new Error(
        'Email sender is missing - pass "from" or set MAIL_FROM_ADDRESS',
      );
    }

    if (!to.length) {
      throw new Error('Email requires at least one "to" recipient');
    }

    if (!options.html && !options.text) {
      throw new Error('Email requires an html or text body');
    }

    return {
      from,
      to,
      cc: this.uniqueAddresses(this.toAddresses(options.cc), seen),
      bcc: this.uniqueAddresses(this.toAddresses(options.bcc), seen),
      replyTo: options.replyTo,
      subject: options.subject,
      html: options.html,
      text: options.text,
      attachments: (options.attachments ?? []).map((attachment) =>
        this.toAttachment(attachment),
      ),
    };
  }

  private defaultFrom(): EmailAddress | undefined {
    if (!env.MAIL_FROM_ADDRESS) {
      return undefined;
    }

    return { email: env.MAIL_FROM_ADDRESS, name: env.MAIL_FROM_NAME };
  }

  private toAddresses(recipients?: EmailRecipients): EmailAddress[] {
    if (!recipients) {
      return [];
    }

    return Array.isArray(recipients) || recipients instanceof Set
      ? Array.from(recipients)
      : [recipients];
  }

  private uniqueAddresses(
    addresses: EmailAddress[],
    seen: Set<string>,
  ): EmailAddress[] {
    return addresses.filter(({ email }) => {
      const key = email.trim().toLowerCase();

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });
  }

  private toAttachment(attachment: EmailAttachment) {
    return {
      filename: attachment.filename,
      content: Buffer.isBuffer(attachment.content)
        ? attachment.content
        : Buffer.from(attachment.content, 'base64'),
      contentType: attachment.contentType,
    };
  }
}
