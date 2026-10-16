import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SystemConfigsModule } from '@/common/system-configs/system-configs.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import { createTestingModule } from '@/shared/modules';
import { GlobalService } from './global.service';

describe('GlobalService', () => {
  let service: GlobalService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [JobsModule, SchoolsModule, SystemConfigsModule],
      providers: [GlobalService],
    });

    service = module.get(GlobalService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
