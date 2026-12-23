import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';

import { FindContactCertificationDto } from '@/auth/contact-certifications/dto';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import {
  ContactCertificationCreate,
  ContactCertificationImport,
  ContactCertificationUpdate,
} from '@/auth/contact-certifications/types';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
import { hasValue, paginate } from '@/shared/utils';

@Injectable()
export class ContactCertificationRepository {
  constructor(
    @InjectRepository(ContactCertificationEntity, 'postgres')
    private readonly repository: Repository<ContactCertificationEntity>,
  ) {}

  async findAll(dto: FindContactCertificationDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'contactCertification',
    );

    if (hasValue(dto.contactId)) {
      queryBuilder.andWhere('contactCertification.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    queryBuilder
      .addSelect('contactCertification.createdAt')
      .orderBy('contactCertification.createdAt', 'DESC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  findById(contactCertificationId: string) {
    return this.repository.findOne({ where: { contactCertificationId } });
  }

  findAllForContact(contactId: string) {
    return this.repository.find({
      where: { contactId },
      order: { createdAt: 'ASC' },
    });
  }

  findManyForContact(contactId: string, contactCertificationIds: string[]) {
    return this.repository.find({
      where: { contactId, contactCertificationId: In(contactCertificationIds) },
    });
  }

  build(dto: ContactCertificationCreate) {
    return this.repository.create(dto);
  }

  assign(
    certification: ContactCertificationEntity,
    dto: ContactCertificationUpdate,
  ) {
    return this.repository.merge(certification, dto);
  }

  // One transaction. The stored rows in releaseIds first leave the unique
  // index, which covers active rows only, by being soft-deleted, so a batch
  // can move a certificate to a new row or swap two: save() runs inserts
  // before updates, and the index is checked on every statement. They are
  // restored before the transaction ends. Changing their certificate id
  // instead could collide with a certificate id a user typed.
  saveMany(certifications: ContactCertificationEntity[], releaseIds: string[]) {
    return this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(ContactCertificationEntity);

      if (releaseIds.length === 0) {
        return repository.save(certifications);
      }

      await repository.softDelete({ contactCertificationId: In(releaseIds) });
      // deletedAt isn't selected, so save() leaves it as it is.
      const saved = await repository.save(certifications);
      await repository.restore({ contactCertificationId: In(releaseIds) });

      return saved;
    });
  }

  deleteMany(contactCertificationIds: string[]) {
    return this.repository.softDelete({
      contactCertificationId: In(contactCertificationIds),
    });
  }

  async create(dto: ContactCertificationCreate) {
    const newCertification = this.repository.create(dto);
    return this.repository.save(newCertification);
  }

  async update(
    certification: ContactCertificationEntity,
    dto: ContactCertificationUpdate,
  ) {
    this.repository.merge(certification, dto);
    return this.repository.save(certification);
  }

  async delete(contactCertificationId: string) {
    return this.repository.softDelete({ contactCertificationId });
  }

  // ====== Bulk contact import ======

  findAllByContactIds(contactIds: string[], manager: EntityManager) {
    return manager
      .getRepository(ContactCertificationEntity)
      .findBy({ contactId: In(contactIds) });
  }

  // One INSERT per chunk of rows.
  async insertMany(rows: ContactCertificationImport[], manager: EntityManager) {
    const repository = manager.getRepository(ContactCertificationEntity);

    await repository.save(repository.create(rows), {
      chunk: BULK_INSERT_CHUNK_SIZE,
    });
  }
}
