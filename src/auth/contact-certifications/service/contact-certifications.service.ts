import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  CreateCandidateCertificationDto,
  CreateContactCertificationDto,
  DeleteManyContactCertificationsDto,
  FindContactCertificationDto,
  UpdateContactCertificationDto,
  UpsertManyContactCertificationsDto,
} from '@/auth/contact-certifications/dto';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactCertificationRepository } from '@/auth/contact-certifications/repository';
import { ContactCertificationImport } from '@/auth/contact-certifications/types';
import { ContactsService } from '@/auth/contacts/service';
import { CertificationAreasService } from '@/common/certification-areas/service';
import { ImportSkippedRow, ImportWriteResult } from '@/shared/types';
import { hasValue } from '@/shared/utils';

type CertificationDate = Date | string | null | undefined;

type CertificationKeyFields = {
  contactId: string;
  certificationArea: string;
  certificateId?: string | null;
};

@Injectable()
export class ContactCertificationsService {
  constructor(
    private readonly contactCertificationRepository: ContactCertificationRepository,
    private readonly contactsService: ContactsService,
    private readonly certificationAreasService: CertificationAreasService,
  ) {}

  async findAll(dto: FindContactCertificationDto) {
    const [certifications, total] =
      await this.contactCertificationRepository.findAll(dto);

    return { data: certifications, total };
  }

  async findById(contactCertificationId: string) {
    const certification = await this.contactCertificationRepository.findById(
      contactCertificationId,
    );

    if (certification === null) {
      throw new NotFoundException('Contact certification not found');
    }

    return certification;
  }

  async create(dto: CreateContactCertificationDto) {
    await this.contactsService.findOneById(dto.contactId);

    const certificationArea =
      (await this.getCertificationAreaName(dto.certificationAreaId)) ??
      dto.certificationArea;

    if (!hasValue(certificationArea)) {
      throw new BadRequestException(
        'Either certificationAreaId or certificationArea is required',
      );
    }

    const expirationDate =
      dto.doesNotExpire === true ? null : dto.expirationDate;
    this.checkDates(dto.issueDate, expirationDate);

    await this.checkDuplicates(dto.contactId, [{ ...dto, certificationArea }]);

    return this.contactCertificationRepository.create({
      ...dto,
      certificationArea,
      expirationDate,
    });
  }

  async update(
    contactCertificationId: string,
    dto: UpdateContactCertificationDto,
  ) {
    const certification = await this.findById(contactCertificationId);

    return this.applyUpdate(certification, dto);
  }

  // Logged-in candidate's own certification. contactId comes from the
  // session.
  async createForContact(
    contactId: string,
    dto: CreateCandidateCertificationDto,
  ) {
    return this.create({ ...dto, contactId });
  }

  // Another candidate's certification is reported as not found, so its
  // existence isn't revealed.
  async updateForContact(
    contactId: string,
    contactCertificationId: string,
    dto: UpdateContactCertificationDto,
  ) {
    const certification = await this.contactCertificationRepository.findById(
      contactCertificationId,
    );

    if (certification === null || certification.contactId !== contactId) {
      throw new NotFoundException('Certification not found for this candidate');
    }

    return this.applyUpdate(certification, dto);
  }

  async applyUpdate(
    certification: ContactCertificationEntity,
    dto: UpdateContactCertificationDto,
  ) {
    // An explicit null is kept, so validation and the saved row agree.
    const doesNotExpire =
      dto.doesNotExpire !== undefined
        ? dto.doesNotExpire
        : certification.doesNotExpire;
    const expirationDate =
      doesNotExpire === true
        ? null
        : dto.expirationDate !== undefined
          ? dto.expirationDate
          : certification.expirationDate;
    const issueDate =
      dto.issueDate !== undefined ? dto.issueDate : certification.issueDate;

    this.checkDates(issueDate, expirationDate);

    const certificationArea = hasValue(dto.certificationAreaId)
      ? await this.getCertificationAreaName(dto.certificationAreaId)
      : dto.certificationArea;

    await this.checkDuplicates(
      certification.contactId,
      [
        {
          contactId: certification.contactId,
          certificationArea: hasValue(certificationArea)
            ? certificationArea
            : certification.certificationArea,
          certificateId:
            dto.certificateId !== undefined
              ? dto.certificateId
              : certification.certificateId,
        },
      ],
      [certification.contactCertificationId],
    );

    return this.contactCertificationRepository.update(certification, {
      ...dto,
      ...(hasValue(certificationArea) && { certificationArea }),
      // A different name sent without an area id is free text, so the
      // catalog link is dropped; otherwise the name and the linked area could
      // disagree. Resending the stored name keeps the link.
      ...(this.isRenamedWithoutArea(certification, dto) && {
        certificationAreaId: null,
      }),
      ...(doesNotExpire === true && { expirationDate: null }),
    });
  }

  // Creates rows without an id and replaces rows with one, all in one
  // transaction, then returns the contact's full list. Every item is
  // validated before anything is written.
  async upsertMany({
    contactId,
    certifications,
  }: UpsertManyContactCertificationsDto) {
    await this.contactsService.findOneById(contactId);

    const certificationIds: string[] = [];
    const certificationAreaIds: Set<string> = new Set();

    for (const certification of certifications) {
      if (hasValue(certification.contactCertificationId)) {
        certificationIds.push(certification.contactCertificationId);
      }
      if (hasValue(certification.certificationAreaId)) {
        certificationAreaIds.add(certification.certificationAreaId);
      }
    }

    const existingCertifications = await this.findCertificationsForContact(
      contactId,
      certificationIds,
    );

    const areaNames = await this.getCertificationAreaNames([
      ...certificationAreaIds,
    ]);
    const existingCertificationsById = new Map(
      existingCertifications.map((certification) => [
        certification.contactCertificationId,
        certification,
      ]),
    );
    // Taken before the merge below, which changes the stored rows in place.
    const storedKeysById = new Map(
      existingCertifications.map((certification) => [
        certification.contactCertificationId,
        this.certificationKey(certification),
      ]),
    );

    // A row with an id is merged with the stored one first, as applyUpdate
    // does, so omitted fields keep their stored values in every check.
    const entities = certifications.map(
      ({ contactCertificationId, ...certification }, index) => {
        const existing = hasValue(contactCertificationId)
          ? existingCertificationsById.get(contactCertificationId)
          : undefined;
        const areaName = hasValue(certification.certificationAreaId)
          ? areaNames.get(certification.certificationAreaId)
          : undefined;
        // An existing row unlinked with null keeps its stored name.
        const certificationArea = hasValue(areaName)
          ? areaName
          : (certification.certificationArea ?? existing?.certificationArea);

        if (!hasValue(certificationArea)) {
          throw new BadRequestException(
            `Certification ${index + 1}: either certificationAreaId or certificationArea is required`,
          );
        }

        const doesNotExpire =
          certification.doesNotExpire !== undefined
            ? certification.doesNotExpire
            : existing?.doesNotExpire;
        // undefined keeps the stored date of an existing row.
        const expirationDate =
          doesNotExpire === true ? null : certification.expirationDate;

        this.checkMergedDates(
          certification,
          expirationDate,
          existing,
          `Certification ${index + 1}: `,
        );

        const data = {
          ...certification,
          certificationArea,
          ...(expirationDate !== undefined && { expirationDate }),
        };

        // Same rule as applyUpdate: a renamed row without an area id loses
        // its catalog link.
        return existing !== undefined
          ? this.contactCertificationRepository.assign(existing, {
              ...data,
              ...(this.isRenamedWithoutArea(existing, certification) && {
                certificationAreaId: null,
              }),
            })
          : this.contactCertificationRepository.build({ ...data, contactId });
      },
    );

    // Rows in the batch are checked against each other with their new
    // values, and against the contact's stored rows the batch doesn't replace.
    await this.checkDuplicates(contactId, entities, certificationIds);

    // Stored rows whose certificate changes release it before the save, so
    // another row of the batch can take it.
    const releaseIds: string[] = [];
    for (const entity of entities) {
      const storedKey = storedKeysById.get(entity.contactCertificationId);

      if (
        storedKey !== undefined &&
        storedKey !== this.certificationKey(entity)
      ) {
        releaseIds.push(entity.contactCertificationId);
      }
    }

    await this.contactCertificationRepository.saveMany(entities, releaseIds);

    return this.contactCertificationRepository.findAllForContact(contactId);
  }

  async deleteManyForContact({
    contactId,
    contactCertificationIds,
  }: DeleteManyContactCertificationsDto) {
    await this.findCertificationsForContact(contactId, contactCertificationIds);

    return this.contactCertificationRepository.deleteMany(
      contactCertificationIds,
    );
  }

  async delete(contactCertificationId: string) {
    await this.findById(contactCertificationId);

    return this.contactCertificationRepository.delete(contactCertificationId);
  }

  // Bulk contact import (see ContactsImporter). A certification the contact
  // already has - same area and certificate id, see certificationKey - is
  // skipped with the reason, as is one repeated in the file.
  async importMany(
    rows: ContactCertificationImport[],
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
      await this.contactCertificationRepository.findAllByContactIds(
        [...contactIds],
        manager,
      );

    const existingKeys = new Set<string>();
    for (const certification of existing) {
      existingKeys.add(this.certificationKey(certification));
    }

    const seen = new Set<string>();
    const newRows: ContactCertificationImport[] = [];

    for (const [index, row] of rows.entries()) {
      const key = this.certificationKey(row);

      if (seen.has(key)) {
        skipped.push({
          index,
          message:
            'An earlier row already adds this certification for this contact.',
        });
      } else if (existingKeys.has(key)) {
        skipped.push({
          index,
          message: 'This contact already has this certification.',
        });
      } else {
        newRows.push(row);
      }

      seen.add(key);
    }

    await this.contactCertificationRepository.insertMany(newRows, manager);

    return { created: newRows.length, skipped };
  }

  // ====== Helper functions ======

  isRenamedWithoutArea(
    certification: ContactCertificationEntity,
    dto: { certificationAreaId?: string | null; certificationArea?: string },
  ) {
    return (
      dto.certificationAreaId === undefined &&
      hasValue(dto.certificationArea) &&
      dto.certificationArea !== certification.certificationArea
    );
  }

  // checkDates on an item merged with its stored row: an omitted date is
  // checked with the stored one.
  checkMergedDates(
    item: { issueDate?: string | null },
    expirationDate: string | null | undefined,
    existing: ContactCertificationEntity | undefined,
    messagePrefix: string,
  ) {
    this.checkDates(
      item.issueDate !== undefined ? item.issueDate : existing?.issueDate,
      expirationDate !== undefined ? expirationDate : existing?.expirationDate,
      messagePrefix,
    );
  }

  // What makes a certification the same one for a contact: area name and
  // certificate id, both without case; a missing certificate id counts as
  // ''. The UQ_ACTIVE_CONTACT_CERTIFICATIONS_CONTACT_AREA_CERTIFICATE index
  // backs it in the database, but compares case and treats nulls as distinct,
  // so this check is the stricter one. A JSON array keeps the field
  // boundaries, as the names may contain any separator.
  certificationKey(certification: CertificationKeyFields) {
    return JSON.stringify([
      certification.contactId,
      certification.certificationArea.toLowerCase(),
      certification.certificateId?.toLowerCase() ?? '',
    ]);
  }

  // Throws when a certification repeats another in the list or one of the
  // contact's active rows. replacedIds are stored rows being overwritten, so
  // their old values don't count.
  async checkDuplicates(
    contactId: string,
    certifications: CertificationKeyFields[],
    replacedIds: string[] = [],
  ) {
    const stored =
      await this.contactCertificationRepository.findAllForContact(contactId);
    const replaced = new Set(replacedIds);

    const takenKeys = new Set<string>();
    for (const certification of stored) {
      if (!replaced.has(certification.contactCertificationId)) {
        takenKeys.add(this.certificationKey(certification));
      }
    }

    for (const [index, certification] of certifications.entries()) {
      const key = this.certificationKey(certification);

      if (takenKeys.has(key)) {
        const messagePrefix =
          certifications.length > 1 ? `Certification ${index + 1}: ` : '';

        throw new ConflictException(
          `${messagePrefix}This certificate is already added for this contact`,
        );
      }

      takenKeys.add(key);
    }
  }

  checkDates(
    issueDate: CertificationDate,
    expirationDate: CertificationDate,
    messagePrefix: string = '',
  ) {
    const isMissing = (date: CertificationDate) =>
      date === null || date === undefined || date === '';

    if (isMissing(issueDate) || isMissing(expirationDate)) {
      return;
    }

    if (new Date(expirationDate) < new Date(issueDate)) {
      throw new BadRequestException(
        `${messagePrefix}Expiration date must be on or after the issue date`,
      );
    }
  }

  async findCertificationsForContact(
    contactId: string,
    certificationIds: string[],
  ) {
    if (certificationIds.length === 0) {
      return [];
    }

    const certifications =
      await this.contactCertificationRepository.findManyForContact(
        contactId,
        certificationIds,
      );

    if (certifications.length !== new Set(certificationIds).size) {
      throw new NotFoundException(
        'Some certifications were not found for this contact',
      );
    }

    return certifications;
  }

  async getCertificationAreaNames(certificationAreaIds: string[]) {
    const certificationAreas =
      await this.certificationAreasService.findByIds(certificationAreaIds);

    return new Map(
      certificationAreas.map((certificationArea) => [
        certificationArea.certificationAreaId,
        certificationArea.name,
      ]),
    );
  }

  async getCertificationAreaName(certificationAreaId?: string | null) {
    if (!hasValue(certificationAreaId)) {
      return null;
    }

    const certificationArea =
      await this.certificationAreasService.findById(certificationAreaId);

    return certificationArea.name;
  }
}
