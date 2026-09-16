import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { GlobalService } from '@/global/service';
import { JobsModule } from '@/job/jobs/jobs.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import { createTestingModule, FileUploadModule } from '@/shared/modules';
import { GlobalController } from './global.controller';

describe('GlobalController', () => {
  let controller: GlobalController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [JobsModule, SchoolsModule, FileUploadModule],
      providers: [GlobalService],
      controllers: [GlobalController],
    });

    controller = module.get(GlobalController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
