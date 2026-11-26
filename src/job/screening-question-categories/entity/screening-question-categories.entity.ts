import { Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { DateColumn, NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'screening_question_categories' })
@Index('IDX_SCREENING_QUESTION_CATEGORIES_DELETED_AT', ['deletedAt'])
export class ScreeningQuestionCategoryEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'screening_question_category_id' })
  screeningQuestionCategoryId: string;

  @NameColumn({ name: 'name' })
  name: string;

  @DateColumn({
    name: 'deactivated_at',
    nullable: true,
  })
  deactivatedAt: Date | null;
}
