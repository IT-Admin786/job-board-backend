import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ContactLanguageEntity } from '@/auth/contact-languages/entity';

@Injectable()
export class ContactLanguageRepository {
  constructor(
    @InjectRepository(ContactLanguageEntity, 'postgres')
    private readonly repository: Repository<ContactLanguageEntity>,
  ) {}

  findAllForContact(contactId: string) {
    return this.repository.find({ where: { contactId } });
  }

  create(data: Partial<ContactLanguageEntity>) {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  // Single multi-row INSERT ... ON CONFLICT DO NOTHING for every new
  // contact-language row at once (see ResumeService.syncLanguages) — relies
  // on the UNIQUE(contact_id, language_name) index (see ContactLanguageEntity)
  // so a row that collides with one already created (by this same call's
  // caller-side de-dup, or a concurrent request) is skipped rather than
  // aborting the whole batch.
  async bulkCreate(data: Partial<ContactLanguageEntity>[]): Promise<void> {
    if (data.length === 0) return;

    await this.repository
      .createQueryBuilder()
      .insert()
      .into(ContactLanguageEntity)
      .values(data)
      .orIgnore()
      .execute();
  }
}
