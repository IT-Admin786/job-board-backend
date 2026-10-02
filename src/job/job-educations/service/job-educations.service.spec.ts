import { Test, TestingModule } from '@nestjs/testing';

import { JobEducationsService } from './job-educations.service';

describe('JobEducationsService', () => {
  let service: JobEducationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JobEducationsService],
    }).compile();

    service = module.get<JobEducationsService>(JobEducationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
