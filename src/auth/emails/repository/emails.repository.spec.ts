import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { EmailEntity } from '@/auth/emails/entity';
import { EmailRepository } from './emails.repository';

describe('EmailRepository', () => {
  let repository: EmailRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailRepository,
        {
          provide: getRepositoryToken(EmailEntity, 'postgres'),
          useValue: createMock<Repository<EmailEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<EmailRepository>(EmailRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
