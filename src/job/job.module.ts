import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationLanguageEntity } from '@/job/entity/application-languages.entity';
import { JobAddressEntity } from '@/job/entity/job-addresses.entity';
import { JobApplicationAddressEntity } from '@/job/entity/job-application-addresses.entity';
import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { JobEducationEntity } from '@/job/entity/job-educations.entity';
import { JobLanguageEntity } from '@/job/entity/job-languages.entity';
import { JobRecruitmentTimelineEntity } from '@/job/entity/job-recruitment-timelines.entity';
import { JobReferenceEntity } from '@/job/entity/job-references.entity';
import { JobTypeEntity } from '@/job/entity/job-types.entity';
import { JobEntity } from '@/job/entity/jobs.entity';
import { TypeEntity } from '@/job/entity/types.entity';
import { BenefitsModule } from './benefits/benefits.module';
import { JobCertificationEntity } from './entity/job-certifications.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        JobEntity,
        JobLanguageEntity,
        JobTypeEntity,
        TypeEntity,
        JobRecruitmentTimelineEntity,
        JobAddressEntity,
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
  ],
})
export class JobModule {}
