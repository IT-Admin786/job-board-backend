import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobScreeningQuestionTypesAdminController,
  JobScreeningQuestionTypesPublicController,
} from './controller';
import { JobScreeningQuestionTypeEntity } from './entity';
import { JobScreeningQuestionTypeRepository } from './repository';
import { JobScreeningQuestionTypesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobScreeningQuestionTypeEntity], 'postgres'),
  ],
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
