import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';
import { EducationLevel } from '@/shared/types';

export class ContactEducationResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  contactEducationId: string;

  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  contactId: string;

  @ApiProperty({ enum: EducationLevel, example: EducationLevel.UNDERGRADUATE })
  educationLevel: EducationLevel;

  @ApiProperty({ example: 'Campbell Elementary School' })
  nameOfSchool: string;

  @ApiProperty({ example: 'Public School', nullable: true })
  typeOfSchool: string | null;

  @ApiProperty({
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    nullable: true,
  })
  typeOfSchoolId: string | null;

  @ApiProperty({ example: 'Bachelor of Science', nullable: true })
  degree: string | null;

  @ApiProperty({ example: '3.75', nullable: true })
  gpa: string | null;

  @ApiProperty({ example: 'New York, USA', nullable: true })
  address: string | null;

  @ApiProperty({ example: 'New York', nullable: true })
  state: string | null;

  @ApiProperty({ example: '2020-05-30', nullable: true })
  graduationDate: Date | null;

  @ApiProperty({ example: false, nullable: true })
  isCurrentlyPersuing: boolean | null;
}
