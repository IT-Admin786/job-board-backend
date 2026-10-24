import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { ContactEmploymentHistoriesController } from './contact-employment-histories.controller';

describe('ContactEmploymentHistoriesController', () => {
  let controller: ContactEmploymentHistoriesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactEmploymentHistoriesController],
      providers: [
        {
          provide: ContactEmploymentHistoriesService,
          useValue: createMock<ContactEmploymentHistoriesService>(),
        },
      ],
    }).compile();

    controller = module.get<ContactEmploymentHistoriesController>(
      ContactEmploymentHistoriesController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
