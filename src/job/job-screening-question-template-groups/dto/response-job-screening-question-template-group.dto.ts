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

export class JobScreeningQuestionTemplateGroupDetailResponseDto extends JobScreeningQuestionTemplateGroupResponseDto {
  @ApiProperty({
    type: [JobScreeningQuestionTemplateListResponseDto],
    description:
      'Templates in the group, with their options and ideal answers. Deleted templates are left out',
  })
  templates: JobScreeningQuestionTemplateListResponseDto[];
}
