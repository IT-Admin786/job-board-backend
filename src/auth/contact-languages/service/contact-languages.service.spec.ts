import { Test, TestingModule } from '@nestjs/testing';

import { ContactLanguagesService } from '@/auth/contact-languages/service';

describe('ContactLanguagesService', () => {
  let service: ContactLanguagesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ContactLanguagesService],
    }).compile();

    service = module.get<ContactLanguagesService>(ContactLanguagesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
