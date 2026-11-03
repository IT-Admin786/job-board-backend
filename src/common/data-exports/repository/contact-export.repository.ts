import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  DataSource,
  EntityTarget,
  ObjectLiteral,
  SelectQueryBuilder,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { ExportContactDto } from '@/common/data-exports/dto';

// The queries of the contacts export: the contacts matching the contact
// list's filters, and their rows in each other table.
@Injectable()
export class ContactExportRepository {
  constructor(
    @InjectDataSource('postgres')
    private readonly dataSource: DataSource,
    private readonly contactsService: ContactsService,
  ) {}

  contactsQuery(dto: ExportContactDto) {
    return this.filtered(ContactEntity, 'exportContact', dto)
      .leftJoinAndSelect('exportContact.role', 'role')
      .leftJoinAndSelect('exportContact.school', 'school')
      .orderBy('exportContact.firstName', 'ASC')
      .addOrderBy('exportContact.lastName', 'ASC')
      .addOrderBy('exportContact.contactId', 'ASC');
  }

  // Rows of a table with a contact_id column, ordered by contact and then
  // by `idColumn` so the export's chunks don't overlap.
  childRowsQuery<Entity extends ObjectLiteral>(
    entity: EntityTarget<Entity>,
    idColumn: keyof Entity & string,
    dto: ExportContactDto,
  ): SelectQueryBuilder<Entity> {
    const alias = 'exportRow';

    return this.filtered(entity, alias, dto)
      .orderBy(`${alias}.contactId`, 'ASC')
      .addOrderBy(`${alias}.${idColumn}`, 'ASC');
  }

  // ====== Helper functions ======

  private filtered<Entity extends ObjectLiteral>(
    entity: EntityTarget<Entity>,
    alias: string,
    dto: ExportContactDto,
  ) {
    const contactIds = this.contactsService.filteredIdsQuery(dto);

    return this.dataSource
      .getRepository(entity)
      .createQueryBuilder(alias)
      .where(`${alias}.contactId IN (${contactIds.getQuery()})`)
      .setParameters(contactIds.getParameters());
  }
}
