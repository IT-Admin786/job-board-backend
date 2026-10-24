import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AddressEntity } from '@/school/addresses/entity';
import { AddressRepository } from './addresses.repository';

describe('AddressRepository Integration Test', () => {
  let repository: AddressRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AddressRepository,
        {
          provide: getRepositoryToken(AddressEntity, 'postgres'),
          useValue: createMock<Repository<AddressEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<AddressRepository>(AddressRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
