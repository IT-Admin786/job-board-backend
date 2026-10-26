import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEducationRepository } from './contact-educations.repository';

describe('ContactEducationRepository', () => {
  let repository: ContactEducationRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactEducationRepository,
        {
          provide: getRepositoryToken(ContactEducationEntity, 'postgres'),
          useValue: createMock<Repository<ContactEducationEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<ContactEducationRepository>(
      ContactEducationRepository,
    );
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
