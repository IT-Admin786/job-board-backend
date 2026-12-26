import { MigrationInterface, QueryRunner } from 'typeorm';

// The templates of the emails sent when a contact changes their email, as in
// email-templates.data.ts when this was written. Seeding is disabled in
// production, and an email without its template is never sent.
const TEMPLATES = [
  {
    name: 'contact_info_otp',
    description:
      'To the email a contact or employer is adding to their profile, with the one-time code that verifies it',
    subject: 'Your verification code is {{otp}}',
    html: '<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f4f5f7;">Your verification code is {{otp}}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f5f7;font-family:-apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;"><tr><td style="padding:0 8px 16px;font-size:20px;font-weight:700;color:#1d4ed8;">Job Board</td></tr><tr><td style="background-color:#ffffff;border:1px solid #e5e7eb;border-radius:12px;border-top:4px solid #1d4ed8;padding:32px;"><h1 style="margin:0 0 16px;font-size:22px;line-height:30px;font-weight:700;color:#1f2937;">Verify your email</h1><p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#1f2937;">Use this code to save this email on your profile:</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;"><tr><td align="center" style="background-color:#eff6ff;border:1px dashed #1d4ed8;border-radius:8px;padding:20px;font-family:\'Courier New\', Courier, monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#1d4ed8;-webkit-user-select:all;-moz-user-select:all;user-select:all;">{{otp}}</td></tr></table><p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#1f2937;">Do not share this code with anyone.</p></td></tr><tr><td style="padding:24px 8px 0;font-size:12px;line-height:18px;color:#6b7280;text-align:center;"><p style="margin:0 0 8px;">If you did not ask for this code, you can ignore this email.</p><p style="margin:0;">This is an automated message from Job Board, please do not reply.</p></td></tr></table></td></tr></table>',
    text: 'Your verification code is {{otp}}.\n\nIf you did not ask for this code, you can ignore this email.',
    variables: [
      {
        name: 'otp',
        type: 'text',
        isRequired: true,
      },
    ],
  },
  {
    name: 'contact_email_changed',
    description:
      'To the previous primary email of a contact or employer, when it was changed',
    subject: 'Your account email was changed',
    html: '<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f4f5f7;">The email on your account was changed</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f5f7;font-family:-apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;"><tr><td style="padding:0 8px 16px;font-size:20px;font-weight:700;color:#1d4ed8;">Job Board</td></tr><tr><td style="background-color:#ffffff;border:1px solid #e5e7eb;border-radius:12px;border-top:4px solid #1d4ed8;padding:32px;"><h1 style="margin:0 0 16px;font-size:22px;line-height:30px;font-weight:700;color:#1f2937;">Your email was changed</h1><p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#1f2937;">The primary email on your account was changed from this address to a new one.</p><p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#1f2937;">If you did not make this change, contact our support team right away.</p></td></tr><tr><td style="padding:24px 8px 0;font-size:12px;line-height:18px;color:#6b7280;text-align:center;"><p style="margin:0 0 8px;">If you made this change, you can ignore this email.</p><p style="margin:0;">This is an automated message from Job Board, please do not reply.</p></td></tr></table></td></tr></table>',
    text: 'The primary email on your account was changed from this address to a new one.\n\nIf you did not make this change, contact our support team right away.\n\nIf you made this change, you can ignore this email.',
    variables: [],
  },
];

export class SeedContactEmailTemplates1798200400000 implements MigrationInterface {
  name = 'SeedContactEmailTemplates1798200400000';

  // Skips a name that already exists in any state (active, deactivated or
  // soft-deleted), so an admin-edited template is never overwritten.
  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const template of TEMPLATES) {
      const rows = (await queryRunner.query(
        `INSERT INTO "common"."email_templates" ("name", "description", "subject", "html", "text")
         SELECT $1::varchar, $2, $3, $4, $5
         WHERE NOT EXISTS (SELECT 1 FROM "common"."email_templates" WHERE "name" = $1::varchar)
         RETURNING "email_template_id"`,
        [
          template.name,
          template.description,
          template.subject,
          template.html,
          template.text,
        ],
      )) as { email_template_id: string }[];

      for (const { email_template_id: emailTemplateId } of rows) {
        for (const variable of template.variables) {
          await queryRunner.query(
            `INSERT INTO "common"."email_template_variables" ("email_template_id", "name", "type", "is_required") VALUES ($1, $2, $3, $4)`,
            [
              emailTemplateId,
              variable.name,
              variable.type,
              variable.isRequired,
            ],
          );
        }
      }
    }
  }

  // Only removes a template that still looks exactly like the seeded one, so
  // an admin-modified one survives a rollback. Its variables go with it.
  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const { name, subject, html, text } of TEMPLATES) {
      await queryRunner.query(
        `DELETE FROM "common"."email_templates" WHERE "name" = $1 AND "subject" = $2 AND "html" = $3 AND "text" = $4`,
        [name, subject, html, text],
      );
    }
  }
}
