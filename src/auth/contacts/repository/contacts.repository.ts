import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';

import { FindContactDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import {
  ContactUniqueFields,
  CreateApplicantContactRepoDto,
  CreateContactRepoDto,
  UpdateContactCandidateFieldsInput,
  UpdateContactRepoDto,
} from '@/auth/contacts/type';
import { ActiveStatusEnum } from '@/shared/types';

@Injectable()
export class ContactRepository {
  constructor(
    @InjectRepository(ContactEntity, 'postgres')
    private readonly repository: Repository<ContactEntity>,
  ) {}

  async create(dto: CreateContactRepoDto) {
    const newContact = this.repository.create(dto);
    return await this.repository.save(newContact);
  }

  findConflict(fields: ContactUniqueFields, ignoreId?: string) {
    const queryBuilder = this.repository.createQueryBuilder('contact');
    const emailArray = [
      fields.email,
      fields.alternateEmail,
      fields.workEmail,
      fields.alternateWorkEmail,
    ];
    const mobileArray = [
      fields.mobile,
      fields.alternateMobile,
      fields.workMobile,
    ];

    queryBuilder.where(
      new Brackets((qb) => {
        qb.orWhere('contact.email IN (:...emails)', { emails: emailArray });
        qb.orWhere('contact.alternateEmail IN (:...alternateEmails)', {
          alternateEmails: emailArray,
        });
        qb.orWhere('contact.workEmail IN (:...workEmails)', {
          workEmails: emailArray,
        });
        qb.orWhere('contact.alternateWorkEmail IN (:...alternateWorkEmails)', {
          alternateWorkEmails: emailArray,
        });

        qb.orWhere('contact.mobile IN (:...mobiles)', { mobiles: mobileArray });
        qb.orWhere('contact.workMobile IN (:...workMobiles)', {
          workMobiles: mobileArray,
        });
        qb.orWhere('contact.alternateMobile IN (:...alternateMobiles)', {
          alternateMobiles: mobileArray,
        });
      }),
    );

    if (ignoreId) {
      queryBuilder.andWhere('contact.contactId != :ignoreId', { ignoreId });
    }

    return queryBuilder.getOne();
  }

  findAll(dto: FindContactDto) {
    const queryBuilder = this.repository.createQueryBuilder('contact');

    queryBuilder.leftJoinAndSelect('contact.role', 'role');

    if (dto.search) {
      queryBuilder.andWhere(
        '(contact.firstName ILIKE :search OR contact.lastName ILIKE :search OR contact.email ILIKE :search)',
        { search: `%${dto.search}%` },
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

    return queryBuilder.getManyAndCount();
  }

  findOneById(id: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        contactId: id,
      },
      withDeleted,
    });
  }

  findByEmail(email: string) {
    return this.repository.findOne({ where: { email } });
  }

  // Applicant contacts created from a resume upload have no password and
  // possibly no mobile number — see ContactsService.createApplicantContact.
  createApplicant(data: CreateApplicantContactRepoDto) {
    const newContact = this.repository.create({
      ...data,
      passwordHash: null,
      deactivatedAt: null,
    });
    return this.repository.save(newContact);
  }

  update(contact: ContactEntity, dto: UpdateContactRepoDto) {
    this.repository.merge(contact, dto);
    return this.repository.save(contact);
  }

  async updateCandidateFields(
    contactId: string,
    fields: UpdateContactCandidateFieldsInput,
  ): Promise<void> {
    await this.repository.update({ contactId }, fields);
  }

  deactivate(contact: ContactEntity) {
    contact.deactivatedAt = new Date();
    return this.repository.save(contact);
  }

  activate(contact: ContactEntity) {
    contact.deactivatedAt = null;
    return this.repository.save(contact);
  }

  delete(id: string) {
    return this.repository.softDelete({ contactId: id });
  }

  restore(id: string) {
    return this.repository.restore({ contactId: id });
  }
}
