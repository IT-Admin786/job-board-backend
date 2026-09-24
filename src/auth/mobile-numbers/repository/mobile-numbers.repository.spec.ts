import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { createTestingModule } from '@/shared/modules';
import { MobileNumberRepository } from './mobile-numbers.repository';

describe('MobileNumberRepository', () => {
  let service: MobileNumberRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [MobileNumberEntity],
      providers: [MobileNumberRepository],
    });

    service = module.get(MobileNumberRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
