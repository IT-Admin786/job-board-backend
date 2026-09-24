import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SessionEntity } from '@/auth/sessions/entity';
import { SessionRepository } from '@/auth/sessions/repository';
import { createTestingModule } from '@/shared/modules';
import { SessionsService } from './sessions.service';

describe('SessionsService', () => {
  let service: SessionsService;
  let dataSource: DataSource;

  beforeEach(async () => {
    const module = await createTestingModule({
      entities: [SessionEntity],
      providers: [SessionRepository, SessionsService],
    });

    service = module.get(SessionsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
