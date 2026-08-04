import { ApiProperty } from '@nestjs/swagger';

export class ApiResponseDto<T = undefined> {
  @ApiProperty({
    example: true,
  })
  success: boolean;

  @ApiProperty({
    example: 'Success message',
  })
  message: string;

  data?: T;
}

export class ApiPaginationResponseDto<T> {
  @ApiProperty({
    example: true,
  })
  success: boolean;

  @ApiProperty({
    example: 'Success message',
  })
  message: string;

  data: T[];

  @ApiProperty({
    example: 10,
  })
  total: number;
}

export class BaseResponseDto {
  @ApiProperty({})
  createdAt: Date;

  @ApiProperty({})
  updatedAt: Date;
}
