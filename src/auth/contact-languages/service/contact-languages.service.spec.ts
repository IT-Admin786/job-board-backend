import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactLanguageRepository } from '@/auth/contact-languages/repository';
import { ContactLanguagesService } from '@/auth/contact-languages/service';

describe('ContactLanguagesService', () => {
  let service: ContactLanguagesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactLanguagesService,
        {
          provide: ContactLanguageRepository,
          useValue: createMock<ContactLanguageRepository>(),
        },
      ],
    }).compile();

    service = module.get<ContactLanguagesService>(ContactLanguagesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
