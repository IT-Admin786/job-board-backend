import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateContactEducationDto,
  DeleteManyContactEducationsDto,
  FindContactEducationDto,
  UpdateContactEducationDto,
  UpsertManyContactEducationsDto,
} from '@/auth/contact-educations/dto';
import { ContactEducationRepository } from '@/auth/contact-educations/repository';
import { ContactsService } from '@/auth/contacts/service';
import { SchoolTypesService } from '@/common/school-types/service';

@Injectable()
export class ContactEducationsService {
  constructor(
    private readonly contactEducationRepository: ContactEducationRepository,
    private readonly contactsService: ContactsService,
    private readonly schoolTypesService: SchoolTypesService,
  ) {}

  async findAll(dto: FindContactEducationDto) {
    const [educations, total] =
      await this.contactEducationRepository.findAll(dto);

    return { data: educations, total };
  }

  async findById(contactEducationId: string) {
    const education =
      await this.contactEducationRepository.findById(contactEducationId);

    if (!education) {
      throw new NotFoundException('Contact education not found');
    }

    return education;
  }

  async create(dto: CreateContactEducationDto) {
    await this.contactsService.findOneById(dto.contactId);

    if (dto.isCurrentlyPersuing) {
      await this.checkCurrentlyPursuing(dto.contactId);
    }

    return this.contactEducationRepository.create({
      ...dto,
      typeOfSchool: await this.getSchoolTypeName(dto.typeOfSchoolId),
    });
  }

  async update(contactEducationId: string, dto: UpdateContactEducationDto) {
    const education = await this.findById(contactEducationId);

    if (dto.isCurrentlyPersuing && !education.isCurrentlyPersuing) {
      await this.checkCurrentlyPursuing(
        education.contactId,
        contactEducationId,
      );
    }

    return this.contactEducationRepository.update(education, {
      ...dto,
      ...(dto.typeOfSchoolId !== undefined && {
        typeOfSchool: await this.getSchoolTypeName(dto.typeOfSchoolId),
      }),
    });
  }

  // Creates rows without an id and replaces rows with one, all in one
  // transaction, then returns the contact's full list.
  async upsertMany({ contactId, educations }: UpsertManyContactEducationsDto) {
    await this.contactsService.findOneById(contactId);

    const educationIds: string[] = [];
    const typeOfSchoolIds: Set<string> = new Set();

    for (const education of educations) {
      if (education.contactEducationId)
        educationIds.push(education.contactEducationId);
      if (education.typeOfSchoolId)
        typeOfSchoolIds.add(education.typeOfSchoolId);
    }

    const existingEducations = await this.findEducationsForContact(
      contactId,
      educationIds,
    );

    await this.checkSingleCurrentlyPursuing(
      contactId,
      educations,
      educationIds,
    );

    const schoolTypeNames = await this.getSchoolTypeNames([...typeOfSchoolIds]);
    const existingEducationsById = new Map(
      existingEducations.map((education) => [
        education.contactEducationId,
        education,
      ]),
    );

    const entities = educations
      .map(({ contactEducationId, ...education }) => {
        const data = {
          ...education,
          typeOfSchool: education.typeOfSchoolId
            ? (schoolTypeNames.get(education.typeOfSchoolId) ?? null)
            : null,
        };
        const existingEducation =
          contactEducationId && existingEducationsById.get(contactEducationId);

        return existingEducation
          ? this.contactEducationRepository.assign(existingEducation, data)
          : this.contactEducationRepository.build({ ...data, contactId });
      })
      // Rows losing the currently-pursuing flag are saved first so the
      // partial unique index never sees two flagged rows mid-transaction.
      .sort(
        (a, b) =>
          Number(Boolean(a.isCurrentlyPersuing)) -
          Number(Boolean(b.isCurrentlyPersuing)),
      );

    await this.contactEducationRepository.saveMany(entities);

    return this.contactEducationRepository.findAllForContact(contactId);
  }

  async deleteManyForContact({
    contactId,
    contactEducationIds,
  }: DeleteManyContactEducationsDto) {
    await this.findEducationsForContact(contactId, contactEducationIds);

    return this.contactEducationRepository.deleteMany(contactEducationIds);
  }

  async delete(contactEducationId: string) {
    await this.findById(contactEducationId);

    return this.contactEducationRepository.delete(contactEducationId);
  }

  // ====== Helper functions ======

  async checkCurrentlyPursuing(contactId: string, ignoreId?: string) {
    const education =
      await this.contactEducationRepository.findCurrentlyPursuing(
        contactId,
        ignoreId,
      );

    if (education) {
      throw new ConflictException(
        'Only one education can be marked as currently pursuing',
      );
    }
  }

  async findEducationsForContact(contactId: string, educationIds: string[]) {
    if (educationIds.length === 0) return [];

    const educations = await this.contactEducationRepository.findManyForContact(
      contactId,
      educationIds,
    );

    if (educations.length !== new Set(educationIds).size) {
      throw new NotFoundException(
        'Some educations were not found for this contact',
      );
    }

    return educations;
  }

  async checkSingleCurrentlyPursuing(
    contactId: string,
    educations: UpsertManyContactEducationsDto['educations'],
    ignoreIds: string[],
  ) {
    const pursuingCount = educations.filter(
      ({ isCurrentlyPersuing }) => isCurrentlyPersuing,
    ).length;

    if (pursuingCount === 0) return;

    const otherPursuing =
      await this.contactEducationRepository.findCurrentlyPursuingExcept(
        contactId,
        ignoreIds,
      );

    if (pursuingCount > 1 || otherPursuing) {
      throw new ConflictException(
        'Only one education can be marked as currently pursuing',
      );
    }
  }

  async getSchoolTypeNames(schoolTypeIds: string[]) {
    const schoolTypes =
      await this.schoolTypesService.findManyByIds(schoolTypeIds);

    return new Map(
      schoolTypes.map((schoolType) => [
        schoolType.schoolTypeId,
        schoolType.name,
      ]),
    );
  }

  async getSchoolTypeName(schoolTypeId?: string | null) {
    if (!schoolTypeId) return null;

    const schoolType = await this.schoolTypesService.findById(schoolTypeId);

    return schoolType.name;
  }
}
