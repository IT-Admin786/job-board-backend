import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { DistrictRepository } from '@/school/districts/repository';
import { DistrictsService } from './districts.service';

describe('DistrictsService', () => {
  let service: DistrictsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DistrictsService,
        {
          provide: DistrictRepository,
          useValue: createMock<DistrictRepository>(),
        },
      ],
    }).compile();

    service = module.get<DistrictsService>(DistrictsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
