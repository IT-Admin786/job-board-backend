import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { EmailsService } from '@/auth/emails/service';
import { EmailsAdminController } from './emails.admin.controller';

describe('EmailsAdminController', () => {
  let controller: EmailsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmailsAdminController],
      providers: [
        { provide: EmailsService, useValue: createMock<EmailsService>() },
      ],
    }).compile();

    controller = module.get<EmailsAdminController>(EmailsAdminController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
