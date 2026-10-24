import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { StaffEntity } from '@/auth/staffs/entity';
import { StaffRepository } from './staffs.repository';

describe('StaffRepository', () => {
  let repository: StaffRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffRepository,
        {
          provide: getRepositoryToken(StaffEntity, 'postgres'),
          useValue: createMock<Repository<StaffEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<StaffRepository>(StaffRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
