import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { LanguageEntity } from '@/common/languages/entity';
import { LanguageRepository } from '@/common/languages/repository';

describe('LanguageRepository Integration Test', () => {
  let repository: LanguageRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LanguageRepository,
        {
          provide: getRepositoryToken(LanguageEntity, 'postgres'),
          useValue: createMock<Repository<LanguageEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<LanguageRepository>(LanguageRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
