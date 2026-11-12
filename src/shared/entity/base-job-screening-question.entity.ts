import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types/common';
import { BooleanColumn, EnumColumn, StringColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity/base.entity';

// Columns shared by job screening questions and their templates.
export class BaseJobScreeningQuestionEntity extends BaseEntity {
  @StringColumn({ name: 'question' })
  question: string;

  @EnumColumn({
    name: 'question_input_type',
    enum: JobScreeningQuestionInputType,
  })
  questionInputType: JobScreeningQuestionInputType;

  @BooleanColumn({ name: 'deal_breaker', default: false })
  dealBreaker: boolean;

  @BooleanColumn({ name: 'is_required', default: false })
  isRequired: boolean;
}
