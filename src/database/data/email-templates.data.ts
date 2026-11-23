import { EmailTemplateSeed } from '@/database/types/seed-data';
import { MailTemplateVariableTypeEnum, NotificationEnum } from '@/shared/types';

/**
 * Email templates the app sends by name (see EmailService.sendTemplate()).
 * Admins can edit their wording afterwards; the names and variables must
 * stay, because the code passes them.
 */
export const EMAIL_TEMPLATES: EmailTemplateSeed[] = [
  {
    name: NotificationEnum.JOB_APPLICATION_RECEIVED,
    description: "To the job's managers when a candidate applies",
    subject: 'New application for {{jobTitle}}',
    html: '<p>Hello,</p><p><strong>{{candidateName}}</strong> has applied for <strong>{{jobTitle}}</strong>.</p><p>Sign in to your dashboard to review the application.</p>',
    text: 'Hello,\n\n{{candidateName}} has applied for {{jobTitle}}.\n\nSign in to your dashboard to review the application.',
    variables: [
      {
        name: 'candidateName',
        type: MailTemplateVariableTypeEnum.TEXT,
        isRequired: true,
      },
      {
        name: 'jobTitle',
        type: MailTemplateVariableTypeEnum.TEXT,
        isRequired: true,
      },
    ],
  },
  {
    name: NotificationEnum.JOB_APPLICATION_CONFIRMATION,
    description: 'To the candidate when their job application is submitted',
    subject: 'Your application for {{jobTitle}} was submitted',
    html: '<p>Hi {{candidateName}},</p><p>Thank you for applying for <strong>{{jobTitle}}</strong>. The school will review your application and get back to you.</p>',
    text: 'Hi {{candidateName}},\n\nThank you for applying for {{jobTitle}}. The school will review your application and get back to you.',
    variables: [
      {
        name: 'candidateName',
        type: MailTemplateVariableTypeEnum.TEXT,
        isRequired: true,
      },
      {
        name: 'jobTitle',
        type: MailTemplateVariableTypeEnum.TEXT,
        isRequired: true,
      },
    ],
  },
  {
    name: NotificationEnum.JOB_APPLICATION_STATUS_CHANGED,
    description:
      'To the candidate when their application is shortlisted, hired or rejected',
    subject: 'Update on your application for {{jobTitle}}',
    html: '<p>Hi {{candidateName}},</p><p>The status of your application for <strong>{{jobTitle}}</strong> is now <strong>{{status}}</strong>.</p>',
    text: 'Hi {{candidateName}},\n\nThe status of your application for {{jobTitle}} is now {{status}}.',
    variables: [
      {
        name: 'candidateName',
        type: MailTemplateVariableTypeEnum.TEXT,
        isRequired: true,
      },
      {
        name: 'jobTitle',
        type: MailTemplateVariableTypeEnum.TEXT,
        isRequired: true,
      },
      {
        name: 'status',
        type: MailTemplateVariableTypeEnum.TEXT,
        isRequired: true,
      },
    ],
  },
  {
    name: NotificationEnum.CONTACT_EMAIL_VERIFICATION,
    description: 'To a contact, with the link that verifies their email',
    subject: 'Verify your email address',
    html: '<p>Hi {{name}},</p><p>Please confirm your email address by clicking the link below. The link expires in {{expiresInMinutes}} minutes.</p><p><a href="{{verifyUrl}}">Verify email</a></p><p>If you did not create an account, you can ignore this email.</p>',
    text: 'Hi {{name}},\n\nPlease confirm your email address by opening the link below. The link expires in {{expiresInMinutes}} minutes.\n\n{{verifyUrl}}\n\nIf you did not create an account, you can ignore this email.',
    variables: [
      {
        name: 'name',
        type: MailTemplateVariableTypeEnum.TEXT,
        isRequired: true,
      },
      {
        name: 'verifyUrl',
        type: MailTemplateVariableTypeEnum.URL,
        isRequired: true,
      },
      {
        name: 'expiresInMinutes',
        type: MailTemplateVariableTypeEnum.NUMBER,
        isRequired: true,
      },
    ],
  },
  {
    name: NotificationEnum.LOGIN_OTP,
    description:
      'To a contact or employer, with the one-time code that logs them in',
    subject: 'Your login code',
    html: '<p>Your login code is <strong>{{otp}}</strong>.</p><p>If you did not try to log in, you can ignore this email.</p>',
    text: 'Your login code is {{otp}}.\n\nIf you did not try to log in, you can ignore this email.',
    variables: [
      {
        name: 'otp',
        type: MailTemplateVariableTypeEnum.TEXT,
        isRequired: true,
      },
    ],
  },
  {
    name: NotificationEnum.CONTACT_PASSWORD_RESET,
    description: 'To a contact, with the link that resets their password',
    subject: 'Reset your password',
    html: '<p>Hi {{name}},</p><p>We received a request to reset your password. Click the link below to choose a new one. The link expires in {{expiresInMinutes}} minutes and can only be used once.</p><p><a href="{{resetUrl}}">Reset password</a></p><p>If you did not ask to reset your password, you can ignore this email.</p>',
    text: 'Hi {{name}},\n\nWe received a request to reset your password. Open the link below to choose a new one. The link expires in {{expiresInMinutes}} minutes and can only be used once.\n\n{{resetUrl}}\n\nIf you did not ask to reset your password, you can ignore this email.',
    variables: [
      {
        name: 'name',
        type: MailTemplateVariableTypeEnum.TEXT,
        isRequired: true,
      },
      {
        name: 'resetUrl',
        type: MailTemplateVariableTypeEnum.URL,
        isRequired: true,
      },
      {
        name: 'expiresInMinutes',
        type: MailTemplateVariableTypeEnum.NUMBER,
        isRequired: true,
      },
    ],
  },
];
