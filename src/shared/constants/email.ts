import { EmailTemplate, EmailTemplateNameEnum } from '@/shared/types';

// DI token for the active MailProvider. EmailModule binds it to the class
// selected by MAIL_DRIVER, and EmailService injects it. Other modules should
// inject EmailService instead of this token, so they stay provider-agnostic.
export const MAIL_PROVIDER = Symbol('MAIL_PROVIDER');

// Registry of email templates keyed by their unique name. A Record keyed by the
// enum allows only one template per name and fails to compile if a name has no
// template. EmailService.sendTemplate looks templates up here.
export const EMAIL_TEMPLATES: Record<EmailTemplateNameEnum, EmailTemplate> = {};
