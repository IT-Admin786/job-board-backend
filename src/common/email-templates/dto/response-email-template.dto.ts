import { ApiProperty } from '@nestjs/swagger';

import { DateField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';
import { EmailTemplateVariableTypeEnum } from '@/shared/types';

export class EmailTemplateVariableResponseDto {
  @ApiProperty({ example: '7b1f3c52-8a0e-4d6f-9c5a-2e8b4d1f6a90' })
  emailTemplateVariableId: string;

  @ApiProperty({ example: 'firstName' })
  name: string;

  @ApiProperty({
    enum: EmailTemplateVariableTypeEnum,
    example: EmailTemplateVariableTypeEnum.TEXT,
  })
  type: EmailTemplateVariableTypeEnum;

  @ApiProperty({ example: true })
  isRequired: boolean;
}

export class EmailTemplateResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  emailTemplateId: string;

  @ApiProperty({ example: 'welcome' })
  name: string;

  @ApiProperty({ example: 'Sent after a contact signs up', nullable: true })
  description: string | null;

  @ApiProperty({ example: 'Welcome {{firstName}}' })
  subject: string;

  @ApiProperty({ example: '<p>Hi {{firstName}}</p>', nullable: true })
  html: string | null;

  @ApiProperty({ example: 'Hi {{firstName}}', nullable: true })
  text: string | null;

  @ApiProperty({ type: [EmailTemplateVariableResponseDto] })
  variables: EmailTemplateVariableResponseDto[];

  @DateField({ example: '2025-02-02', nullable: true })
  deactivatedAt: Date | null;
}
