import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';

import {
  CreateContactDto,
  FindContactDto,
  UpdateContactDto,
} from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactUniqueFields } from '@/auth/contacts/type';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '@/shared/constants';
import { ActiveStatusEnum } from '@/shared/types';

type CreateContactData = Omit<CreateContactDto, 'password'> & {
  passwordHash: string;
};

@Injectable()
export class ContactRepository {
  constructor(
    @InjectRepository(ContactEntity, 'postgres')
    private readonly repository: Repository<ContactEntity>,
  ) {}

  async create(dto: CreateContactData) {
    const newContact = this.repository.create(dto);
    const savedContact = await this.repository.save(newContact);
    const contact = await this.findOneById(savedContact.contactId);

    if (!contact) {
      throw new InternalServerErrorException(
        'Failed to load newly created contact',
      );
    }

    return contact;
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

    switch (dto.deactivated) {
      case ActiveStatusEnum.ACTIVE:
        queryBuilder.andWhere('contact.deactivatedAt IS NULL');
        break;
      case ActiveStatusEnum.INACTIVE:
        queryBuilder.andWhere('contact.deactivatedAt IS NOT NULL');
        break;
    }

    const page = Math.max(dto.page || 0, 1);
    const limit = Math.min(
      Math.max(dto.limit || 0, DEFAULT_PAGE_LIMIT),
      MAX_PAGE_LIMIT,
    );

    if (limit) {
      const skipPages = (page - 1) * limit;
      queryBuilder.skip(skipPages).take(limit);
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

  update(contact: ContactEntity, dto: UpdateContactDto) {
    this.repository.merge(contact, dto);
    return this.repository.save(contact);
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
