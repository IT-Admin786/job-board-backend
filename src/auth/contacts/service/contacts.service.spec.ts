import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import argon2 from 'argon2';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EntityManager } from 'typeorm';

import { UpdateCandidateProfileDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import { EmailsService } from '@/auth/emails/service';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { ProfileImageCleanupsService } from '@/auth/profile-image-cleanups/service';
import { RoleEntity } from '@/auth/roles/entity';
import { RolesService } from '@/auth/roles/service';
import { SchoolsService } from '@/school/schools/service';
import { FileUploadService } from '@/shared/modules/file-upload';
import {
  CandidateProfileSectionEnum,
  ContactDocumentTypeEnum,
  PreferredContactMethod,
} from '@/shared/types';
import { ContactsService } from './contacts.service';

describe('ContactsService', () => {
  let service: ContactsService;
  let repository: DeepMocked<ContactRepository>;
  let rolesService: DeepMocked<RolesService>;
  let mobileNumbersService: DeepMocked<MobileNumbersService>;
  let fileUploadService: DeepMocked<FileUploadService>;
  let cleanups: DeepMocked<ProfileImageCleanupsService>;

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
        {
          provide: FileUploadService,
          useValue: createMock<FileUploadService>(),
        },
        {
          provide: ProfileImageCleanupsService,
          useValue: createMock<ProfileImageCleanupsService>(),
        },
      ],
    }).compile();

    service = module.get<ContactsService>(ContactsService);
    repository = module.get(ContactRepository);
    rolesService = module.get(RolesService);
    mobileNumbersService = module.get(MobileNumbersService);
    fileUploadService = module.get(FileUploadService);
    cleanups = module.get(ProfileImageCleanupsService);
    repository.findConflict.mockResolvedValue(false);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe.each([
    ['deactivate', expect.any(Date)],
    ['activate', null],
  ] as const)('%s', (method, deactivatedAt) => {
    it('sets only deactivatedAt under the lock, then returns the contact read fresh', async () => {
      const fresh = { contactId: 'contact-1', firstName: 'Renamed' };
      repository.setDeactivatedAt.mockResolvedValue(true);
      repository.findOneById.mockResolvedValue(fresh as ContactEntity);

      await expect(service[method]('contact-1')).resolves.toBe(fresh);
      expect(repository.setDeactivatedAt).toHaveBeenCalledWith(
        'contact-1',
        deactivatedAt,
      );
      expect(
        repository.setDeactivatedAt.mock.invocationCallOrder[0],
      ).toBeLessThan(repository.findOneById.mock.invocationCallOrder[0]);
    });

    it('is a 404 for a missing contact', async () => {
      repository.setDeactivatedAt.mockResolvedValue(false);

      await expect(service[method]('gone')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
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
    const updatedAt = new Date('2026-02-01T00:00:00.000Z');
    const emptyProfile = {
      contactId: 'contact-1',
      role: { name: 'candidate' },
      createdAt,
      updatedAt,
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

    it('keeps contact information pending with emails but no mobile', () => {
      expect(
        service.calculateProfileCompletion({
          ...emptyProfile,
          emails: [{ emailId: 'email-1' }],
        } as unknown as ContactEntity),
      ).toEqual({
        percentage: 0,
        completedSections: [],
        pendingSections: Object.values(CandidateProfileSectionEnum),
      });
    });

    it.each([
      [
        CandidateProfileSectionEnum.CONTACT_INFORMATION,
        {
          emails: [{ emailId: 'email-1' }],
          mobiles: [{ mobileId: 'mobile-1' }],
        },
      ],
      [
        CandidateProfileSectionEnum.RESUME,
        { documents: [{ type: ContactDocumentTypeEnum.RESUME }] },
      ],
      [
        CandidateProfileSectionEnum.WORK_EXPERIENCE,
        { employmentHistories: [{ contactEmploymentHistoryId: 'work-1' }] },
      ],
    ])('reports 33%% with only %s filled in', (section, relations) => {
      const completion = service.calculateProfileCompletion({
        ...emptyProfile,
        ...relations,
      } as unknown as ContactEntity);

      expect(completion).toEqual({
        percentage: 33,
        completedSections: [section],
        pendingSections: Object.values(CandidateProfileSectionEnum).filter(
          (pending) => pending !== section,
        ),
      });
    });

    it('counts a resume among other documents', () => {
      const { completedSections } = service.calculateProfileCompletion({
        ...emptyProfile,
        documents: [
          { type: ContactDocumentTypeEnum.COVER_LETTER },
          { type: ContactDocumentTypeEnum.RESUME },
        ],
      } as unknown as ContactEntity);

      expect(completedSections).toEqual([CandidateProfileSectionEnum.RESUME]);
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

    it('returns every profile collection and both timestamps as loaded', async () => {
      const profile = {
        ...completeProfile,
        languages: [{ contactLanguageId: 'language-1' }],
        references: [{ contactReferenceId: 'reference-1' }],
        certifications: [{ contactCertificationId: 'certification-1' }],
      };
      repository.findCandidateProfile.mockResolvedValue(profile as never);

      const result = await service.findCandidateProfile('contact-1');

      expect(repository.findCandidateProfile).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        ...profile,
        createdAt,
        updatedAt,
        profileCompletion: {
          percentage: 100,
          completedSections: Object.values(CandidateProfileSectionEnum),
          pendingSections: [],
        },
      });
    });

    it('returns the completion of a partially filled profile', async () => {
      repository.findCandidateProfile.mockResolvedValue({
        ...completeProfile,
        documents: [{ type: ContactDocumentTypeEnum.COVER_LETTER }],
      } as never);

      const { profileCompletion } =
        await service.findCandidateProfile('contact-1');

      expect(profileCompletion).toEqual({
        percentage: 67,
        completedSections: [
          CandidateProfileSectionEnum.CONTACT_INFORMATION,
          CandidateProfileSectionEnum.WORK_EXPERIENCE,
        ],
        pendingSections: [CandidateProfileSectionEnum.RESUME],
      });
    });

    it.each([
      ['an employer', { name: 'employer' }],
      ['a contact without a role', undefined],
    ])('returns the profile of %s', async (_, role) => {
      repository.findCandidateProfile.mockResolvedValue({
        ...completeProfile,
        role,
      } as never);

      await expect(
        service.findCandidateProfile('contact-1'),
      ).resolves.toMatchObject({ contactId: completeProfile.contactId });
    });

    it('throws NotFoundException when the contact does not exist', async () => {
      repository.findCandidateProfile.mockResolvedValue(null);

      await expect(
        service.findCandidateProfile('missing'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('Update candidate profile', () => {
    const contact = {
      contactId: 'contact-1',
      roleId: 'candidate-role',
      role: { roleId: 'candidate-role', name: 'Candidate' },
      profileUrl: 'https://files/old.png',
      deactivatedAt: null,
      emails: [],
      mobiles: [],
    } as unknown as ContactEntity;
    const image = { originalname: 'me.png' } as Express.Multer.File;
    // The update's transaction, holding the contact's lock.
    const lockManager = createMock<EntityManager>();
    // Whether the update's transaction is still open.
    let inTransaction = false;

    beforeEach(() => {
      inTransaction = false;
      repository.findOneLean.mockResolvedValue({ contact, hasConflict: false });
      repository.updateWithoutRefresh.mockImplementation(
        async (_contact, _dto, _emailsAndMobiles, options) => {
          inTransaction = true;
          try {
            await options?.onLocked?.(contact, lockManager);
            await options?.onUpdated?.(lockManager, false);
          } finally {
            inTransaction = false;
          }
        },
      );
      repository.findCandidateProfile.mockResolvedValue(contact as never);
      fileUploadService.upload.mockResolvedValue({
        fileUrl: 'https://files/new.png',
      } as never);
      fileUploadService.isSameFile.mockImplementation((a, b) => a === b);
      repository.findRoleForUpdate.mockResolvedValue({
        roleId: 'candidate-role',
        name: 'Candidate',
      } as RoleEntity);
    });

    // Deleting is the cleanup worker's (see ProfileImageCleanupsService);
    // the update only records the displaced image, in its transaction.
    describe('the displaced image', () => {
      it('is recorded for cleanup in the update transaction, then the worker triggered', async () => {
        await service.updateCandidateProfile('contact-1', {}, image);

        expect(cleanups.recordDisplaced).toHaveBeenCalledWith(
          lockManager,
          'https://files/old.png',
          'contact-1',
        );
        expect(
          cleanups.recordDisplaced.mock.invocationCallOrder[0],
        ).toBeLessThan(cleanups.trigger.mock.invocationCallOrder[0]);
        expect(fileUploadService.delete).not.toHaveBeenCalled();
      });

      it('is never deleted while the update transaction is open', async () => {
        let deletedInTransaction = false;
        cleanups.recordDisplaced.mockImplementation(() => {
          deletedInTransaction ||=
            fileUploadService.delete.mock.calls.length > 0;
          return Promise.resolve();
        });

        await service.updateCandidateProfile('contact-1', {}, image);

        expect(cleanups.recordDisplaced).toHaveBeenCalled();
        expect(deletedInTransaction).toBe(false);
        expect(inTransaction).toBe(false);
      });

      it('is not recorded when there was none', async () => {
        repository.updateWithoutRefresh.mockImplementation(
          async (_contact, _dto, _emailsAndMobiles, options) => {
            await options?.onLocked?.(
              { ...contact, profileUrl: null },
              lockManager,
            );
            await options?.onUpdated?.(lockManager, false);
          },
        );

        await service.updateCandidateProfile('contact-1', {}, image);

        expect(cleanups.recordDisplaced).not.toHaveBeenCalled();
      });

      it('is not recorded when it is another spelling of the new image', async () => {
        fileUploadService.isSameFile.mockReturnValue(true);

        await service.updateCandidateProfile('contact-1', {}, image);

        expect(cleanups.recordDisplaced).not.toHaveBeenCalled();
      });

      it('records each displaced image once over two consecutive replacements', async () => {
        let current = contact;
        repository.updateWithoutRefresh.mockImplementation(
          async (_contact, dto, _emailsAndMobiles, options) => {
            await options?.onLocked?.(current, lockManager);
            await options?.onUpdated?.(lockManager, false);
            current = { ...current, ...dto } as ContactEntity;
          },
        );
        fileUploadService.upload
          .mockResolvedValueOnce({ fileUrl: 'https://files/a.png' } as never)
          .mockResolvedValueOnce({ fileUrl: 'https://files/b.png' } as never);

        await service.updateCandidateProfile('contact-1', {}, image);
        await service.updateCandidateProfile('contact-1', {}, image);

        expect(cleanups.recordDisplaced.mock.calls).toEqual([
          [lockManager, 'https://files/old.png', 'contact-1'],
          [lockManager, 'https://files/a.png', 'contact-1'],
        ]);
      });
    });

    it('removes only the uploaded image when the transaction rolls back', async () => {
      repository.updateWithoutRefresh.mockImplementation(
        async (_contact, _dto, _emailsAndMobiles, options) => {
          await options?.onLocked?.(contact, lockManager);
          return Promise.reject(new Error('update rolled back'));
        },
      );

      await expect(
        service.updateCandidateProfile('contact-1', {}, image),
      ).rejects.toThrow('update rolled back');

      expect(fileUploadService.delete.mock.calls).toEqual([
        ['https://files/new.png'],
      ]);
      expect(cleanups.recordDisplaced).not.toHaveBeenCalled();
      expect(cleanups.recordUncertain).not.toHaveBeenCalled();
      expect(repository.findCandidateProfile).not.toHaveBeenCalled();
    });

    describe('when the commit outcome is uncertain', () => {
      beforeEach(() =>
        repository.updateWithoutRefresh.mockImplementation(
          async (_contact, _dto, _emailsAndMobiles, options) => {
            await options?.onLocked?.(contact, lockManager);
            await options?.onUpdated?.(lockManager, false);
            throw new Error('connection lost during commit');
          },
        ),
      );

      it('records both images, so the worker keeps whichever is used', async () => {
        await expect(
          service.updateCandidateProfile('contact-1', {}, image),
        ).rejects.toThrow('connection lost during commit');

        expect(cleanups.recordUncertain).toHaveBeenCalledWith(
          ['https://files/new.png', 'https://files/old.png'],
          'contact-1',
        );
        expect(cleanups.trigger).toHaveBeenCalled();
        expect(fileUploadService.delete).not.toHaveBeenCalled();
      });

      it('records only the new image when there was none before', async () => {
        repository.updateWithoutRefresh.mockImplementation(
          async (_contact, _dto, _emailsAndMobiles, options) => {
            await options?.onLocked?.(
              { ...contact, profileUrl: null },
              lockManager,
            );
            await options?.onUpdated?.(lockManager, false);
            throw new Error('connection lost during commit');
          },
        );

        await expect(
          service.updateCandidateProfile('contact-1', {}, image),
        ).rejects.toThrow('connection lost during commit');

        expect(cleanups.recordUncertain).toHaveBeenCalledWith(
          ['https://files/new.png'],
          'contact-1',
        );
      });

      it('keeps both images, reporting the update error, when they cannot be recorded', async () => {
        cleanups.recordUncertain.mockRejectedValue(new Error('database down'));

        await expect(
          service.updateCandidateProfile('contact-1', {}, image),
        ).rejects.toThrow('connection lost during commit');

        expect(fileUploadService.delete).not.toHaveBeenCalled();
      });
    });

    it('saves the fields without touching the image when none is sent', async () => {
      await service.updateCandidateProfile('contact-1', { firstName: 'Jo' });

      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expect(repository.updateWithoutRefresh).toHaveBeenCalledWith(
        contact,
        { firstName: 'Jo' },
        { mobiles: undefined },
        expect.any(Object),
      );
      expect(fileUploadService.delete).not.toHaveBeenCalled();
    });

    it('stores a new image in the candidate folder and saves its url', async () => {
      await service.updateCandidateProfile('contact-1', {}, image);

      expect(fileUploadService.upload).toHaveBeenCalledWith(
        image,
        'candidates/contact-1/profile-images',
      );
      expect(repository.updateWithoutRefresh).toHaveBeenCalledWith(
        contact,
        { profileUrl: 'https://files/new.png' },
        { mobiles: undefined },
        expect.any(Object),
      );
    });

    it('rejects mobile: null before changing anything', async () => {
      await expect(
        service.updateCandidateProfile('contact-1', {
          mobile: null,
        } as unknown as UpdateCandidateProfileDto),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(repository.findOneLean).not.toHaveBeenCalled();
      expect(repository.updateWithoutRefresh).not.toHaveBeenCalled();
    });

    it('keeps the recorded cleanup when the profile refresh fails after commit', async () => {
      repository.findCandidateProfile.mockRejectedValue(
        new Error('refresh failed'),
      );

      await expect(
        service.updateCandidateProfile('contact-1', {}, image),
      ).rejects.toThrow('refresh failed');

      expect(cleanups.recordDisplaced).toHaveBeenCalledTimes(1);
      expect(cleanups.trigger).toHaveBeenCalled();
      expect(fileUploadService.delete).not.toHaveBeenCalled();
    });

    it('refuses the update when the contact was deactivated before it was locked', async () => {
      repository.updateWithoutRefresh.mockImplementation(
        async (_contact, _dto, _emailsAndMobiles, options) => {
          await options?.onLocked?.(
            { ...contact, deactivatedAt: new Date() },
            lockManager,
          );
          await options?.onUpdated?.(createMock<EntityManager>(), false);
        },
      );

      await expect(
        service.updateCandidateProfile('contact-1', { firstName: 'Jo' }, image),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(fileUploadService.delete.mock.calls).toEqual([
        ['https://files/new.png'],
      ]);
    });

    it('updates mobile and location in one transaction, syncing the primary first', async () => {
      const manager = createMock<EntityManager>();
      const location = {
        city: 'Brooklyn',
        state: 'New York',
        zipCode: '11201',
      };
      repository.updateWithoutRefresh.mockImplementation(
        async (_contact, _dto, _emailsAndMobiles, options) => {
          await options?.onRemoveEmailsAndMobiles?.(manager, {
            emailIds: [],
            mobileIds: ['old-mobile'],
          });
          await options?.onCreateEmailsAndMobiles?.(manager, contact, {
            mobiles: ['9175550184'],
          });
          await options?.onUpdated?.(manager, true);
        },
      );

      await service.updateCandidateProfile('contact-1', {
        mobile: '9175550184',
        ...location,
      });

      expect(repository.updateWithoutRefresh).toHaveBeenCalledTimes(1);
      expect(mobileNumbersService.hasMobiles).not.toHaveBeenCalled();
      expect(mobileNumbersService.syncPrimary).toHaveBeenCalledTimes(1);
      expect(repository.saveCandidateLocation).toHaveBeenCalledTimes(1);
      expect(repository.saveCandidateLocation).toHaveBeenCalledWith(
        manager,
        'contact-1',
        location,
      );
      expect(repository.findCandidateProfile).toHaveBeenCalledTimes(1);
      expect(
        repository.findCandidateProfile.mock.invocationCallOrder[0],
      ).toBeGreaterThan(
        repository.saveCandidateLocation.mock.invocationCallOrder[0],
      );
    });

    it('changes neither mobile nor location when the update fails', async () => {
      repository.updateWithoutRefresh.mockRejectedValue(
        new Error('update rolled back'),
      );

      await expect(
        service.updateCandidateProfile('contact-1', {
          mobile: '9175550184',
          city: 'Brooklyn',
          state: 'New York',
          zipCode: '11201',
        }),
      ).rejects.toThrow('update rolled back');

      expect(mobileNumbersService.createMany).not.toHaveBeenCalled();
      expect(mobileNumbersService.syncPrimary).not.toHaveBeenCalled();
      expect(repository.saveCandidateLocation).not.toHaveBeenCalled();
      expect(repository.findCandidateProfile).not.toHaveBeenCalled();
    });

    it('synchronizes the primary mobile once after removing and adding numbers', async () => {
      const manager = createMock<EntityManager>();
      const mobile = '9175550184';
      repository.updateWithoutRefresh.mockImplementation(
        async (_contact, _dto, _emailsAndMobiles, options) => {
          await options?.onRemoveEmailsAndMobiles?.(manager, {
            emailIds: [],
            mobileIds: ['old-mobile'],
          });
          await options?.onCreateEmailsAndMobiles?.(manager, contact, {
            mobiles: [mobile],
          });
          await options?.onUpdated?.(manager, true);
        },
      );

      const result = await service.updateCandidateProfile('contact-1', {
        mobile,
      });

      expect(mobileNumbersService.deleteMany).toHaveBeenCalledWith(
        ['old-mobile'],
        manager,
        { syncPrimary: false, contactId: 'contact-1' },
      );
      expect(mobileNumbersService.createMany).toHaveBeenCalledWith(
        { contactId: 'contact-1', mobiles: [mobile], verified: false },
        manager,
        { syncPrimary: false, hasMobiles: false, checked: true },
      );
      expect(mobileNumbersService.syncPrimary).toHaveBeenCalledTimes(1);
      // The update already holds the contact's lock.
      expect(mobileNumbersService.syncPrimary).toHaveBeenCalledWith(
        'contact-1',
        manager,
        { locked: true },
      );
      expect(
        mobileNumbersService.syncPrimary.mock.invocationCallOrder[0],
      ).toBeGreaterThan(
        mobileNumbersService.createMany.mock.invocationCallOrder[0],
      );
      expect(result).toEqual({
        ...contact,
        profileCompletion: service.calculateProfileCompletion(contact),
      });
    });

    it.each(['city', 'state'])(
      'rejects a blank %s in request validation',
      async (field) => {
        const dto = plainToInstance(UpdateCandidateProfileDto, {
          city: 'Brooklyn',
          state: 'New York',
          zipCode: '11201',
          [field]: '   ',
        });

        const errors = await validate(dto);

        expect(errors.map((error) => error.property)).toEqual([field]);
      },
    );

    describe('mobile in request validation', () => {
      // Same options as the global pipe in main.ts.
      const pipe = new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      });
      const validateBody = (body: object) =>
        pipe.transform(body, {
          type: 'body',
          metatype: UpdateCandidateProfileDto,
        }) as Promise<UpdateCandidateProfileDto>;

      it('accepts a request without mobile', async () => {
        await expect(validateBody({ firstName: 'Jo' })).resolves.toEqual({
          firstName: 'Jo',
        });
      });

      it('accepts a valid mobile', async () => {
        await expect(validateBody({ mobile: '9175550184' })).resolves.toEqual({
          mobile: '9175550184',
        });
      });

      it.each([
        ['null', null],
        ['empty', ''],
        ['not numeric', '91755abc84'],
        ['too short', '123'],
      ])('rejects a %s mobile with a 400', async (_, mobile) => {
        await expect(validateBody({ mobile })).rejects.toBeInstanceOf(
          BadRequestException,
        );
      });
    });

    it('rejects a partial location before changing anything', async () => {
      await expect(
        service.updateCandidateProfile('contact-1', {
          city: 'Brooklyn',
          state: 'New York',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(repository.updateWithoutRefresh).not.toHaveBeenCalled();
    });

    it('saves the location and contact method in the same update', async () => {
      const location = {
        city: 'Brooklyn',
        state: 'New York',
        zipCode: '11201',
      };
      repository.updateWithoutRefresh.mockImplementation(
        async (_contact, _dto, _emailsAndMobiles, options) => {
          await options?.onLocked?.(contact, lockManager);
          await options?.onUpdated?.('manager' as never, false);
        },
      );

      await service.updateCandidateProfile('contact-1', {
        ...location,
        preferredContactMethod: PreferredContactMethod.EMAIL,
      });

      expect(repository.updateWithoutRefresh).toHaveBeenCalledWith(
        contact,
        { preferredContactMethod: PreferredContactMethod.EMAIL },
        { mobiles: undefined },
        expect.any(Object),
      );
      expect(repository.saveCandidateLocation).toHaveBeenCalledWith(
        'manager',
        'contact-1',
        location,
      );
    });

    it('does not touch the address when no location is sent', async () => {
      await service.updateCandidateProfile('contact-1', { firstName: 'Jo' });

      expect(
        repository.updateWithoutRefresh.mock.calls[0][3]?.onUpdated,
      ).toBeUndefined();
    });

    it("updates an employer's profile, image and location", async () => {
      const employer = {
        ...contact,
        roleId: 'employer-role',
        role: { roleId: 'employer-role', name: 'Employer' },
      } as ContactEntity;
      const location = { city: 'Brooklyn', state: 'NY', zipCode: '11201' };
      repository.findOneLean.mockResolvedValue({
        contact: employer,
        hasConflict: false,
      });
      repository.findRoleForUpdate.mockResolvedValue(employer.role);
      repository.updateWithoutRefresh.mockImplementation(
        async (_contact, _dto, _emailsAndMobiles, options) => {
          await options?.onLocked?.(employer, lockManager);
          await options?.onUpdated?.(lockManager, false);
        },
      );
      repository.findCandidateProfile.mockResolvedValue(employer as never);

      await expect(
        service.updateCandidateProfile(
          'contact-1',
          // Another case of the same id.
          { contactId: 'CONTACT-1', firstName: 'Jo', ...location },
          image,
          true,
        ),
      ).resolves.toMatchObject({ contactId: 'contact-1' });

      expect(repository.updateWithoutRefresh).toHaveBeenCalledWith(
        employer,
        { firstName: 'Jo', profileUrl: 'https://files/new.png' },
        { mobiles: undefined },
        expect.any(Object),
      );
      expect(repository.saveCandidateLocation).toHaveBeenCalledWith(
        lockManager,
        'contact-1',
        location,
      );
    });

    // The candidate's session ended and an employer's took over.
    it('refuses to save a form loaded for another account', async () => {
      await expect(
        service.updateCandidateProfile(
          'contact-1',
          { contactId: 'contact-2', firstName: 'Jo' },
          image,
        ),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(repository.findOneLean).not.toHaveBeenCalled();
      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expect(repository.updateWithoutRefresh).not.toHaveBeenCalled();
    });

    it('refuses an employer update without contactId', async () => {
      repository.findOneLean.mockResolvedValue({
        contact: { ...contact, role: { name: 'Employer' } } as ContactEntity,
        hasConflict: false,
      });

      await expect(
        service.updateCandidateProfile(
          'contact-1',
          { firstName: 'Jo' },
          image,
          true,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expect(repository.updateWithoutRefresh).not.toHaveBeenCalled();
    });

    it('refuses an employer update from a candidate session', async () => {
      repository.findOneLean.mockResolvedValue({
        contact: { ...contact, role: { name: 'Employer' } } as ContactEntity,
        hasConflict: false,
      });

      await expect(
        service.updateCandidateProfile(
          'contact-1',
          { contactId: 'contact-1', firstName: 'Jo' },
          image,
          false,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expect(repository.updateWithoutRefresh).not.toHaveBeenCalled();
    });

    it.each([
      ['another role', { name: 'staff' }],
      ['no role', undefined],
    ])('refuses a contact with %s before uploading', async (_, role) => {
      repository.findOneLean.mockResolvedValue({
        contact: { ...contact, role } as ContactEntity,
        hasConflict: true,
      });

      await expect(
        service.updateCandidateProfile('contact-1', { firstName: 'Jo' }, image),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expect(repository.updateWithoutRefresh).not.toHaveBeenCalled();
    });

    describe('role checked again under lock', () => {
      const updateWith = (current: ContactEntity) =>
        repository.updateWithoutRefresh.mockImplementation(
          async (_contact, _dto, _emailsAndMobiles, options) => {
            await options?.onLocked?.(current, lockManager);
            await options?.onUpdated?.(createMock<EntityManager>(), false);
          },
        );
      const expectRefused = async () => {
        await expect(
          service.updateCandidateProfile(
            'contact-1',
            {
              firstName: 'Jo',
              city: 'Brooklyn',
              state: 'NY',
              zipCode: '11201',
            },
            image,
          ),
        ).rejects.toBeInstanceOf(ForbiddenException);

        // Rolled back: the uploaded image is removed, the old one kept, and
        // the location is never written.
        expect(fileUploadService.delete.mock.calls).toEqual([
          ['https://files/new.png'],
        ]);
        expect(repository.saveCandidateLocation).not.toHaveBeenCalled();
      };

      it('reads the role in the update transaction', async () => {
        await service.updateCandidateProfile('contact-1', { firstName: 'Jo' });

        expect(repository.findRoleForUpdate).toHaveBeenCalledWith(
          'candidate-role',
          lockManager,
        );
      });

      it('refuses a contact moved to another role before it was locked', async () => {
        updateWith({ ...contact, roleId: 'staff-role' });
        repository.findRoleForUpdate.mockImplementation((roleId) =>
          Promise.resolve({ roleId, name: 'Staff' } as RoleEntity),
        );

        await expectRefused();
      });

      describe('when the contact became an employer before it was locked', () => {
        beforeEach(() => {
          updateWith({ ...contact, roleId: 'employer-role' });
          repository.findRoleForUpdate.mockResolvedValue({
            roleId: 'employer-role',
            name: 'Employer',
          } as RoleEntity);
        });

        it('refuses a candidate session', async () => {
          await expectRefused();
        });

        it('refuses an employer session without contactId', async () => {
          await expect(
            service.updateCandidateProfile(
              'contact-1',
              { firstName: 'Jo' },
              image,
              true,
            ),
          ).rejects.toBeInstanceOf(BadRequestException);

          expect(fileUploadService.delete.mock.calls).toEqual([
            ['https://files/new.png'],
          ]);
        });

        it('accepts an employer session with contactId', async () => {
          await expect(
            service.updateCandidateProfile(
              'contact-1',
              { contactId: 'contact-1', firstName: 'Jo' },
              undefined,
              true,
            ),
          ).resolves.toMatchObject({ contactId: 'contact-1' });
        });
      });

      it('refuses a role renamed before the update', async () => {
        repository.findRoleForUpdate.mockResolvedValue({
          roleId: 'candidate-role',
          name: 'Staff',
        } as RoleEntity);

        await expectRefused();
      });

      it('refuses a role soft-deleted before the update', async () => {
        repository.findRoleForUpdate.mockResolvedValue(null);

        await expectRefused();
      });

      it('does not refuse the committed update when the role changes after commit', async () => {
        repository.findCandidateProfile.mockResolvedValue({
          ...contact,
          role: { roleId: 'candidate-role', name: 'Staff' },
        } as never);

        await expect(
          service.updateCandidateProfile('contact-1', { firstName: 'Jo' }),
        ).resolves.toMatchObject({ contactId: 'contact-1' });
      });
    });

    it('rejects a mobile owned by another contact before uploading', async () => {
      repository.findOneLean.mockResolvedValue({ contact, hasConflict: true });

      await expect(
        service.updateCandidateProfile(
          'contact-1',
          { mobile: '9175550184' },
          image,
        ),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(fileUploadService.upload).not.toHaveBeenCalled();
      // Checked in the contact read: no separate conflict query.
      expect(repository.findOneLean).toHaveBeenCalledWith('contact-1', {
        mobiles: ['9175550184'],
        linkedinUrl: undefined,
      });
      expect(repository.findConflict).not.toHaveBeenCalled();
    });
  });

  // Staff may set any url, an image another contact uses or one waiting to
  // be deleted included (see ProfileImageCleanupsService).
  describe('profileUrl set by staff', () => {
    const contact = {
      contactId: 'contact-1',
      roleId: 'role-1',
      profileUrl: 'https://files/old.png',
      deactivatedAt: null,
      dndAt: null,
    } as ContactEntity;
    const manager = createMock<EntityManager>();

    beforeEach(() => {
      repository.findOneById.mockResolvedValue(contact);
      fileUploadService.isSameFile.mockImplementation((a, b) => a === b);
      repository.update.mockImplementation(
        async (_contact, _dto, _emailsAndMobiles, options) => {
          await options?.onLocked?.(contact, manager);
          await options?.onUpdated?.(manager, false);
          return contact;
        },
      );
    });

    it('reserves the new image and records the displaced one in the update', async () => {
      await service.update('contact-1', {
        profileUrl: 'https://files/shared.png',
      });

      expect(cleanups.reserveForAssignment).toHaveBeenCalledWith(
        manager,
        'https://files/shared.png',
      );
      expect(cleanups.recordDisplaced).toHaveBeenCalledWith(
        manager,
        'https://files/old.png',
        'contact-1',
      );
      expect(cleanups.trigger).toHaveBeenCalled();
    });

    it('records the image when profileUrl is cleared', async () => {
      await service.update('contact-1', { profileUrl: null } as never);

      expect(cleanups.reserveForAssignment).not.toHaveBeenCalled();
      expect(cleanups.recordDisplaced).toHaveBeenCalledWith(
        manager,
        'https://files/old.png',
        'contact-1',
      );
    });

    it('is refused while the image is being deleted', async () => {
      cleanups.reserveForAssignment.mockRejectedValue(
        new ConflictException('This image is being deleted; upload it again'),
      );

      await expect(
        service.update('contact-1', { profileUrl: 'https://files/gone.png' }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(cleanups.recordDisplaced).not.toHaveBeenCalled();
    });

    it('leaves images alone when profileUrl is not sent', async () => {
      await service.update('contact-1', { firstName: 'Jo' });

      expect(repository.update).toHaveBeenCalledWith(contact, {
        firstName: 'Jo',
        deactivatedAt: null,
        dndAt: null,
      });
      expect(cleanups.trigger).not.toHaveBeenCalled();
    });

    it('reserves the url of a contact created with one, in its transaction', async () => {
      repository.create.mockImplementation(
        async (_dto, _emailsAndMobiles, options) => {
          await options?.onBeforeCreate?.(manager);
          return contact;
        },
      );

      await service.create({
        firstName: 'Jo',
        roleId: 'role-1',
        profileUrl: 'https://files/shared.png',
      });

      expect(cleanups.reserveForAssignment).toHaveBeenCalledWith(
        manager,
        'https://files/shared.png',
      );
    });
  });
});
