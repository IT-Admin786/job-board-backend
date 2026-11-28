import { IsNotEmpty, MaxLength } from 'class-validator';

import { BooleanField, StringArrayField, UuidField } from '@/shared/decorators';

export class UpdateJobProfileScreeningQuestionDto {
  @UuidField({
    description: 'Id of the screening question',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
  })
  screeningQuestionId: string;

  @UuidField({
    description: 'Id of the job profile the screening question belongs to',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
  })
  jobProfileId: string;

  @BooleanField({
    description: 'Whether a wrong answer disqualifies the applicant',
    example: false,
    optional: true,
  })
  dealBreaker?: boolean;

  @BooleanField({
    description: 'Whether the applicant must answer the question',
    example: false,
    optional: true,
  })
  isRequired?: boolean;

  @BooleanField({
    description: 'Deactivated status of the job profile screening question',
    example: false,
    optional: true,
  })
  deactivated?: boolean;

  @StringArrayField({
    description:
      'Ideal answers, checked against the input type of the screening question. When sent, they replace the existing ones. When the screening question changes and this is left out, the existing ones are removed.',
    example: ['true'],
    optional: true,
  })
  @IsNotEmpty({ each: true })
  @MaxLength(255, { each: true })
  idealAnswers?: string[];
}
