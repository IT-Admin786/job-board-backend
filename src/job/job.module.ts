import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobEntity } from '@/job/entity/jobs.entity';
import { JobBenefitEntity } from '@/job/entity/job_benefits.entity';
import { JobTypeEntity } from '@/job/entity/job_types.entity';
import { TypeEntity } from '@/job/entity/types.entity';
import { BenefitEntity } from '@/job/entity/benefits.entity';
import { JobLanguageEntity } from '@/job/entity/job_languages.entity';
import { JobRecruitmentTimelineEntity } from '@/job/entity/job_recruitment_timelines.entity';
import { JobAddressEntity } from '@/job/entity/job_addresses.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      JobEntity,
      JobLanguageEntity,
      JobBenefitEntity,
      JobTypeEntity,
      TypeEntity,
      BenefitEntity,
      JobRecruitmentTimelineEntity,
      JobAddressEntity,
    ]),
  ],
})
export class JobModule {}
