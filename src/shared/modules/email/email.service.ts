import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

import { EmailsService } from '@/auth/emails/service';
import { EmailTemplatesService } from '@/common/email-templates/service';
import { env } from '@/env';
import { MAIL_PROVIDER } from '@/shared/constants';
import {
  MailCategoryEnum,
  type MailAddress,
  type MailAttachment,
  type MailMessage,
  type MailProvider,
  type SendMailOptions,
  type SendMailResult,
  type SendTemplateMailOptions,
} from '@/shared/types';
import { MailDeliveryError, renderTemplate } from './utils';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    @Inject(MAIL_PROVIDER)
    private readonly provider: MailProvider,
    private readonly emailTemplatesService: EmailTemplatesService,
    private readonly emailsService: EmailsService,
  ) {}

  async send(options: SendMailOptions): Promise<SendMailResult> {
    const message = this.buildMessage(
      options.category === MailCategoryEnum.OUTREACH
        ? await this.withoutDndRecipients(options)
        : options,
    );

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
  }: SendTemplateMailOptions): Promise<SendMailResult> {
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

  // Drops the recipients whose contact has Do Not Disturb on. Refuses the
  // mail when none of its "to" recipients are left.
  private async withoutDndRecipients(
    options: SendMailOptions,
  ): Promise<SendMailOptions> {
    const { to = [], cc = [], bcc = [] } = options;
    const dndEmails = new Set(
      await this.emailsService.findDndEmails(
        [...to, ...cc, ...bcc].map(({ email }) => email),
      ),
    );

    if (dndEmails.size === 0) return options;

    const allowed = ({ email }: MailAddress) =>
      !dndEmails.has(email.trim().toLowerCase());

    this.logger.log({
      event: 'email_dnd_recipients_dropped',
      recipients: dndEmails.size,
    });

    const allowedTo = to.filter(allowed);
    if (allowedTo.length === 0) {
      throw new ForbiddenException(
        'The recipient has Do Not Disturb turned on',
      );
    }

    return {
      ...options,
      to: allowedTo,
      cc: cc.filter(allowed),
      bcc: bcc.filter(allowed),
    };
  }

  private buildMessage(options: SendMailOptions): MailMessage {
    const from = options.from ?? this.defaultFrom();
    // Shared across to -> cc -> bcc so an address is only kept in the first
    // list it appears in - SendGrid rejects the whole message otherwise.
    const seen = new Set<string>();
    const to = this.uniqueAddresses(options.to ?? [], seen);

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
      cc: this.uniqueAddresses(options.cc ?? [], seen),
      bcc: this.uniqueAddresses(options.bcc ?? [], seen),
      replyTo: options.replyTo,
      subject: options.subject,
      html: options.html,
      text: options.text,
      attachments: (options.attachments ?? []).map((attachment) =>
        this.toAttachment(attachment),
      ),
    };
  }

  private defaultFrom(): MailAddress | undefined {
    if (!env.MAIL_FROM_ADDRESS) {
      return undefined;
    }

    return { email: env.MAIL_FROM_ADDRESS, name: env.MAIL_FROM_NAME };
  }

  private uniqueAddresses(
    addresses: MailAddress[],
    seen: Set<string>,
  ): MailAddress[] {
    return addresses.filter(({ email }) => {
      const key = email.trim().toLowerCase();

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });
  }

  private toAttachment(attachment: MailAttachment) {
    return {
      filename: attachment.filename,
      content: Buffer.isBuffer(attachment.content)
        ? attachment.content
        : Buffer.from(attachment.content, 'base64'),
      contentType: attachment.contentType,
    };
  }
}
