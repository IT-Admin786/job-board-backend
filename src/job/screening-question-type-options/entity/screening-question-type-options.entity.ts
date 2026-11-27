import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseOptionEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'screening_question_type_options' })
@Index('IDX_SCREENING_QUESTION_TYPE_OPTIONS_DEACTIVATED_AT', ['deactivatedAt'])
@Index('IDX_SCREENING_QUESTION_TYPE_OPTIONS_DELETED_AT', ['deletedAt'])
@Index('UQ_SCREENING_QUESTION_TYPE_OPTIONS', ['screeningQuestionId', 'value'], {
  where: 'deleted_at IS NULL',
})
export class ScreeningQuestionTypeOptionEntity extends BaseOptionEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'screening_question_type_option_id',
  })
  screeningQuestionTypeOptionId: string;

  @UuidColumn({ name: 'screening_question_id' })
  screeningQuestionId: string;

  @Column({
    name: 'deactivated_at',
    type: 'timestamp',
    nullable: true,
  })
  deactivatedAt: Date | null;

  // Relations

  @ManyToOne(() => ScreeningQuestionsEntity, (type) => type.typeOptions, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'screening_question_id' })
  screeningQuestion: ScreeningQuestionsEntity;
}
