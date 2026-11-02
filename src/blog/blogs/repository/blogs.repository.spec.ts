import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Repository } from 'typeorm';

import { FindBlogDto } from '@/blog/blogs/dto';
import { BlogEntity } from '@/blog/blogs/entity';
import { BlogRepository } from './blogs.repository';

describe('BlogRepository', () => {
  let repository: BlogRepository;
  let blogRepository: Repository<BlogEntity>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogRepository,
        {
          provide: getRepositoryToken(BlogEntity, 'postgres'),
          useValue: createMock<Repository<BlogEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<BlogRepository>(BlogRepository);
    blogRepository = module.get(getRepositoryToken(BlogEntity, 'postgres'));
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });

  it('should allow archived as a valid status filter for admin blogs', async () => {
    const dto = plainToInstance(FindBlogDto, {
      status: 'archived',
      jobCategoryId: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  describe('countByJobCategory', () => {
    // Chainable query builder stub; getRawMany resolves to the given rows.
    const mockQueryBuilder = (rows: unknown[]) => {
      const queryBuilder: Record<string, jest.Mock> = {};
      for (const method of [
        'select',
        'addSelect',
        'leftJoin',
        'where',
        'groupBy',
        'orderBy',
        'having',
      ]) {
        queryBuilder[method] = jest.fn().mockReturnValue(queryBuilder);
      }
      queryBuilder.getRawMany = jest.fn().mockResolvedValue(rows);
      jest
        .spyOn(blogRepository.manager, 'createQueryBuilder')
        .mockReturnValue(queryBuilder as never);
      return queryBuilder;
    };

    it('returns categories with blogs and their counts', async () => {
      const rows = [
        { jobCategoryId: 'category-1', name: 'Autism', blogCount: 3 },
        { jobCategoryId: 'category-2', name: 'Speech', blogCount: 1 },
      ];
      const queryBuilder = mockQueryBuilder(rows);

      const result = await repository.countByJobCategory(
        plainToInstance(FindBlogDto, {}),
      );

      expect(result).toEqual(rows);
      expect(queryBuilder.getRawMany).toHaveBeenCalled();
    });

    it('excludes categories with zero blogs', async () => {
      const queryBuilder = mockQueryBuilder([]);

      await repository.countByJobCategory(plainToInstance(FindBlogDto, {}));

      expect(queryBuilder.having).toHaveBeenCalledWith(
        'COUNT(DISTINCT blog.blogId) > 0',
      );
    });

    it('returns an empty array when no category has blogs', async () => {
      mockQueryBuilder([]);

      const result = await repository.countByJobCategory(
        plainToInstance(FindBlogDto, {}),
      );

      expect(result).toEqual([]);
    });
  });
});
