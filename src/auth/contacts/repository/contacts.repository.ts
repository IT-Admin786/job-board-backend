import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Brackets,
  DeepPartial,
  EntityManager,
  EntityTarget,
  ObjectLiteral,
  QueryFailedError,
  Repository,
} from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { FindContactDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import {
  ContactCreate,
  ContactCreateOptions,
  ContactEmailsAndMobiles,
  ContactRelations,
  ContactUniqueFields,
  ContactUpdate,
  ContactUpdateOptions,
} from '@/auth/contacts/type';
import { ActiveStatusEnum } from '@/shared/types';

const FOREIGN_KEY_VIOLATION = '23503';

@Injectable()
export class ContactRepository {
  constructor(
    @InjectRepository(ContactEntity, 'postgres')
    private readonly repository: Repository<ContactEntity>,
  ) {}

  async findConflict(fields: ContactUniqueFields, ignoreId?: string) {
    if (
      !fields.emails?.length &&
      !fields.mobiles?.length &&
      !fields.linkedinUrl
    ) {
      return false;
    }

    const queryBuilder = this.repository.createQueryBuilder('contact');

    if (fields.emails?.length) {
      queryBuilder.leftJoin('contact.emails', 'emails');
    }

    if (fields.mobiles?.length) {
      queryBuilder.leftJoin('contact.mobiles', 'mobiles');
    }

    queryBuilder.andWhere(
      new Brackets((qb) => {
        if (fields.emails?.length) {
          qb.orWhere('emails.email IN (:...emails)', { emails: fields.emails });
        }

        if (fields.mobiles?.length) {
          qb.orWhere('mobiles.mobile IN (:...mobiles)', {
            mobiles: fields.mobiles,
          });
        }

        if (fields.linkedinUrl) {
          qb.orWhere('contact.linkedinUrl = :linkedinUrl', {
            linkedinUrl: fields.linkedinUrl,
          });
        }
      }),
    );

    if (ignoreId) {
      queryBuilder.andWhere('contact.contactId != :ignoreId', { ignoreId });
    }

    return queryBuilder.getExists();
  }

  findAll(dto: FindContactDto) {
    const queryBuilder = this.repository.createQueryBuilder('contact');

    queryBuilder
      .leftJoinAndSelect('contact.role', 'role')
      .leftJoinAndSelect('contact.emails', 'emails')
      .leftJoinAndSelect('contact.mobiles', 'mobiles');

    if (dto.search) {
      const search = `%${dto.search}%`;

      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where(
            "CONCAT_WS(' ', contact.firstName, contact.lastName) ILIKE :search",
            { search },
          )
            .orWhere('emails.email ILIKE :search', { search })
            .orWhere('mobiles.mobile ILIKE :search', { search });
        }),
      );
    }

    if (dto.roleId) {
      queryBuilder.andWhere('contact.roleId = :roleId', {
        roleId: dto.roleId,
      });
    }

    if (dto.gender) {
      queryBuilder.andWhere('contact.gender = :gender', {
        gender: dto.gender,
      });
    }

    switch (dto.status) {
      case ActiveStatusEnum.ALL:
        break;
      case ActiveStatusEnum.INACTIVE:
        queryBuilder.andWhere('contact.deactivatedAt IS NOT NULL');
        break;
      default:
        queryBuilder.andWhere('contact.deactivatedAt IS NULL');
    }

    return queryBuilder
      .setFindOptions({
        relations: {
          emails: true,
          mobiles: true,
        },
      })
      .getManyAndCount();
  }

  findOneById(id: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        contactId: id,
      },
      relations: {
        emails: true,
        mobiles: true,
        role: true,
      },
      withDeleted,
    });
  }

  findOneWithProfile(id: string) {
    return this.repository.findOne({
      where: {
        contactId: id,
      },
      relations: {
        emails: true,
        mobiles: true,
        role: true,
        addresses: true,
        educations: true,
        employmentHistories: true,
        certifications: true,
        languages: true,
        references: true,
      },
    });
  }

  findByEmail(email: string) {
    return this.repository.findOne({
      where: {
        emails: {
          email: email,
        },
      },
      relations: {
        emails: true,
        mobiles: true,
        role: true,
      },
    });
  }

  findByEmailWithPassword(email: string) {
    return this.repository
      .createQueryBuilder('contact')
      .addSelect('contact.passwordHash')
      .innerJoinAndSelect(
        'contact.emails',
        'email',
        'LOWER(email.email) = LOWER(:email)',
        { email },
      )
      .where('contact.deletedAt IS NULL')
      .getOne();
  }

  async create(
    dto: ContactCreate,
    emailsAndMobiles: ContactEmailsAndMobiles = {},
    options: ContactCreateOptions = {},
  ) {
    const { onCreateEmailsAndMobiles, relations } = options;

    const contact = await this.repository.manager
      .transaction(async (manager) => {
        const newContact = manager.create(ContactEntity, dto);
        const savedContact = await manager.save(newContact);

        if (onCreateEmailsAndMobiles) {
          await onCreateEmailsAndMobiles(
            manager,
            savedContact,
            emailsAndMobiles,
          );
        }

        if (relations) {
          await this.replaceRelations(
            manager,
            savedContact.contactId,
            relations,
          );
        }

        return savedContact;
      })
      .catch(rethrowForeignKeyViolation);

    return (await this.findOneById(contact.contactId))!;
  }

  async update(
    contact: ContactEntity,
    dto: ContactUpdate,
    emailsAndMobiles: ContactEmailsAndMobiles = {},
    options: ContactUpdateOptions = {},
  ) {
    const { onCreateEmailsAndMobiles, onRemoveEmailsAndMobiles, relations } =
      options;

    await this.repository.manager
      .transaction(async (manager) => {
        const {
          emails: contactEmails,
          mobiles: contactMobiles,
          ...rest
        } = contact;

        // The loaded role relation would win over a changed roleId on save.
        await manager.save(ContactEntity, { ...rest, role: undefined, ...dto });

        const emails = emailsAndMobiles.emails || [];
        const mobiles = emailsAndMobiles.mobiles || [];
        const newEmails: string[] = [];
        const newMobiles: string[] = [];
        const removingEmailsId: string[] = [];
        const removingMobilesId: string[] = [];

        if (emails.length) {
          const currentEmails = contactEmails || [];

          const existingEmails: Set<string> = new Set();

          for (const email of currentEmails) {
            existingEmails.add(email.email);

            const present = emails.includes(email.email);
            if (!present) {
              removingEmailsId.push(email.emailId);
            }
          }

          for (const email of emails) {
            const alreadyPresent = existingEmails.has(email);
            if (!alreadyPresent) {
              newEmails.push(email);
            }
          }
        }

        if (mobiles.length) {
          const currentMobiles = contactMobiles || [];

          const existingMobiles: Set<string> = new Set();

          for (const mobile of currentMobiles) {
            existingMobiles.add(mobile.mobile);

            const present = mobiles.includes(mobile.mobile);
            if (!present) {
              removingMobilesId.push(mobile.mobileId);
            }
          }

          for (const mobile of mobiles) {
            const alreadyPresent = existingMobiles.has(mobile);
            if (!alreadyPresent) {
              newMobiles.push(mobile);
            }
          }
        }

        if (
          (removingEmailsId.length || removingMobilesId.length) &&
          onRemoveEmailsAndMobiles
        ) {
          await onRemoveEmailsAndMobiles(manager, {
            emailIds: removingEmailsId,
            mobileIds: removingMobilesId,
          });
        }

        if (
          (newEmails.length || newMobiles.length) &&
          onCreateEmailsAndMobiles
        ) {
          await onCreateEmailsAndMobiles(manager, contact, {
            emails: newEmails,
            mobiles: newMobiles,
          });
        }

        if (relations) {
          await this.replaceRelations(manager, contact.contactId, relations);
        }
      })
      .catch(rethrowForeignKeyViolation);

    return (await this.findOneById(contact.contactId))!;
  }

  async deactivate(contact: ContactEntity) {
    contact.deactivatedAt = new Date();
    return this.repository.save(contact);
  }

  async activate(contact: ContactEntity) {
    contact.deactivatedAt = null;
    return this.repository.save(contact);
  }

  async delete(id: string) {
    return this.repository.softDelete({ contactId: id });
  }

  async restore(id: string) {
    return this.repository.restore({ contactId: id });
  }

  // ====== Helper functions ======

  private async replaceRelations(
    manager: EntityManager,
    contactId: string,
    relations: ContactRelations,
  ) {
    await this.replaceRows(
      manager,
      ContactAddressEntity,
      contactId,
      relations.addresses,
    );
    await this.replaceRows(
      manager,
      ContactEducationEntity,
      contactId,
      relations.educations,
    );
    await this.replaceRows(
      manager,
      ContactEmploymentHistoryEntity,
      contactId,
      relations.employmentHistories,
    );
    await this.replaceRows(
      manager,
      ContactCertificationEntity,
      contactId,
      relations.certifications,
    );
    await this.replaceRows(
      manager,
      ContactLanguageEntity,
      contactId,
      relations.languages,
    );
    await this.replaceRows(
      manager,
      ContactReferenceEntity,
      contactId,
      relations.references,
    );
  }

  // Hard delete rather than soft delete: the unique indexes on these tables
  // (e.g. contact_id + label) don't exclude soft-deleted rows, so re-inserting
  // the same values would conflict with the old rows.
  private async replaceRows<T extends ObjectLiteral & { contactId: string }>(
    manager: EntityManager,
    entity: EntityTarget<T>,
    contactId: string,
    rows?: DeepPartial<T>[],
  ) {
    if (!rows) return;

    await manager.delete(entity, { contactId });

    if (!rows.length) return;

    await manager.save(
      entity,
      rows.map((row) => ({ ...row, contactId })),
    );
  }
}

// A referenced id (school, language, certification area, ...) that doesn't
// exist is a client error, not a server error.
function rethrowForeignKeyViolation(error: unknown): never {
  if (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string }).code === FOREIGN_KEY_VIOLATION
  ) {
    throw new BadRequestException(
      'One or more referenced records do not exist',
    );
  }

  throw error;
}
