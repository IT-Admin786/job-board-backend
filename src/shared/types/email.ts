export enum MailDriverEnum {
  NODEMAILER = 'nodemailer',
  SENDGRID = 'sendgrid',
  BREVO = 'brevo',
}

export type EmailAddress = {
  email: string;
  name?: string;
};

export type EmailAttachment = {
  filename: string;
  // Raw bytes or a pre-encoded base64 string.
  content: Buffer | string;
  contentType?: string;
};

// Unique name of every email template. Add a value here, then its template in
// EMAIL_TEMPLATES (src/shared/constants/email.ts) - TypeScript requires exactly
// one template per name.
export enum EmailTemplateNameEnum {}

// Placeholders use {{variableName}} syntax in subject, html and text.
export type EmailTemplate = {
  subject: string;
  html?: string;
  text?: string;
};

export type EmailTemplateVariables = Record<
  string,
  string | number | boolean | null | undefined
>;

// A single recipient, an array or a Set. Sets only dedupe identical object
// references, so EmailService still dedupes by normalized address.
export type EmailRecipients = EmailAddress | EmailAddress[] | Set<EmailAddress>;

type BaseSendEmailOptions = {
  to: EmailRecipients;
  cc?: EmailRecipients;
  bcc?: EmailRecipients;
  replyTo?: EmailAddress;
  // Falls back to MAIL_FROM_ADDRESS / MAIL_FROM_NAME.
  from?: EmailAddress;
  attachments?: EmailAttachment[];
};

export type SendEmailOptions = BaseSendEmailOptions & {
  subject: string;
  html?: string;
  text?: string;
};

export type SendTemplateEmailOptions = BaseSendEmailOptions & {
  template: EmailTemplateNameEnum;
  variables?: EmailTemplateVariables;
};

// Fully normalized message every provider receives - lists are always arrays
// and attachment content is always a Buffer.
export type EmailMessage = {
  from: EmailAddress;
  to: EmailAddress[];
  cc: EmailAddress[];
  bcc: EmailAddress[];
  replyTo?: EmailAddress;
  subject: string;
  html?: string;
  text?: string;
  attachments: {
    filename: string;
    content: Buffer;
    contentType?: string;
  }[];
};

export type SendEmailResult = {
  messageId?: string;
};

export interface MailProvider {
  send(message: EmailMessage): Promise<SendEmailResult>;
}
