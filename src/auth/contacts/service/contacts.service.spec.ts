import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import argon2 from 'argon2';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import { EmailsService } from '@/auth/emails/service';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { RoleEntity } from '@/auth/roles/entity';
import { RolesService } from '@/auth/roles/service';
import { SchoolsService } from '@/school/schools/service';
import {
  CandidateProfileSectionEnum,
  ContactDocumentTypeEnum,
} from '@/shared/types';
import { ContactsService } from './contacts.service';

describe('ContactsService', () => {
  let service: ContactsService;
  let repository: DeepMocked<ContactRepository>;
  let rolesService: DeepMocked<RolesService>;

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
    const createdAt = new Date('2026-01-01T00:00:00.000Z');
    const emptyProfile = {
      contactId: 'contact-1',
      createdAt,
      emails: [],
      mobiles: [],
      addresses: [],
      documents: [],
      employmentHistories: [],
      educations: [],
    } as unknown as ContactEntity;

    const completeProfile = {
      ...emptyProfile,
      emails: [{ emailId: 'email-1' }],
      mobiles: [{ mobileId: 'mobile-1' }],
      documents: [{ type: ContactDocumentTypeEnum.RESUME, createdAt }],
      employmentHistories: [
        { contactEmploymentHistoryId: 'work-1', createdAt },
      ],
      educations: [{ contactEducationId: 'education-1', createdAt }],
    } as unknown as ContactEntity;

    it('reports 0% with every section pending for a new candidate', () => {
      expect(service.calculateProfileCompletion(emptyProfile)).toEqual({
        percentage: 0,
        completedSections: [],
        pendingSections: Object.values(CandidateProfileSectionEnum),
      });
    });

    it('treats null relations as empty', () => {
      const completion = service.calculateProfileCompletion({
        emails: null,
        mobiles: null,
        documents: null,
        employmentHistories: null,
      });

      expect(completion.percentage).toBe(0);
    });

    it('reports 100% when every section is filled in', () => {
      expect(service.calculateProfileCompletion(completeProfile)).toEqual({
        percentage: 100,
        completedSections: Object.values(CandidateProfileSectionEnum),
        pendingSections: [],
      });
    });

    it('computes a partial completion from the filled sections', () => {
      expect(
        service.calculateProfileCompletion({
          ...completeProfile,
          employmentHistories: [],
        }),
      ).toEqual({
        percentage: 67,
        completedSections: [
          CandidateProfileSectionEnum.CONTACT_INFORMATION,
          CandidateProfileSectionEnum.RESUME,
        ],
        pendingSections: [CandidateProfileSectionEnum.WORK_EXPERIENCE],
      });
    });

    it('does not count a non-resume document as a resume', () => {
      const { completedSections } = service.calculateProfileCompletion({
        ...emptyProfile,
        documents: [{ type: ContactDocumentTypeEnum.COVER_LETTER }],
      } as unknown as ContactEntity);

      expect(completedSections).not.toContain(
        CandidateProfileSectionEnum.RESUME,
      );
    });

    it('returns the profile collections, timestamps and completion', async () => {
      repository.findCandidateProfile.mockResolvedValue(
        completeProfile as never,
      );

      const profile = await service.findCandidateProfile('contact-1');

      expect(repository.findCandidateProfile).toHaveBeenCalledWith('contact-1');
      expect(profile.createdAt).toEqual(createdAt);
      expect(profile.employmentHistories).toEqual(
        completeProfile.employmentHistories,
      );
      expect(profile.educations).toEqual(completeProfile.educations);
      expect(profile.documents[0].createdAt).toEqual(createdAt);
      expect(profile.addresses).toEqual([]);
      expect(profile.profileCompletion.percentage).toBe(100);
    });

    it('throws NotFoundException when the contact does not exist', async () => {
      repository.findCandidateProfile.mockResolvedValue(null);

      await expect(
        service.findCandidateProfile('missing'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
