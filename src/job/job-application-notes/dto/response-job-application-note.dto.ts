import { ApiProperty, IntersectionType } from '@nestjs/swagger';

import { ContactResponseDto } from '@/auth/contacts/dto';
import { StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobApplicationNoteResponseDto {
  @UuidField({})
  jobApplicationNoteId: string;

  @UuidField({})
  jobApplicationId: string;

  @StringField({
    example: 'Strong React portfolio. Recommend moving to technical interview.',
  })
  note: string;

  @UuidField({})
  createdBy: string;

  @UuidField({ nullable: true })
  updatedBy: string | null;

  @ApiProperty({ type: ContactResponseDto })
  creator: ContactResponseDto;

  @ApiProperty({
    type: ContactResponseDto,
    nullable: true,
  })
  updater: ContactResponseDto | null;
}

export class JobApplicationNoteResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobApplicationNoteResponseDto,
) {}
