import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SessionEntity } from '@/auth/sessions/entity';
import { SessionRepository } from '@/auth/sessions/repository';
import { SessionsService } from '@/auth/sessions/service';
import { createTestingModule } from '@/shared/modules';
import { SessionsController } from './sessions.controller';

describe('SessionsController', () => {
  let controller: SessionsController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [SessionEntity],
      providers: [SessionRepository, SessionsService],
      controllers: [SessionsController],
    });

    controller = module.get(SessionsController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
