import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, In, Repository } from 'typeorm';

import { FindContactAddressDto } from '@/auth/contact-addresses/dto';
import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import {
  ContactAddressCreate,
  ContactAddressFindOne,
  ContactAddressUpdate,
} from '@/auth/contact-addresses/types';
import { ContactEntity } from '@/auth/contacts/entity';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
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

    if (dto.contactId != null && dto.contactId !== '') {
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
  async findOne(
    dto: ContactAddressFindOne,
    ignoreId?: string,
    manager: EntityManager = this.repository.manager,
  ) {
    const queryBuilder = manager
      .getRepository(ContactAddressEntity)
      .createQueryBuilder('contactAddress')
      .withDeleted()
      .addSelect('contactAddress.deletedAt')
      .where('contactAddress.contactId = :contactId', {
        contactId: dto.contactId,
      })
      .andWhere('contactAddress.label = :label', { label: dto.label });

    if (ignoreId != null && ignoreId !== '') {
      queryBuilder.andWhere('contactAddress.contactAddressId != :ignoreId', {
        ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  findOneForContact(contactId: string) {
    return this.repository.findOne({ where: { contactId } });
  }

  findAllForContact(contactId: string) {
    return this.repository.find({
      where: { contactId },
      order: { createdAt: 'ASC' },
    });
  }

  findManyForContact(
    contactId: string,
    contactAddressIds: string[],
    manager: EntityManager = this.repository.manager,
  ) {
    return manager.getRepository(ContactAddressEntity).find({
      where: { contactId, contactAddressId: In(contactAddressIds) },
    });
  }

  // Includes soft-deleted rows: the (contact_id, label) unique index isn't
  // partial, so a deleted address still holds its label.
  findByLabelsForContact(
    contactId: string,
    labels: string[],
    manager: EntityManager = this.repository.manager,
  ) {
    return manager
      .getRepository(ContactAddressEntity)
      .createQueryBuilder('contactAddress')
      .withDeleted()
      .addSelect('contactAddress.deletedAt')
      .where('contactAddress.contactId = :contactId', { contactId })
      .andWhere('contactAddress.label IN (:...labels)', { labels })
      .getMany();
  }

  build(dto: ContactAddressCreate) {
    return this.repository.create(dto);
  }

  assign(address: ContactAddressEntity, dto: ContactAddressUpdate) {
    return this.repository.merge(address, dto);
  }

  // Runs work in one transaction that first locks the contact row, as the
  // candidate profile update does before writing its Home address: contact
  // first, addresses second, so the two can't deadlock.
  withLockedContact<T>(
    contactId: string,
    work: (manager: EntityManager) => Promise<T>,
  ) {
    return this.repository.manager.transaction(async (manager) => {
      await this.lockContact(contactId, manager);

      return work(manager);
    });
  }

  // Restores the given soft-deleted rows and saves every address, in the
  // caller's transaction.
  async saveMany(
    addresses: ContactAddressEntity[],
    restoreIds: string[],
    manager: EntityManager,
  ) {
    const repository = manager.getRepository(ContactAddressEntity);

    if (restoreIds.length > 0) {
      await repository.restore({ contactAddressId: In(restoreIds) });
    }

    return repository.save(addresses);
  }

  deleteMany(contactAddressIds: string[]) {
    return this.repository.softDelete({
      contactAddressId: In(contactAddressIds),
    });
  }

  // In the caller's transaction, which holds the contact's lock (see
  // withLockedContact()).
  create(dto: ContactAddressCreate, manager: EntityManager) {
    const repository = manager.getRepository(ContactAddressEntity);

    return repository.save(repository.create(dto));
  }

  private lockContact(contactId: string, manager: EntityManager) {
    return manager.findOne(ContactEntity, {
      select: { contactId: true },
      where: { contactId },
      lock: { mode: 'pessimistic_write' },
    });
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

  // ====== Bulk contact import ======

  // Rows of the given contacts, soft-deleted ones included.
  findAllByContactIdsWithDeleted(contactIds: string[], manager: EntityManager) {
    return manager
      .getRepository(ContactAddressEntity)
      .createQueryBuilder('contactAddress')
      .withDeleted()
      .addSelect('contactAddress.deletedAt')
      .where('contactAddress.contactId IN (:...contactIds)', { contactIds })
      .getMany();
  }

  // One INSERT per chunk of rows.
  async insertMany(
    rows: DeepPartial<ContactAddressEntity>[],
    manager: EntityManager,
  ) {
    const repository = manager.getRepository(ContactAddressEntity);

    await repository.save(repository.create(rows), {
      chunk: BULK_INSERT_CHUNK_SIZE,
    });
  }
}
