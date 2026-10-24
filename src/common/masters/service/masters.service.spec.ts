import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { MasterRepository } from '@/common/masters/repository';
import { MastersService } from '@/common/masters/service';

describe('MastersService', () => {
  let service: MastersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MastersService,
        { provide: MasterRepository, useValue: createMock<MasterRepository>() },
      ],
    }).compile();

    service = module.get<MastersService>(MastersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
