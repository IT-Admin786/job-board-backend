import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { MobileNumberRepository } from './mobile-numbers.repository';

describe('MobileNumberRepository', () => {
  let repository: MobileNumberRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MobileNumberRepository,
        {
          provide: getRepositoryToken(MobileNumberEntity, 'postgres'),
          useValue: createMock<Repository<MobileNumberEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<MobileNumberRepository>(MobileNumberRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
