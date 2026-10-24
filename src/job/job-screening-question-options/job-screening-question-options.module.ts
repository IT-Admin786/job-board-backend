import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobScreeningQuestionOptionsAdminController,
  JobScreeningQuestionOptionsPublicController,
} from './controller';
import { JobScreeningQuestionOptionEntity } from './entity';
import { JobScreeningQuestionOptionsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobScreeningQuestionOptionEntity], 'postgres'),
  ],
  controllers: [
    JobScreeningQuestionOptionsAdminController,
    JobScreeningQuestionOptionsPublicController,
  ],
  providers: [JobScreeningQuestionOptionsService],
  exports: [JobScreeningQuestionOptionsService],
})
export class JobScreeningQuestionOptionsModule {}
