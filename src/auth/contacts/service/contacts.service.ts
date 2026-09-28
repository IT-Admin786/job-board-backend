import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import argon2 from 'argon2';
import { EntityManager } from 'typeorm';

import {
  CreateContactDto,
  FindContactDto,
  UpdateContactDto,
} from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import {
  ContactCreate,
  ContactEmailsAndMobiles,
  ContactUniqueFields,
  ContactUpdate,
  CreateApplicantContactInput,
} from '@/auth/contacts/type';
import { EmailsService } from '@/auth/emails/service';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { RolesService } from '@/auth/roles/service';

@Injectable()
export class ContactsService {
  constructor(
    private readonly contactRepository: ContactRepository,
    private readonly rolesService: RolesService,
    private readonly emailsService: EmailsService,
    private readonly mobileNumbersService: MobileNumbersService,
  ) {}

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

  async findByEmail(email: string) {
    return await this.contactRepository.findByEmail(email);
  }

  async create(createContactDto: CreateContactDto) {
    const { password, deactivated, emails, mobiles, ...rest } =
      createContactDto;
    const emailsAndMobiles = this.normalizeEmailsAndMobiles({
      emails,
      mobiles,
    });

    await this.rolesService.findOneById(createContactDto.roleId);
    await this.checkForConflicts({
      ...emailsAndMobiles,
      linkedinUrl: rest.linkedinUrl,
    });

    const passwordHash = await argon2.hash(password);
    const deactivatedAt = deactivated ? new Date() : null;

    return this.contactRepository.create(
      {
        ...rest,
        passwordHash,
        deactivatedAt,
      },
      emailsAndMobiles,
      {
        onCreateEmailsAndMobiles: (manager, contact, newEmailsAndMobiles) =>
          this.createEmailsAndMobiles(manager, contact, newEmailsAndMobiles),
      },
    );
  }

  /**
   * Creates a Contact for a resume applicant who has no login credentials
   * — used only by the resume-upload flow (ResumeService.syncContact),
   * never by the admin/public Contact-management API, which still requires
   * a real password via CreateContactDto. The role is resolved through
   * RolesService rather than a hardcoded roleId; password_hash is
   * intentionally left null rather than a fabricated value — see the
   * warning on ContactEntity.passwordHash about why any future
   * authentication code must reject a null password_hash outright.
   */
  async createApplicantContact(
    input: CreateApplicantContactInput,
  ): Promise<ContactEntity> {
    const emails = [input.email];
    const mobiles: string[] = [];

    if (input.mobile) mobiles.push(input.mobile);
    if (input.alternateMobile) mobiles.push(input.alternateMobile);

    const emailsAndMobiles = this.normalizeEmailsAndMobiles({
      emails,
      mobiles,
    });
    const linkedinUrl = input.linkedinUrl;

    await this.checkForConflicts({ ...emailsAndMobiles, linkedinUrl });

    const role = await this.rolesService.findOrCreateApplicantRole();

    const payload: ContactCreate = {
      firstName: input.firstName,
      lastName: input.lastName || null,
      linkedinUrl,
      dob: input.dob,
      roleId: role.roleId,
      passwordHash: null,
      deactivatedAt: null,
    };

    return await this.contactRepository.create(payload, emailsAndMobiles, {
      onCreateEmailsAndMobiles: (manager, contact, newEmailsAndMobiles) =>
        this.createEmailsAndMobiles(manager, contact, newEmailsAndMobiles),
    });
  }

  async updateCandidateFields(contactId: string, dto: ContactUpdate) {
    if (dto.linkedinUrl) {
      await this.checkForConflicts({ linkedinUrl: dto.linkedinUrl }, contactId);
    }

    const contact = await this.findOneById(contactId);
    await this.contactRepository.update(contact, dto);
  }

  async update(contactId: string, updateContactDto: UpdateContactDto) {
    const contact = await this.findOneById(contactId);

    if (updateContactDto.roleId && updateContactDto.roleId !== contact.roleId) {
      await this.rolesService.findOneById(updateContactDto.roleId);
    }

    const { deactivated, emails, mobiles, ...updateDto } = updateContactDto;
    const emailsAndMobiles = this.normalizeEmailsAndMobiles({
      emails,
      mobiles,
    });
    const deactivatedAt = deactivated ? new Date() : null;

    await this.checkForConflicts(
      { ...emailsAndMobiles, linkedinUrl: updateDto.linkedinUrl },
      contact.contactId,
    );

    return this.contactRepository.update(
      contact,
      {
        ...updateDto,
        deactivatedAt,
      },
      emailsAndMobiles,
      {
        onCreateEmailsAndMobiles: (
          manager,
          updatedContact,
          newEmailsAndMobiles,
        ) =>
          this.createEmailsAndMobiles(
            manager,
            updatedContact,
            newEmailsAndMobiles,
          ),
        onRemoveEmailsAndMobiles: (manager, removedIds) =>
          this.removeEmailsAndMobiles(manager, removedIds),
      },
    );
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

  // Runs inside ContactRepository's transaction (via the manager it passes
  // in) - creates the given contact's emails/mobiles through their own
  // services, so their conflict-checking and row-building logic lives there,
  // not duplicated in the contacts layer. ContactRepository re-fetches the
  // contact afterward rather than reading this back, so there's nothing to
  // return here.
  private async createEmailsAndMobiles(
    manager: EntityManager,
    contact: ContactEntity,
    emailsAndMobiles: ContactEmailsAndMobiles,
  ) {
    if (emailsAndMobiles.emails?.length) {
      await this.emailsService.createMany(
        {
          contactId: contact.contactId,
          emails: emailsAndMobiles.emails,
          verified: false,
        },
        manager,
      );
    }

    if (emailsAndMobiles.mobiles?.length) {
      await this.mobileNumbersService.createMany(
        {
          contactId: contact.contactId,
          mobiles: emailsAndMobiles.mobiles,
          verified: false,
        },
        manager,
      );
    }
  }

  // Runs inside ContactRepository's transaction - removes the given
  // emails/mobiles (by id) through their own services, same reasoning as
  // createEmailsAndMobiles above.
  private async removeEmailsAndMobiles(
    manager: EntityManager,
    { emailIds, mobileIds }: { emailIds: string[]; mobileIds: string[] },
  ) {
    if (emailIds.length) {
      await this.emailsService.deleteMany(emailIds, manager);
    }

    if (mobileIds.length) {
      await this.mobileNumbersService.deleteMany(mobileIds, manager);
    }
  }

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
        'A contact with the same email, mobile number or LinkedIn URL already exists',
      );
    }
  }

  // Trims and de-duplicates so repeated values in one request never reach
  // the unique indexes.
  private normalizeEmailsAndMobiles({
    emails,
    mobiles,
  }: ContactEmailsAndMobiles) {
    const emailsAndMobiles: ContactEmailsAndMobiles = {};

    const emailSet: Set<string> = new Set();
    const mobileSet: Set<string> = new Set();

    if (emails) {
      emailsAndMobiles.emails = [];

      for (const email of emails) {
        emailSet.add(email.trim());
      }

      for (const email of emailSet) {
        emailsAndMobiles.emails.push(email);
      }
    }

    if (mobiles) {
      emailsAndMobiles.mobiles = [];

      for (const mobile of mobiles) {
        mobileSet.add(mobile.trim());
      }

      for (const mobile of mobileSet) {
        emailsAndMobiles.mobiles.push(mobile);
      }
    }

    return emailsAndMobiles;
  }
}
