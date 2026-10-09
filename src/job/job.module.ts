import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationLanguageEntity } from '@/job/entity/application-languages.entity';
import { JobLanguageEntity } from '@/job/entity/job-languages.entity';
import { JobRecruitmentTimelineEntity } from '@/job/entity/job-recruitment-timelines.entity';
import { JobReferenceEntity } from '@/job/entity/job-references.entity';
import { TypeEntity } from '@/job/entity/types.entity';
import { BenefitsModule } from './benefits/benefits.module';
import { JobCertificationEntity } from './entity/job-certifications.entity';
import { JobApplicationAddressesModule } from './job-application-addresses/job-application-addresses.module';
import { JobApplicationsModule } from './job-application/job-applications.module';
import { JobBenefitTemplatesModule } from './job-benefit-templates/job-benefit-templates.module';
import { JobCategoriesModule } from './job-categories/job-categories.module';
import { JobEducationsModule } from './job-educations/job-educations.module';
import { JobEmploymentHistoriesModule } from './job-employment-histories/job-employment-histories.module';
import { JobProfileTemplatesModule } from './job-profile-templates/job-profile-templates.module';
import { JobProfilesModule } from './job-profiles/job-profiles.module';
import { JobsModule } from './jobs/jobs.module';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        JobLanguageEntity,
        TypeEntity,
        JobRecruitmentTimelineEntity,
        ApplicationLanguageEntity,
        JobReferenceEntity,
        JobCertificationEntity,
      ],
      'postgres',
    ),
    BenefitsModule,
    JobsModule,
    JobCategoriesModule,
    JobApplicationsModule,
    JobProfilesModule,
    JobProfileTemplatesModule,
    JobBenefitTemplatesModule,
    JobEducationsModule,
    JobEmploymentHistoriesModule,
    JobApplicationAddressesModule,
  ],
})
export class JobModule {}
