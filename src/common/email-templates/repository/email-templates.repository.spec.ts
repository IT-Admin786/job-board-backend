import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { EmailTemplateEntity } from '@/common/email-templates/entity';
import { EmailTemplateRepository } from './email-templates.repository';

describe('EmailTemplateRepository Integration Test', () => {
  let repository: EmailTemplateRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailTemplateRepository,
        {
          provide: getRepositoryToken(EmailTemplateEntity, 'postgres'),
          useValue: createMock<Repository<EmailTemplateEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<EmailTemplateRepository>(EmailTemplateRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
