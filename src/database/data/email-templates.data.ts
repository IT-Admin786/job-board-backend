import { EmailTemplateSeed } from '@/database/types/seed-data';
import {
    emailButton,
    emailCode,
    emailDetails,
    emailFallbackLink,
    emailLayout,
    emailParagraph,
} from '@/database/utils/email-template-html';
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
        html: emailLayout({
            preheader: '{{candidateName}} has applied for {{jobTitle}}',
            heading: 'New application received',
            content: [
                emailParagraph('Hello,'),
                emailParagraph(
                    '<strong>{{candidateName}}</strong> has applied for one of your jobs.',
                ),
                emailDetails([
                    { label: 'Candidate', value: '{{candidateName}}' },
                    { label: 'Job', value: '{{jobTitle}}' },
                ]),
                emailParagraph('Sign in to your dashboard to review the application.'),
            ].join(''),
        }),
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
        html: emailLayout({
            preheader: 'We received your application for {{jobTitle}}',
            heading: 'Application submitted',
            content: [
                emailParagraph('Hi {{candidateName}},'),
                emailParagraph(
                    'Thank you for applying. Your application has been submitted successfully.',
                ),
                emailDetails([{ label: 'Job', value: '{{jobTitle}}' }]),
                emailParagraph(
                    'The school will review your application and get back to you.',
                ),
            ].join(''),
        }),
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
        html: emailLayout({
            preheader: 'Your application for {{jobTitle}} is now {{status}}',
            heading: 'Application update',
            content: [
                emailParagraph('Hi {{candidateName}},'),
                emailParagraph('There is an update on your application.'),
                emailDetails([
                    { label: 'Job', value: '{{jobTitle}}' },
                    { label: 'Status', value: '{{status}}' },
                ]),
            ].join(''),
        }),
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
        html: emailLayout({
            preheader: 'Confirm your email address to finish setting up your account',
            heading: 'Verify your email address',
            content: [
                emailParagraph('Hi {{name}},'),
                emailParagraph(
                    'Please confirm your email address by clicking the button below. The link expires in 24 hours.',
                ),
                emailButton('Verify email', '{{verifyUrl}}'),
                emailFallbackLink('{{verifyUrl}}'),
            ].join(''),
            footnote: 'If you did not create an account, you can ignore this email.',
        }),
        text: 'Hi {{name}},\n\nPlease confirm your email address by opening the link below. The link expires in 24 hours.\n\n{{verifyUrl}}\n\nIf you did not create an account, you can ignore this email.',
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
        // The code in the subject lets mail apps detect it and offer their own
        // copy button / autofill (an email itself can't run a copy button).
        subject: 'Your login code is {{otp}}',
        html: emailLayout({
            preheader: 'Your login code is {{otp}}',
            heading: 'Your login code',
            content: [
                emailParagraph('Use this code to finish logging in:'),
                emailCode('{{otp}}'),
                emailParagraph('Do not share this code with anyone.'),
            ].join(''),
            footnote: 'If you did not try to log in, you can ignore this email.',
        }),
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
