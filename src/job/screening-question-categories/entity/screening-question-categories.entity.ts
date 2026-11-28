import { Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';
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

  // Relations

  @OneToMany(
    () => ScreeningQuestionsEntity,
    (screeningQuestion) => screeningQuestion.screeningQuestionCategory,
  )
  screeningQuestions: ScreeningQuestionsEntity[];
}
