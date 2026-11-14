import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobProfilesModule } from '@/job/job-profiles/job-profiles.module';
import { JobScreeningQuestionTemplateGroupItemEntity } from '@/job/job-screening-question-template-group-items/entity';
import { JobScreeningQuestionTemplatesModule } from '@/job/job-screening-question-templates/job-screening-question-templates.module';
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
      [
        JobScreeningQuestionTemplateGroupEntity,
        JobScreeningQuestionTemplateGroupItemEntity,
      ],
      'postgres',
    ),
    JobProfilesModule,
    JobScreeningQuestionTemplatesModule,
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
