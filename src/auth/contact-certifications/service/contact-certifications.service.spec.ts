import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactCertificationRepository } from '@/auth/contact-certifications/repository';
import { ContactsService } from '@/auth/contacts/service';
import { CertificationAreasService } from '@/common/certification-areas/service';
import { ContactCertificationsService } from './contact-certifications.service';

describe('ContactCertificationsService', () => {
  let service: ContactCertificationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactCertificationsService,
        {
          provide: ContactCertificationRepository,
          useValue: createMock<ContactCertificationRepository>(),
        },
        {
          provide: ContactsService,
          useValue: createMock<ContactsService>(),
        },
        {
          provide: CertificationAreasService,
          useValue: createMock<CertificationAreasService>(),
        },
      ],
    }).compile();

    service = module.get<ContactCertificationsService>(
      ContactCertificationsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
