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
import { RoleEntity } from '@/auth/roles/entity';
import { RolesService } from '@/auth/roles/service';
import { SchoolsService } from '@/school/schools/service';
import { FileUploadService } from '@/shared/modules';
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
      ],
    }).compile();

    service = module.get<ContactsService>(ContactsService);
    repository = module.get(ContactRepository);
    rolesService = module.get(RolesService);
    mobileNumbersService = module.get(MobileNumbersService);
    fileUploadService = module.get(FileUploadService);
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
    ])('refuses the profile of %s', async (_, role) => {
      repository.findCandidateProfile.mockResolvedValue({
        ...completeProfile,
        role,
      } as never);

      await expect(
        service.findCandidateProfile('contact-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('throws NotFoundException when the contact does not exist', async () => {
      repository.findCandidateProfile.mockResolvedValue(null);

      await expect(
        service.findCandidateProfile('missing'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('Update candidate profile', () => {
    // The cleanup's read of the saved image, made under the contact's lock.
    const findProfileUrl = jest.fn();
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
    // Whether another contact uses the image, read with the cleanup's lock.
    const isUsedElsewhere = jest.fn();

    beforeEach(() => {
      // The update reads the contact, the cleanup re-reads its image after
      // commit.
      repository.findOneLean.mockResolvedValue({ contact, hasConflict: false });
      findProfileUrl.mockReset();
      isUsedElsewhere.mockReset().mockResolvedValue(false);
      repository.withLockedProfileUrl.mockImplementation(
        async (id, imageUrl, work) => {
          const saved = (await findProfileUrl(id)) as ContactEntity | null;

          return work(
            saved === null
              ? null
              : {
                  profileUrl: saved.profileUrl,
                  usedElsewhere: (await isUsedElsewhere(
                    imageUrl,
                    id,
                  )) as boolean,
                },
          );
        },
      );
      findProfileUrl.mockResolvedValue({
        ...contact,
        profileUrl: 'https://files/new.png',
      });
      repository.updateWithoutRefresh.mockImplementation(
        async (_contact, _dto, _emailsAndMobiles, options) => {
          await options?.onLocked?.(contact, lockManager);
          return;
        },
      );
      repository.findCandidateProfile.mockResolvedValue(contact as never);
      fileUploadService.upload.mockResolvedValue({
        fileUrl: 'https://files/new.png',
      } as never);
      fileUploadService.isInFolder.mockReturnValue(true);
      fileUploadService.isSameFile.mockImplementation((a, b) => a === b);
      repository.findRoleForUpdate.mockResolvedValue({
        roleId: 'candidate-role',
        name: 'Candidate',
      } as RoleEntity);
    });

    describe('an image other contacts may also use', () => {
      // Which contacts have each url, as staff may set one on several.
      let usedBy: Map<string, Set<string>>;

      beforeEach(() => {
        usedBy = new Map([['https://files/old.png', new Set(['contact-1'])]]);
        isUsedElsewhere.mockImplementation((url: string, id: string) =>
          Promise.resolve(
            [...(usedBy.get(url) ?? [])].some((other) => other !== id),
          ),
        );
      });

      it('removes an image only this candidate used once it is replaced', async () => {
        await service.updateCandidateProfile('contact-1', {}, image);

        expect(repository.withLockedProfileUrl).toHaveBeenCalledWith(
          'contact-1',
          'https://files/old.png',
          expect.any(Function),
        );
        expect(fileUploadService.delete.mock.calls).toEqual([
          ['https://files/old.png'],
        ]);
      });

      it('keeps an image another candidate also uses', async () => {
        usedBy.get('https://files/old.png')?.add('contact-2');

        await service.updateCandidateProfile('contact-1', {}, image);

        expect(fileUploadService.delete).not.toHaveBeenCalled();
      });

      it('keeps a shared image until its last user replaces it', async () => {
        const users = usedBy.get('https://files/old.png');
        users?.add('contact-2').add('contact-3');

        // Each of them replaces it in turn.
        for (const id of ['contact-1', 'contact-2', 'contact-3']) {
          const owner = { ...contact, contactId: id };
          repository.findOneLean.mockResolvedValue({
            contact: owner,
            hasConflict: false,
          });
          repository.updateWithoutRefresh.mockImplementation(
            async (_contact, _dto, _emailsAndMobiles, options) => {
              await options?.onLocked?.(owner, lockManager);
              return;
            },
          );

          await service.updateCandidateProfile(id, {}, image);
          users?.delete(id);

          expect(fileUploadService.delete).toHaveBeenCalledTimes(
            id === 'contact-3' ? 1 : 0,
          );
        }
        expect(fileUploadService.delete).toHaveBeenCalledWith(
          'https://files/old.png',
        );
      });

      it('never removes an image outside the candidate folder', async () => {
        fileUploadService.isInFolder.mockReturnValue(false);

        await service.updateCandidateProfile('contact-1', {}, image);

        expect(fileUploadService.delete).not.toHaveBeenCalled();
      });

      it('cleans up nothing when there was no previous image', async () => {
        const withoutImage = { ...contact, profileUrl: null } as ContactEntity;
        repository.updateWithoutRefresh.mockImplementation(
          async (_contact, _dto, _emailsAndMobiles, options) => {
            await options?.onLocked?.(withoutImage, lockManager);
            return;
          },
        );

        await service.updateCandidateProfile('contact-1', {}, image);

        expect(repository.withLockedProfileUrl).not.toHaveBeenCalled();
        expect(isUsedElsewhere).not.toHaveBeenCalled();
        expect(fileUploadService.delete).not.toHaveBeenCalled();
      });

      it('keeps the displaced image after an uncertain commit when another candidate uses it', async () => {
        usedBy.get('https://files/old.png')?.add('contact-2');
        findProfileUrl.mockResolvedValueOnce({
          ...contact,
          profileUrl: 'https://files/new.png',
        });
        repository.updateWithoutRefresh.mockImplementation(
          async (_contact, _dto, _emailsAndMobiles, options) => {
            await options?.onLocked?.(contact, lockManager);
            await options?.onUpdated?.(createMock<EntityManager>(), false);
            throw new Error('connection lost during commit');
          },
        );

        await expect(
          service.updateCandidateProfile('contact-1', {}, image),
        ).rejects.toThrow('connection lost during commit');

        expect(fileUploadService.delete).not.toHaveBeenCalled();
      });
    });

    it('leaves a previous image outside the candidate folder untouched', async () => {
      fileUploadService.isInFolder.mockReturnValue(false);

      await service.updateCandidateProfile('contact-1', {}, image);

      expect(fileUploadService.isInFolder).toHaveBeenCalledWith(
        'https://files/old.png',
        'candidates/contact-1/profile-images',
      );
      expect(fileUploadService.delete).not.toHaveBeenCalled();
    });

    it('keeps the previous image when it was set back on the contact meanwhile', async () => {
      findProfileUrl.mockResolvedValue(contact);

      await service.updateCandidateProfile('contact-1', {}, image);

      expect(findProfileUrl).toHaveBeenLastCalledWith('contact-1');
      expect(fileUploadService.delete).not.toHaveBeenCalled();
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

    it('stores a new image in the candidate folder and removes the old one', async () => {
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
      expect(fileUploadService.delete).toHaveBeenCalledWith(
        'https://files/old.png',
      );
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

      expect(fileUploadService.delete).toHaveBeenCalledWith(
        'https://files/new.png',
      );
      expect(fileUploadService.delete).toHaveBeenCalledTimes(1);
      expect(repository.findCandidateProfile).not.toHaveBeenCalled();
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

    it('removes only the displaced image when the profile refresh fails after commit', async () => {
      repository.findCandidateProfile.mockRejectedValue(
        new Error('refresh failed'),
      );

      await expect(
        service.updateCandidateProfile('contact-1', {}, image),
      ).rejects.toThrow('refresh failed');

      expect(fileUploadService.delete).toHaveBeenCalledTimes(1);
      expect(fileUploadService.delete).toHaveBeenCalledWith(
        'https://files/old.png',
      );
    });

    it('keeps the committed image when the transaction result is uncertain', async () => {
      findProfileUrl.mockResolvedValueOnce({
        ...contact,
        profileUrl: 'https://files/new.png',
      });
      repository.updateWithoutRefresh.mockImplementation(
        async (_contact, _dto, _emailsAndMobiles, options) => {
          await options?.onLocked?.(contact, lockManager);
          await options?.onUpdated?.(createMock<EntityManager>(), false);
          throw new Error('connection lost during commit');
        },
      );

      await expect(
        service.updateCandidateProfile('contact-1', {}, image),
      ).rejects.toThrow('connection lost during commit');

      expect(fileUploadService.delete).toHaveBeenCalledTimes(1);
      expect(fileUploadService.delete).toHaveBeenCalledWith(
        'https://files/old.png',
      );
    });

    describe('when the commit outcome is uncertain', () => {
      const failCommit = () =>
        repository.updateWithoutRefresh.mockImplementation(
          async (_contact, _dto, _emailsAndMobiles, options) => {
            await options?.onLocked?.(contact, lockManager);
            await options?.onUpdated?.(createMock<EntityManager>(), false);
            throw new Error('connection lost during commit');
          },
        );
      const savedUrl = (profileUrl: string) =>
        findProfileUrl.mockResolvedValueOnce({
          ...contact,
          profileUrl,
        });

      beforeEach(failCommit);

      it('removes the original image when a later replacement displaced ours', async () => {
        savedUrl('https://files/later.png');

        await expect(
          service.updateCandidateProfile('contact-1', {}, image),
        ).rejects.toThrow('connection lost during commit');

        expect(fileUploadService.delete.mock.calls).toEqual([
          ['https://files/new.png'],
          ['https://files/old.png'],
        ]);
      });

      it('reads a soft-deleted contact too, keeping the image it holds', async () => {
        savedUrl('https://files/new.png');

        await expect(
          service.updateCandidateProfile('contact-1', {}, image),
        ).rejects.toThrow('connection lost during commit');

        expect(findProfileUrl).toHaveBeenLastCalledWith('contact-1');
        expect(fileUploadService.delete.mock.calls).toEqual([
          ['https://files/old.png'],
        ]);
      });

      it('leaves an unmanaged original image when a later replacement displaced ours', async () => {
        savedUrl('https://files/later.png');
        fileUploadService.isInFolder.mockReturnValue(false);

        await expect(
          service.updateCandidateProfile('contact-1', {}, image),
        ).rejects.toThrow('connection lost during commit');

        expect(fileUploadService.delete.mock.calls).toEqual([
          ['https://files/new.png'],
        ]);
      });

      it('keeps the original image when the update did not commit', async () => {
        savedUrl('https://files/old.png');

        await expect(
          service.updateCandidateProfile('contact-1', {}, image),
        ).rejects.toThrow('connection lost during commit');

        expect(fileUploadService.delete.mock.calls).toEqual([
          ['https://files/new.png'],
        ]);
      });

      it('keeps our image when the saved url is another spelling of it', async () => {
        // e.g. a query suffix: the same stored file.
        fileUploadService.isSameFile.mockImplementation(
          (a, b) => a.split('?')[0] === b.split('?')[0],
        );
        savedUrl('https://files/new.png?v=2');

        await expect(
          service.updateCandidateProfile('contact-1', {}, image),
        ).rejects.toThrow('connection lost during commit');

        expect(fileUploadService.delete.mock.calls).toEqual([
          ['https://files/old.png'],
        ]);
      });

      it('keeps both images when the saved image cannot be read', async () => {
        findProfileUrl.mockRejectedValueOnce(new Error('database down'));

        await expect(
          service.updateCandidateProfile('contact-1', {}, image),
        ).rejects.toThrow('connection lost during commit');

        expect(fileUploadService.delete).not.toHaveBeenCalled();
      });

      it('goes on when an image was already removed by another request', async () => {
        savedUrl('https://files/later.png');
        fileUploadService.delete
          .mockRejectedValueOnce(new Error('file not found'))
          .mockResolvedValueOnce(undefined);

        await expect(
          service.updateCandidateProfile('contact-1', {}, image),
        ).rejects.toThrow('connection lost during commit');

        expect(fileUploadService.delete).toHaveBeenCalledTimes(2);
        expect(fileUploadService.delete).toHaveBeenLastCalledWith(
          'https://files/old.png',
        );
      });
    });

    it('removes each displaced image once over two consecutive replacements', async () => {
      let current = contact;
      // The cleanup reads the image the last update committed.
      findProfileUrl.mockImplementation(() => Promise.resolve(current));
      repository.updateWithoutRefresh.mockImplementation(
        async (_contact, dto, _emailsAndMobiles, options) => {
          await options?.onLocked?.(current, lockManager);
          current = { ...current, ...dto } as ContactEntity;
          return;
        },
      );
      fileUploadService.upload
        .mockResolvedValueOnce({ fileUrl: 'https://files/a.png' } as never)
        .mockResolvedValueOnce({ fileUrl: 'https://files/b.png' } as never);

      await service.updateCandidateProfile('contact-1', {}, image);
      await service.updateCandidateProfile('contact-1', {}, image);

      expect(fileUploadService.delete.mock.calls).toEqual([
        ['https://files/old.png'],
        ['https://files/a.png'],
      ]);
      expect(
        (
          await Promise.all(
            findProfileUrl.mock.results.map(
              (r) => r.value as Promise<ContactEntity>,
            ),
          )
        ).map(({ profileUrl }) => profileUrl),
      ).toEqual(['https://files/a.png', 'https://files/b.png']);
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

    it("refuses to update an employer's profile before uploading", async () => {
      repository.findOneLean.mockResolvedValue({
        contact: { ...contact, role: { name: 'employer' } } as ContactEntity,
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
        updateWith({ ...contact, roleId: 'employer-role' });
        repository.findRoleForUpdate.mockImplementation((roleId) =>
          Promise.resolve({ roleId, name: 'Employer' } as RoleEntity),
        );

        await expectRefused();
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

    it('removes the displaced image while the contact is still locked', async () => {
      let locked = false;
      let removedWhileLocked: boolean | undefined;
      repository.withLockedProfileUrl.mockImplementation(
        async (_id, _imageUrl, work) => {
          locked = true;
          try {
            return await work({
              profileUrl: 'https://files/new.png',
              usedElsewhere: false,
            });
          } finally {
            locked = false;
          }
        },
      );
      fileUploadService.delete.mockImplementation(() => {
        removedWhileLocked = locked;
        return Promise.resolve();
      });

      await service.updateCandidateProfile('contact-1', {}, image);

      expect(fileUploadService.delete).toHaveBeenCalledWith(
        'https://files/old.png',
      );
      expect(removedWhileLocked).toBe(true);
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

  // Checked by the global ValidationPipe before the service runs.
  describe('UpdateCandidateProfileDto mobile', () => {
    const errorsFor = (body: object) =>
      validate(plainToInstance(UpdateCandidateProfileDto, body));

    it.each([
      ['omitted', {}],
      ['a valid number', { mobile: '4155550199' }],
    ])('accepts a mobile %s', async (_, body) => {
      expect(await errorsFor(body)).toEqual([]);
    });

    it.each([
      ['null', { mobile: null }],
      ['not a number', { mobile: 'abc' }],
    ])('rejects a mobile that is %s', async (_, body) => {
      const errors = await errorsFor(body);

      expect(errors.map(({ property }) => property)).toEqual(['mobile']);
    });
  });
});
