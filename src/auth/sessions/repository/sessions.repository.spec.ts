import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SessionEntity } from '@/auth/sessions/entity';
import { SessionRepository } from './sessions.repository';

describe('SessionRepository', () => {
  let repository: SessionRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionRepository,
        {
          provide: getRepositoryToken(SessionEntity, 'postgres'),
          useValue: createMock<Repository<SessionEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<SessionRepository>(SessionRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
