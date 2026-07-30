import { Test, TestingModule } from '@nestjs/testing';

import { ContactEducationsService } from './contact-educations.service';

describe('ContactEducationsService', () => {
  let service: ContactEducationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ContactEducationsService],
    }).compile();

    service = module.get<ContactEducationsService>(ContactEducationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
