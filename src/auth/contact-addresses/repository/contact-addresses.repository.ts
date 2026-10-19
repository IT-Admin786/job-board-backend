import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindContactAddressDto } from '@/auth/contact-addresses/dto';
import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import {
  ContactAddressCreate,
  ContactAddressFindOne,
  ContactAddressUpdate,
} from '@/auth/contact-addresses/types';
import { applyAddressFilters, paginate } from '@/shared/utils';

@Injectable()
export class ContactAddressRepository {
  constructor(
    @InjectRepository(ContactAddressEntity, 'postgres')
    private readonly repository: Repository<ContactAddressEntity>,
  ) {}

  async findAll(dto: FindContactAddressDto) {
    const queryBuilder = this.repository.createQueryBuilder('contactAddress');

    applyAddressFilters(queryBuilder, 'contactAddress', dto);

    if (dto.contactId) {
      queryBuilder.andWhere('contactAddress.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    queryBuilder
      .addSelect('contactAddress.createdAt')
      .orderBy('contactAddress.createdAt', 'DESC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findById(contactAddressId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: { contactAddressId },
      withDeleted,
    });
  }

  // Includes soft-deleted rows: the (contact_id, label) unique index isn't
  // partial, so a deleted address still holds its label.
  async findOne(dto: ContactAddressFindOne, ignoreId?: string) {
    const queryBuilder = this.repository
      .createQueryBuilder('contactAddress')
      .withDeleted()
      .addSelect('contactAddress.deletedAt')
      .where('contactAddress.contactId = :contactId', {
        contactId: dto.contactId,
      })
      .andWhere('contactAddress.label = :label', { label: dto.label });

    if (ignoreId) {
      queryBuilder.andWhere('contactAddress.contactAddressId != :ignoreId', {
        ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  findOneForContact(contactId: string) {
    return this.repository.findOne({ where: { contactId } });
  }

  async create(dto: ContactAddressCreate) {
    const newAddress = this.repository.create(dto);
    return this.repository.save(newAddress);
  }

  async update(address: ContactAddressEntity, dto: ContactAddressUpdate) {
    this.repository.merge(address, dto);
    return this.repository.save(address);
  }

  save(address: ContactAddressEntity) {
    return this.repository.save(address);
  }

  async delete(contactAddressId: string) {
    return this.repository.softDelete({ contactAddressId });
  }
}
