import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsOptional } from 'class-validator';

import { PreferredContactMethod } from '@/job/job-application/types';
import { CreateAddressDto } from '@/school/addresses/dto';
import {
  EmailField,
  GenderField,
  MobileField,
  NameField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { GenderEnum } from '@/shared/types';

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
    type: CreateAddressDto,
  })
  @IsOptional()
  @Type(() => CreateAddressDto)
  address?: CreateAddressDto;

  @StringField({
    example: PreferredContactMethod.EMAIL,
    optional: true,
  })
  @IsEnum(PreferredContactMethod)
  preferredContactMethod?: PreferredContactMethod;
}
