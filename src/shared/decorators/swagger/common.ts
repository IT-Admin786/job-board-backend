import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

import { FieldOptions } from '@/shared/types';

export function NameField(options: FieldOptions) {
  const decorators: PropertyDecorator[] = [
    ApiProperty({
      description: options.description,
      example: options.example,
    }),
    IsString(),
    Length(2, 100),
  ];

  if (options?.optional) {
    decorators.push(IsOptional());
  }

  return applyDecorators(...decorators);
}
