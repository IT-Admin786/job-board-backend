import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactCertificationRepository } from './contact-certifications.repository';

describe('ContactCertificationRepository', () => {
  let repository: ContactCertificationRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactCertificationRepository,
        {
          provide: getRepositoryToken(ContactCertificationEntity, 'postgres'),
          useValue: createMock<Repository<ContactCertificationEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<ContactCertificationRepository>(
      ContactCertificationRepository,
    );
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
