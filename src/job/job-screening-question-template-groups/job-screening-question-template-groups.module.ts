import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobProfilesModule } from '@/job/job-profiles/job-profiles.module';
import {
  JobScreeningQuestionTemplateGroupsAdminController,
  JobScreeningQuestionTemplateGroupsPublicController,
} from './controller';
import { JobScreeningQuestionTemplateGroupEntity } from './entity';
import { JobScreeningQuestionTemplateGroupRepository } from './repository';
import { JobScreeningQuestionTemplateGroupsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [JobScreeningQuestionTemplateGroupEntity],
      'postgres',
    ),
    JobProfilesModule,
  ],
  controllers: [
    JobScreeningQuestionTemplateGroupsAdminController,
    JobScreeningQuestionTemplateGroupsPublicController,
  ],
  providers: [
    JobScreeningQuestionTemplateGroupsService,
    JobScreeningQuestionTemplateGroupRepository,
  ],
  exports: [JobScreeningQuestionTemplateGroupsService],
})
export class JobScreeningQuestionTemplateGroupsModule {}
