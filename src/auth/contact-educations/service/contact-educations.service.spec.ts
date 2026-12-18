import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEducationRepository } from '@/auth/contact-educations/repository';
import { ContactsService } from '@/auth/contacts/service';
import { SchoolTypeEntity } from '@/common/school-types/entity';
import { SchoolTypesService } from '@/common/school-types/service';
import { EducationLevel } from '@/shared/types';
import { ContactEducationsService } from './contact-educations.service';

const CONTACT_ID = 'contact-1';
const OTHER_CONTACT_ID = 'contact-2';
const EDUCATION_ID = 'education-1';
const SCHOOL_TYPE_ID = 'school-type-1';

function education(
  overrides: Partial<ContactEducationEntity> = {},
): ContactEducationEntity {
  return {
    contactEducationId: EDUCATION_ID,
    contactId: CONTACT_ID,
    educationLevel: EducationLevel.GRADUATE,
    nameOfSchool: 'State University',
    typeOfSchoolId: SCHOOL_TYPE_ID,
    typeOfSchool: 'University',
    degree: 'M.Ed.',
    gpa: '3.8',
    address: 'Austin',
    state: 'Texas',
    graduationDate: '2020-05-30',
    isCurrentlyPersuing: false,
    ...overrides,
  } as ContactEducationEntity;
}

describe('ContactEducationsService', () => {
  let service: ContactEducationsService;
  let repository: DeepMocked<ContactEducationRepository>;
  let contactsService: DeepMocked<ContactsService>;
  let schoolTypesService: DeepMocked<SchoolTypesService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactEducationsService,
        {
          provide: ContactEducationRepository,
          useValue: createMock<ContactEducationRepository>(),
        },
        { provide: ContactsService, useValue: createMock<ContactsService>() },
        {
          provide: SchoolTypesService,
          useValue: createMock<SchoolTypesService>(),
        },
      ],
    }).compile();

    service = module.get(ContactEducationsService);
    repository = module.get(ContactEducationRepository);
    contactsService = module.get(ContactsService);
    schoolTypesService = module.get(SchoolTypesService);

    repository.create.mockImplementation((dto) =>
      Promise.resolve(dto as ContactEducationEntity),
    );
    repository.update.mockImplementation((entity, dto) =>
      Promise.resolve({ ...entity, ...dto } as ContactEducationEntity),
    );
    repository.findCurrentlyPursuing.mockResolvedValue(null);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createForContact', () => {
    const dto = {
      educationLevel: EducationLevel.GRADUATE,
      nameOfSchool: 'State University',
    };

    it('creates the education for the session contact', async () => {
      await service.createForContact(CONTACT_ID, dto);

      expect(contactsService.findOneById).toHaveBeenCalledWith(CONTACT_ID);
      expect(repository.create).toHaveBeenCalledWith({
        ...dto,
        contactId: CONTACT_ID,
        typeOfSchool: null,
      });
    });

    it('stores the name of the school type', async () => {
      schoolTypesService.findById.mockResolvedValue({
        name: 'University',
      } as SchoolTypeEntity);

      await service.createForContact(CONTACT_ID, {
        ...dto,
        typeOfSchoolId: SCHOOL_TYPE_ID,
      });

      expect(schoolTypesService.findById).toHaveBeenCalledWith(SCHOOL_TYPE_ID);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ typeOfSchool: 'University' }),
      );
    });

    it('rejects a second currently pursuing education', async () => {
      repository.findCurrentlyPursuing.mockResolvedValue(education());

      await expect(
        service.createForContact(CONTACT_ID, {
          ...dto,
          isCurrentlyPersuing: true,
        }),
      ).rejects.toThrow(ConflictException);
      expect(repository.findCurrentlyPursuing).toHaveBeenCalledWith(
        CONTACT_ID,
        undefined,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('updateForContact', () => {
    it('updates the contact’s own education', async () => {
      const existing = education();
      repository.findById.mockResolvedValue(existing);

      await service.updateForContact(CONTACT_ID, EDUCATION_ID, {
        degree: 'Ph.D.',
      });

      expect(repository.findById).toHaveBeenCalledWith(EDUCATION_ID);
      expect(repository.update).toHaveBeenCalledWith(existing, {
        degree: 'Ph.D.',
      });
    });

    it('reports a missing education as not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.updateForContact(CONTACT_ID, EDUCATION_ID, {}),
      ).rejects.toThrow('Education not found for this candidate');
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('reports another contact’s education as not found', async () => {
      repository.findById.mockResolvedValue(
        education({ contactId: OTHER_CONTACT_ID }),
      );

      await expect(
        service.updateForContact(CONTACT_ID, EDUCATION_ID, { degree: 'X' }),
      ).rejects.toThrow('Education not found for this candidate');
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('rejects an unknown school type', async () => {
      repository.findById.mockResolvedValue(education());
      schoolTypesService.findById.mockRejectedValue(
        new NotFoundException('School type not found'),
      );

      await expect(
        service.updateForContact(CONTACT_ID, EDUCATION_ID, {
          typeOfSchoolId: SCHOOL_TYPE_ID,
        }),
      ).rejects.toThrow(NotFoundException);
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('checks currently pursuing against the contact’s other educations', async () => {
      repository.findById.mockResolvedValue(education());
      repository.findCurrentlyPursuing.mockResolvedValue(
        education({ contactEducationId: 'education-2' }),
      );

      await expect(
        service.updateForContact(CONTACT_ID, EDUCATION_ID, {
          isCurrentlyPersuing: true,
        }),
      ).rejects.toThrow(ConflictException);
      expect(repository.findCurrentlyPursuing).toHaveBeenCalledWith(
        CONTACT_ID,
        EDUCATION_ID,
      );
    });
  });

  describe('applyUpdate: nullable fields', () => {
    it('leaves omitted fields out of the update', async () => {
      await service.applyUpdate(education(), {});

      expect(repository.update).toHaveBeenCalledWith(expect.anything(), {});
      expect(schoolTypesService.findById).not.toHaveBeenCalled();
    });

    it('saves an explicit null for nullable fields', async () => {
      const saved = await service.applyUpdate(education(), {
        degree: null,
        gpa: null,
        address: null,
        state: null,
        graduationDate: null,
        isCurrentlyPersuing: null,
      });

      expect(saved).toMatchObject({
        degree: null,
        gpa: null,
        address: null,
        state: null,
        graduationDate: null,
        isCurrentlyPersuing: null,
        nameOfSchool: 'State University',
        educationLevel: EducationLevel.GRADUATE,
      });
    });

    it('unlinks the school type and its name with null', async () => {
      const saved = await service.applyUpdate(education(), {
        typeOfSchoolId: null,
      });

      expect(schoolTypesService.findById).not.toHaveBeenCalled();
      expect(saved.typeOfSchoolId).toBeNull();
      expect(saved.typeOfSchool).toBeNull();
    });
  });
});
