import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  CreateEmailDto,
  CreateManyEmailsDto,
  FindEmailDto,
  UpdateEmailDto,
} from '@/auth/emails/dto';
import { EmailRepository } from '@/auth/emails/repository';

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

  // Helpers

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
