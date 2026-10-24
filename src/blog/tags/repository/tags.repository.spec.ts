import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { TagEntity } from '@/blog/tags/entity';
import { TagRepository } from './tags.repository';

describe('TagRepository', () => {
  let repository: TagRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TagRepository,
        {
          provide: getRepositoryToken(TagEntity, 'postgres'),
          useValue: createMock<Repository<TagEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<TagRepository>(TagRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
