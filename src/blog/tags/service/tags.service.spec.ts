import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { TagsModule } from '@/blog/tags/tags.module';
import { createTestingModule } from '@/shared/modules';
import { TagsService } from './tags.service';

describe('TagsService', () => {
  let instance: TagsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [TagsModule],
    });

    instance = module.get(TagsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
