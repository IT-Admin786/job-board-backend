import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationLanguageEntity } from '@/job/entity/application-languages.entity';
import { JobApplicationAddressEntity } from '@/job/entity/job-application-addresses.entity';
import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { JobEducationEntity } from '@/job/entity/job-educations.entity';
import { JobLanguageEntity } from '@/job/entity/job-languages.entity';
import { JobRecruitmentTimelineEntity } from '@/job/entity/job-recruitment-timelines.entity';
import { JobReferenceEntity } from '@/job/entity/job-references.entity';
import { JobTypeEntity } from '@/job/entity/job-types.entity';
import { TypeEntity } from '@/job/entity/types.entity';
import { BenefitsModule } from './benefits/benefits.module';
import { JobCertificationEntity } from './entity/job-certifications.entity';
import { JobCategoriesModule } from './job-categories/job-categories.module';
import { JobsModule } from './jobs/jobs.module';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        JobLanguageEntity,
        JobTypeEntity,
        TypeEntity,
        JobRecruitmentTimelineEntity,
        JobApplicationEntity,
        ApplicationLanguageEntity,
        JobAttachmentEntity,
        JobApplicationAddressEntity,
        JobEducationEntity,
        JobReferenceEntity,
        JobCertificationEntity,
      ],
      'postgres',
    ),
    BenefitsModule,
    JobsModule,
    JobCategoriesModule,
  ],
})
export class JobModule {}
