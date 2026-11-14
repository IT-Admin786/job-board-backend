import { ApiProperty } from '@nestjs/swagger';

import { JobScreeningQuestionTemplateListResponseDto } from '@/job/job-screening-question-templates/dto';
import { StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobScreeningQuestionTemplateGroupResponseDto extends BaseResponseDto {
  @UuidField({})
  jobScreeningQuestionTemplateGroupId: string;

  @UuidField({})
  jobProfileId: string;

  @StringField({ example: 'Weekend availability' })
  name: string;

  @StringField({
    example: 'Questions about working on weekends',
    nullable: true,
  })
  description: string | null;
}

// A link between the group and one of its templates.
export class JobScreeningQuestionTemplateGroupItemResponseDto {
  @UuidField({})
  jobScreeningQuestionTemplateGroupItemId: string;

  @UuidField({})
  jobScreeningQuestionTemplateGroupId: string;

  @UuidField({})
  jobScreeningQuestionTemplateId: string;

  @ApiProperty({
    type: JobScreeningQuestionTemplateListResponseDto,
    description: 'The template, with its options and ideal answers',
  })
  jobScreeningQuestionTemplate: JobScreeningQuestionTemplateListResponseDto;
}

export class JobScreeningQuestionTemplateGroupDetailResponseDto extends JobScreeningQuestionTemplateGroupResponseDto {
  @ApiProperty({
    type: [JobScreeningQuestionTemplateGroupItemResponseDto],
    description:
      'Links to the templates in the group. Links to deleted templates are left out',
  })
  items: JobScreeningQuestionTemplateGroupItemResponseDto[];
}
