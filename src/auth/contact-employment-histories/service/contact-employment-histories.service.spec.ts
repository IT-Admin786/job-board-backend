import { Test, TestingModule } from '@nestjs/testing';

import { ContactEmploymentHistoriesService } from './contact-employment-histories.service';

describe('ContactEmploymentHistoriesService', () => {
  let service: ContactEmploymentHistoriesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ContactEmploymentHistoriesService],
    }).compile();

    service = module.get<ContactEmploymentHistoriesService>(
      ContactEmploymentHistoriesService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
