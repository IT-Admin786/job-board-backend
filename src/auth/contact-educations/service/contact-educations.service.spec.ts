import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactEducationRepository } from '@/auth/contact-educations/repository';
import { ContactsService } from '@/auth/contacts/service';
import { SchoolTypesService } from '@/common/school-types/service';
import { ContactEducationsService } from './contact-educations.service';

describe('ContactEducationsService', () => {
  let service: ContactEducationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactEducationsService,
        {
          provide: SchoolTypesService,
          useValue: createMock<SchoolTypesService>(),
        },
        {
          provide: ContactsService,
          useValue: createMock<ContactsService>(),
        },
        {
          provide: ContactEducationRepository,
          useValue: createMock<ContactEducationRepository>(),
        },
      ],
    }).compile();

    service = module.get<ContactEducationsService>(ContactEducationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
