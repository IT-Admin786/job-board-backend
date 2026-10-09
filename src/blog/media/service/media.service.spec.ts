import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { MediaModule } from '@/blog/media/media.module';
import { createTestingModule } from '@/shared/modules';
import { MediaService } from './media.service';

describe('MediaService', () => {
  let instance: MediaService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [MediaModule],
    });

    instance = module.get(MediaService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
