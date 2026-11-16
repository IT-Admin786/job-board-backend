import type { DataSource, Repository } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { JOB_PROFILES } from '@/database/data/job-profiles.data';
import { JobProfileSeed } from '@/database/types/seed-data';
import { daysFromNow } from '@/database/utils/seed-helpers';
import {
  toFieldChipHtml,
  toListHtml,
  toParagraphHtml,
  toSectionsHtml,
} from '@/database/utils/seed-html';
import { JobProfileTemplateEntity } from '@/job/job-profile-templates/entity';
import { JobProfileEntity } from '@/job/job-profiles/entity';

// Only fields the job details step requires, so inserting a template never
// leaves an unresolved "[Field]" placeholder behind.
const POSITION_DETAILS = [
  'Position: {{title}}',
  'School: {{school}}',
  'Location: {{address}}',
];

const HOW_TO_APPLY =
  'Applications close on {{expiresAt}}. We review applications as they arrive, so we encourage you to apply early.';

type TemplateSeed = Pick<
  JobProfileTemplateEntity,
  'name' | 'description' | 'content'
>;

function buildTemplates({ name, templates }: JobProfileSeed): TemplateSeed[] {
  const overview = toParagraphHtml(toFieldChipHtml(templates.description));
  const positionDetails = toListHtml(POSITION_DETAILS.map(toFieldChipHtml));
  const requirements = toListHtml(templates.requirements.map(toFieldChipHtml));

  return [
    {
      name: `${name} – Full Posting`,
      description: `Complete ${name} posting: overview, position details, responsibilities, requirements, preferred qualifications and how to apply.`,
      content: toSectionsHtml([
        ['', overview],
        ['Position Details', positionDetails],
        [
          'Responsibilities',
          toListHtml(templates.responsibilities.map(toFieldChipHtml)),
        ],
        ['Requirements', requirements],
        [
          'Preferred Qualifications',
          toListHtml(templates.preferredQualifications.map(toFieldChipHtml)),
        ],
        ['How to Apply', toParagraphHtml(toFieldChipHtml(HOW_TO_APPLY))],
      ]),
    },
    {
      name: `${name} – Quick Posting`,
      description: `Short ${name} posting with an overview, position details and the must-have requirements.`,
      content: toSectionsHtml([
        ['', overview],
        ['Position Details', positionDetails],
        ['Requirements', requirements],
      ]),
    },
  ];
}

/**
 * Creates a full and a quick job profile template for every seeded job
 * profile, in the admin editor's HTML with field chips that resolve against
 * the job being posted. Templates of deactivated profiles are deactivated.
 * Re-runnable: templates are matched by profile + name.
 */
export class JobProfileTemplateSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const profileRepository = dataSource.getRepository(JobProfileEntity);
    const templateRepository = dataSource.getRepository(
      JobProfileTemplateEntity,
    );

    for (const profileSeed of JOB_PROFILES) {
      const profile = await profileRepository.findOne({
        where: { name: profileSeed.name },
      });

      if (!profile) {
        continue;
      }

      const deactivatedAt = profileSeed.deactivated ? daysFromNow(-45) : null;

      for (const template of buildTemplates(profileSeed)) {
        await this.createTemplate(
          templateRepository,
          profile,
          template,
          deactivatedAt,
        );
      }
    }
  }

  private async createTemplate(
    repository: Repository<JobProfileTemplateEntity>,
    profile: JobProfileEntity,
    template: TemplateSeed,
    deactivatedAt: Date | null,
  ) {
    const existing = await repository.findOne({
      where: { jobProfileId: profile.jobProfileId, name: template.name },
    });

    if (existing) {
      return;
    }

    await repository.save(
      repository.create({
        ...template,
        jobProfileId: profile.jobProfileId,
        deactivatedAt,
      }),
    );
  }
}
