import { ApiPropertyOptions } from '@nestjs/swagger';

export type FieldOptions<T = string> = ApiPropertyOptions & {
  optional?: boolean;
  description?: string;
  nullable?: boolean;
  example?: T;
  type?: 'string' | 'number' | 'boolean' | 'array';
  unique?: boolean; // Used for array field transform
  minLength?: number;
  maxLength?: number;
};
