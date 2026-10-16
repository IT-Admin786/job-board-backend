import { Module } from '@nestjs/common';

import { SystemConfigsModule } from '@/common/system-configs/system-configs.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import { GlobalController } from './controller';
import { GlobalService } from './service';

@Module({
  imports: [JobsModule, SchoolsModule, SystemConfigsModule],
  controllers: [GlobalController],
  providers: [GlobalService],
})
export class GlobalModule {}
