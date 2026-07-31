import { Test, TestingModule } from '@nestjs/testing';

import { ContactCertificationsService } from './contact-certifications.service';

describe('ContactCertificationsService', () => {
  let service: ContactCertificationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ContactCertificationsService],
    }).compile();

    service = module.get<ContactCertificationsService>(
      ContactCertificationsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
