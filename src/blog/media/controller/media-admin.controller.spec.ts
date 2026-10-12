import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { MediaModule } from '@/blog/media/media.module';
import { createTestingModule } from '@/shared/modules';
import { MediaAdminController } from './media-admin.controller';

describe('MediaAdminController', () => {
  let instance: MediaAdminController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [MediaModule],
    });

    instance = module.get(MediaAdminController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
