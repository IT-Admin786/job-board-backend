import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { EmailTemplateVariableEntity } from '@/common/email-template-variables/entity';
import { EmailTemplateEntity } from '@/common/email-templates/entity';
import { EMAIL_TEMPLATES } from '@/database/data/email-templates.data';

/**
 * Creates the email templates in email-templates.data.ts with their
 * variables.
 * Re-runnable: skips a name that already exists in any state (active,
 * deactivated or soft-deleted), so an admin-edited template is never
 * overwritten.
 */
export class EmailTemplateSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const repository = dataSource.getRepository(EmailTemplateEntity);

    for (const { variables, ...seed } of EMAIL_TEMPLATES) {
      const existing = await repository.exists({
        where: { name: seed.name },
        withDeleted: true,
      });

      if (existing) {
        continue;
      }

      await dataSource.transaction(async (manager) => {
        const emailTemplate = await manager.save(
          manager.create(EmailTemplateEntity, seed),
        );

        await manager.save(
          variables.map((variable) =>
            manager.create(EmailTemplateVariableEntity, {
              ...variable,
              emailTemplateId: emailTemplate.emailTemplateId,
            }),
          ),
        );
      });
    }
  }
}
