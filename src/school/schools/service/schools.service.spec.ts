import { createMock } from '@golevelup/ts-jest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactEntity } from '@/auth/contacts/entity';
import { StaffEntity } from '@/auth/staffs/entity';
import { AddressEntity } from '@/school/addresses/entity';
import { AddressesService } from '@/school/addresses/service';
import { DistrictsService } from '@/school/districts/service';
import { SchoolEntity } from '@/school/schools/entity';
import { SchoolRepository } from '@/school/schools/repository';
import { ProfileCompletion, ProfileSectionEnum } from '@/school/schools/types';
import { SchoolGradeEnum, SchoolLevelEnum } from '@/shared/types';
import { SchoolsService } from './schools.service';

const SCHOOL_ID = '2c115733-0117-4a56-a9ad-79854f41e8b5';
const EMPLOYER_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
const STAFF_ID = '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b';
const DISTRICT_ID = 'f759f5f3-8e13-4ca1-8555-7c3386db6590';

const createAddress = (overrides: Partial<AddressEntity> = {}): AddressEntity =>
  ({
    addressId: 'b1c2d3e4-0000-4000-8000-000000000001',
    addressLine1: '12 Main Street',
    addressLine2: null,
    city: 'Austin',
    state: 'Texas',
    stateCode: null,
    zipCode: '73301',
    country: 'United States',
    location: null,
    ...overrides,
  }) as AddressEntity;

const createSchool = (overrides: Partial<SchoolEntity> = {}): SchoolEntity =>
  ({
    schoolId: SCHOOL_ID,
    name: 'Meridian School',
    description: 'A school for every child',
    website: 'https://meridian.example.com',
    logoUrl: 'https://cdn.example.com/logo.png',
    contactMobile: '9988776633',
    address: createAddress(),
    ...overrides,
  }) as SchoolEntity;

const employer = {
  contactId: EMPLOYER_ID,
  schoolId: SCHOOL_ID,
} as ContactEntity;

const sectionIds = (sections: ProfileCompletion['pendingSections']) =>
  sections.map((section) => section.id);

describe('SchoolsService', () => {
  let service: SchoolsService;

  const schoolRepository = createMock<SchoolRepository>();

  const mockProfile = (
    school: Partial<SchoolEntity> = {},
    teamMemberCount = 1,
  ) => {
    schoolRepository.findWithTeamCount.mockResolvedValue({
      school: createSchool(school),
      teamMemberCount,
    });
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SchoolsService,
        { provide: SchoolRepository, useValue: schoolRepository },
        {
          provide: AddressesService,
          useValue: createMock<AddressesService>(),
        },
        {
          provide: DistrictsService,
          useValue: createMock<DistrictsService>(),
        },
      ],
    }).compile();

    service = module.get<SchoolsService>(SchoolsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const staff = { staffId: STAFF_ID } as StaffEntity;
    const newSchool = {
      districtId: DISTRICT_ID,
      name: 'Meridian School',
      slug: 'meridian-school',
    };

    beforeEach(() => {
      schoolRepository.exists.mockResolvedValue(null);
      schoolRepository.create.mockResolvedValue(createSchool());
    });

    it('stores an explicit null levels as no levels', async () => {
      await service.create({ ...newSchool, levels: null }, staff);

      expect(schoolRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ levels: [] }),
      );
    });

    it('stores no levels when levels are not sent', async () => {
      await service.create(newSchool, staff);

      expect(schoolRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ levels: [] }),
      );
    });

    it('stores the levels sent', async () => {
      await service.create(
        { ...newSchool, levels: [SchoolLevelEnum.MIDDLE] },
        staff,
      );

      expect(schoolRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ levels: [SchoolLevelEnum.MIDDLE] }),
      );
    });
  });

  describe('update', () => {
    beforeEach(() => {
      schoolRepository.findById.mockResolvedValue(createSchool());
      schoolRepository.exists.mockResolvedValue(null);
      schoolRepository.update.mockResolvedValue(createSchool());
    });

    it('clears the levels on an explicit null', async () => {
      await service.update(SCHOOL_ID, { levels: null });

      expect(schoolRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ schoolId: SCHOOL_ID }),
        { levels: [] },
      );
    });

    it('leaves the levels unchanged when they are not sent', async () => {
      await service.update(SCHOOL_ID, { description: 'New description' });

      expect(schoolRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ schoolId: SCHOOL_ID }),
        { description: 'New description', levels: undefined },
      );
    });

    it('stores the levels sent', async () => {
      await service.update(SCHOOL_ID, { levels: [SchoolLevelEnum.HIGH] });

      expect(schoolRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ schoolId: SCHOOL_ID }),
        { levels: [SchoolLevelEnum.HIGH] },
      );
    });
  });

  describe('checkGradeRange', () => {
    it('accepts a range in school order', () => {
      expect(() =>
        service.checkGradeRange(SchoolGradeEnum.PRE_K, SchoolGradeEnum.GRADE_8),
      ).not.toThrow();
    });

    it('accepts a single grade', () => {
      expect(() =>
        service.checkGradeRange(
          SchoolGradeEnum.KINDERGARTEN,
          SchoolGradeEnum.KINDERGARTEN,
        ),
      ).not.toThrow();
    });

    it('compares grade 10 above grade 9, not as text', () => {
      expect(() =>
        service.checkGradeRange(
          SchoolGradeEnum.GRADE_9,
          SchoolGradeEnum.GRADE_10,
        ),
      ).not.toThrow();
    });

    it('rejects a lowest grade above the highest', () => {
      expect(() =>
        service.checkGradeRange(
          SchoolGradeEnum.GRADE_6,
          SchoolGradeEnum.KINDERGARTEN,
        ),
      ).toThrow(BadRequestException);
    });

    it('skips the check when either end is missing', () => {
      expect(() =>
        service.checkGradeRange(SchoolGradeEnum.GRADE_6, null),
      ).not.toThrow();
    });
  });

  describe('update', () => {
    it('checks the new lowest grade against the stored highest grade', async () => {
      schoolRepository.findById.mockResolvedValue(
        createSchool({
          lowestGrade: SchoolGradeEnum.KINDERGARTEN,
          highestGrade: SchoolGradeEnum.GRADE_5,
        }),
      );

      await expect(
        service.update(SCHOOL_ID, { lowestGrade: SchoolGradeEnum.GRADE_6 }),
      ).rejects.toThrow(BadRequestException);
      expect(schoolRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('findPublicBySlug', () => {
    it('returns the listed school with its open jobs count', async () => {
      const school = { ...createSchool(), openJobsCount: 3 };
      schoolRepository.findOnePublicBySlug.mockResolvedValue(school);

      await expect(service.findPublicBySlug('meridian-school')).resolves.toBe(
        school,
      );
      expect(schoolRepository.findOnePublicBySlug).toHaveBeenCalledWith(
        'meridian-school',
      );
    });

    it('throws not found when no listed school has the slug', async () => {
      schoolRepository.findOnePublicBySlug.mockResolvedValue(null);

      await expect(service.findPublicBySlug('unknown')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findEmployerSchool', () => {
    it("returns the employer's school with its address", async () => {
      const school = createSchool();
      schoolRepository.findById.mockResolvedValue(school);

      await expect(service.findEmployerSchool(employer)).resolves.toBe(school);
      expect(schoolRepository.findById).toHaveBeenCalledWith(SCHOOL_ID);
    });

    it('returns null without a lookup when the employer has no school', async () => {
      await expect(
        service.findEmployerSchool({ ...employer, schoolId: null }),
      ).resolves.toBeNull();
      expect(schoolRepository.findById).not.toHaveBeenCalled();
    });
  });

  describe('getProfileCompletion', () => {
    it('returns 100% when every applicable field is complete', async () => {
      mockProfile();

      const result = await service.getProfileCompletion(employer);

      expect(schoolRepository.findWithTeamCount).toHaveBeenCalledWith(
        SCHOOL_ID,
        EMPLOYER_ID,
      );
      expect(result.completionPercentage).toBe(100);
      expect(result.completedFields).toBe(result.totalApplicableFields);
      expect(result.totalApplicableFields).toBeGreaterThan(0);
      expect(result.pendingSections).toEqual([]);
      expect(sectionIds(result.completedSections)).toEqual(
        Object.values(ProfileSectionEnum),
      );
    });

    it('returns 0% with every section pending when the profile is empty', async () => {
      mockProfile(
        {
          name: '',
          description: null,
          website: null,
          logoUrl: null,
          contactMobile: null,
          address: null as unknown as AddressEntity,
        },
        0,
      );

      const result = await service.getProfileCompletion(employer);

      expect(result.completionPercentage).toBe(0);
      expect(result.completedFields).toBe(0);
      expect(result.completedSections).toEqual([]);
      expect(sectionIds(result.pendingSections)).toEqual(
        Object.values(ProfileSectionEnum),
      );
    });

    it('returns 0% without querying when the employer has no school', async () => {
      const result = await service.getProfileCompletion({
        ...employer,
        schoolId: null,
      });

      expect(schoolRepository.findWithTeamCount).not.toHaveBeenCalled();
      expect(result.completionPercentage).toBe(0);
      expect(result.totalApplicableFields).toBeGreaterThan(0);
      expect(result.completedSections).toEqual([]);
    });

    it('returns 0% when the school no longer exists', async () => {
      schoolRepository.findWithTeamCount.mockResolvedValue(null);

      const result = await service.getProfileCompletion(employer);

      expect(result.completionPercentage).toBe(0);
      expect(result.completedFields).toBe(0);
    });

    it('derives the percentage from field counts and rounds it', async () => {
      // 5 of 7 fields complete = 71.43%
      mockProfile({ logoUrl: null }, 0);

      const result = await service.getProfileCompletion(employer);

      expect(result.completedFields).toBe(5);
      expect(result.totalApplicableFields).toBe(7);
      expect(result.completionPercentage).toBe(71);
      expect(sectionIds(result.pendingSections)).toEqual([
        ProfileSectionEnum.COMPANY_LOGO,
        ProfileSectionEnum.TEAM_MEMBERS,
      ]);
    });

    it('keeps a section pending until all of its fields are complete', async () => {
      mockProfile({ website: null });

      const result = await service.getProfileCompletion(employer);
      const basicInfo = result.pendingSections.find(
        (section) => section.id === ProfileSectionEnum.BASIC_INFO,
      );

      expect(basicInfo).toMatchObject({
        isComplete: false,
        completedFields: 2,
        totalFields: 3,
      });
      expect(result.completionPercentage).toBe(86);
    });

    it.each([
      ['name', { name: '   ' }, ProfileSectionEnum.BASIC_INFO],
      ['website', { website: null }, ProfileSectionEnum.BASIC_INFO],
      [
        'invalid website',
        { website: 'not a url' },
        ProfileSectionEnum.BASIC_INFO,
      ],
      ['contact mobile', { contactMobile: '' }, ProfileSectionEnum.BASIC_INFO],
      [
        'description',
        { description: '  ' },
        ProfileSectionEnum.COMPANY_DESCRIPTION,
      ],
      ['logo', { logoUrl: undefined }, ProfileSectionEnum.COMPANY_LOGO],
      [
        'invalid logo',
        { logoUrl: 'uploads/logo' },
        ProfileSectionEnum.COMPANY_LOGO,
      ],
      [
        'missing address record',
        { address: null as unknown as AddressEntity },
        ProfileSectionEnum.OFFICE_LOCATION,
      ],
      [
        'address line 1',
        { address: createAddress({ addressLine1: null }) },
        ProfileSectionEnum.OFFICE_LOCATION,
      ],
      [
        'address city',
        { address: createAddress({ city: '' }) },
        ProfileSectionEnum.OFFICE_LOCATION,
      ],
      [
        'address state',
        { address: createAddress({ state: '' }) },
        ProfileSectionEnum.OFFICE_LOCATION,
      ],
      [
        'address zip code',
        { address: createAddress({ zipCode: ' ' }) },
        ProfileSectionEnum.OFFICE_LOCATION,
      ],
      [
        'address country',
        { address: createAddress({ country: '' }) },
        ProfileSectionEnum.OFFICE_LOCATION,
      ],
    ] as [string, Partial<SchoolEntity>, ProfileSectionEnum][])(
      'marks %s as pending',
      async (_, school, pendingSection) => {
        mockProfile(school);

        const result = await service.getProfileCompletion(employer);

        expect(result.completedFields).toBe(result.totalApplicableFields - 1);
        expect(sectionIds(result.pendingSections)).toEqual([pendingSection]);
      },
    );

    it('marks team members as pending when no other employer is linked', async () => {
      mockProfile({}, 0);

      const result = await service.getProfileCompletion(employer);

      expect(sectionIds(result.pendingSections)).toEqual([
        ProfileSectionEnum.TEAM_MEMBERS,
      ]);
    });

    it('does not require optional address fields', async () => {
      mockProfile({
        address: createAddress({
          addressLine2: null,
          stateCode: null,
          location: null,
        }),
      });

      const result = await service.getProfileCompletion(employer);

      expect(result.completionPercentage).toBe(100);
    });
  });

  describe('summarizeCompletion', () => {
    it('returns 0% when there are no applicable fields', () => {
      expect(service.summarizeCompletion([])).toEqual({
        completionPercentage: 0,
        completedFields: 0,
        totalApplicableFields: 0,
        completedSections: [],
        pendingSections: [],
      });
    });

    it('rounds half up', () => {
      const result = service.summarizeCompletion([
        {
          id: ProfileSectionEnum.BASIC_INFO,
          label: 'Basic information',
          isComplete: false,
          completedFields: 1,
          totalFields: 8,
        },
      ]);

      // 12.5% -> 13%
      expect(result.completionPercentage).toBe(13);
    });
  });
});
