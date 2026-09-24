import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SessionEntity } from '@/auth/sessions/entity';
import { createTestingModule } from '@/shared/modules';
import { SessionRepository } from './sessions.repository';

describe('SessionRepository', () => {
  let service: SessionRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [SessionEntity],
      providers: [SessionRepository],
    });

    service = module.get(SessionRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
