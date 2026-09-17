import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import argon2 from 'argon2';

import {
  CreateContactDto,
  FindContactDto,
  UpdateContactDto,
} from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import {
  ContactUniqueFields,
  UpdateContactCandidateFieldsInput,
} from '@/auth/contacts/type';
import { RolesService } from '@/auth/roles/service';

@Injectable()
export class ContactsService {
  constructor(
    private readonly contactRepository: ContactRepository,
    private readonly rolesService: RolesService,
  ) {}

  async create(createContactDto: CreateContactDto) {
    await this.rolesService.findOneById(createContactDto.roleId);
    await this.checkForConflicts(createContactDto);

    const { password, deactivated, ...rest } = createContactDto;
    const passwordHash = await argon2.hash(password);
    let deactivatedAt: Date | null = null;

    if (deactivated !== undefined && deactivated === true) {
      deactivatedAt = new Date();
    } else {
      deactivatedAt = null;
    }

    return this.contactRepository.create({
      ...rest,
      passwordHash,
      deactivatedAt,
    });
  }

  async findAll(dto: FindContactDto) {
    const [data, total] = await this.contactRepository.findAll(dto);
    return { data, total };
  }

  async findOneById(id: string, withDeleted?: boolean): Promise<ContactEntity> {
    const contact = await this.contactRepository.findOneById(id, withDeleted);

    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    return contact;
  }

  // Returns null (no exception) when there's no match — this is a lookup
  // for optional resume-driven enrichment, not a required-resource fetch.
  findByEmail(email: string): Promise<ContactEntity | null> {
    return this.contactRepository.findByEmail(email);
  }

  async updateCandidateFields(
    contactId: string,
    fields: UpdateContactCandidateFieldsInput,
  ): Promise<void> {
    if (Object.keys(fields).length === 0) return;

    await this.contactRepository.updateCandidateFields(contactId, fields);
  }

  async update(id: string, updateContactDto: UpdateContactDto) {
    const contact = await this.findOneById(id);

    if (updateContactDto.roleId && updateContactDto.roleId !== contact.roleId) {
      await this.rolesService.findOneById(updateContactDto.roleId);
    }

    await this.checkForConflicts(updateContactDto, contact.contactId);

    const { deactivated, ...updateDto } = updateContactDto;
    const deactivatedAt = deactivated ? new Date() : null;

    return this.contactRepository.update(contact, {
      ...updateDto,
      deactivatedAt,
    });
  }

  async deactivate(id: string): Promise<ContactEntity> {
    const contact = await this.findOneById(id);
    return this.contactRepository.deactivate(contact);
  }

  async activate(id: string): Promise<ContactEntity> {
    const contact = await this.findOneById(id);
    return this.contactRepository.activate(contact);
  }

  async remove(id: string) {
    await this.findOneById(id);
    await this.contactRepository.delete(id);
  }

  async restore(id: string) {
    await this.findOneById(id, true);
    await this.contactRepository.restore(id);
  }

  // ====== Helper functions ======

  private async checkForConflicts(
    fields: ContactUniqueFields,
    ignoreId?: string,
  ) {
    const conflictingContact = await this.contactRepository.findConflict(
      fields,
      ignoreId,
    );

    if (conflictingContact) {
      throw new ConflictException(
        'A contact with the same email or mobile number already exists',
      );
    }
  }
}
