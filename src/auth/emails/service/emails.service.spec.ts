import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { EmailEntity } from '@/auth/emails/entity';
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
      repository.findContactIdsWithEmails.mockResolvedValue(new Set());
      repository.insertManyIgnoringDuplicates.mockResolvedValue(
        new Set(['ann@example.com']),
      );

      const result = await service.importMany(
        [ann, { ...ann, email: 'ANN@example.com' }, taken],
        manager,
      );

      expect(repository.insertManyIgnoringDuplicates).toHaveBeenCalledWith(
        [
          { ...ann, isPrimary: true },
          { ...taken, isPrimary: false },
        ],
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

  describe('saveVerifiedPrimary', () => {
    const email = (emailId: string, address: string, contactId = 'contact-1') =>
      ({ emailId, contactId, email: address, verifiedAt: null }) as EmailEntity;

    beforeEach(() => {
      repository.lockContacts.mockResolvedValue([
        { contactId: 'contact-1' } as ContactEntity,
      ]);
      repository.findAllByAddress.mockResolvedValue([]);
      repository.build.mockImplementation((dto) => dto as EmailEntity);
    });

    it('replaces the primary email and returns the previous address', async () => {
      const primary = email('email-1', 'old@x.com');
      repository.findPrimary.mockResolvedValue(primary);

      await expect(
        service.saveVerifiedPrimary('contact-1', 'new@x.com', manager),
      ).resolves.toBe('old@x.com');

      expect(repository.saveAsPrimary).toHaveBeenCalledWith(
        expect.objectContaining({
          emailId: 'email-1',
          email: 'new@x.com',
          verifiedAt: expect.any(Date) as Date,
        }),
        manager,
      );
    });

    it('verifies an email already on the profile instead of replacing', async () => {
      repository.findPrimary.mockResolvedValue(email('email-1', 'old@x.com'));
      repository.findAllByAddress.mockResolvedValue([
        email('email-2', 'new@x.com'),
      ]);

      await expect(
        service.saveVerifiedPrimary('contact-1', 'new@x.com', manager),
      ).resolves.toBe('old@x.com');

      expect(repository.saveAsPrimary.mock.calls[0][0].emailId).toBe('email-2');
    });

    it('returns null when the primary address stays the same', async () => {
      const primary = email('email-1', 'new@x.com');
      repository.findPrimary.mockResolvedValue(primary);
      repository.findAllByAddress.mockResolvedValue([primary]);

      await expect(
        service.saveVerifiedPrimary('contact-1', 'new@x.com', manager),
      ).resolves.toBeNull();
    });

    it('adds the first email of a contact', async () => {
      repository.findPrimary.mockResolvedValue(null);

      await expect(
        service.saveVerifiedPrimary('contact-1', 'new@x.com', manager),
      ).resolves.toBeNull();

      expect(repository.saveAsPrimary.mock.calls[0][0]).toMatchObject({
        contactId: 'contact-1',
        email: 'new@x.com',
      });
    });

    it('refuses a contact deactivated since the request was signed in', async () => {
      repository.lockContacts.mockResolvedValue([
        { contactId: 'contact-1', deactivatedAt: new Date() } as ContactEntity,
      ]);

      await expect(
        service.saveVerifiedPrimary('contact-1', 'new@x.com', manager),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(repository.saveAsPrimary).not.toHaveBeenCalled();
    });

    it('refuses an email another contact has taken meanwhile', async () => {
      repository.findAllByAddress.mockResolvedValue([
        email('email-9', 'New@x.com', 'contact-2'),
      ]);

      await expect(
        service.saveVerifiedPrimary('contact-1', 'new@x.com', manager),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(repository.saveAsPrimary).not.toHaveBeenCalled();
    });
  });

  describe('primary email', () => {
    const verifiedEmail = {
      emailId: 'email-1',
      contactId: 'contact-1',
      email: 'ann@example.com',
      verifiedAt: new Date('2026-10-01T00:00:00.000Z'),
      isPrimary: false,
    } as EmailEntity;

    beforeEach(() => {
      repository.existsMany.mockResolvedValue([]);
      repository.exists.mockResolvedValue(false);
    });

    it('marks the first email of a contact without emails as primary', async () => {
      repository.findContactIdsWithEmails.mockResolvedValue(new Set());

      await service.createMany(
        {
          contactId: 'contact-1',
          emails: ['ann@example.com', 'ann@work.example.com'],
          verified: false,
        },
        manager,
      );

      expect(repository.createMany).toHaveBeenCalledWith(
        [
          {
            contactId: 'contact-1',
            email: 'ann@example.com',
            verifiedAt: null,
            isPrimary: true,
          },
          {
            contactId: 'contact-1',
            email: 'ann@work.example.com',
            verifiedAt: null,
            isPrimary: false,
          },
        ],
        manager,
      );
      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-1'],
        manager,
      );
    });

    it('leaves the primary to syncPrimary() when the contact has emails', async () => {
      repository.findContactIdsWithEmails.mockResolvedValue(
        new Set(['contact-1']),
      );

      await service.createMany(
        {
          contactId: 'contact-1',
          emails: ['ann@work.example.com'],
          verified: true,
        },
        manager,
      );

      expect(repository.createMany).toHaveBeenCalledWith(
        [expect.objectContaining({ isPrimary: false })],
        manager,
      );
      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-1'],
        manager,
      );
    });

    it('re-picks the primary after an email is verified', async () => {
      repository.findById.mockResolvedValue({
        ...verifiedEmail,
        verifiedAt: null,
      });

      await service.update('email-1', { verified: true });

      expect(repository.update).toHaveBeenCalledWith(
        expect.objectContaining({ emailId: 'email-1' }),
        expect.objectContaining({
          verifiedAt: expect.any(Date) as Date,
          isPrimary: false,
        }),
      );
      expect(repository.syncPrimary).toHaveBeenCalledWith(['contact-1']);
    });

    it('drops the primary of an email moved to another contact', async () => {
      repository.findById.mockResolvedValue({
        ...verifiedEmail,
        isPrimary: true,
      });

      await service.update('email-1', { contactId: 'contact-2' });

      expect(repository.update).toHaveBeenCalledWith(
        expect.objectContaining({ emailId: 'email-1' }),
        expect.objectContaining({ contactId: 'contact-2', isPrimary: false }),
      );
      expect(repository.syncPrimary).toHaveBeenCalledWith([
        'contact-1',
        'contact-2',
      ]);
    });

    it('re-picks the primary of the contacts whose emails are deleted', async () => {
      repository.findContactIds.mockResolvedValue(['contact-1']);

      await service.deleteMany(['email-1'], manager);

      expect(repository.deleteMany).toHaveBeenCalledWith(['email-1'], manager);
      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-1'],
        manager,
      );
    });

    it('makes a verified email primary', async () => {
      repository.findById.mockResolvedValue(verifiedEmail);

      await service.setPrimary('email-1');

      expect(repository.makePrimary).toHaveBeenCalledWith(verifiedEmail);
    });

    it('does nothing when the email is already primary', async () => {
      repository.findById.mockResolvedValue({
        ...verifiedEmail,
        isPrimary: true,
      });

      await service.setPrimary('email-1');

      expect(repository.makePrimary).not.toHaveBeenCalled();
    });

    it('refuses to make an unverified email primary', async () => {
      repository.findById.mockResolvedValue({
        ...verifiedEmail,
        verifiedAt: null,
      });

      await expect(service.setPrimary('email-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.makePrimary).not.toHaveBeenCalled();
    });
  });
});
