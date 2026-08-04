import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobEntity } from '@/job/entity/jobs.entity';
import { JobBenefitEntity } from '@/job/entity/job-benefits.entity';
import { JobTypeEntity } from '@/job/entity/job-types.entity';
import { TypeEntity } from '@/job/entity/types.entity';
import { BenefitEntity } from '@/job/entity/benefits.entity';
import { JobLanguageEntity } from '@/job/entity/job-languages.entity';
import { JobRecruitmentTimelineEntity } from '@/job/entity/job-recruitment-timelines.entity';
import { JobAddressEntity } from '@/job/entity/job-addresses.entity';
import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { ApplicationLanguageEntity } from '@/job/entity/application-languages.entity';
import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { JobApplicationAddressEntity } from '@/job/entity/job-application-addresses.entity';
import { JobEducationEntity } from '@/job/entity/job-educations.entity';
import { JobReferenceEntity } from '@/job/entity/job-references.entity';
import { JobCertificationEntity } from './entity/job-certifications.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        JobEntity,
        JobLanguageEntity,
        JobBenefitEntity,
        JobTypeEntity,
        TypeEntity,
        BenefitEntity,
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
  ],
})
export class JobModule {}
