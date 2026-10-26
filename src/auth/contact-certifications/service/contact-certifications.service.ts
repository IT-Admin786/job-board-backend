import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateContactCertificationDto,
  DeleteManyContactCertificationsDto,
  FindContactCertificationDto,
  UpdateContactCertificationDto,
  UpsertManyContactCertificationsDto,
} from '@/auth/contact-certifications/dto';
import { ContactCertificationRepository } from '@/auth/contact-certifications/repository';
import { ContactsService } from '@/auth/contacts/service';
import { CertificationAreasService } from '@/common/certification-areas/service';

type CertificationDate = Date | string | null | undefined;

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

    if (!certification) {
      throw new NotFoundException('Contact certification not found');
    }

    return certification;
  }

  async create(dto: CreateContactCertificationDto) {
    await this.contactsService.findOneById(dto.contactId);

    const certificationArea =
      (await this.getCertificationAreaName(dto.certificationAreaId)) ??
      dto.certificationArea;

    if (!certificationArea) {
      throw new BadRequestException(
        'Either certificationAreaId or certificationArea is required',
      );
    }

    const expirationDate = dto.doesNotExpire ? null : dto.expirationDate;
    this.checkDates(dto.issueDate, expirationDate);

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

    const doesNotExpire = dto.doesNotExpire ?? certification.doesNotExpire;
    const expirationDate = doesNotExpire
      ? null
      : dto.expirationDate !== undefined
        ? dto.expirationDate
        : certification.expirationDate;
    const issueDate =
      dto.issueDate !== undefined ? dto.issueDate : certification.issueDate;

    this.checkDates(issueDate, expirationDate);

    const certificationArea = dto.certificationAreaId
      ? await this.getCertificationAreaName(dto.certificationAreaId)
      : dto.certificationArea;

    return this.contactCertificationRepository.update(certification, {
      ...dto,
      ...(certificationArea && { certificationArea }),
      ...(doesNotExpire && { expirationDate: null }),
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
      if (certification.contactCertificationId)
        certificationIds.push(certification.contactCertificationId);
      if (certification.certificationAreaId)
        certificationAreaIds.add(certification.certificationAreaId);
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

    const certificationsData = certifications.map(
      ({ contactCertificationId, ...certification }, index) => {
        const certificationArea =
          (certification.certificationAreaId &&
            areaNames.get(certification.certificationAreaId)) ||
          certification.certificationArea;

        if (!certificationArea) {
          throw new BadRequestException(
            `Certification ${index + 1}: either certificationAreaId or certificationArea is required`,
          );
        }

        const expirationDate = certification.doesNotExpire
          ? null
          : certification.expirationDate;

        this.checkDates(
          certification.issueDate,
          expirationDate,
          `Certification ${index + 1}: `,
        );

        return {
          contactCertificationId,
          data: { ...certification, certificationArea, expirationDate },
        };
      },
    );

    const entities = certificationsData.map(
      ({ contactCertificationId, data }) => {
        const existingCertification =
          contactCertificationId &&
          existingCertificationsById.get(contactCertificationId);

        return existingCertification
          ? this.contactCertificationRepository.assign(
              existingCertification,
              data,
            )
          : this.contactCertificationRepository.build({ ...data, contactId });
      },
    );

    await this.contactCertificationRepository.saveMany(entities);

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

  // ====== Helper functions ======

  checkDates(
    issueDate: CertificationDate,
    expirationDate: CertificationDate,
    messagePrefix: string = '',
  ) {
    if (!issueDate || !expirationDate) return;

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
    if (certificationIds.length === 0) return [];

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

  async getCertificationAreaName(certificationAreaId?: string) {
    if (!certificationAreaId) return null;

    const certificationArea =
      await this.certificationAreasService.findById(certificationAreaId);

    return certificationArea.name;
  }
}
