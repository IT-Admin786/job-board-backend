import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isURL } from 'class-validator';

import { ContactEntity } from '@/auth/contacts/entity';
import { StaffEntity } from '@/auth/staffs/entity';
import { slugify } from '@/database/utils/slugify';
import { AddressesService } from '@/school/addresses/service';
import { DistrictsService } from '@/school/districts/service';
import {
  CreateEmployerSchoolDto,
  CreateSchoolDto,
  FindSchoolDto,
  FindSchoolPublicDto,
  UpdateSchoolDto,
} from '@/school/schools/dto';
import { SchoolRepository } from '@/school/schools/repository';
import {
  ProfileCompletion,
  ProfileSectionCompletion,
  ProfileSectionDefinition,
  ProfileSectionEnum,
  SchoolFindOne,
} from '@/school/schools/types';
import { SchoolGradeEnum } from '@/shared/types';
import { handleForeignKeyNotFound } from '@/shared/utils';

const isFilled = (value: string | null | undefined) =>
  typeof value === 'string' && value.trim().length > 0;

// Same check as UrlField (IsUrl) on CreateSchoolDto / UpdateSchoolDto.
const isValidUrl = (value: string | null | undefined) =>
  isFilled(value) && isURL(value!.trim());

// Every field here counts towards the completion percentage. Optional parts
// of the address (address line 2, state code, geo location) are not
// required by the address model and so are not checked.
const PROFILE_SECTIONS: ProfileSectionDefinition[] = [
  {
    id: ProfileSectionEnum.BASIC_INFO,
    label: 'Basic information',
    fields: [
      { key: 'name', isComplete: ({ school }) => isFilled(school.name) },
      {
        key: 'website',
        isComplete: ({ school }) => isValidUrl(school.website),
      },
      {
        key: 'contact_mobile',
        isComplete: ({ school }) => isFilled(school.contactMobile),
      },
    ],
  },
  {
    id: ProfileSectionEnum.COMPANY_DESCRIPTION,
    label: 'Company description',
    fields: [
      {
        key: 'description',
        isComplete: ({ school }) => isFilled(school.description),
      },
    ],
  },
  {
    id: ProfileSectionEnum.COMPANY_LOGO,
    label: 'Company logo',
    fields: [
      {
        key: 'logo_url',
        isComplete: ({ school }) => isValidUrl(school.logoUrl),
      },
    ],
  },
  {
    id: ProfileSectionEnum.OFFICE_LOCATION,
    label: 'Office location',
    fields: [
      {
        // address is null when address_id is unset or points at a missing
        // or soft-deleted address.
        key: 'address',
        isComplete: ({ school }) =>
          school.address != null &&
          isFilled(school.address.addressLine1) &&
          isFilled(school.address.city) &&
          isFilled(school.address.state) &&
          isFilled(school.address.zipCode) &&
          isFilled(school.address.country),
      },
    ],
  },
  {
    id: ProfileSectionEnum.TEAM_MEMBERS,
    label: 'Team members',
    fields: [
      {
        key: 'team_members',
        isComplete: ({ teamMemberCount }) => teamMemberCount > 0,
      },
    ],
  },
];

@Injectable()
export class SchoolsService {
  constructor(
    private readonly schoolRepository: SchoolRepository,
    private readonly addressService: AddressesService,
    private readonly districtService: DistrictsService,
  ) {}

  async count(dto: FindSchoolDto) {
    return await this.schoolRepository.count(dto);
  }

  async findAll(dto: FindSchoolDto) {
    const [schools, total] = await this.schoolRepository.findAll(dto);

    return { data: schools, total };
  }

  async findAllForEmployers(dto: FindSchoolDto, employerId: string) {
    const [schools, total] = await this.schoolRepository.findAll({
      ...dto,
      employerId,
    });

    return { data: schools, total };
  }

  async findAllPublic(dto: FindSchoolPublicDto) {
    const [schools, total] = await this.schoolRepository.findAllPublic(dto);

    return { data: schools, total };
  }

  async getPublicSummary() {
    return this.schoolRepository.getPublicSummary();
  }

  async findPublicBySlug(slug: string) {
    const school = await this.schoolRepository.findOnePublicBySlug(slug);

    if (school == null) {
      throw new NotFoundException('School not found');
    }

    return school;
  }

  async findById(schoolId: string) {
    const school = await this.schoolRepository.findById(schoolId);

    if (school == null) {
      throw new NotFoundException('School not found');
    }

    return school;
  }

  // null when the employer isn't linked to a school yet.
  async findEmployerSchool(employer: ContactEntity) {
    if (employer.schoolId == null) return null;

    return await this.schoolRepository.findById(employer.schoolId);
  }

  // An employer without a school has every applicable field pending.
  async getProfileCompletion(
    employer: ContactEntity,
  ): Promise<ProfileCompletion> {
    const profile =
      employer.schoolId != null
        ? await this.schoolRepository.findWithTeamCount(
            employer.schoolId,
            employer.contactId,
          )
        : null;

    const sections: ProfileSectionCompletion[] = PROFILE_SECTIONS.map(
      (section) => {
        const completedFields =
          profile != null
            ? section.fields.filter((field) => field.isComplete(profile)).length
            : 0;
        const totalFields = section.fields.length;

        return {
          id: section.id,
          label: section.label,
          isComplete: totalFields > 0 && completedFields === totalFields,
          completedFields,
          totalFields,
        };
      },
    );

    return this.summarizeCompletion(sections);
  }

  async findByIds(schoolIds: string[]) {
    if (schoolIds.length === 0) return [];

    const schools = await this.schoolRepository.findByIds(schoolIds);

    if (schools.length !== schoolIds.length) {
      throw new NotFoundException('Some schools were not found');
    }

    return schools;
  }

  // Schools staff add are verified straight away.
  async create(dto: CreateSchoolDto, staff: StaffEntity) {
    await this.checkExistingSchool({ name: dto.name });
    this.checkGradeRange(dto.lowestGrade, dto.highestGrade);

    return await this.schoolRepository.create({
      ...dto,
      // The levels column is NOT NULL: an explicit null means no levels.
      levels: dto.levels ?? [],
      verifiedAt: new Date(),
      createdBy: staff.staffId,
    });
  }

  // Unverified until staff review it. Many schools share a name, so only the
  // slug has to be unique.
  async createForEmployer(
    dto: CreateEmployerSchoolDto,
    employer: ContactEntity,
  ) {
    await handleForeignKeyNotFound(
      () => this.districtService.findById(dto.districtId),
      'District not found',
    );

    const slug = await this.generateUniqueSlug(dto.name);
    const address = await this.addressService.create(dto.address);
    const school = await this.schoolRepository.create({
      name: dto.name,
      slug,
      addressId: address.addressId,
      districtId: dto.districtId,
      createdBy: employer.contactId,
    });

    return this.findById(school.schoolId);
  }

  async update(schoolId: string, dto: UpdateSchoolDto) {
    const school = await this.findById(schoolId);
    this.checkGradeRange(
      dto.lowestGrade ?? school.lowestGrade,
      dto.highestGrade ?? school.highestGrade,
    );

    if (
      (dto.name != null && dto.name !== '') ||
      (dto.slug != null && dto.slug !== '')
    ) {
      await this.checkExistingSchool(
        { name: dto.name, slug: dto.slug },
        schoolId,
      );
    }

    // The levels column is NOT NULL: an explicit null clears the levels, an
    // omitted value leaves them unchanged.
    return this.schoolRepository.update(school, {
      ...dto,
      levels: dto.levels === null ? [] : dto.levels,
    });
  }

  async delete(schoolId: string) {
    return this.schoolRepository.delete(schoolId);
  }

  async restore(schoolId: string) {
    const school = await this.schoolRepository.findById(schoolId, true);

    if (school == null) {
      throw new NotFoundException('School not found');
    }

    return this.schoolRepository.restore(schoolId);
  }

  // ====== Helper functions ======

  summarizeCompletion(sections: ProfileSectionCompletion[]): ProfileCompletion {
    const completedFields = sections.reduce(
      (sum, section) => sum + section.completedFields,
      0,
    );
    const totalApplicableFields = sections.reduce(
      (sum, section) => sum + section.totalFields,
      0,
    );

    return {
      completionPercentage:
        totalApplicableFields === 0
          ? 0
          : Math.round((completedFields / totalApplicableFields) * 100),
      completedFields,
      totalApplicableFields,
      completedSections: sections.filter((section) => section.isComplete),
      pendingSections: sections.filter((section) => !section.isComplete),
    };
  }

  // Grades compare in school order, so pre-K comes before grade 1.
  checkGradeRange(
    lowestGrade?: SchoolGradeEnum | null,
    highestGrade?: SchoolGradeEnum | null,
  ) {
    if (lowestGrade == null || highestGrade == null) return;

    const grades = Object.values(SchoolGradeEnum);
    if (grades.indexOf(lowestGrade) > grades.indexOf(highestGrade)) {
      throw new BadRequestException(
        'Lowest grade cannot be above the highest grade',
      );
    }
  }

  async generateUniqueSlug(name: string) {
    const slugifiedName = slugify(name);
    const baseSlug = slugifiedName !== '' ? slugifiedName : 'school';
    let slug = baseSlug;
    let suffix = 1;

    while ((await this.schoolRepository.exists({ slug })) != null) {
      suffix += 1;
      slug = `${baseSlug}-${suffix}`;
    }

    return slug;
  }

  async checkExistingSchool(dto: SchoolFindOne, ignoreId?: string) {
    const existingDistrict = await this.schoolRepository.exists(dto, ignoreId);

    if (existingDistrict != null) {
      throw new ConflictException(
        `School with same name, or slug already exists`,
      );
    }
  }
}
