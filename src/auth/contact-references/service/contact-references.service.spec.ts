import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactReferenceRepository } from '@/auth/contact-references/repository';
import { ContactsService } from '@/auth/contacts/service';
import { ContactReferencesService } from './contact-references.service';

describe('ContactReferencesService', () => {
  let service: ContactReferencesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactReferencesService,
        {
          provide: ContactReferenceRepository,
          useValue: createMock<ContactReferenceRepository>(),
        },
        {
          provide: ContactsService,
          useValue: createMock<ContactsService>(),
        },
      ],
    }).compile();

    service = module.get<ContactReferencesService>(ContactReferencesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
