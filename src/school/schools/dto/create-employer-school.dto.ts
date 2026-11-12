import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';

import { CreateAddressDto } from '@/school/addresses/dto';
import { NameField, UuidField } from '@/shared/decorators';

// A school an employer adds while posting a job, when it isn't listed yet.
export class CreateEmployerSchoolDto {
  @UuidField({ description: 'district id' })
  districtId: string;

  @NameField({ description: 'school name', example: 'Meridian School 1' })
  name: string;

  @ApiProperty({ description: 'school address', type: CreateAddressDto })
  @ValidateNested()
  @Type(() => CreateAddressDto)
  address: CreateAddressDto;
}
