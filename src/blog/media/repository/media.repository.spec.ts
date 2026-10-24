import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MediaEntity } from '@/blog/media/entity';
import { MediaRepository } from './media.repository';

describe('MediaRepository', () => {
  let repository: MediaRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MediaRepository,
        {
          provide: getRepositoryToken(MediaEntity, 'postgres'),
          useValue: createMock<Repository<MediaEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<MediaRepository>(MediaRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
