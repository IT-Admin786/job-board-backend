import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { SystemConfigsService } from '@/common/system-configs/service';
import { JobsService } from '@/job/jobs/service';
import { SchoolsService } from '@/school/schools/service';
import { GlobalService } from './global.service';

describe('GlobalService', () => {
  let service: GlobalService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GlobalService,
        { provide: JobsService, useValue: createMock<JobsService>() },
        { provide: SchoolsService, useValue: createMock<SchoolsService>() },
        {
          provide: SystemConfigsService,
          useValue: createMock<SystemConfigsService>(),
        },
      ],
    }).compile();

    service = module.get<GlobalService>(GlobalService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
