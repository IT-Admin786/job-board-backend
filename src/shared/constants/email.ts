// DI token for the active MailProvider. EmailModule binds it to the class
// selected by MAIL_DRIVER, and EmailService injects it. Other modules should
// inject EmailService instead of this token, so they stay provider-agnostic.
export const MAIL_PROVIDER = Symbol('MAIL_PROVIDER');
