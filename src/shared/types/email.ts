export enum MailDriverEnum {
  NODEMAILER = 'nodemailer',
  SENDGRID = 'sendgrid',
  BREVO = 'brevo',
}

export type MailAttachment = {
  filename: string;
  // Raw bytes or a pre-encoded base64 string.
  content: Buffer | string;
  contentType?: string;
};

// Placeholders use {{variableName}} syntax in subject, html and text.
export type MailTemplate = {
  subject: string;
  html?: string;
  text?: string;
};

export type MailTemplateVariables = Record<
  string,
  string | number | boolean | null | undefined
>;

export type MailAddress = {
  email: string;
  name?: string;
};

// A single recipient, an array or a Set.
export type MailAddresses = MailAddress | MailAddress[] | Set<MailAddress>;

type BaseSendMailOptions = {
  to: MailAddresses;
  cc?: MailAddresses;
  bcc?: MailAddresses;
  replyTo?: MailAddress;
  // Falls back to MAIL_FROM_ADDRESS / MAIL_FROM_NAME.
  from?: MailAddress;
  attachments?: MailAttachment[];
};

export type SendMailOptions = BaseSendMailOptions & {
  subject: string;
  html?: string;
  text?: string;
};

export type SendTemplateMailOptions = BaseSendMailOptions & {
  // Unique name of an active row in common.email_templates.
  template: string;
  variables?: MailTemplateVariables;
};

// Fully normalized message every provider receives - lists are always arrays
// and attachment content is always a Buffer.
export type MailMessage = {
  from: MailAddress;
  to: MailAddress[];
  cc: MailAddress[];
  bcc: MailAddress[];
  replyTo?: MailAddress;
  subject: string;
  html?: string;
  text?: string;
  attachments: {
    filename: string;
    content: Buffer;
    contentType?: string;
  }[];
};

export type SendMailResult = {
  messageId?: string;
};

export interface MailProvider {
  send(message: MailMessage): Promise<SendMailResult>;
}

export enum MailTemplateVariableTypeEnum {
  TEXT = 'text',
  URL = 'url',
  NUMBER = 'number',
  DATE = 'date',
}
