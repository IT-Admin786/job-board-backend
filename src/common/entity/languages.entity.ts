import { Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'common', name: 'languages' })
@Index('IDX_COMMON_LANGUAGES_DELETED_AT', ['deletedAt'])
export class LanguageEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'language_id' })
  languageId: string;

  @NameColumn({ name: 'name', unique: true })
  name: string;
}
