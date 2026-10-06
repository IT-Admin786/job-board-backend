import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { TagsModule } from '@/blog/tags/tags.module';
import { createTestingModule } from '@/shared/modules';
import { TagRepository } from './tags.repository';

describe('TagRepository', () => {
  let instance: TagRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [TagsModule],
    });

    instance = module.get(TagRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
