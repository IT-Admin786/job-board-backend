import { Global, Module, Type } from '@nestjs/common';

import { EmailsModule } from '@/auth/emails/emails.module';
import { EmailTemplatesModule } from '@/common/email-templates/email-templates.module';
import { env } from '@/env';
import { MAIL_PROVIDER } from '@/shared/constants';
import { MailDriverEnum, MailProvider } from '@/shared/types';
import { EmailService } from './email.service';
import {
  BrevoMailProvider,
  NodemailerMailProvider,
  SendgridMailProvider,
} from './providers';

// Single source of truth for every registered driver. TypeScript enforces
// that every MailDriverEnum value has an entry here.
const mailProviders: Record<MailDriverEnum, Type<MailProvider>> = {
  [MailDriverEnum.NODEMAILER]: NodemailerMailProvider,
  [MailDriverEnum.SENDGRID]: SendgridMailProvider,
  [MailDriverEnum.BREVO]: BrevoMailProvider,
};

@Global()
@Module({
  imports: [EmailTemplatesModule, EmailsModule],
  providers: [
    {
      provide: MAIL_PROVIDER,
      useClass: mailProviders[env.MAIL_DRIVER],
    },
    EmailService,
  ],
  exports: [EmailService],
})
export class EmailModule {}
