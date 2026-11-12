import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, MaxLength } from 'class-validator';

import { JobProfileTemplateTypeEnum } from '@/job/types';
import { BooleanField, StringField, UuidField } from '@/shared/decorators';

export class CreateJobProfileTemplateDto {
  @UuidField({
    description: 'Id of the job profile this template belongs to',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
  })
  jobProfileId: string;

  @StringField({
    description: 'Name of the job profile template',
    example: 'Basic',
  })
  name: string;

  @StringField({
    description: 'Short summary shown when employers choose a template',
    example: 'A warm, concise overview for a classroom teaching role.',
  })
  @IsNotEmpty()
  @MaxLength(255)
  description: string;

  @ApiProperty({
    description: 'Type of the job profile template',
    example: JobProfileTemplateTypeEnum.DESCRIPTION,
    enum: JobProfileTemplateTypeEnum,
  })
  @IsEnum(JobProfileTemplateTypeEnum)
  type: JobProfileTemplateTypeEnum;

  @StringField({
    description: 'Content of the job profile template',
    example: 'We are looking for a passionate software engineer...',
  })
  content: string;

  @BooleanField({
    description: 'Deactivated status of the job profile template',
    example: false,
  })
  deactivated: boolean;
}
