import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import argon2 from 'argon2';
import { EntityManager } from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import {
  CandidateApplicationAutofillAddressResponseDto,
  CandidateApplicationAutofillResponseDto,
  ChangeEmployerSchoolDto,
  CreateContactDto,
  FindContactDto,
  SaveEmployerAccountDto,
  SignupContactDto,
  UpdateCandidateProfileDto,
  UpdateContactDto,
  UpdateEmployerAccountDto,
  UpdateEmployerProfileDto,
} from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import {
  CandidateLocation,
  ContactBlankFields,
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
  ProfileUpdate,
} from '@/auth/contacts/type';
import { EmailsService } from '@/auth/emails/service';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { ProfileImageCleanupsService } from '@/auth/profile-image-cleanups/service';
import { RoleEntity } from '@/auth/roles/entity';
import { RolesService } from '@/auth/roles/service';
import { SchoolsService } from '@/school/schools/service';
import { APPLICANT_ROLE_NAME, EMPLOYER_ROLE } from '@/shared/constants/role';
import { FileUploadService } from '@/shared/modules/file-upload';
import {
  CandidateProfileCompletion,
  CandidateProfileSectionEnum,
  ContactDocumentTypeEnum,
  FileUploadFolderEnum,
} from '@/shared/types';
import {
  candidateFolder,
  handleForeignKeyNotFound,
  hasValue,
  isEmailOnWebsiteDomain,
} from '@/shared/utils';

// Profile fields stored in NOT NULL columns, or turned into rows that need a
// value. They may be omitted, but not sent as null.
const NON_NULLABLE_PROFILE_FIELDS = [
  'firstName',
  'mobile',
  'city',
  'state',
  'zipCode',
] as const satisfies (keyof UpdateCandidateProfileDto)[];

@Injectable()
export class ContactsService {
  private readonly logger = new Logger(ContactsService.name);

  constructor(
    private readonly contactRepository: ContactRepository,
    private readonly rolesService: RolesService,
    private readonly schoolsService: SchoolsService,
    private readonly emailsService: EmailsService,
    private readonly mobileNumbersService: MobileNumbersService,
    private readonly fileUploadService: FileUploadService,
    private readonly profileImageCleanups: ProfileImageCleanupsService,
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
      mobiles: mobile !== undefined ? [mobile] : undefined,
    };

    await this.checkForConflicts(
      { ...emailsAndMobiles, linkedinUrl: profile.linkedinUrl },
      contact.contactId,
    );

    await this.contactRepository.update(contact, profile, emailsAndMobiles, {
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
        this.removeEmailsAndMobiles(manager, removedIds, {
          syncPrimary: true,
          contactId: contact.contactId,
        }),
    });

    return this.findOneById(contact.contactId);
  }

  async findEmployerProfile(contactId: string) {
    const contact = await this.contactRepository.findEmployerProfile(contactId);

    if (contact === null) {
      throw new NotFoundException('Contact not found');
    }

    return contact;
  }

  // Only the fields sent are changed. A new profile image replaces the current
  // one, see updateProfile().
  async updateEmployerProfile(
    contactId: string,
    dto: UpdateEmployerProfileDto,
    profileImage?: Express.Multer.File,
  ) {
    this.checkNotNull(dto, ['firstName']);

    await this.updateProfile(contactId, {
      fields: dto,
      profileImage,
      checkRole: (contact) => this.checkEmployer(contact),
    });

    return this.findEmployerProfile(contactId);
  }

  // Only verified schools can be picked. The employer is linked to the school,
  // which gives access to its jobs and applicants, only when one of their
  // verified emails is on the school's website domain. Otherwise they're left
  // without a school and its name is saved as unverifiedSchoolName. Picking the
  // school they're already linked to keeps the link, which staff may have set.
  async changeEmployerSchool(
    contactId: string,
    { schoolId }: ChangeEmployerSchoolDto,
  ) {
    const checkRole: ProfileUpdate['checkRole'] = (contact) =>
      this.checkEmployer(contact);
    const contact = await this.findContactToUpdate(contactId, {}, checkRole);

    const school = await handleForeignKeyNotFound(
      () => this.schoolsService.findById(schoolId),
      'School not found',
    );

    if (school.verifiedAt === null) {
      throw new BadRequestException('Pick a verified school');
    }

    await this.contactRepository.updateWithoutRefresh(
      contact,
      {},
      {},
      {
        onLocked: (current, manager) =>
          this.checkLockedContact(current, manager, checkRole),
        getFieldsDynamically: async (current, manager) => {
          const verifiedEmails =
            await this.contactRepository.findVerifiedEmails(contactId, manager);
          const belongsToSchool =
            current.schoolId === school.schoolId ||
            verifiedEmails.some(({ email }) =>
              isEmailOnWebsiteDomain(email, school.website),
            );

          return belongsToSchool
            ? { schoolId: school.schoolId, unverifiedSchoolName: null }
            : { schoolId: null, unverifiedSchoolName: school.name };
        },
      },
    );

    return this.findEmployerProfile(contactId);
  }

  async findOneById(id: string, withDeleted?: boolean): Promise<ContactEntity> {
    const contact = await this.contactRepository.findOneById(id, withDeleted);

    if (contact === null) {
      throw new NotFoundException('Contact not found');
    }

    return contact;
  }

  async findByEmail(email: string) {
    return await this.contactRepository.findByEmail(email);
  }

  async existsVerifiedAccountByEmail(email: string): Promise<boolean> {
    return this.contactRepository.existsVerifiedAccountByEmail(email);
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

    if (rest.schoolId != null) {
      await this.schoolsService.findById(rest.schoolId);
    }
    await this.rolesService.findOneById(createContactDto.roleId);
    await this.checkForConflicts({
      ...emailsAndMobiles,
      linkedinUrl: rest.linkedinUrl,
    });

    let passwordHash: string | null = null;
    if (password !== undefined) {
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
        ...(rest.profileUrl != null && {
          onBeforeCreate: (manager: EntityManager) =>
            this.profileImageCleanups.reserveForAssignment(
              manager,
              rest.profileUrl as string,
            ),
        }),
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
    if (existingContact !== null) {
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
  isEmployer(contact: { role?: RoleEntity | null }) {
    return contact.role?.name.toLowerCase() === EMPLOYER_ROLE;
  }

  private checkEmployer(contact: { role?: RoleEntity | null }) {
    if (!this.isEmployer(contact)) {
      throw new ForbiddenException('Contact is not an employer');
    }
  }

  // Candidates and employers update their profile through the same endpoint;
  // any other role, or none, is refused. An employer's needs an employer
  // session, as on the employer routes: a candidate session outlives the
  // contact becoming an employer. It also needs dto.contactId (see
  // updateCandidateProfile()).
  private checkCanUpdateProfile(
    contact: { role?: RoleEntity | null },
    dto: UpdateCandidateProfileDto,
    isEmployerSession: boolean,
  ) {
    const roleName = contact.role?.name.toLowerCase();

    if (roleName !== APPLICANT_ROLE_NAME && roleName !== EMPLOYER_ROLE) {
      throw new ForbiddenException('Contact is not a candidate or an employer');
    }

    if (roleName !== EMPLOYER_ROLE) {
      return;
    }

    if (!isEmployerSession) {
      throw new ForbiddenException(
        'Sign in as an employer to update this profile',
      );
    }

    if (dto.contactId === undefined) {
      throw new BadRequestException('contactId is required for employers');
    }
  }

  // Bulk import: locks the existing contacts it may write to, in id order,
  // before any of them is written (see ContactRepository.lockContacts()).
  lockContactsForImport(contactIds: string[], manager: EntityManager) {
    return this.contactRepository.lockContacts(contactIds, manager);
  }

  async updateCandidateFields(contactId: string, dto: ContactUpdate) {
    if (dto.linkedinUrl != null) {
      await this.checkForConflicts({ linkedinUrl: dto.linkedinUrl }, contactId);
    }

    const contact = await this.findOneById(contactId);
    await this.contactRepository.update(contact, dto);
  }

  // Sets the contact's last name, gender and LinkedIn URL where they're
  // still null, and adds the mobile when it has none. Decided under the
  // contact's lock from the committed rows, so an edit made since the caller
  // read the contact is never overwritten; nothing else is written. The
  // LinkedIn URL and mobile are skipped when another contact has them. One
  // taken by another contact between that check and the write still fails
  // on the unique index.
  async fillBlankFields(contactId: string, values: ContactBlankFields) {
    const { lastName, gender, linkedinUrl, mobile } = values;

    if (
      !hasValue(lastName) &&
      gender == null &&
      !hasValue(linkedinUrl) &&
      !hasValue(mobile)
    ) {
      return;
    }

    const contact = await this.findOneById(contactId);
    let mobileToAdd: string | undefined;

    await this.contactRepository.updateWithoutRefresh(
      contact,
      {},
      {},
      {
        getFieldsDynamically: async (current, manager) => {
          const fields: ContactUpdate = {};

          if (current.lastName === null && hasValue(lastName)) {
            fields.lastName = lastName;
          }

          if (current.gender === null && gender != null) {
            fields.gender = gender;
          }

          const newLinkedinUrl =
            current.linkedinUrl === null && hasValue(linkedinUrl)
              ? linkedinUrl
              : undefined;
          const newMobile =
            hasValue(mobile) &&
            !(await this.mobileNumbersService.hasMobiles(
              current.contactId,
              manager,
            ))
              ? mobile
              : undefined;

          const conflictingContacts =
            await this.contactRepository.findConflictingContacts(
              {
                mobiles: newMobile !== undefined ? [newMobile] : undefined,
                linkedinUrl: newLinkedinUrl,
              },
              current.contactId,
              manager,
            );

          if (
            newLinkedinUrl !== undefined &&
            !conflictingContacts.some(
              (other) => other.linkedinUrl === newLinkedinUrl,
            )
          ) {
            fields.linkedinUrl = newLinkedinUrl;
          }

          if (
            newMobile !== undefined &&
            !conflictingContacts.some((other) =>
              (other.mobiles ?? []).some(
                (otherMobile) => otherMobile.mobile === newMobile,
              ),
            )
          ) {
            mobileToAdd = newMobile;
          }

          return fields;
        },
        // Same transaction, after the contact's fields are written.
        onUpdated: async (manager) => {
          if (mobileToAdd !== undefined) {
            await this.mobileNumbersService.createMany(
              {
                contactId: contact.contactId,
                mobiles: [mobileToAdd],
                verified: false,
              },
              manager,
              { hasMobiles: false, checked: true },
            );
          }
        },
      },
    );
  }

  async update(contactId: string, updateContactDto: UpdateContactDto) {
    const contact = await this.findOneById(contactId);

    if (
      updateContactDto.roleId !== undefined &&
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

    const fields = { ...updateDto, deactivatedAt, dndAt };

    if (updateDto.profileUrl === undefined) {
      return this.contactRepository.update(contact, fields);
    }

    const updated = await this.contactRepository.update(
      contact,
      fields,
      {},
      this.profileUrlChange(contact.contactId, updateDto.profileUrl),
    );
    await this.profileImageCleanups.trigger();

    return updated;
  }

  // Staff setting profileUrl: the new url's pending deletion is stopped (or
  // the change refused while the file is being deleted), and the displaced
  // image recorded for cleanup, all in the update's transaction.
  private profileUrlChange(contactId: string, profileUrl: string | null) {
    let previousUrl: string | null = null;

    return {
      onLocked: async (current: ContactEntity, manager: EntityManager) => {
        previousUrl = current.profileUrl;
        if (profileUrl !== null) {
          await this.profileImageCleanups.reserveForAssignment(
            manager,
            profileUrl,
          );
        }
      },
      onUpdated: async (manager: EntityManager) => {
        if (
          previousUrl !== null &&
          (profileUrl === null ||
            !this.fileUploadService.isSameFile(previousUrl, profileUrl))
        ) {
          await this.profileImageCleanups.recordDisplaced(
            manager,
            previousUrl,
            contactId,
          );
        }
      },
    };
  }

  deactivate(id: string): Promise<ContactEntity> {
    return this.setDeactivatedAt(id, new Date());
  }

  activate(id: string): Promise<ContactEntity> {
    return this.setDeactivatedAt(id, null);
  }

  // Returns the contact as findOneById() does, read after the change.
  private async setDeactivatedAt(id: string, deactivatedAt: Date | null) {
    const updated = await this.contactRepository.setDeactivatedAt(
      id,
      deactivatedAt,
    );

    if (!updated) {
      throw new NotFoundException('Contact not found');
    }

    return this.findOneById(id);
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

    if (input.mobile != null) {
      mobiles.push(input.mobile);
    }
    if (input.alternateMobile != null) {
      mobiles.push(input.alternateMobile);
    }

    const emailsAndMobiles = {
      emails,
      mobiles,
    };
    const linkedinUrl = input.linkedinUrl;

    await this.checkForConflicts({ ...emailsAndMobiles, linkedinUrl });

    const payload: ContactCreate = {
      firstName: input.firstName,
      lastName: input.lastName === '' ? null : (input.lastName ?? null),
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
    mobileOptions?: {
      syncPrimary: boolean;
      hasMobiles?: boolean;
      checked?: boolean;
    },
  ) {
    if (
      emailsAndMobiles.emails !== undefined &&
      emailsAndMobiles.emails.length > 0
    ) {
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
      emailsAndMobiles.mobiles !== undefined &&
      emailsAndMobiles.mobiles.length > 0
    ) {
      await this.mobileNumbersService.createMany(
        {
          contactId: contact.contactId,
          mobiles: emailsAndMobiles.mobiles,
          verified: false,
        },
        manager,
        mobileOptions,
      );
    }
  }

  // Runs inside ContactRepository's transaction - removes the given
  // emails/mobiles (by id) through their own services, same reasoning as
  // createEmailsAndMobiles above.
  private async removeEmailsAndMobiles(
    manager: EntityManager,
    { emailIds, mobileIds }: { emailIds: string[]; mobileIds: string[] },
    mobileOptions?: { syncPrimary: boolean; contactId?: string },
  ) {
    if (emailIds.length > 0) {
      await this.emailsService.deleteMany(emailIds, manager);
    }

    if (mobileIds.length > 0) {
      await this.mobileNumbersService.deleteMany(
        mobileIds,
        manager,
        mobileOptions,
      );
    }
  }

  async findConflictingContacts(
    fields: ContactUniqueFields,
    ignoreId?: string,
  ) {
    return this.contactRepository.findConflictingContacts(fields, ignoreId);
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
      this.throwConflict();
    }
  }

  private throwConflict(): never {
    throw new ConflictException(
      'A contact with the same email, mobile number or LinkedIn URL already exists',
    );
  }

  // Any signed-in contact, candidate or employer, can view its own profile,
  // and update it (see updateCandidateProfile()).
  async findCandidateProfile(contactId: string) {
    return this.loadCandidateProfile(contactId);
  }

  // Ids are selected only so TypeORM can build the rows; they are left out.
  async findApplicationAutofill(
    contactId: string,
  ): Promise<CandidateApplicationAutofillResponseDto> {
    const autofill =
      await this.contactRepository.findApplicationAutofill(contactId);

    if (autofill === null) {
      throw new NotFoundException('Contact not found');
    }

    const {
      contact,
      primaryEmail,
      primaryMobile,
      homeAddress,
      resume,
      coverLetter,
    } = autofill;

    return {
      firstName: contact.firstName,
      lastName: contact.lastName,
      email: primaryEmail?.email ?? null,
      primaryMobile: primaryMobile?.mobile ?? null,
      linkedinUrl: contact.linkedinUrl,
      gender: contact.gender,
      preferredContactMethod: contact.preferredContactMethod,
      address: this.toAutofillAddress(homeAddress),
      educations: autofill.educations.map(
        ({ contactEducationId: _id, ...education }) => education,
      ),
      employmentHistories: autofill.employmentHistories.map(
        ({ contactEmploymentHistoryId: _id, ...employment }) => employment,
      ),
      certifications: autofill.certifications.map(
        ({ contactCertificationId: _id, ...certification }) => certification,
      ),
      resumeUrl: resume?.fileUrl ?? null,
      coverLetterDocumentId: coverLetter?.contactDocumentId ?? null,
      coverLetterUrl: coverLetter?.fileUrl ?? null,
    };
  }
  private toAutofillAddress(
    address: ContactAddressEntity | null,
  ): CandidateApplicationAutofillAddressResponseDto | null {
    if (address === null) {
      return null;
    }

    const { contactAddressId: _id, label: _label, ...rest } = address;

    return rest;
  }

  private async loadCandidateProfile(contactId: string) {
    const contact =
      await this.contactRepository.findCandidateProfile(contactId);

    if (contact === null) {
      throw new NotFoundException('Contact not found');
    }

    return {
      ...contact,
      profileCompletion: this.calculateProfileCompletion(contact),
    };
  }

  // For candidates and employers. Only the fields sent are changed. mobile
  // replaces the contact's mobiles.
  // The session can switch to another account after the form was loaded (the
  // JWT guard falls back from the candidate cookie to the employer one), so
  // dto.contactId must match the signed-in contact. Employers must send it:
  // a candidate form that doesn't can then never be saved to an employer.
  // A new profile image replaces the current one, see updateProfile().
  async updateCandidateProfile(
    contactId: string,
    dto: UpdateCandidateProfileDto,
    profileImage?: Express.Multer.File,
    isEmployerSession = false,
  ) {
    this.checkProfileUpdate(contactId, dto);

    const {
      contactId: _editedContactId,
      mobile,
      city,
      state,
      zipCode,
      ...fields
    } = dto;

    // All three are sent, or none (see checkProfileUpdate()).
    const hasLocation = city !== undefined;

    await this.updateProfile(contactId, {
      fields,
      mobile,
      location: hasLocation
        ? ({ city, state, zipCode } as CandidateLocation)
        : undefined,
      profileImage,
      checkRole: (contact) =>
        this.checkCanUpdateProfile(contact, dto, isEmployerSession),
    });

    // Not checked again: the role was checked under lock in the committed
    // update, and a change made since mustn't turn it into a 403.
    return this.loadCandidateProfile(contactId);
  }

  private checkNotNull<T extends object>(dto: T, fields: readonly (keyof T)[]) {
    const nullFields = fields.filter((field) => dto[field] === null);

    if (nullFields.length > 0) {
      throw new BadRequestException(`${nullFields.join(', ')} cannot be null`);
    }
  }

  // Shared by updateCandidateProfile() / updateEmployerProfile(). A new
  // profile image is stored in the contact's folder and its url saved as
  // profileUrl; the previous image is recorded for cleanup with it (see
  // ProfileImageCleanupsService).
  private async updateProfile(
    contactId: string,
    { fields, mobile, location, profileImage, checkRole }: ProfileUpdate,
  ) {
    const emailsAndMobiles = {
      mobiles: mobile !== undefined ? [mobile] : undefined,
    };

    const contact = await this.findContactToUpdate(
      contactId,
      { ...emailsAndMobiles, linkedinUrl: fields.linkedinUrl },
      checkRole,
    );

    // Read inside the update's transaction, so of two concurrent image
    // replacements only the one that ran first removes the old image.
    const transaction: { previousUrl: string | null; writesFinished: boolean } =
      { previousUrl: null, writesFinished: false };
    let profileUrl: string | undefined;

    if (profileImage !== undefined) {
      const { fileUrl } = await this.fileUploadService.upload(
        profileImage,
        candidateFolder(contactId, FileUploadFolderEnum.PROFILE_IMAGES),
      );
      profileUrl = fileUrl;
    }

    try {
      // This resolves on commit; the profile refresh happens after cleanup.
      await this.contactRepository.updateWithoutRefresh(
        contact,
        { ...fields, ...(profileUrl !== undefined && { profileUrl }) },
        emailsAndMobiles,
        {
          onLocked: async (current, manager) => {
            await this.checkLockedContact(current, manager, checkRole);
            transaction.previousUrl = current.profileUrl;
          },
          onCreateEmailsAndMobiles: (
            manager,
            updatedContact,
            newEmailsAndMobiles,
          ) =>
            // mobile replaces every mobile, and a new one is only added
            // when it isn't among them, so by now all of them were removed.
            this.createEmailsAndMobiles(
              manager,
              updatedContact,
              newEmailsAndMobiles,
              // findOneLean() checked the numbers before the transaction;
              // the unique index catches one taken since.
              { syncPrimary: false, hasMobiles: false, checked: true },
            ),
          // Scoped to this contact: a number moved to another one meanwhile
          // is never deleted.
          onRemoveEmailsAndMobiles: (manager, removedIds) =>
            this.removeEmailsAndMobiles(manager, removedIds, {
              syncPrimary: false,
              contactId,
            }),
          onUpdated:
            mobile !== undefined ||
            location !== undefined ||
            profileUrl !== undefined
              ? async (manager, mobilesChanged) => {
                  // The update already holds the contact's lock.
                  if (mobilesChanged) {
                    await this.mobileNumbersService.syncPrimary(
                      contactId,
                      manager,
                      { locked: true },
                    );
                  }
                  if (location !== undefined) {
                    await this.contactRepository.saveCandidateLocation(
                      manager,
                      contactId,
                      location,
                    );
                  }
                  // Deleted later by the cleanup worker, once no contact
                  // uses it; recorded here so it commits with the update.
                  const { previousUrl } = transaction;
                  if (
                    profileUrl !== undefined &&
                    previousUrl !== null &&
                    !this.fileUploadService.isSameFile(previousUrl, profileUrl)
                  ) {
                    await this.profileImageCleanups.recordDisplaced(
                      manager,
                      previousUrl,
                      contactId,
                    );
                  }
                  transaction.writesFinished = true;
                }
              : undefined,
        },
      );
    } catch (error) {
      if (profileUrl !== undefined) {
        if (!transaction.writesFinished) {
          // Rolled back: the new upload was never saved anywhere.
          await this.removeFile(profileUrl);
        } else {
          await this.recordUncertainImages(
            contactId,
            profileUrl,
            transaction.previousUrl,
          );
        }
      }
      throw error;
    }

    if (profileUrl !== undefined) {
      await this.profileImageCleanups.trigger();
    }
  }

  // The contact may have been deactivated, or its role reassigned, renamed or
  // deleted, since it was read. Checked again from the database: the
  // contact's lock keeps the role from being reassigned, the role's from
  // being renamed or deleted, until the update commits.
  private async checkLockedContact(
    current: ContactEntity,
    manager: EntityManager,
    checkRole: ProfileUpdate['checkRole'],
  ) {
    if (current.deactivatedAt !== null) {
      throw new ForbiddenException('Contact is deactivated');
    }

    const role = await this.contactRepository.findRoleForUpdate(
      current.roleId,
      manager,
    );
    checkRole({ role });
  }

  // Checks that need only the request, made before anything is read or written.
  private checkProfileUpdate(
    contactId: string,
    dto: UpdateCandidateProfileDto,
  ) {
    this.checkNotNull(dto, NON_NULLABLE_PROFILE_FIELDS);

    // UUIDs are case-insensitive, and validation accepts either case.
    if (
      dto.contactId !== undefined &&
      dto.contactId.toLowerCase() !== contactId.toLowerCase()
    ) {
      throw new ConflictException(
        'You are signed in to a different account than the profile being edited. Reload and try again.',
      );
    }

    const locationFields = [dto.city, dto.state, dto.zipCode];

    if (
      locationFields.includes(undefined) &&
      locationFields.some((field) => field !== undefined)
    ) {
      throw new BadRequestException(
        'city, state and zipCode must be sent together',
      );
    }
  }

  // Only the id and role are used; the update locks and re-reads the
  // contact. The conflict check comes in the same query: 404, then 403 or
  // 400, then 409.
  private async findContactToUpdate(
    contactId: string,
    uniqueFields: ContactUniqueFields,
    checkRole: ProfileUpdate['checkRole'],
  ) {
    const found = await this.contactRepository.findOneLean(
      contactId,
      uniqueFields,
    );

    if (found === null) {
      throw new NotFoundException('Contact not found');
    }

    checkRole(found.contact);

    if (found.hasConflict) {
      this.throwConflict();
    }

    return found.contact;
  }

  // A connection failure during COMMIT can leave its outcome unknown: both
  // images are recorded, and the cleanup worker keeps whichever a contact
  // uses. Only images in this contact's folder are recorded. Logged, not
  // thrown, if that fails too: the update's own error is what's reported.
  private async recordUncertainImages(
    contactId: string,
    profileUrl: string,
    previousUrl: string | null,
  ) {
    try {
      await this.profileImageCleanups.recordUncertain(
        previousUrl === null ? [profileUrl] : [profileUrl, previousUrl],
        contactId,
      );
      await this.profileImageCleanups.trigger();
    } catch (error) {
      this.logger.error(
        `Could not record ${profileUrl} for cleanup; keeping it`,
        error,
      );
    }
  }

  // A file that can't be removed (e.g. an external url) is logged, not thrown.
  private async removeFile(fileUrl: string) {
    try {
      await this.fileUploadService.delete(fileUrl);
    } catch (error) {
      this.logger.error(`Could not remove file ${fileUrl}`, error);
    }
  }

  calculateProfileCompletion(
    contact: Pick<
      ContactEntity,
      'emails' | 'mobiles' | 'documents' | 'employmentHistories'
    >,
  ): CandidateProfileCompletion {
    const hasItems = (items?: unknown[] | null) => (items?.length ?? 0) > 0;

    const sections: Record<CandidateProfileSectionEnum, boolean> = {
      [CandidateProfileSectionEnum.CONTACT_INFORMATION]:
        hasItems(contact.emails) && hasItems(contact.mobiles),
      [CandidateProfileSectionEnum.RESUME]: (contact.documents ?? []).some(
        (document) => document.type === ContactDocumentTypeEnum.RESUME,
      ),
      [CandidateProfileSectionEnum.WORK_EXPERIENCE]: hasItems(
        contact.employmentHistories,
      ),
    };

    const completedSections: CandidateProfileSectionEnum[] = [];
    const pendingSections: CandidateProfileSectionEnum[] = [];

    for (const section of Object.values(CandidateProfileSectionEnum)) {
      (sections[section] ? completedSections : pendingSections).push(section);
    }

    const total = completedSections.length + pendingSections.length;

    return {
      percentage: Math.round((completedSections.length / total) * 100),
      completedSections,
      pendingSections,
    };
  }
}
