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
    description: 'To the employers of a school when a candidate applies',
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
];
