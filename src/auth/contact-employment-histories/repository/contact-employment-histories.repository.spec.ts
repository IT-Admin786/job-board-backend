import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoryRepository } from './contact-employment-histories.repository';

describe('ContactEmploymentHistoryRepository', () => {
  let repository: ContactEmploymentHistoryRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactEmploymentHistoryRepository,
        {
          provide: getRepositoryToken(
            ContactEmploymentHistoryEntity,
            'postgres',
          ),
          useValue: createMock<Repository<ContactEmploymentHistoryEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<ContactEmploymentHistoryRepository>(
      ContactEmploymentHistoryRepository,
    );
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
