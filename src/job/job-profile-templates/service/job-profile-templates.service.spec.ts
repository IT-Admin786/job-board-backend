import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobProfileTemplateRepository } from '@/job/job-profile-templates/repository';
import { JobProfilesService } from '@/job/job-profiles/service';
import { JobProfileTemplatesService } from './job-profile-templates.service';

describe('JobProfileTemplatesService', () => {
  let service: JobProfileTemplatesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobProfileTemplatesService,
        {
          provide: JobProfileTemplateRepository,
          useValue: createMock<JobProfileTemplateRepository>(),
        },
        {
          provide: JobProfilesService,
          useValue: createMock<JobProfilesService>(),
        },
      ],
    }).compile();

    service = module.get<JobProfileTemplatesService>(
      JobProfileTemplatesService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
