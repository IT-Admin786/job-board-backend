import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobScreeningQuestionCustomOptionsAdminController,
  JobScreeningQuestionCustomOptionsPublicController,
} from './controller';
import { JobScreeningQuestionCustomOptionEntity } from './entity';
import { JobScreeningQuestionCustomOptionsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [JobScreeningQuestionCustomOptionEntity],
      'postgres',
    ),
  ],
  controllers: [
    JobScreeningQuestionCustomOptionsAdminController,
    JobScreeningQuestionCustomOptionsPublicController,
  ],
  providers: [JobScreeningQuestionCustomOptionsService],
  exports: [JobScreeningQuestionCustomOptionsService],
})
export class JobScreeningQuestionCustomOptionsModule {}
