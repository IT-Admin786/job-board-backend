import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { MobileNumberRepository } from '@/auth/mobile-numbers/repository';
import { createTestingModule } from '@/shared/modules';
import { MobileNumbersService } from './mobile-numbers.service';

describe('MobileNumbersService', () => {
  let service: MobileNumbersService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [MobileNumberEntity],
      providers: [MobileNumberRepository, MobileNumbersService],
    });

    service = module.get(MobileNumbersService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
