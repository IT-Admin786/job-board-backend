import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsArray, IsEnum, IsOptional, ValidateNested } from 'class-validator';

import { PreferredContactMethod } from '@/job/job-application/types';
import { CreatePublicJobEducationDto } from '@/job/job-educations/dto';
import { CreatePublicJobEmploymentHistoryDto } from '@/job/job-employment-histories/dto';
import {
  EmailField,
  GenderField,
  MobileField,
  NameField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { BaseAddressRequestDto } from '@/shared/dto';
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
    type: BaseAddressRequestDto,
  })
  @IsOptional()
  @Type(() => BaseAddressRequestDto)
  address?: BaseAddressRequestDto;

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
        schoolCountry: 'USA',
        degree: 'Bachelor of Science',
        gpa: '4.0',
        major: 'Maths',
        graduationDate: '2020-01-01',
        attendedFrom: '2016-01-01',
        attendedTo: '2020-01-01',
        isCurrentlyStudent: false,
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePublicJobEducationDto)
  @Transform(
    ({
      value,
    }: {
      value: CreatePublicJobEducationDto | CreatePublicJobEducationDto[];
    }) => {
      return Array.isArray(value) ? value : [value];
    },
  )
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
  @Type(() => CreatePublicJobEmploymentHistoryDto)
  @Transform(
    ({
      value,
    }: {
      value:
        | CreatePublicJobEmploymentHistoryDto
        | CreatePublicJobEmploymentHistoryDto[];
    }) => {
      return Array.isArray(value) ? value : [value];
    },
  )
  employmentHistories?: CreatePublicJobEmploymentHistoryDto[];

  @ApiPropertyOptional({
    type: [CreatePublicJobCertificationDto],
    example: [
      {
        certificationArea: 'Special Education Pathology',
        certificateId: 'CERT-123456',
        issueDate: '2022-01-01',
        expirationDate: '2027-01-01',
        certificationState: 'New Jersey',
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePublicJobCertificationDto)
  @Transform(
    ({
      value,
    }: {
      value:
        CreatePublicJobCertificationDto | CreatePublicJobCertificationDto[];
    }) => {
      return Array.isArray(value) ? value : [value];
    },
  )
  certifications?: CreatePublicJobCertificationDto[];
}
