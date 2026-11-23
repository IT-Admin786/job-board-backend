import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, ValidateNested } from 'class-validator';

import { PreferredContactMethod } from '@/job/job-application/types';
import { CreatePublicJobEducationDto } from '@/job/job-educations/dto';
import { CreatePublicJobEmploymentHistoryDto } from '@/job/job-employment-histories/dto';
import {
  BooleanField,
  EmailField,
  GenderField,
  JsonNested,
  MobileField,
  NameField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { BaseAddressRequestWithoutLabelDto } from '@/shared/dto';
import { EducationLevel, GenderEnum } from '@/shared/types';
import { CreatePublicJobCertificationDto } from './create-public-job-certification.dto';

export class CreateJobApplicationDto {
  @UuidField({
    example: '2c115733-0117-4a56-a9ad-79854f41e8b5',
  })
  jobId: string;

  @NameField({
    example: 'Irshad',
  })
  firstName: string;

  @NameField({
    example: 'Kurawale',
  })
  lastName: string;

  @EmailField({
    example: 'irshad.kurawale@gmail.com',
  })
  email: string;

  @MobileField({
    example: '5432987654',
  })
  primaryMobile: string;

  @UrlField({
    example: 'https://linkedin.com/irshad-kurawale',
    optional: true,
  })
  linkedinUrl?: string;

  @GenderField({
    example: GenderEnum.MALE,
    optional: true,
  })
  gender?: GenderEnum;

  @ApiPropertyOptional({
    type: BaseAddressRequestWithoutLabelDto,
  })
  @IsOptional()
  @ValidateNested()
  @JsonNested(() => BaseAddressRequestWithoutLabelDto)
  address?: BaseAddressRequestWithoutLabelDto;

  @StringField({
    example: PreferredContactMethod.EMAIL,
    optional: true,
  })
  @IsEnum(PreferredContactMethod)
  preferredContactMethod?: PreferredContactMethod;

  @ApiPropertyOptional({
    type: [CreatePublicJobEducationDto],
    example: [
      {
        nameOfSchool: 'Campbell Elementary School',
        educationLevel: EducationLevel.HIGH_SCHOOL,
        degree: 'Bachelor of Science in Computer Science',
        gpa: '4.0',
        graduationDate: '2020-01-01',
        address: 'New York, USA',
        isCurrentlyPersuing: false,
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @JsonNested(() => CreatePublicJobEducationDto)
  educations?: CreatePublicJobEducationDto[];

  @ApiPropertyOptional({
    type: [CreatePublicJobEmploymentHistoryDto],
    example: [
      {
        schoolName: 'Campbell Elementary School',
        title: 'Math Teacher',
        description: 'Taught algebra and geometry to grades 6-8',
        fromDate: '2020-01-01',
        toDate: '2023-06-30',
        currentlyWorking: false,
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @JsonNested(() => CreatePublicJobEmploymentHistoryDto)
  employmentHistories?: CreatePublicJobEmploymentHistoryDto[];

  @ApiPropertyOptional({
    type: [CreatePublicJobCertificationDto],
    example: [
      {
        certificationArea: 'Special Education Pathology',
        certificateId: 'CERT-123456',
        issueDate: '2022-01-01',
        expirationDate: '2027-01-01',
        doesNotExpire: false,
        address: 'Metuchen, New Jersey',
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @JsonNested(() => CreatePublicJobCertificationDto)
  certifications?: CreatePublicJobCertificationDto[];

  // Profile documents - only for a logged-in candidate. An uploaded file
  // always takes precedence over these.
  @BooleanField({
    description:
      "Use the logged-in candidate's active profile resume instead of uploading one",
    example: true,
    optional: true,
  })
  useProfileResume?: boolean;

  @UuidField({
    description: "One of the logged-in candidate's saved cover letters",
    optional: true,
  })
  coverLetterDocumentId?: string;
}
