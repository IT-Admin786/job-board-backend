import { IntersectionType } from '@nestjs/swagger';

import { UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningQuestionTemplateGroupItemResponseDto {
  @UuidField({})
  jobScreeningQuestionTemplateGroupItemId: string;

  @UuidField({})
  jobScreeningQuestionTemplateGroupId: string;

  @UuidField({})
  jobScreeningQuestionTemplateId: string;
}

export class JobScreeningQuestionTemplateGroupItemResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningQuestionTemplateGroupItemResponseDto,
) {}
