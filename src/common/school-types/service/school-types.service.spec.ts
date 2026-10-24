import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { SchoolTypeRepository } from '@/common/school-types/repository';
import { SchoolTypesService } from './school-types.service';

describe('SchoolTypesService', () => {
  let service: SchoolTypesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SchoolTypesService,
        {
          provide: SchoolTypeRepository,
          useValue: createMock<SchoolTypeRepository>(),
        },
      ],
    }).compile();

    service = module.get<SchoolTypesService>(SchoolTypesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
