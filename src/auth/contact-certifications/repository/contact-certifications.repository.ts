import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { FindContactCertificationDto } from '@/auth/contact-certifications/dto';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import {
  ContactCertificationCreate,
  ContactCertificationUpdate,
} from '@/auth/contact-certifications/types';
import { paginate } from '@/shared/utils';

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

    if (dto.contactId) {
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

  // A single save() of the whole array runs in one transaction.
  saveMany(certifications: ContactCertificationEntity[]) {
    return this.repository.save(certifications);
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
}
