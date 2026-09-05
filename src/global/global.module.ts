import { Module } from '@nestjs/common';

import { JobsModule } from '@/job/jobs/jobs.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import { GlobalController } from './controller';
import { GlobalService } from './service';

@Module({
  imports: [JobsModule, SchoolsModule],
  controllers: [GlobalController],
  providers: [GlobalService],
})
export class GlobalModule {}
