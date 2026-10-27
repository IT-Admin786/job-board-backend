import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { ContactReferenceRepository } from './contact-references.repository';

describe('ContactReferenceRepository', () => {
  let repository: ContactReferenceRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactReferenceRepository,
        {
          provide: getRepositoryToken(ContactReferenceEntity, 'postgres'),
          useValue: createMock<Repository<ContactReferenceEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<ContactReferenceRepository>(
      ContactReferenceRepository,
    );
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
