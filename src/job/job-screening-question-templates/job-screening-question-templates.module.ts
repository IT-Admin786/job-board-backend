import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobProfilesModule } from '@/job/job-profiles/job-profiles.module';
import { JobScreeningQuestionTypesModule } from '@/job/job-screening-question-types/job-screening-question-types.module';
import {
  JobScreeningQuestionTemplatesAdminController,
  JobScreeningQuestionTemplatesPublicController,
} from './controller';
import { JobScreeningQuestionTemplateEntity } from './entity';
import { JobScreeningQuestionTemplateRepository } from './repository';
import { JobScreeningQuestionTemplatesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobScreeningQuestionTemplateEntity], 'postgres'),
    JobProfilesModule,
    JobScreeningQuestionTypesModule,
  ],
  controllers: [
    JobScreeningQuestionTemplatesAdminController,
    JobScreeningQuestionTemplatesPublicController,
  ],
  providers: [
    JobScreeningQuestionTemplatesService,
    JobScreeningQuestionTemplateRepository,
  ],
  exports: [JobScreeningQuestionTemplatesService],
})
export class JobScreeningQuestionTemplatesModule {}
