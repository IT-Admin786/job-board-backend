import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { SchoolTypesService } from '@/common/school-types/service';
import { SchoolTypesController } from './school-types.controller';

describe('SchoolTypesController', () => {
  let controller: SchoolTypesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SchoolTypesController],
      providers: [
        {
          provide: SchoolTypesService,
          useValue: createMock<SchoolTypesService>(),
        },
      ],
    }).compile();

    controller = module.get<SchoolTypesController>(SchoolTypesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
