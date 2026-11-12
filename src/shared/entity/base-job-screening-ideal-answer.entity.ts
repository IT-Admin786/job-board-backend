import { StringColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity/base.entity';

// Columns shared by the ideal answers of job screening questions and of their
// templates.
export class BaseJobScreeningIdealAnswerEntity extends BaseEntity {
  @StringColumn({ name: 'ideal_answer' })
  idealAnswer: string;
}
