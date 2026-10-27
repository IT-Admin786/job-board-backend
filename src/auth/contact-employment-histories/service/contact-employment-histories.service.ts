import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateContactEmploymentHistoryDto,
  DeleteManyContactEmploymentHistoriesDto,
  FindContactEmploymentHistoryDto,
  UpdateContactEmploymentHistoryDto,
  UpsertManyContactEmploymentHistoriesDto,
} from '@/auth/contact-employment-histories/dto';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoryRepository } from '@/auth/contact-employment-histories/repository';
import { ContactsService } from '@/auth/contacts/service';
import { SchoolsService } from '@/school/schools/service';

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

    if (!employmentHistory) {
      throw new NotFoundException('Contact employment history not found');
    }

    return employmentHistory;
  }

  async create(dto: CreateContactEmploymentHistoryDto) {
    await this.contactsService.findOneById(dto.contactId);

    const schoolName =
      dto.schoolName ?? (await this.getSchoolName(dto.schoolId));

    if (!schoolName) {
      throw new BadRequestException(
        'Either schoolId or schoolName is required',
      );
    }

    this.checkDateRange(dto.fromDate, dto.currentlyWorking ? null : dto.toDate);

    return this.contactEmploymentHistoryRepository.create({
      ...dto,
      schoolName,
      ...(dto.currentlyWorking && { toDate: null }),
    });
  }

  async update(
    contactEmploymentHistoryId: string,
    dto: UpdateContactEmploymentHistoryDto,
  ) {
    const employmentHistory = await this.findById(contactEmploymentHistoryId);

    const schoolName =
      dto.schoolName ??
      (dto.schoolId ? await this.getSchoolName(dto.schoolId) : undefined);

    const currentlyWorking =
      dto.currentlyWorking ?? employmentHistory.currentlyWorking;
    const toDate = currentlyWorking
      ? null
      : dto.toDate !== undefined
        ? dto.toDate
        : employmentHistory.toDate;

    this.checkDateRange(dto.fromDate ?? employmentHistory.fromDate, toDate);

    return this.contactEmploymentHistoryRepository.update(employmentHistory, {
      ...dto,
      ...(schoolName && { schoolName }),
      ...(currentlyWorking && { toDate: null }),
    });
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
      if (employmentHistory.contactEmploymentHistoryId)
        employmentHistoryIds.push(employmentHistory.contactEmploymentHistoryId);
      // A sent schoolName wins, so the school is only looked up without one.
      if (employmentHistory.schoolId && !employmentHistory.schoolName)
        schoolIds.add(employmentHistory.schoolId);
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
        const schoolName =
          employmentHistory.schoolName ||
          (employmentHistory.schoolId
            ? schoolNames.get(employmentHistory.schoolId)
            : undefined);

        if (!schoolName) {
          throw new BadRequestException(
            `Employment history ${index + 1}: either schoolId or schoolName is required`,
          );
        }

        const toDate = employmentHistory.currentlyWorking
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
        const existingEmploymentHistory =
          contactEmploymentHistoryId &&
          existingEmploymentHistoriesById.get(contactEmploymentHistoryId);

        return existingEmploymentHistory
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

  // ====== Helper functions ======

  checkDateRange(
    fromDate: string | Date | null | undefined,
    toDate: string | Date | null | undefined,
    messagePrefix: string = '',
  ) {
    if (!fromDate || !toDate) return;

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
    if (employmentHistoryIds.length === 0) return [];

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
    if (!schoolId) return null;

    const school = await this.schoolsService.findById(schoolId);

    return school.name;
  }
}
