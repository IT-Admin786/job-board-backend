import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactEmploymentHistoryRepository } from '@/auth/contact-employment-histories/repository';
import { ContactsService } from '@/auth/contacts/service';
import { SchoolsService } from '@/school/schools/service';
import { ContactEmploymentHistoriesService } from './contact-employment-histories.service';

describe('ContactEmploymentHistoriesService', () => {
  let service: ContactEmploymentHistoriesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactEmploymentHistoriesService,
        {
          provide: ContactEmploymentHistoryRepository,
          useValue: createMock<ContactEmploymentHistoryRepository>(),
        },
        {
          provide: ContactsService,
          useValue: createMock<ContactsService>(),
        },
        {
          provide: SchoolsService,
          useValue: createMock<SchoolsService>(),
        },
      ],
    }).compile();

    service = module.get<ContactEmploymentHistoriesService>(
      ContactEmploymentHistoriesService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
