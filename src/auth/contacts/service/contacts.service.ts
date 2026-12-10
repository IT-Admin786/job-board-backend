import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import argon2 from 'argon2';
import { EntityManager } from 'typeorm';

import {
  CreateContactDto,
  FindContactDto,
  SaveEmployerAccountDto,
  SignupContactDto,
  UpdateCandidateProfileDto,
  UpdateContactDto,
  UpdateEmployerAccountDto,
} from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import {
  ContactCreate,
  ContactEmailsAndMobiles,
  ContactImportCreate,
  ContactImportFields,
  ContactImportIdentifiers,
  ContactUniqueFields,
  ContactUpdate,
  CreateApplicantContactInput,
  CreateEmployerContactInput,
  EmployerProfile,
  ReplaceEmailsAndMobilesCallback,
} from '@/auth/contacts/type';
import { EmailsService } from '@/auth/emails/service';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { RoleEntity } from '@/auth/roles/entity';
import { RolesService } from '@/auth/roles/service';
import { SchoolsService } from '@/school/schools/service';
import { APPLICANT_ROLE_NAME, EMPLOYER_ROLE } from '@/shared/constants/role';

@Injectable()
export class ContactsService {
  constructor(
    private readonly contactRepository: ContactRepository,
    private readonly rolesService: RolesService,
    private readonly schoolsService: SchoolsService,
    private readonly emailsService: EmailsService,
    private readonly mobileNumbersService: MobileNumbersService,
  ) {}

  async findAll(dto: FindContactDto) {
    const [data, total] = await this.contactRepository.findAll(dto);
    return { data, total };
  }

  // See ContactRepository.filteredIdsQuery().
  filteredIdsQuery(dto: Omit<FindContactDto, 'page' | 'limit'>) {
    return this.contactRepository.filteredIdsQuery(dto);
  }

  // Employers sign up without a password, like resume applicants — see
  // createApplicantContact() for why password_hash is left null.
  // If a contact already owns the work email, it is onboarded as the employer
  // instead of creating a new one — see onboardExistingEmployer().
  async saveEmployerAccount(dto: SaveEmployerAccountDto) {
    const { workEmail, mobile, ...profile } = dto;
    const role = await this.rolesService.findOrCreateEmployerRole();

    const existingContact = await this.contactRepository.findByEmail(workEmail);
    if (existingContact !== null && !this.isEmployer(existingContact)) {
      return this.onboardExistingEmployer(
        existingContact,
        role.roleId,
        profile,
        mobile,
      );
    }

    const contact = await this.createContactWithRole(
      {
        ...profile,
        lastName: profile.lastName ?? null,
        email: workEmail,
        mobile,
      },
      role.roleId,
    );

    return this.findOneById(contact.contactId);
  }

  // mobile replaces the contact's mobiles. The work email can't be changed
  // here, since the new address would never be verified.
  async updateEmployerAccount(
    contactId: string,
    dto: UpdateEmployerAccountDto,
  ) {
    const contact = await this.findOneById(contactId);

    if (!this.isEmployer(contact)) {
      throw new ForbiddenException('Contact is not an employer');
    }

    const { mobile, ...profile } = dto;
    const emailsAndMobiles = {
      mobiles: mobile != null && mobile !== '' ? [mobile] : undefined,
    };

    await this.checkForConflicts(
      { ...emailsAndMobiles, linkedinUrl: profile.linkedinUrl },
      contact.contactId,
    );

    await this.contactRepository.update(contact, profile, emailsAndMobiles, {
      onReplaceEmailsAndMobiles: (manager, updatedContact, changes) =>
        this.replaceEmailsAndMobiles(manager, updatedContact, changes),
    });

    return this.findOneById(contact.contactId);
  }

  async findCandidateProfile(contactId: string): Promise<ContactEntity> {
    const contact = await this.contactRepository.findProfileById(contactId);

    if (contact == null) {
      throw new NotFoundException('Contact not found');
    }

    if (!this.isCandidate(contact)) {
      throw new ForbiddenException('Contact is not a candidate');
    }

    return contact;
  }

  // Same as updateEmployerAccount(), for candidates: mobile replaces the
  // contact's mobiles and the email can't be changed here.
  async updateCandidateProfile(
    contactId: string,
    dto: UpdateCandidateProfileDto,
  ): Promise<ContactEntity> {
    const contact = await this.contactRepository.findOneWithRoleById(contactId);

    if (contact == null) {
      throw new NotFoundException('Contact not found');
    }

    if (!this.isCandidate(contact)) {
      throw new ForbiddenException('Contact is not a candidate');
    }

    const { mobile, ...profile } = dto;
    const emailsAndMobiles = {
      mobiles: mobile != null && mobile !== '' ? [mobile] : undefined,
    };

    await this.checkForConflicts(
      { ...emailsAndMobiles, linkedinUrl: profile.linkedinUrl },
      contact.contactId,
    );

    await this.contactRepository.update(contact, profile, emailsAndMobiles, {
      onReplaceEmailsAndMobiles: (manager, updatedContact, changes) =>
        this.replaceEmailsAndMobiles(manager, updatedContact, changes),
    });

    return this.findCandidateProfile(contact.contactId);
  }

  async findOneById(id: string, withDeleted?: boolean): Promise<ContactEntity> {
    const contact = await this.contactRepository.findOneById(id, withDeleted);

    if (contact == null) {
      throw new NotFoundException('Contact not found');
    }

    return contact;
  }

  async findByEmail(email: string) {
    return await this.contactRepository.findByEmail(email);
  }

  async findOneByEmailForAuth(email: string): Promise<ContactEntity | null> {
    return this.contactRepository.findByEmailWithPassword(email);
  }

  async findOneByIdForAuth(id: string): Promise<ContactEntity | null> {
    return this.contactRepository.findOneById(id);
  }

  async create(createContactDto: CreateContactDto) {
    const { password, deactivated, dnd, emails, mobiles, ...rest } =
      createContactDto;
    const emailsAndMobiles = {
      emails,
      mobiles,
    };

    if (rest.schoolId != null && rest.schoolId !== '') {
      await this.schoolsService.findById(rest.schoolId);
    }
    await this.rolesService.findOneById(createContactDto.roleId);
    await this.checkForConflicts({
      ...emailsAndMobiles,
      linkedinUrl: rest.linkedinUrl,
    });

    let passwordHash: string | null = null;
    if (password != null && password !== '') {
      passwordHash = await argon2.hash(password);
    }
    const deactivatedAt = deactivated === true ? new Date() : null;
    const dndAt = dnd === true ? new Date() : null;

    return this.contactRepository.create(
      {
        ...rest,
        passwordHash,
        deactivatedAt,
        dndAt,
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
    const role = await this.rolesService.findOrCreateApplicantRole();
    return this.createContactWithRole(input, role.roleId);
  }

  // Same as createApplicantContact(), with the employer role — used by the
  // employer OAuth sign-up.
  async createEmployerContact(
    input: CreateApplicantContactInput,
  ): Promise<ContactEntity> {
    const role = await this.rolesService.findOrCreateEmployerRole();
    return this.createContactWithRole(input, role.roleId);
  }

  // Candidate self sign-up with email and password. The role is always the
  // candidate role. An email that already belongs to a contact is rejected,
  // even when that contact has no password (resume applicant / OAuth
  // sign-up): setting one here, before the email is verified, would let
  // anyone take over that account.
  async signupCandidate(dto: SignupContactDto): Promise<ContactEntity> {
    const { password, ...input } = dto;

    const existingContact = await this.contactRepository.findByEmail(
      input.email,
    );
    if (existingContact != null) {
      throw new ConflictException(
        'An account with this email already exists. Please log in, or sign in with your connected Google or LinkedIn account.',
      );
    }

    const role = await this.rolesService.findOrCreateApplicantRole();
    const passwordHash = await argon2.hash(password);

    const contact = await this.createContactWithRole(
      { ...input, lastName: input.lastName ?? null },
      role.roleId,
      passwordHash,
    );

    return this.findOneById(contact.contactId);
  }

  // Sets (or replaces) the contact's login password. Used by the password
  // reset flow, which has already proven the caller owns one of the
  // contact's emails.
  async updatePassword(contactId: string, password: string) {
    const contact = await this.findOneById(contactId);
    const passwordHash = await argon2.hash(password);

    await this.contactRepository.update(contact, { passwordHash });
  }

  // Moves an existing contact to the employer role. A contact has a single
  // role, so it loses its previous one.
  async assignEmployerRole(contact: ContactEntity) {
    if (this.isEmployer(contact)) {
      return;
    }

    const role = await this.rolesService.findOrCreateEmployerRole();
    await this.contactRepository.assignNewRole(contact, role);
  }

  // Null when the contact is missing, deleted or deactivated.
  async findActiveWithPrimaryEmail(contactId: string) {
    return this.contactRepository.findActiveWithPrimaryEmail(contactId);
  }

  // Expects the contact to be loaded with its role (e.g. findOneById()).
  // role is typed optional because it is undefined at runtime when the
  // relation wasn't loaded.
  isEmployer(contact: { role?: RoleEntity }) {
    return contact.role?.name.toLowerCase() === EMPLOYER_ROLE;
  }

  // Expects the contact to be loaded with its role (e.g. findOneById()).
  isCandidate(contact: ContactEntity) {
    return contact.role?.name.toLowerCase() === APPLICANT_ROLE_NAME;
  }

  async updateCandidateFields(contactId: string, dto: ContactUpdate) {
    if ((dto.linkedinUrl ?? '') !== '') {
      await this.checkForConflicts({ linkedinUrl: dto.linkedinUrl }, contactId);
    }

    const contact = await this.findOneById(contactId);
    await this.contactRepository.update(contact, dto);
  }

  async update(contactId: string, updateContactDto: UpdateContactDto) {
    const contact = await this.findOneById(contactId);

    if (
      updateContactDto.roleId != null &&
      updateContactDto.roleId !== '' &&
      updateContactDto.roleId !== contact.roleId
    ) {
      await this.rolesService.findOneById(updateContactDto.roleId);
    }

    const { deactivated, dnd, ...updateDto } = updateContactDto;

    let deactivatedAt = contact.deactivatedAt;
    let dndAt = contact.dndAt;

    if (deactivated !== undefined) {
      deactivatedAt = deactivated
        ? (contact.deactivatedAt ?? new Date())
        : null;
    }

    if (dnd !== undefined) {
      dndAt = dnd ? (contact.dndAt ?? new Date()) : null;
    }

    await this.checkForConflicts(
      { linkedinUrl: updateDto.linkedinUrl },
      contact.contactId,
    );

    await this.contactRepository.update(contact, {
      ...updateDto,
      deactivatedAt,
      dndAt,
    });

    return this.findOneById(contact.contactId);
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

  // ====== Bulk contact import (see ContactsImporter) ======

  findAllByImportIdentifiers(
    identifiers: ContactImportIdentifiers,
    manager: EntityManager,
  ) {
    return this.contactRepository.findAllByImportIdentifiers(
      identifiers,
      manager,
    );
  }

  findAllByIdsForImport(contactIds: string[], manager: EntityManager) {
    return this.contactRepository.findAllByIdsForImport(contactIds, manager);
  }

  createManyForImport(contacts: ContactImportCreate[], manager: EntityManager) {
    return this.contactRepository.insertMany(contacts, manager);
  }

  // Fills the given columns of an existing contact.
  updateForImport(
    contactId: string,
    fields: ContactImportFields,
    manager: EntityManager,
  ) {
    return this.contactRepository.updateForImport(contactId, fields, manager);
  }

  // ====== Helper functions ======

  // Shared by createApplicantContact() / createEmployerContact() /
  // saveEmployerAccount() / signupCandidate(). passwordHash stays null for
  // every caller except signupCandidate().
  private async createContactWithRole(
    input: CreateEmployerContactInput,
    roleId: string,
    passwordHash: string | null = null,
  ): Promise<ContactEntity> {
    const emails = [input.email];
    const mobiles: string[] = [];

    if (input.mobile != null && input.mobile !== '') mobiles.push(input.mobile);
    if (input.alternateMobile != null && input.alternateMobile !== '')
      mobiles.push(input.alternateMobile);

    const emailsAndMobiles = {
      emails,
      mobiles,
    };
    const linkedinUrl = input.linkedinUrl;

    await this.checkForConflicts({ ...emailsAndMobiles, linkedinUrl });

    const payload: ContactCreate = {
      firstName: input.firstName,
      lastName:
        input.lastName != null && input.lastName !== '' ? input.lastName : null,
      linkedinUrl,
      dob: input.dob,
      gender: input.gender,
      unverifiedSchoolName: input.unverifiedSchoolName,
      roleId,
      passwordHash,
      deactivatedAt: null,
    };

    return await this.contactRepository.create(payload, emailsAndMobiles, {
      onCreateEmailsAndMobiles: (manager, contact, newEmailsAndMobiles) =>
        this.createEmailsAndMobiles(manager, contact, newEmailsAndMobiles),
    });
  }

  // Only fills the fields the contact doesn't have yet, values that already
  // exist are kept as they are. The mobile is added only when the contact has
  // none, since passing it to update() would replace the existing ones.
  private async onboardExistingEmployer(
    contact: ContactEntity,
    roleId: string,
    profile: EmployerProfile,
    mobile?: string,
  ) {
    const missingFields = Object.fromEntries(
      Object.entries<string | undefined>(profile).filter(
        ([key, value]: [keyof EmployerProfile, string | undefined]) =>
          value !== undefined && contact[key] == null,
      ),
    ) satisfies ContactUpdate;

    const emailsAndMobiles: ContactEmailsAndMobiles = {
      mobiles: mobile !== undefined ? [mobile] : undefined,
    };

    await this.checkForConflicts(
      { ...emailsAndMobiles, linkedinUrl: missingFields.linkedinUrl },
      contact.contactId,
    );

    await this.contactRepository.update(
      contact,
      { ...missingFields, roleId },
      emailsAndMobiles,
      {
        // Only adds: the contact's other mobiles are kept.
        onReplaceEmailsAndMobiles: (manager, updatedContact, { added }) =>
          this.createEmailsAndMobiles(manager, updatedContact, added),
      },
    );

    return this.findOneById(contact.contactId);
  }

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
    if (emailsAndMobiles.emails != null && emailsAndMobiles.emails.length > 0) {
      await this.emailsService.createMany(
        {
          contactId: contact.contactId,
          emails: emailsAndMobiles.emails,
          verified: false,
        },
        manager,
      );
    }

    if (
      emailsAndMobiles.mobiles != null &&
      emailsAndMobiles.mobiles.length > 0
    ) {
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

  // Runs inside ContactRepository's transaction. Emails go through
  // EmailsService as before; mobiles are replaced in one step, so their
  // primary is synced once and the numbers aren't checked again (the caller
  // ran checkForConflicts()).
  private async replaceEmailsAndMobiles(
    manager: EntityManager,
    contact: ContactEntity,
    { added, removedIds }: Parameters<ReplaceEmailsAndMobilesCallback>[2],
  ) {
    if (removedIds.emailIds.length > 0) {
      await this.emailsService.deleteMany(removedIds.emailIds, manager);
    }

    if (added.emails != null && added.emails.length > 0) {
      await this.emailsService.createMany(
        {
          contactId: contact.contactId,
          emails: added.emails,
          verified: false,
        },
        manager,
      );
    }

    const addedMobiles = added.mobiles ?? [];
    if (removedIds.mobileIds.length > 0 || addedMobiles.length > 0) {
      await this.mobileNumbersService.replaceForContact(
        contact.contactId,
        removedIds.mobileIds,
        addedMobiles,
        manager,
      );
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
}
