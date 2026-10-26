import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactCertificationsService } from '@/auth/contact-certifications/service';
import { ContactCertificationsController } from './contact-certifications.controller';

describe('ContactCertificationsController', () => {
  let controller: ContactCertificationsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactCertificationsController],
      providers: [
        {
          provide: ContactCertificationsService,
          useValue: createMock<ContactCertificationsService>(),
        },
      ],
    }).compile();

    controller = module.get<ContactCertificationsController>(
      ContactCertificationsController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
