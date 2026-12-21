import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  CreateCandidateEmploymentHistoryDto,
  CreateContactEmploymentHistoryDto,
  DeleteManyContactEmploymentHistoriesDto,
  FindContactEmploymentHistoryDto,
  UpdateContactEmploymentHistoryDto,
  UpsertManyContactEmploymentHistoriesDto,
} from '@/auth/contact-employment-histories/dto';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoryRepository } from '@/auth/contact-employment-histories/repository';
import { ContactEmploymentHistoryImport } from '@/auth/contact-employment-histories/types';
import { ContactsService } from '@/auth/contacts/service';
import { SchoolsService } from '@/school/schools/service';
import { ImportSkippedRow, ImportWriteResult } from '@/shared/types';
import { hasValue, safeDateFormat } from '@/shared/utils';

@Injectable()
export class ContactEmploymentHistoriesService {
  constructor(
    private readonly contactEmploymentHistoryRepository: ContactEmploymentHistoryRepository,
    private readonly contactsService: ContactsService,
    private readonly schoolsService: SchoolsService,
  ) {}

  // Used by ResumeService.syncEmploymentHistories to check for rows already
  // present for a contact before appending parser-confirmed entries.
  findAllForContact(contactId: string) {
    return this.contactEmploymentHistoryRepository.findAllForContact(contactId);
  }

  // Used by ResumeService.syncEmploymentHistories — one INSERT for every
  // new employment history row instead of one per entry.
  bulkCreateRecords(
    data: Partial<ContactEmploymentHistoryEntity>[],
  ): Promise<void> {
    return this.contactEmploymentHistoryRepository.bulkCreate(data);
  }

  async findAll(dto: FindContactEmploymentHistoryDto) {
    const [employmentHistories, total] =
      await this.contactEmploymentHistoryRepository.findAll(dto);

    return { data: employmentHistories, total };
  }

  async findById(contactEmploymentHistoryId: string) {
    const employmentHistory =
      await this.contactEmploymentHistoryRepository.findById(
        contactEmploymentHistoryId,
      );

    if (employmentHistory === null) {
      throw new NotFoundException('Contact employment history not found');
    }

    return employmentHistory;
  }

  async create(dto: CreateContactEmploymentHistoryDto) {
    await this.contactsService.findOneById(dto.contactId);

    // A sent schoolId is always checked; a sent schoolName overrides its name.
    const schoolIdName = await this.getSchoolName(dto.schoolId);
    const schoolName = dto.schoolName ?? schoolIdName;

    if (!hasValue(schoolName)) {
      throw new BadRequestException(
        'Either schoolId or schoolName is required',
      );
    }

    this.checkDateRange(
      dto.fromDate,
      dto.currentlyWorking === true ? null : dto.toDate,
    );

    return this.contactEmploymentHistoryRepository.create({
      ...dto,
      schoolName,
      ...(dto.currentlyWorking === true && { toDate: null }),
    });
  }

  async update(
    contactEmploymentHistoryId: string,
    dto: UpdateContactEmploymentHistoryDto,
  ) {
    return this.updateLocked(contactEmploymentHistoryId, dto);
  }

  // Logged-in candidate's own experience. contactId comes from the session.
  async createForContact(
    contactId: string,
    dto: CreateCandidateEmploymentHistoryDto,
  ) {
    return this.create({ ...dto, contactId });
  }

  // Another candidate's experience is reported as not found, so its
  // existence isn't revealed.
  async updateForContact(
    contactId: string,
    contactEmploymentHistoryId: string,
    dto: UpdateContactEmploymentHistoryDto,
  ) {
    return this.updateLocked(contactEmploymentHistoryId, dto, contactId);
  }

  // Checks and saves against the locked, committed row (see
  // withLockedEmploymentHistory), so overlapping updates can't combine into
  // an invalid date range or write stale values back. With contactId, only
  // that contact's row is found.
  async updateLocked(
    contactEmploymentHistoryId: string,
    { lastUpdatedAt, ...changes }: UpdateContactEmploymentHistoryDto,
    contactId?: string,
  ) {
    return this.contactEmploymentHistoryRepository.withLockedEmploymentHistory(
      contactEmploymentHistoryId,
      async (employmentHistory, manager) => {
        if (employmentHistory === null) {
          throw this.notFound(contactId);
        }
        if (
          contactId !== undefined &&
          employmentHistory.contactId !== contactId
        ) {
          throw this.notFound(contactId);
        }

        this.checkNotStale(employmentHistory, lastUpdatedAt);

        return this.applyUpdate(employmentHistory, changes, manager);
      },
    );
  }

  async applyUpdate(
    employmentHistory: ContactEmploymentHistoryEntity,
    dto: Omit<UpdateContactEmploymentHistoryDto, 'lastUpdatedAt'>,
    manager: EntityManager,
  ) {
    // A sent schoolId is always checked; a sent schoolName overrides its name.
    const schoolIdName = await this.getSchoolName(dto.schoolId);
    const schoolName = dto.schoolName ?? schoolIdName;

    // Only an omitted flag falls back to the stored one: an explicit null is
    // what gets saved, so it is also what decides the to date.
    const currentlyWorking =
      dto.currentlyWorking !== undefined
        ? dto.currentlyWorking
        : employmentHistory.currentlyWorking;
    const toDate =
      currentlyWorking === true
        ? null
        : dto.toDate !== undefined
          ? dto.toDate
          : employmentHistory.toDate;

    this.checkDateRange(dto.fromDate ?? employmentHistory.fromDate, toDate);

    return this.contactEmploymentHistoryRepository.update(
      employmentHistory,
      {
        ...dto,
        ...(hasValue(schoolName) && { schoolName }),
        ...(currentlyWorking === true && { toDate: null }),
      },
      manager,
    );
  }

  // Creates rows without an id and replaces rows with one, all in one
  // transaction, then returns the contact's full list. Every item is
  // validated before anything is written.
  async upsertMany({
    contactId,
    employmentHistories,
  }: UpsertManyContactEmploymentHistoriesDto) {
    await this.contactsService.findOneById(contactId);

    const employmentHistoryIds: string[] = [];
    const schoolIds: Set<string> = new Set();

    for (const employmentHistory of employmentHistories) {
      if (hasValue(employmentHistory.contactEmploymentHistoryId)) {
        employmentHistoryIds.push(employmentHistory.contactEmploymentHistoryId);
      }
      // Every sent school is checked, even when schoolName overrides its name.
      if (hasValue(employmentHistory.schoolId)) {
        schoolIds.add(employmentHistory.schoolId);
      }
    }

    const existingEmploymentHistories =
      await this.findEmploymentHistoriesForContact(
        contactId,
        employmentHistoryIds,
      );

    const schoolNames = await this.getSchoolNames([...schoolIds]);
    const existingEmploymentHistoriesById = new Map(
      existingEmploymentHistories.map((employmentHistory) => [
        employmentHistory.contactEmploymentHistoryId,
        employmentHistory,
      ]),
    );

    const employmentHistoriesData = employmentHistories.map(
      ({ contactEmploymentHistoryId, ...employmentHistory }, index) => {
        const schoolName = hasValue(employmentHistory.schoolName)
          ? employmentHistory.schoolName
          : hasValue(employmentHistory.schoolId)
            ? schoolNames.get(employmentHistory.schoolId)
            : undefined;

        if (!hasValue(schoolName)) {
          throw new BadRequestException(
            `Employment history ${index + 1}: either schoolId or schoolName is required`,
          );
        }

        const toDate =
          employmentHistory.currentlyWorking === true
            ? null
            : employmentHistory.toDate;

        this.checkDateRange(
          employmentHistory.fromDate,
          toDate,
          `Employment history ${index + 1}: `,
        );

        return {
          contactEmploymentHistoryId,
          data: { ...employmentHistory, schoolName, toDate },
        };
      },
    );

    const entities = employmentHistoriesData.map(
      ({ contactEmploymentHistoryId, data }) => {
        const existingEmploymentHistory = hasValue(contactEmploymentHistoryId)
          ? existingEmploymentHistoriesById.get(contactEmploymentHistoryId)
          : undefined;

        return existingEmploymentHistory !== undefined
          ? this.contactEmploymentHistoryRepository.assign(
              existingEmploymentHistory,
              data,
            )
          : this.contactEmploymentHistoryRepository.build({
              ...data,
              contactId,
            });
      },
    );

    await this.contactEmploymentHistoryRepository.saveMany(entities);

    return this.contactEmploymentHistoryRepository.findAllForContactOrdered(
      contactId,
    );
  }

  async deleteManyForContact({
    contactId,
    contactEmploymentHistoryIds,
  }: DeleteManyContactEmploymentHistoriesDto) {
    await this.findEmploymentHistoriesForContact(
      contactId,
      contactEmploymentHistoryIds,
    );

    return this.contactEmploymentHistoryRepository.deleteMany(
      contactEmploymentHistoryIds,
    );
  }

  async delete(contactEmploymentHistoryId: string) {
    await this.findById(contactEmploymentHistoryId);

    return this.contactEmploymentHistoryRepository.delete(
      contactEmploymentHistoryId,
    );
  }

  // Bulk contact import (see ContactsImporter). A employment history the contact
  // already has - same school, title and start date - is skipped with the reason, as is
  // one repeated in the file.
  async importMany(
    rows: ContactEmploymentHistoryImport[],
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
      await this.contactEmploymentHistoryRepository.findAllByContactIds(
        [...contactIds],
        manager,
      );

    const existingKeys = new Set<string>();
    for (const history of existing) {
      existingKeys.add(this.importKey(history));
    }

    const seen = new Set<string>();
    const newRows: ContactEmploymentHistoryImport[] = [];

    for (const [index, row] of rows.entries()) {
      const key = this.importKey(row);

      if (seen.has(key)) {
        skipped.push({
          index,
          message:
            'An earlier row already adds this employment history for this contact.',
        });
      } else if (existingKeys.has(key)) {
        skipped.push({
          index,
          message: 'This contact already has this employment history.',
        });
      } else {
        newRows.push(row);
      }

      seen.add(key);
    }

    await this.contactEmploymentHistoryRepository.insertMany(newRows, manager);

    return { created: newRows.length, skipped };
  }

  // ====== Helper functions ======

  notFound(contactId?: string) {
    return new NotFoundException(
      contactId === undefined
        ? 'Contact employment history not found'
        : 'Experience not found for this candidate',
    );
  }

  // lastUpdatedAt is the row's updatedAt as the caller last read it. Without
  // it the update isn't version-checked, so existing callers keep working.
  checkNotStale(
    employmentHistory: ContactEmploymentHistoryEntity,
    lastUpdatedAt?: string,
  ) {
    if (lastUpdatedAt === undefined) {
      return;
    }

    if (
      employmentHistory.updatedAt?.getTime() !==
      new Date(lastUpdatedAt).getTime()
    ) {
      throw new ConflictException(
        'This experience was changed since it was loaded. Reload it and try again.',
      );
    }
  }

  importKey(history: {
    contactId: string;
    schoolName: string;
    title: string;
    fromDate: Date | string;
  }) {
    return [
      history.contactId,
      history.schoolName.toLowerCase(),
      history.title.toLowerCase(),
      safeDateFormat(history.fromDate),
    ].join('|');
  }

  checkDateRange(
    fromDate: string | Date | null | undefined,
    toDate: string | Date | null | undefined,
    messagePrefix: string = '',
  ) {
    if (
      fromDate == null ||
      fromDate === '' ||
      toDate == null ||
      toDate === ''
    ) {
      return;
    }

    if (new Date(toDate) < new Date(fromDate)) {
      throw new BadRequestException(
        `${messagePrefix}To date must be on or after from date`,
      );
    }
  }

  async findEmploymentHistoriesForContact(
    contactId: string,
    employmentHistoryIds: string[],
  ) {
    if (employmentHistoryIds.length === 0) {
      return [];
    }

    const employmentHistories =
      await this.contactEmploymentHistoryRepository.findManyForContact(
        contactId,
        employmentHistoryIds,
      );

    if (employmentHistories.length !== new Set(employmentHistoryIds).size) {
      throw new NotFoundException(
        'Some employment histories were not found for this contact',
      );
    }

    return employmentHistories;
  }

  async getSchoolNames(schoolIds: string[]) {
    const schools = await this.schoolsService.findByIds(schoolIds);

    return new Map(schools.map((school) => [school.schoolId, school.name]));
  }

  async getSchoolName(schoolId?: string | null) {
    if (!hasValue(schoolId)) {
      return null;
    }

    const school = await this.schoolsService.findById(schoolId);

    return school.name;
  }
}
