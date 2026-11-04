import {
  ConflictException,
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
import { EmailImport } from '@/auth/emails/types';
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

    if (!email) {
      throw new NotFoundException('Email not found');
    }

    return email;
  }

  async create(dto: CreateEmailDto) {
    await this.checkExistingEmail(dto.email);

    const verifiedAt = dto.verified ? new Date() : null;

    return this.emailRepository.create({
      ...dto,
      verifiedAt,
    });
  }

  async createMany(dto: CreateManyEmailsDto, manager?: EntityManager) {
    await this.checkExistingEmails(dto.emails);

    const verifiedAt = dto.verified ? new Date() : null;

    const emailsDto = dto.emails.map((email) => ({
      contactId: dto.contactId,
      email,
      verifiedAt,
    }));

    return this.emailRepository.createMany(emailsDto, manager);
  }

  async update(emailId: string, dto: UpdateEmailDto) {
    const email = await this.findById(emailId);
    let verifiedAt = email.verifiedAt;

    if (dto.email !== undefined && dto.email !== email.email) {
      await this.checkExistingEmail(dto.email, emailId);
    }

    if (dto.verified !== undefined) {
      if (dto.verified && !email.verifiedAt) {
        verifiedAt = new Date();
      } else if (dto.verified == false) {
        verifiedAt = null;
      }
    }

    return await this.emailRepository.update(email, {
      ...dto,
      verifiedAt,
    });
  }

  async delete(emailId: string) {
    const email = await this.findById(emailId);
    return await this.emailRepository.delete(email);
  }

  async deleteMany(emailIds: string[], manager?: EntityManager) {
    return this.emailRepository.deleteMany(emailIds, manager);
  }

  // Creates rows without an emailId and updates rows with one, all in one
  // transaction. Changing an address clears its verification.
  async upsertMany({ contactId, emails }: UpsertManyEmailsDto) {
    await this.checkContactExists(contactId);

    const emailIds: string[] = [];
    const emailsArray: string[] = [];

    for (const email of emails) {
      if (email.emailId) emailIds.push(email.emailId);
      emailsArray.push(email.email);
    }

    const existingEmails = await this.findEmailsForContact(contactId, emailIds);

    await this.checkExistingEmailsExcept(emailsArray, emailIds);

    const existingEmailsById = new Map(
      existingEmails.map((email) => [email.emailId, email]),
    );

    const entities = emails.map(({ emailId, email, emailType, verified }) => {
      let existingEmail: EmailEntity | undefined;
      if (emailId) existingEmail = existingEmailsById.get(emailId);

      const verifiedAt = verified
        ? existingEmail?.verifiedAt || new Date()
        : null;

      if (!existingEmail) {
        return this.emailRepository.build({
          contactId,
          email,
          emailType,
          verifiedAt,
        });
      }

      existingEmail.email = email;
      existingEmail.emailType = emailType ?? existingEmail.emailType;
      existingEmail.verifiedAt = verifiedAt;

      return existingEmail;
    });

    await this.emailRepository.saveMany(entities);

    return this.emailRepository.findAllForContact(contactId);
  }

  async deleteManyForContact({ contactId, emailIds }: DeleteManyEmailsDto) {
    await this.findEmailsForContact(contactId, emailIds);

    return this.emailRepository.deleteMany(emailIds);
  }

  async restore(emailId: string) {
    const email = await this.emailRepository.findById(emailId, true);

    if (!email) {
      throw new NotFoundException('Email not found');
    }

    return await this.emailRepository.restore(email);
  }

  async findOneByEmail(email: string) {
    const contactEmail = await this.emailRepository.findOneByEmail(email);

    if (!contactEmail) {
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

    const inserted = await this.emailRepository.insertManyIgnoringDuplicates(
      newRows,
      manager,
    );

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

  // Helpers

  async checkContactExists(contactId: string) {
    const contactExists = await this.emailRepository.contactExists(contactId);

    if (!contactExists) {
      throw new NotFoundException('Contact not found');
    }
  }

  async findEmailsForContact(contactId: string, emailIds: string[]) {
    if (emailIds.length === 0) return [];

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

    if (existingEmails.length) {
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

    if (existingEmails.length) {
      const emails = existingEmails.map((email) => email.email);

      throw new ConflictException(`Existing emails: ${emails.join(',')}`);
    }
  }
}
