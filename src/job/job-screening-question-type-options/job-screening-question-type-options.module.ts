import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobScreeningQuestionTypeOptionsAdminController,
  JobScreeningQuestionTypeOptionsPublicController,
} from './controller';
import { JobScreeningQuestionTypeOptionEntity } from './entity';
import { JobScreeningQuestionTypeOptionsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [JobScreeningQuestionTypeOptionEntity],
      'postgres',
    ),
  ],
  controllers: [
    JobScreeningQuestionTypeOptionsAdminController,
    JobScreeningQuestionTypeOptionsPublicController,
  ],
  providers: [JobScreeningQuestionTypeOptionsService],
  exports: [JobScreeningQuestionTypeOptionsService],
})
export class JobScreeningQuestionTypeOptionsModule {}
