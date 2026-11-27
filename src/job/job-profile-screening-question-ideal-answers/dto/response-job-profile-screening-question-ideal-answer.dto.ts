import { StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobProfileScreeningQuestionIdealAnswerResponseDto extends BaseResponseDto {
  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileScreeningQuestionIdealAnswerId: string;

  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileScreeningQuestionId: string;

  @StringField({ example: '5' })
  idealAnswer: string;
}
