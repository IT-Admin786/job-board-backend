import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import { EmailsService } from '@/auth/emails/service';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { RolesService } from '@/auth/roles/service';
import { SchoolsService } from '@/school/schools/service';
import { ContactsService } from './contacts.service';

describe('ContactsService', () => {
  let service: ContactsService;
  let repository: DeepMocked<ContactRepository>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactsService,
        {
          provide: ContactRepository,
          useValue: createMock<ContactRepository>(),
        },
        { provide: SchoolsService, useValue: createMock<SchoolsService>() },
        { provide: RolesService, useValue: createMock<RolesService>() },
        { provide: EmailsService, useValue: createMock<EmailsService>() },
        {
          provide: MobileNumbersService,
          useValue: createMock<MobileNumbersService>(),
        },
      ],
    }).compile();

    service = module.get<ContactsService>(ContactsService);
    repository = module.get(ContactRepository);
    repository.findConflict.mockResolvedValue(false);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Do Not Disturb', () => {
    const dndAt = new Date('2026-10-01T00:00:00.000Z');

    it('turns Do Not Disturb on', async () => {
      const contact = {
        contactId: 'contact-1',
        roleId: 'role-1',
        deactivatedAt: null,
        dndAt: null,
      } as ContactEntity;
      repository.findOneById.mockResolvedValue(contact);

      await service.update('contact-1', { dnd: true });

      expect(repository.update).toHaveBeenCalledWith(contact, {
        deactivatedAt: null,
        dndAt: expect.any(Date) as Date,
      });
    });

    it('keeps when Do Not Disturb was first turned on', async () => {
      const contact = {
        contactId: 'contact-1',
        roleId: 'role-1',
        deactivatedAt: null,
        dndAt,
      } as ContactEntity;
      repository.findOneById.mockResolvedValue(contact);

      await service.update('contact-1', { dnd: true });

      expect(repository.update).toHaveBeenCalledWith(contact, {
        deactivatedAt: null,
        dndAt,
      });
    });

    it('turns Do Not Disturb off', async () => {
      const contact = {
        contactId: 'contact-1',
        roleId: 'role-1',
        deactivatedAt: null,
        dndAt,
      } as ContactEntity;
      repository.findOneById.mockResolvedValue(contact);

      await service.update('contact-1', { dnd: false });

      expect(repository.update).toHaveBeenCalledWith(contact, {
        deactivatedAt: null,
        dndAt: null,
      });
    });

    it('leaves Do Not Disturb as it is when dnd is not given', async () => {
      const contact = {
        contactId: 'contact-1',
        roleId: 'role-1',
        deactivatedAt: null,
        dndAt,
      } as ContactEntity;
      repository.findOneById.mockResolvedValue(contact);

      await service.update('contact-1', { firstName: 'Ann' });

      expect(repository.update).toHaveBeenCalledWith(contact, {
        firstName: 'Ann',
        deactivatedAt: null,
        dndAt,
      });
    });
  });
});
