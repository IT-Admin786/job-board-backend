import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  CreateEmailDto,
  CreateManyEmailsDto,
  DeleteManyEmailsDto,
  FindEmailDto,
  UpdateEmailDto,
  UpsertManyEmailsDto,
} from '@/auth/emails/dto';
import { EmailEntity } from '@/auth/emails/entity';
import { EmailRepository } from '@/auth/emails/repository';
import { EmailImport, EmailImportRow } from '@/auth/emails/types';
import { ImportSkippedRow, ImportWriteResult } from '@/shared/types';

@Injectable()
export class EmailsService {
  constructor(private readonly emailRepository: EmailRepository) {}

  async findAll(dto: FindEmailDto) {
    const [emails, total] = await this.emailRepository.findAll(dto);

    return {
      data: emails,
      total,
    };
  }

  async findById(emailId: string) {
    const email = await this.emailRepository.findById(emailId);

    if (email === null) {
      throw new NotFoundException('Email not found');
    }

    return email;
  }

  // Case-insensitive.
  findAllByAddress(email: string) {
    return this.emailRepository.findAllByAddress(email);
  }

  async create(dto: CreateEmailDto) {
    await this.checkExistingEmail(dto.email);

    const verifiedAt = dto.verified ? new Date() : null;

    const email = await this.emailRepository.create({
      ...dto,
      verifiedAt,
    });
    await this.emailRepository.syncPrimary([email.contactId]);

    return this.findById(email.emailId);
  }

  async createMany(dto: CreateManyEmailsDto, manager?: EntityManager) {
    await this.checkExistingEmails(dto.emails);

    const verifiedAt = dto.verified ? new Date() : null;
    const isFirstEmail = !(await this.hasEmails(dto.contactId, manager));

    // The rows share one created_at, so syncPrimary() can't tell which came
    // first - the first one is marked as the primary of a new contact here.
    const emailsDto = dto.emails.map((email, index) => ({
      contactId: dto.contactId,
      email,
      verifiedAt,
      isPrimary: isFirstEmail && index === 0,
    }));

    const emails = await this.emailRepository.createMany(emailsDto, manager);
    await this.emailRepository.syncPrimary([dto.contactId], manager);

    return emails;
  }

  async update(emailId: string, dto: UpdateEmailDto) {
    const email = await this.findById(emailId);
    let verifiedAt = email.verifiedAt;

    if (dto.email !== undefined && dto.email !== email.email) {
      await this.checkExistingEmail(dto.email, emailId);
    }

    if (dto.verified !== undefined) {
      if (dto.verified && email.verifiedAt === null) {
        verifiedAt = new Date();
      } else if (dto.verified === false) {
        verifiedAt = null;
      }
    }

    const contactIds = [email.contactId];
    let isPrimary = email.isPrimary;

    // Moved to another contact, it would clash with that contact's primary.
    if (dto.contactId !== undefined && dto.contactId !== email.contactId) {
      contactIds.push(dto.contactId);
      isPrimary = false;
    }

    await this.emailRepository.update(email, {
      ...dto,
      verifiedAt,
      isPrimary,
    });
    await this.emailRepository.syncPrimary(contactIds);

    return this.findById(emailId);
  }

  // Runs the work in one transaction.
  transaction<T>(work: (manager: EntityManager) => Promise<T>) {
    return this.emailRepository.transaction(work);
  }

  // Saves an email the contact has just proved is theirs as their primary
  // one: one they already have is verified, otherwise it replaces the
  // primary, or is added when there is none. Everything is read under the
  // contact's lock, so nothing changes in between. Returns the previous
  // primary address, or null when it didn't change.
  async saveVerifiedPrimary(
    contactId: string,
    email: string,
    manager: EntityManager,
  ) {
    const contact = (
      await this.emailRepository.lockContacts([contactId], manager)
    ).at(0);

    if (contact === undefined || contact.deletedAt != null) {
      throw new NotFoundException('Contact not found');
    }

    // The request was signed in before the lock.
    if (contact.deactivatedAt != null) {
      throw new ForbiddenException('Contact is deactivated');
    }

    const matches = await this.emailRepository.findAllByAddress(email, manager);

    if (matches.some((match) => match.contactId !== contactId)) {
      throw new ConflictException('Email already exists');
    }

    const existing =
      matches.find((match) => match.email === email) ?? matches.at(0);
    const primary = await this.emailRepository.findPrimary(contactId, manager);
    const previous = primary?.email ?? null;
    const saved =
      existing ??
      primary ??
      this.emailRepository.build({ contactId, email, verifiedAt: null });

    saved.email = email;
    saved.verifiedAt = new Date();
    await this.emailRepository.saveAsPrimary(saved, manager);

    return previous?.toLowerCase() === email.toLowerCase() ? null : previous;
  }

  // Only a verified email can be made primary, the same as when it's picked
  // automatically (see pickPrimaries()).
  async setPrimary(emailId: string) {
    const email = await this.findById(emailId);

    if (email.verifiedAt === null) {
      throw new BadRequestException(
        'Only a verified email can be the primary email',
      );
    }

    if (!email.isPrimary) {
      await this.emailRepository.makePrimary(email);
    }

    return this.findById(emailId);
  }

  async delete(emailId: string) {
    const email = await this.findById(emailId);
    const deletedEmail = await this.emailRepository.delete(email);
    await this.emailRepository.syncPrimary([email.contactId]);

    return deletedEmail;
  }

  async deleteMany(emailIds: string[], manager?: EntityManager) {
    const contactIds = await this.emailRepository.findContactIds(
      emailIds,
      manager,
    );

    await this.emailRepository.deleteMany(emailIds, manager);
    await this.emailRepository.syncPrimary(contactIds, manager);
  }

  // Creates rows without an emailId and updates rows with one, all in one
  // transaction. Changing an address clears its verification.
  async upsertMany({ contactId, emails }: UpsertManyEmailsDto) {
    await this.checkContactExists(contactId);

    const emailIds: string[] = [];
    const emailsArray: string[] = [];

    for (const email of emails) {
      if (email.emailId != null) {
        emailIds.push(email.emailId);
      }
      emailsArray.push(email.email);
    }

    const existingEmails = await this.findEmailsForContact(contactId, emailIds);

    await this.checkExistingEmailsExcept(emailsArray, emailIds);

    const existingEmailsById = new Map(
      existingEmails.map((email) => [email.emailId, email]),
    );

    // Same as createMany(): the first new email of a contact without any is
    // its primary.
    let isFirstEmail = !(await this.hasEmails(contactId));

    const entities = emails.map(({ emailId, email, emailType, verified }) => {
      let existingEmail: EmailEntity | undefined;
      if (emailId != null) {
        existingEmail = existingEmailsById.get(emailId);
      }

      const verifiedAt =
        verified === true ? (existingEmail?.verifiedAt ?? new Date()) : null;

      if (existingEmail === undefined) {
        const isPrimary = isFirstEmail;
        isFirstEmail = false;

        return this.emailRepository.build({
          contactId,
          email,
          emailType,
          verifiedAt,
          isPrimary,
        });
      }

      existingEmail.email = email;
      existingEmail.emailType = emailType ?? existingEmail.emailType;
      existingEmail.verifiedAt = verifiedAt;

      return existingEmail;
    });

    await this.emailRepository.saveMany(entities);
    await this.emailRepository.syncPrimary([contactId]);

    return this.emailRepository.findAllForContact(contactId);
  }

  async deleteManyForContact({ contactId, emailIds }: DeleteManyEmailsDto) {
    await this.findEmailsForContact(contactId, emailIds);

    await this.emailRepository.deleteMany(emailIds);
    await this.emailRepository.syncPrimary([contactId]);
  }

  async restore(emailId: string) {
    const email = await this.emailRepository.findById(emailId, true);

    if (email === null) {
      throw new NotFoundException('Email not found');
    }

    await this.emailRepository.restore(email);
    await this.emailRepository.syncPrimary([email.contactId]);

    return this.findById(emailId);
  }

  async findOneByEmail(email: string) {
    const contactEmail = await this.emailRepository.findOneByEmail(email);

    if (contactEmail === null) {
      throw new NotFoundException('Email not found');
    }

    return contactEmail;
  }

  // Bulk contact import (see ContactsImporter). A email repeated for the
  // contact in the file, or already used by any contact, is skipped with the
  // reason.
  async importMany(
    rows: EmailImport[],
    manager: EntityManager,
  ): Promise<ImportWriteResult> {
    const skipped: ImportSkippedRow[] = [];
    const seen = new Set<string>();
    const newRows: EmailImport[] = [];
    const newRowIndexes: number[] = [];

    for (const [index, row] of rows.entries()) {
      const key = row.email.toLowerCase();

      if (seen.has(key)) {
        skipped.push({
          index,
          message: `An earlier row already adds ${row.email} for this contact.`,
        });
      } else {
        newRows.push(row);
        newRowIndexes.push(index);
      }

      seen.add(key);
    }

    // Same as createMany(): the first email of a contact without any is its primary.
    const contactIds: string[] = [];
    const insertRows: EmailImportRow[] = [];

    const contactsWithEmails =
      await this.emailRepository.findContactIdsWithEmails(contactIds, manager);
    const contactsWithPrimary = new Set<string>();

    for (const row of newRows) {
      contactIds.push(row.contactId);

      const isPrimary =
        !contactsWithEmails.has(row.contactId) &&
        !contactsWithPrimary.has(row.contactId);
      if (isPrimary) {
        contactsWithPrimary.add(row.contactId);
      }

      insertRows.push({ ...row, isPrimary });
    }

    const inserted = await this.emailRepository.insertManyIgnoringDuplicates(
      insertRows,
      manager,
    );
    await this.emailRepository.syncPrimary(contactIds, manager);

    for (const [position, row] of newRows.entries()) {
      if (!inserted.has(row.email.toLowerCase())) {
        skipped.push({
          index: newRowIndexes[position],
          message: `${row.email} is already used by a contact.`,
        });
      }
    }

    return { created: inserted.size, skipped };
  }

  // The given addresses whose contact has Do Not Disturb on, lowercased.
  findDndEmails(emails: string[]) {
    return this.emailRepository.findDndEmails(emails);
  }

  // Helpers

  async hasEmails(contactId: string, manager?: EntityManager) {
    const contactsWithEmails =
      await this.emailRepository.findContactIdsWithEmails([contactId], manager);

    return contactsWithEmails.has(contactId);
  }

  async checkContactExists(contactId: string) {
    const contactExists = await this.emailRepository.contactExists(contactId);

    if (!contactExists) {
      throw new NotFoundException('Contact not found');
    }
  }

  async findEmailsForContact(contactId: string, emailIds: string[]) {
    if (emailIds.length === 0) {
      return [];
    }

    const emails = await this.emailRepository.findManyForContact(
      contactId,
      emailIds,
    );

    if (emails.length !== emailIds.length) {
      throw new NotFoundException(
        'Some emails were not found for this contact',
      );
    }

    return emails;
  }

  async checkExistingEmailsExcept(emails: string[], ignoreIds: string[]) {
    const existingEmails = await this.emailRepository.findActiveByEmails(
      emails,
      ignoreIds,
    );

    if (existingEmails.length > 0) {
      throw new ConflictException(
        `Existing emails: ${existingEmails.map(({ email }) => email).join(', ')}`,
      );
    }
  }

  async checkExistingEmail(email: string, ignoreId?: string) {
    const existingEmail = await this.emailRepository.exists(email, ignoreId);

    if (existingEmail) {
      throw new ConflictException(`Email already exists`);
    }
  }

  async checkExistingEmails(emails: string[], ignoreId?: string) {
    const existingEmails = await this.emailRepository.existsMany(
      emails,
      ignoreId,
    );

    if (existingEmails.length > 0) {
      const addresses = existingEmails.map(({ email }) => email);

      throw new ConflictException(`Existing emails: ${addresses.join(',')}`);
    }
  }
}
