import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from './contacts.repository';

describe('ContactRepository', () => {
  let repository: ContactRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactRepository,
        {
          provide: getRepositoryToken(ContactEntity, 'postgres'),
          useValue: createMock<Repository<ContactEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<ContactRepository>(ContactRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
