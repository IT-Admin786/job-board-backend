import { Test, TestingModule } from '@nestjs/testing';

import { JobEmploymentHistoriesService } from './job-employment-histories.service';

describe('JobEmploymentHistoriesService', () => {
  let service: JobEmploymentHistoriesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JobEmploymentHistoriesService],
    }).compile();

    service = module.get<JobEmploymentHistoriesService>(
      JobEmploymentHistoriesService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
