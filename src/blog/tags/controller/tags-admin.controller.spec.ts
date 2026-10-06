import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { TagsModule } from '@/blog/tags/tags.module';
import { createTestingModule } from '@/shared/modules';
import { TagsAdminController } from './tags-admin.controller';

describe('TagsAdminController', () => {
  let instance: TagsAdminController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [TagsModule],
    });

    instance = module.get(TagsAdminController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
