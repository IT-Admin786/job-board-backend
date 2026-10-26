import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';

export class ContactCertificationResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  contactCertificationId: string;

  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  contactId: string;

  @ApiProperty({ example: 'Special Education' })
  certificationArea: string;

  @ApiProperty({
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    nullable: true,
  })
  certificationAreaId?: string;

  @ApiProperty({ example: 'CERT-12345', nullable: true })
  certificateId?: string | null;

  @ApiProperty({ example: '2020-05-30', nullable: true })
  issueDate: Date | null;

  @ApiProperty({ example: '2025-05-30', nullable: true })
  expirationDate: Date | null;

  @ApiProperty({ example: false, nullable: true })
  doesNotExpire: boolean | null;

  @ApiProperty({ example: 'New York, USA', nullable: true })
  address: string | null;
}
