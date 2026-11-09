import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobProfilesModule } from '@/job/job-profiles/job-profiles.module';
import {
  JobProfileTemplatesController,
  JobProfileTemplatesPublicController,
} from './controller';
import { JobProfileTemplateEntity } from './entity';
import { JobProfileTemplateRepository } from './repository';
import { JobProfileTemplatesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobProfileTemplateEntity], 'postgres'),
    JobProfilesModule,
  ],
  controllers: [
    JobProfileTemplatesController,
    JobProfileTemplatesPublicController,
  ],
  providers: [JobProfileTemplatesService, JobProfileTemplateRepository],
  exports: [JobProfileTemplatesService],
})
export class JobProfileTemplatesModule {}
