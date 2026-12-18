import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  CreateCandidateEducationDto,
  CreateContactEducationDto,
  DeleteManyContactEducationsDto,
  FindContactEducationDto,
  UpdateContactEducationDto,
  UpsertManyContactEducationsDto,
} from '@/auth/contact-educations/dto';
import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEducationRepository } from '@/auth/contact-educations/repository';
import { ContactEducationImport } from '@/auth/contact-educations/types';
import { ContactsService } from '@/auth/contacts/service';
import { SchoolTypesService } from '@/common/school-types/service';
import { ImportSkippedRow, ImportWriteResult } from '@/shared/types';
import { hasValue, safeDateFormat } from '@/shared/utils';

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

    if (education === null) {
      throw new NotFoundException('Contact education not found');
    }

    return education;
  }

  async create(dto: CreateContactEducationDto) {
    await this.contactsService.findOneById(dto.contactId);

    if (dto.isCurrentlyPersuing === true) {
      await this.checkCurrentlyPursuing(dto.contactId);
    }

    return this.contactEducationRepository.create({
      ...dto,
      typeOfSchool: await this.getSchoolTypeName(dto.typeOfSchoolId),
    });
  }

  async update(contactEducationId: string, dto: UpdateContactEducationDto) {
    const education = await this.findById(contactEducationId);

    return this.applyUpdate(education, dto);
  }

  // Logged-in candidate's own education. contactId comes from the session.
  async createForContact(contactId: string, dto: CreateCandidateEducationDto) {
    return this.create({ ...dto, contactId });
  }

  // Another candidate's education is reported as not found, so its
  // existence isn't revealed.
  async updateForContact(
    contactId: string,
    contactEducationId: string,
    dto: UpdateContactEducationDto,
  ) {
    const education =
      await this.contactEducationRepository.findById(contactEducationId);

    if (education === null || education.contactId !== contactId) {
      throw new NotFoundException('Education not found for this candidate');
    }

    return this.applyUpdate(education, dto);
  }

  async applyUpdate(
    education: ContactEducationEntity,
    dto: UpdateContactEducationDto,
  ) {
    const { contactEducationId } = education;

    if (
      dto.isCurrentlyPersuing === true &&
      education.isCurrentlyPersuing !== true
    ) {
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
      if (hasValue(education.contactEducationId)) {
        educationIds.push(education.contactEducationId);
      }
      if (hasValue(education.typeOfSchoolId)) {
        typeOfSchoolIds.add(education.typeOfSchoolId);
      }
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
          typeOfSchool: hasValue(education.typeOfSchoolId)
            ? (schoolTypeNames.get(education.typeOfSchoolId) ?? null)
            : null,
        };
        const existingEducation = hasValue(contactEducationId)
          ? existingEducationsById.get(contactEducationId)
          : undefined;

        return existingEducation !== undefined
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

  // Bulk contact import (see ContactsImporter). An education the contact
  // already has - same school, level, degree and graduation date - is
  // skipped with the reason, as is one repeated in the file. Only one
  // education per contact can be currently pursuing (soft-deleted ones
  // included, see UQ_CONTACT_CURRENTLY_WORKING), so another one is saved as
  // not current.
  async importMany(
    rows: ContactEducationImport[],
    manager: EntityManager,
  ): Promise<ImportWriteResult> {
    const skipped: ImportSkippedRow[] = [];
    if (rows.length === 0) {
      return { created: 0, skipped };
    }

    const contactIds = new Set<string>();
    for (const row of rows) {
      contactIds.add(row.contactId);
    }

    const existing =
      await this.contactEducationRepository.findAllByContactIdsWithDeleted(
        [...contactIds],
        manager,
      );

    const existingKeys = new Set<string>();
    const pursuingContactIds = new Set<string>();
    for (const education of existing) {
      if (education.isCurrentlyPersuing === true) {
        pursuingContactIds.add(education.contactId);
      }
      if (education.deletedAt === null) {
        existingKeys.add(this.importKey(education));
      }
    }

    const seen = new Set<string>();
    const newRows: ContactEducationImport[] = [];

    for (const [index, row] of rows.entries()) {
      const key = this.importKey(row);

      if (seen.has(key)) {
        skipped.push({
          index,
          message:
            'An earlier row already adds this education for this contact.',
        });
      } else if (existingKeys.has(key)) {
        skipped.push({
          index,
          message: 'This contact already has this education.',
        });
      } else {
        if (row.isCurrentlyPersuing) {
          row.isCurrentlyPersuing = !pursuingContactIds.has(row.contactId);
          pursuingContactIds.add(row.contactId);
        }
        newRows.push(row);
      }

      seen.add(key);
    }

    await this.contactEducationRepository.insertMany(newRows, manager);

    return { created: newRows.length, skipped };
  }

  // ====== Helper functions ======

  importKey(education: {
    contactId: string;
    nameOfSchool: string;
    educationLevel: string;
    degree?: string | null;
    graduationDate?: Date | string | null;
  }) {
    return [
      education.contactId,
      education.nameOfSchool.toLowerCase(),
      education.educationLevel,
      education.degree?.toLowerCase() ?? '',
      safeDateFormat(education.graduationDate) ?? '',
    ].join('|');
  }

  async checkCurrentlyPursuing(contactId: string, ignoreId?: string) {
    const education =
      await this.contactEducationRepository.findCurrentlyPursuing(
        contactId,
        ignoreId,
      );

    if (education !== null) {
      throw new ConflictException(
        'Only one education can be marked as currently pursuing',
      );
    }
  }

  async findEducationsForContact(contactId: string, educationIds: string[]) {
    if (educationIds.length === 0) {
      return [];
    }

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
      ({ isCurrentlyPersuing }) => isCurrentlyPersuing === true,
    ).length;

    if (pursuingCount === 0) {
      return;
    }

    const otherPursuing =
      await this.contactEducationRepository.findCurrentlyPursuingExcept(
        contactId,
        ignoreIds,
      );

    if (pursuingCount > 1 || otherPursuing !== null) {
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
    if (!hasValue(schoolTypeId)) {
      return null;
    }

    const schoolType = await this.schoolTypesService.findById(schoolTypeId);

    return schoolType.name;
  }
}
