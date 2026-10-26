import { Module } from '@nestjs/common';

import { SystemConfigsModule } from '@/common/system-configs/system-configs.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import { GlobalAdminController, GlobalController } from './controller';
import { GlobalService } from './service';

@Module({
  imports: [JobsModule, SchoolsModule, SystemConfigsModule],
  controllers: [GlobalController, GlobalAdminController],
  providers: [GlobalService],
})
export class GlobalModule {}
