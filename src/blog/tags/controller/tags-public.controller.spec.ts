import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { TagsModule } from '@/blog/tags/tags.module';
import { createTestingModule } from '@/shared/modules';
import { TagsPublicController } from './tags-public.controller';

describe('TagsPublicController', () => {
  let instance: TagsPublicController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [TagsModule],
    });

    instance = module.get(TagsPublicController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
