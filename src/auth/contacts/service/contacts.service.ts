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
  CandidateLocation,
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
} from '@/auth/contacts/type';
import { EmailsService } from '@/auth/emails/service';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { RoleEntity } from '@/auth/roles/entity';
import { RolesService } from '@/auth/roles/service';
import { SchoolsService } from '@/school/schools/service';
import { APPLICANT_ROLE_NAME, EMPLOYER_ROLE } from '@/shared/constants/role';
import { FileUploadService } from '@/shared/modules';
import {
  CandidateProfileCompletion,
  CandidateProfileSectionEnum,
  ContactDocumentTypeEnum,
  FileUploadFolderEnum,
} from '@/shared/types';
import { candidateFolder } from '@/shared/utils';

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
  isEmployer(contact: { role?: RoleEntity }) {
    return contact.role?.name.toLowerCase() === EMPLOYER_ROLE;
  }

  // The candidate profile is only a candidate's, like the employer account
  // is only an employer's (see isEmployer()).
  private checkCandidate(contact: { role?: RoleEntity | null }) {
    if (contact.role?.name.toLowerCase() !== APPLICANT_ROLE_NAME) {
      throw new ForbiddenException('Contact is not a candidate');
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

    return this.contactRepository.update(contact, {
      ...updateDto,
      deactivatedAt,
      dndAt,
    });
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

  async findCandidateProfile(contactId: string) {
    const profile = await this.loadCandidateProfile(contactId);

    this.checkCandidate(profile);

    return profile;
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

  // Only the fields sent are changed. mobile replaces the candidate's mobiles.
  // A new profile image is stored in the candidate's folder and its url saved
  // as profileUrl; the previous image is removed once the new one is saved.
  async updateCandidateProfile(
    contactId: string,
    dto: UpdateCandidateProfileDto,
    profileImage?: Express.Multer.File,
  ) {
    const nullFields = NON_NULLABLE_PROFILE_FIELDS.filter(
      (field) => (dto[field] as unknown) === null,
    );

    if (nullFields.length > 0) {
      throw new BadRequestException(`${nullFields.join(', ')} cannot be null`);
    }

    const { mobile, city, state, zipCode, ...profile } = dto;
    const locationFields = [city, state, zipCode];
    const hasLocation = locationFields.some((field) => field !== undefined);

    if (hasLocation && locationFields.includes(undefined)) {
      throw new BadRequestException(
        'city, state and zipCode must be sent together',
      );
    }

    const emailsAndMobiles = {
      mobiles: mobile !== undefined ? [mobile] : undefined,
    };

    const contact = await this.findCandidateToUpdate(contactId, {
      ...emailsAndMobiles,
      linkedinUrl: profile.linkedinUrl,
    });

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
        { ...profile, ...(profileUrl !== undefined && { profileUrl }) },
        emailsAndMobiles,
        {
          onLocked: async (current, manager) => {
            if (current.deactivatedAt !== null) {
              throw new ForbiddenException('Contact is deactivated');
            }
            // The role may have been reassigned, renamed or deleted since it
            // was checked above. Checked again from the database: the
            // contact's lock keeps it from being reassigned, the role's from
            // being renamed or deleted, until this commits.
            const role = await this.contactRepository.findRoleForUpdate(
              current.roleId,
              manager,
            );
            this.checkCandidate({ role });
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
            mobile !== undefined || hasLocation || profileUrl !== undefined
              ? async (manager, mobilesChanged) => {
                  // The update already holds the contact's lock.
                  if (mobilesChanged) {
                    await this.mobileNumbersService.syncPrimary(
                      contactId,
                      manager,
                      { locked: true },
                    );
                  }
                  if (hasLocation) {
                    await this.contactRepository.saveCandidateLocation(
                      manager,
                      contactId,
                      { city, state, zipCode } as CandidateLocation,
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
          await this.removeFile(profileUrl);
        } else {
          await this.reconcileProfileImage(
            contactId,
            profileUrl,
            transaction.previousUrl,
          );
        }
      }
      throw error;
    }

    if (profileUrl !== undefined) {
      await this.removeDisplacedProfileImage(
        contactId,
        transaction.previousUrl,
        profileUrl,
      );
    }

    // Not checked again: the role was checked under lock in the committed
    // update, and a change made since mustn't turn it into a 403.
    return this.loadCandidateProfile(contactId);
  }

  // Only the id and role are used; the update locks and re-reads the
  // contact. The conflict check comes in the same query: 404, then 403, then
  // 409.
  private async findCandidateToUpdate(
    contactId: string,
    uniqueFields: ContactUniqueFields,
  ) {
    const found = await this.contactRepository.findOneLean(
      contactId,
      uniqueFields,
    );

    if (found === null) {
      throw new NotFoundException('Contact not found');
    }

    this.checkCandidate(found.contact);

    if (found.hasConflict) {
      this.throwConflict();
    }

    return found.contact;
  }

  // A connection failure during COMMIT can leave its outcome unknown. Upload
  // urls are never reused, so an image that isn't the saved one is no longer
  // referenced: our new image when the update didn't commit or was replaced
  // since, and the previous one when our update or a later one displaced it.
  // A later replacement removes the image it displaced too; removing twice is
  // harmless, removeFile() only logs a failure. A soft-deleted contact still
  // holds its image, so it is read too.
  private async reconcileProfileImage(
    contactId: string,
    profileUrl: string,
    previousUrl: string | null,
  ) {
    try {
      // Removed while the contact is locked, so neither url can be set on
      // it again between the check and the removal.
      await this.contactRepository.withLockedProfileUrl(
        contactId,
        previousUrl ?? profileUrl,
        async (saved) => {
          const savedUrl = saved?.profileUrl ?? null;

          if (!this.isSameUrl(savedUrl, profileUrl)) {
            await this.removeFile(profileUrl);
          }
          // A contact gone meanwhile says nothing about the previous image.
          if (
            saved !== null &&
            previousUrl !== null &&
            !this.isSameUrl(savedUrl, previousUrl)
          ) {
            await this.removeOwnedProfileImage(
              contactId,
              previousUrl,
              saved.usedElsewhere,
            );
          }
        },
      );
    } catch (error) {
      this.logger.error(
        `Could not check whether ${profileUrl} was saved; keeping it`,
        error,
      );
    }
  }

  private async removeDisplacedProfileImage(
    contactId: string,
    previousUrl: string | null,
    profileUrl: string,
  ) {
    if (previousUrl === null || previousUrl === profileUrl) {
      return;
    }

    // The url may have been set back on the contact (e.g. by staff) since our
    // update committed; it is then in use again and kept. Removed while the
    // contact is locked, so it can't be set back between the check and the
    // removal.
    try {
      await this.contactRepository.withLockedProfileUrl(
        contactId,
        previousUrl,
        async (current) => {
          if (
            current === null ||
            this.isSameUrl(current.profileUrl, previousUrl)
          ) {
            return;
          }

          await this.removeOwnedProfileImage(
            contactId,
            previousUrl,
            current.usedElsewhere,
          );
        },
      );
    } catch (error) {
      this.logger.error(
        `Could not check whether ${previousUrl} is still used; keeping it`,
        error,
      );
    }
  }

  // Whether the saved url names the same stored file as the url.
  private isSameUrl(savedUrl: string | null, url: string) {
    return (
      savedUrl !== null && this.fileUploadService.isSameFile(savedUrl, url)
    );
  }

  // profileUrl can also be set to any url (an OAuth picture, or by staff), so
  // only an image uploaded to this candidate's profile image folder is
  // removed; anything else is left untouched. Staff may also have set it on
  // another contact, which then still uses it; it is kept then. The caller
  // has already checked this contact no longer uses it.
  private async removeOwnedProfileImage(
    contactId: string,
    imageUrl: string,
    usedElsewhere: boolean,
  ) {
    const folder = candidateFolder(
      contactId,
      FileUploadFolderEnum.PROFILE_IMAGES,
    );

    if (this.fileUploadService.isInFolder(imageUrl, folder) && !usedElsewhere) {
      await this.removeFile(imageUrl);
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
