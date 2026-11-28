import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseOptionEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'screening_question_options' })
@Index('IDX_SCREENING_QUESTION_OPTIONS_DELETED_AT', ['deletedAt'])
@Index('UQ_SCREENING_QUESTION_OPTIONS', ['screeningQuestionId', 'value'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
export class ScreeningQuestionOptionEntity extends BaseOptionEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'screening_question_option_id',
  })
  screeningQuestionOptionId: string;

  @UuidColumn({ name: 'screening_question_id' })
  screeningQuestionId: string;

  // Relations

  @ManyToOne(
    () => ScreeningQuestionsEntity,
    (screeningQuestion) => screeningQuestion.options,
    {
      nullable: false,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'screening_question_id' })
  screeningQuestion: ScreeningQuestionsEntity;
}
