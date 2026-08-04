import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

import { FieldOptions } from '@/shared/types';

export function NameField(options: FieldOptions) {
  const decorators: PropertyDecorator[] = [];

  if (options?.optional) {
    decorators.push(
      ApiPropertyOptional({
        description: options.description,
        example: options.example,
      }),
    );
    decorators.push(IsOptional());
  } else {
    decorators.push(
      ApiProperty({
        description: options.description,
        example: options.example,
      }),
    );
  }

  decorators.push(IsString());
  decorators.push(Length(2, 100));

  return applyDecorators(...decorators);
}
