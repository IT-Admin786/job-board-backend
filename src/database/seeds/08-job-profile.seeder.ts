import type { DataSource, Repository } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import {
  JOB_BENEFIT_TEMPLATES,
  JOB_PROFILES,
} from '@/database/data/job-profiles.data';
import { JobProfileTemplatesSeed } from '@/database/types/seed-data';
import { daysFromNow } from '@/database/utils/seed-helpers';
import {
  escapeHtml,
  toFieldChipHtml,
  toListHtml,
  toParagraphHtml,
} from '@/database/utils/seed-html';
import { JobBenefitTemplateEntity } from '@/job/job-benefit-templates/entity';
import { JobProfileTemplateEntity } from '@/job/job-profile-templates/entity';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobProfileTemplateTypeEnum } from '@/job/types';

const TEMPLATE_TYPE_LABELS: Record<JobProfileTemplateTypeEnum, string> = {
  [JobProfileTemplateTypeEnum.DESCRIPTION]: 'Description',
  [JobProfileTemplateTypeEnum.RESPONSIBILITIES]: 'Responsibilities',
  [JobProfileTemplateTypeEnum.REQUIREMENTS]: 'Requirements',
  [JobProfileTemplateTypeEnum.PREFERRED_QUALIFICATIONS]:
    'Preferred Qualifications',
};

/**
 * Creates job profiles, one template per template type for each profile (in
 * the admin editor's HTML, including field chips) and the job benefit
 * templates. Deactivated seeds get a deactivatedAt date.
 * Re-runnable: profiles and benefit templates are matched by name, profile
 * templates by profile + name + type.
 */
export class JobProfileSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const profileRepository = dataSource.getRepository(JobProfileEntity);
    const templateRepository = dataSource.getRepository(
      JobProfileTemplateEntity,
    );
    const benefitTemplateRepository = dataSource.getRepository(
      JobBenefitTemplateEntity,
    );

    for (const profileSeed of JOB_PROFILES) {
      const deactivatedAt = profileSeed.deactivated ? daysFromNow(-45) : null;
      const profile =
        (await profileRepository.findOne({
          where: { name: profileSeed.name },
        })) ??
        (await profileRepository.save(
          profileRepository.create({ name: profileSeed.name, deactivatedAt }),
        ));

      await this.createTemplates(
        templateRepository,
        profile,
        profileSeed.templates,
        deactivatedAt,
      );
    }

    for (const benefitSeed of JOB_BENEFIT_TEMPLATES) {
      const existing = await benefitTemplateRepository.findOne({
        where: { name: benefitSeed.name },
      });

      if (existing) {
        continue;
      }

      await benefitTemplateRepository.save(
        benefitTemplateRepository.create({
          name: benefitSeed.name,
          content: toListHtml(benefitSeed.items.map(escapeHtml)),
          deactivatedAt: benefitSeed.deactivated ? daysFromNow(-120) : null,
        }),
      );
    }
  }

  private async createTemplates(
    repository: Repository<JobProfileTemplateEntity>,
    profile: JobProfileEntity,
    templates: JobProfileTemplatesSeed,
    deactivatedAt: Date | null,
  ) {
    const contentByType: Record<JobProfileTemplateTypeEnum, string> = {
      [JobProfileTemplateTypeEnum.DESCRIPTION]: toParagraphHtml(
        toFieldChipHtml(templates.description),
      ),
      [JobProfileTemplateTypeEnum.RESPONSIBILITIES]: toListHtml(
        templates.responsibilities.map(toFieldChipHtml),
      ),
      [JobProfileTemplateTypeEnum.REQUIREMENTS]: toListHtml(
        templates.requirements.map(toFieldChipHtml),
      ),
      [JobProfileTemplateTypeEnum.PREFERRED_QUALIFICATIONS]: toListHtml(
        templates.preferredQualifications.map(toFieldChipHtml),
      ),
    };

    for (const type of Object.values(JobProfileTemplateTypeEnum)) {
      const name = `${profile.name} – ${TEMPLATE_TYPE_LABELS[type]}`;
      const existing = await repository.findOne({
        where: { jobProfileId: profile.jobProfileId, name, type },
      });

      if (existing) {
        continue;
      }

      await repository.save(
        repository.create({
          jobProfileId: profile.jobProfileId,
          name,
          type,
          content: contentByType[type],
          deactivatedAt,
        }),
      );
    }
  }
}
