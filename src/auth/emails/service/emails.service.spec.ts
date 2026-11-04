import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from 'typeorm';

import { EmailRepository } from '@/auth/emails/repository';
import { EmailTypeEnum } from '@/shared/types';
import { EmailsService } from './emails.service';

describe('EmailsService', () => {
  let service: EmailsService;
  let repository: DeepMocked<EmailRepository>;
  const manager = createMock<EntityManager>();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailsService,
        { provide: EmailRepository, useValue: createMock<EmailRepository>() },
      ],
    }).compile();

    service = module.get<EmailsService>(EmailsService);
    repository = module.get(EmailRepository);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('importMany', () => {
    it('skips repeated and already used emails with the reason', async () => {
      const ann = {
        contactId: 'contact-1',
        email: 'ann@example.com',
        emailType: EmailTypeEnum.PERSONAL,
      };
      const taken = {
        contactId: 'contact-1',
        email: 'taken@example.com',
        emailType: EmailTypeEnum.WORK,
      };
      repository.insertManyIgnoringDuplicates.mockResolvedValue(
        new Set(['ann@example.com']),
      );

      const result = await service.importMany(
        [ann, { ...ann, email: 'ANN@example.com' }, taken],
        manager,
      );

      expect(repository.insertManyIgnoringDuplicates).toHaveBeenCalledWith(
        [ann, taken],
        manager,
      );
      expect(result).toEqual({
        created: 1,
        skipped: [
          {
            index: 1,
            message:
              'An earlier row already adds ANN@example.com for this contact.',
          },
          {
            index: 2,
            message: 'taken@example.com is already used by a contact.',
          },
        ],
      });
    });
  });
});
