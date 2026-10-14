// DI token for the active MailProvider. EmailModule binds it to the class
// selected by MAIL_DRIVER, and EmailService injects it. Other modules should
// inject EmailService instead of this token, so they stay provider-agnostic.
export const MAIL_PROVIDER = Symbol('MAIL_PROVIDER');

// HTTP send endpoints for the API-based drivers. Kept here rather than in env
// because they are fixed by the providers, not per environment. Used only by
// SendgridMailProvider (MAIL_DRIVER=sendgrid) and BrevoMailProvider
// (MAIL_DRIVER=brevo). Nodemailer uses SMTP_* env vars instead.
export const SENDGRID_API_URL = 'https://api.sendgrid.com/v3/mail/send';
export const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
