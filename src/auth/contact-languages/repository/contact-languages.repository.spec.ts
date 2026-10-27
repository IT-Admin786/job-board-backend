import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactLanguageRepository } from './contact-languages.repository';

describe('ContactLanguageRepository', () => {
  let repository: ContactLanguageRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactLanguageRepository,
        {
          provide: getRepositoryToken(ContactLanguageEntity, 'postgres'),
          useValue: createMock<Repository<ContactLanguageEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<ContactLanguageRepository>(
      ContactLanguageRepository,
    );
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
