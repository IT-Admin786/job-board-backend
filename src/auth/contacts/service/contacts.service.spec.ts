import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import argon2 from 'argon2';
import { EntityManager } from 'typeorm';

import { UpdateCandidateProfileDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import { EmailsService } from '@/auth/emails/service';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { RoleEntity } from '@/auth/roles/entity';
import { RolesService } from '@/auth/roles/service';
import { SchoolsService } from '@/school/schools/service';
import { ContactsService } from './contacts.service';

describe('ContactsService', () => {
  let service: ContactsService;
  let repository: DeepMocked<ContactRepository>;
  let rolesService: DeepMocked<RolesService>;
  let mobileNumbersService: DeepMocked<MobileNumbersService>;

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
    rolesService = module.get(RolesService);
    mobileNumbersService = module.get(MobileNumbersService);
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

  describe('signupCandidate', () => {
    it('creates a candidate contact with a hashed password', async () => {
      const role = { roleId: 'candidate-role' } as RoleEntity;
      const createdContact = { contactId: 'contact-1' } as ContactEntity;
      const loadedContact = {
        contactId: 'contact-1',
        firstName: 'Jane',
      } as ContactEntity;
      repository.findByEmail.mockResolvedValue(null);
      rolesService.findOrCreateApplicantRole.mockResolvedValue(role);
      repository.create.mockResolvedValue(createdContact);
      repository.findOneById.mockResolvedValue(loadedContact);

      const result = await service.signupCandidate({
        email: 'jane.doe@gmail.com',
        password: 'S3curePass!',
        firstName: 'Jane',
        lastName: 'Doe',
        mobile: '5551234567',
      });

      expect(result).toBe(loadedContact);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: 'Jane',
          lastName: 'Doe',
          roleId: 'candidate-role',
          passwordHash: expect.any(String) as string,
          deactivatedAt: null,
        }),
        { emails: ['jane.doe@gmail.com'], mobiles: ['5551234567'] },
        expect.anything(),
      );

      const [payload] = repository.create.mock.calls[0];
      expect(payload.passwordHash).not.toBe('S3curePass!');
      expect(
        await argon2.verify(payload.passwordHash as string, 'S3curePass!'),
      ).toBe(true);
    });

    it('rejects an email that already belongs to a contact', async () => {
      const existingContact = {
        contactId: 'contact-1',
        passwordHash: null,
      } as ContactEntity;
      repository.findByEmail.mockResolvedValue(existingContact);

      await expect(
        service.signupCandidate({
          email: 'jane.doe@gmail.com',
          password: 'S3curePass!',
          firstName: 'Jane',
        }),
      ).rejects.toThrow(ConflictException);

      expect(repository.create).not.toHaveBeenCalled();
    });

    it('rejects a mobile that already belongs to a contact', async () => {
      const role = { roleId: 'candidate-role' } as RoleEntity;
      repository.findByEmail.mockResolvedValue(null);
      rolesService.findOrCreateApplicantRole.mockResolvedValue(role);
      repository.findConflict.mockResolvedValue(true);

      await expect(
        service.signupCandidate({
          email: 'jane.doe@gmail.com',
          password: 'S3curePass!',
          firstName: 'Jane',
          mobile: '5551234567',
        }),
      ).rejects.toThrow(ConflictException);

      expect(repository.create).not.toHaveBeenCalled();
    });
  });
  describe('Candidate profile', () => {
    const candidateRole = { name: 'candidate' } as RoleEntity;
    const employerRole = { name: 'employer' } as RoleEntity;
    const alumniRole = { name: 'alumni' } as RoleEntity;

    const candidate = () =>
      ({
        contactId: 'contact-1',
        firstName: 'John',
        lastName: 'Doe',
        role: candidateRole,
        emails: [],
        mobiles: [],
      }) as unknown as ContactEntity;

    describe('findCandidateProfile', () => {
      it('returns the profile with its relations', async () => {
        const profile = {
          ...candidate(),
          educations: [],
          employmentHistories: [],
        } as unknown as ContactEntity;
        repository.findProfileById.mockResolvedValue(profile);

        await expect(service.findCandidateProfile('contact-1')).resolves.toBe(
          profile,
        );
        expect(repository.findProfileById).toHaveBeenCalledWith('contact-1');
      });

      it('throws when the contact is missing', async () => {
        repository.findProfileById.mockResolvedValue(null);

        await expect(service.findCandidateProfile('contact-1')).rejects.toThrow(
          NotFoundException,
        );
      });

      it.each([
        ['an employer', employerRole],
        ['a custom role', alumniRole],
      ])('rejects %s', async (_, role) => {
        repository.findProfileById.mockResolvedValue({
          ...candidate(),
          role,
        });

        await expect(service.findCandidateProfile('contact-1')).rejects.toThrow(
          ForbiddenException,
        );
      });
    });

    describe('updateCandidateProfile', () => {
      beforeEach(() => {
        repository.findProfileById.mockResolvedValue(candidate());
      });

      it('updates only the fields sent', async () => {
        const contact = candidate();
        repository.findOneWithRoleById.mockResolvedValue(contact);

        await service.updateCandidateProfile('contact-1', {
          firstName: 'Jane',
          bio: 'SPED teacher',
        });

        expect(repository.update).toHaveBeenCalledWith(
          contact,
          { firstName: 'Jane', bio: 'SPED teacher' },
          { mobiles: undefined },
          expect.any(Object),
        );
      });

      it('replaces the mobile when one is sent', async () => {
        const contact = candidate();
        repository.findOneWithRoleById.mockResolvedValue(contact);

        await service.updateCandidateProfile('contact-1', {
          mobile: '5551234567',
        });

        expect(repository.findConflict).toHaveBeenCalledWith(
          { mobiles: ['5551234567'], linkedinUrl: undefined },
          'contact-1',
        );
        expect(repository.update).toHaveBeenCalledWith(
          contact,
          {},
          { mobiles: ['5551234567'] },
          expect.any(Object),
        );
      });

      describe('mobile replacement callback', () => {
        const manager = createMock<EntityManager>();
        const changes = {
          added: { emails: [], mobiles: ['5551234567'] },
          removedIds: { emailIds: [], mobileIds: ['mobile-old'] },
        };

        // The callback updateCandidateProfile() passes to repository.update().
        const captureCallback = async () => {
          const contact = candidate();
          repository.findOneWithRoleById.mockResolvedValue(contact);

          await service.updateCandidateProfile('contact-1', {
            mobile: '5551234567',
          });

          const [, , , options] = repository.update.mock.calls[0];
          return { contact, callback: options!.onReplaceEmailsAndMobiles! };
        };

        it('replaces the mobiles in the given transaction', async () => {
          const { contact, callback } = await captureCallback();

          await callback(manager, contact, changes);

          expect(mobileNumbersService.replaceForContact).toHaveBeenCalledWith(
            'contact-1',
            ['mobile-old'],
            ['5551234567'],
            manager,
          );
        });

        it('propagates a failed replacement', async () => {
          const { contact, callback } = await captureCallback();
          const error = new Error('replace failed');
          mobileNumbersService.replaceForContact.mockRejectedValue(error);

          await expect(callback(manager, contact, changes)).rejects.toBe(error);
        });
      });

      it('clears a nullable field sent as null', async () => {
        const contact = candidate();
        repository.findOneWithRoleById.mockResolvedValue(contact);

        await service.updateCandidateProfile('contact-1', {
          lastName: null,
        } as unknown as UpdateCandidateProfileDto);

        expect(repository.update).toHaveBeenCalledWith(
          contact,
          { lastName: null },
          { mobiles: undefined },
          expect.any(Object),
        );
      });

      it('returns the updated profile', async () => {
        const profile = candidate();
        repository.findOneWithRoleById.mockResolvedValue(candidate());
        repository.findProfileById.mockResolvedValue(profile);

        await expect(
          service.updateCandidateProfile('contact-1', { firstName: 'Jane' }),
        ).resolves.toBe(profile);
      });

      it('only updates the given contact', async () => {
        repository.findOneWithRoleById.mockResolvedValue(candidate());

        await service.updateCandidateProfile('contact-1', {
          firstName: 'Jane',
        });

        expect(repository.findOneWithRoleById).toHaveBeenCalledWith(
          'contact-1',
        );
        expect(repository.findConflict).toHaveBeenCalledWith(
          expect.any(Object),
          'contact-1',
        );
      });

      it('throws when the contact is missing', async () => {
        repository.findOneWithRoleById.mockResolvedValue(null);

        await expect(
          service.updateCandidateProfile('contact-1', { firstName: 'Jane' }),
        ).rejects.toThrow(NotFoundException);
        expect(repository.update).not.toHaveBeenCalled();
      });

      it.each([
        ['an employer', employerRole],
        ['a custom role', alumniRole],
      ])('rejects %s', async (_, role) => {
        repository.findOneWithRoleById.mockResolvedValue({
          ...candidate(),
          role,
        });

        await expect(
          service.updateCandidateProfile('contact-1', { firstName: 'Jane' }),
        ).rejects.toThrow(ForbiddenException);
        expect(repository.update).not.toHaveBeenCalled();
      });

      it('rejects a LinkedIn URL or mobile owned by another contact', async () => {
        repository.findOneWithRoleById.mockResolvedValue(candidate());
        repository.findConflict.mockResolvedValue(true);

        await expect(
          service.updateCandidateProfile('contact-1', {
            linkedinUrl: 'https://linkedin.com/in/someone-else',
          }),
        ).rejects.toThrow(ConflictException);
        expect(repository.update).not.toHaveBeenCalled();
      });
    });
  });
});
