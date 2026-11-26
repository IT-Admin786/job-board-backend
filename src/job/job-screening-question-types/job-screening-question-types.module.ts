import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobScreeningQuestionTypesAdminController,
  JobScreeningQuestionTypesPublicController,
} from './controller';
import { ScreeningQuestionsEntity } from './entity';
import { JobScreeningQuestionTypeRepository } from './repository';
import { JobScreeningQuestionTypesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([ScreeningQuestionsEntity], 'postgres')],
  controllers: [
    JobScreeningQuestionTypesAdminController,
    JobScreeningQuestionTypesPublicController,
  ],
  providers: [
    JobScreeningQuestionTypesService,
    JobScreeningQuestionTypeRepository,
  ],
  exports: [JobScreeningQuestionTypesService],
})
export class JobScreeningQuestionTypesModule {}
