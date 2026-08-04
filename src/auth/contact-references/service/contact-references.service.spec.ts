import { Test, TestingModule } from '@nestjs/testing';

import { ContactReferencesService } from './contact-references.service';

describe('ContactReferencesService', () => {
  let service: ContactReferencesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ContactReferencesService],
    }).compile();

    service = module.get<ContactReferencesService>(ContactReferencesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
