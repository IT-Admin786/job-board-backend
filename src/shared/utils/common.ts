import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';

export function getOptionalDecorators(
  example?: string,
  description?: string,
  optional?: boolean,
) {
  const decorators: PropertyDecorator[] = [];

  if (optional) {
    decorators.push(
      ApiPropertyOptional({
        description: description,
        example: example,
      }),
    );
    decorators.push(IsOptional());
  } else {
    decorators.push(
      ApiProperty({
        description: description,
        example: example,
      }),
    );
  }
  return decorators;
}
