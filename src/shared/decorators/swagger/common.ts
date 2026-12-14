import { applyDecorators, Type } from '@nestjs/common';
import { ApiPropertyOptional, ApiPropertyOptions } from '@nestjs/swagger';
import { plainToInstance, Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

import { onlyNumeric } from '@/shared/constants/regex';
import { CoordinatesDto } from '@/shared/dto/swagger';
import {
  ActiveStatusEnum,
  BooleanStatusEnum,
  FieldOptions,
  GenderEnum,
} from '@/shared/types';
import { getOptionalDecorators, hasValue } from '@/shared/utils';
import { IsOptionalNonNullable } from './validation';

export function NameField(options: FieldOptions<string>) {
  const decorators: PropertyDecorator[] = getOptionalDecorators(
    options.optional,
    {
      example: options.example,
      description: options.description,
    },
  );

  decorators.push(
    Transform(({ value }: { value?: unknown }) =>
      typeof value === 'string' ? value.trim() : value,
    ),
  );
  decorators.push(IsString());
  decorators.push(Length(options.minLength ?? 2, options.maxLength ?? 100));

  return applyDecorators(...decorators);
}

export function EmailField(options: FieldOptions) {
  const decorators: PropertyDecorator[] = getOptionalDecorators(
    options.optional,
    {
      example: options.example,
      description: options.description,
    },
  );

  decorators.push(IsEmail());
  decorators.push(
    Transform(
      ({ value }: { value?: string | null }) =>
        !hasValue(value) || value.toLowerCase(),
    ),
  );

  return applyDecorators(...decorators);
}

export function MobileCountryCodeField(options: FieldOptions) {
  const decorators: PropertyDecorator[] = getOptionalDecorators(
    options.optional,
    {
      example: options.example,
      description: options.description,
    },
  );

  decorators.push(IsString());
  decorators.push(Length(1, 10));
  decorators.push(Matches(onlyNumeric));

  return applyDecorators(...decorators);
}

// With optional: true and nullable: false the field may be omitted, but an
// explicit null is validated, so it is rejected.
export function MobileField(options: FieldOptions) {
  const propertyOptions: ApiPropertyOptions = {
    example: options.example,
    description: options.description,
  };
  const decorators: PropertyDecorator[] =
    options.optional === true && options.nullable === false
      ? [ApiPropertyOptional(propertyOptions), IsOptionalNonNullable()]
      : getOptionalDecorators(options.optional, propertyOptions);
  decorators.push(IsString());
  decorators.push(Length(6, 20));
  decorators.push(Matches(onlyNumeric));

  return applyDecorators(...decorators);
}

export function DateWithTimeZoneField(options: FieldOptions) {
  const optionalDecorators = getOptionalDecorators(options.optional, {
    example: options.example,
    description: options.description,
  });
  return applyDecorators(...optionalDecorators, IsDate());
}

export function DateField(options: FieldOptions) {
  const optionalDecorators = getOptionalDecorators(options.optional, {
    example: options.example,
    description: options.description,
    type: 'string',
    format: 'date-time',
    ...options,
  });
  return applyDecorators(...optionalDecorators, IsDateString());
}

export function StringField(options: FieldOptions) {
  const decorators = getOptionalDecorators(options.optional, {
    example: options.example,
    description: options.description,
    nullable: options.nullable,
    ...options,
  });

  if (options.optional !== true) {
    decorators.push(IsNotEmpty());
  }

  return applyDecorators(
    ...decorators,
    Transform(({ value }: { value?: unknown }) =>
      typeof value === 'string' ? value.trim() : value,
    ),
    IsString(),
  );
}

export function StringArrayField<T extends string[]>(options: FieldOptions<T>) {
  const allowUniqueValues = options.unique ?? true;

  const decorators = getOptionalDecorators(options.optional, {
    example: options.example,
    description: options.description,
    type: [String],
    enum: options.enum,
  });

  return applyDecorators(
    ...decorators,
    IsString({ each: true }),
    IsArray(),
    Transform(({ value }: { value: string | string[] }) => {
      const valueSet = new Set<string>();
      let trimmedValue: string[] = [];

      if (Array.isArray(value)) {
        for (const val of value) {
          if (valueSet.has(val) && allowUniqueValues) {
            continue;
          }
          trimmedValue.push(typeof val === 'string' ? val.trim() : val);
          valueSet.add(val);
        }
      } else {
        trimmedValue = typeof value === 'string' ? [value.trim()] : value;
      }

      return trimmedValue;
    }),
  );
}

export function MobileArrayField<T extends string[]>(options: FieldOptions<T>) {
  return applyDecorators(
    StringArrayField(options),
    Length(6, 20, { each: true }),
    Matches(onlyNumeric, { each: true }),
  );
}

export function UuidArrayField<T extends string[]>(options: FieldOptions<T>) {
  return applyDecorators(
    StringArrayField(options),
    IsUUID('all', { each: true }),
  );
}

export function UuidField(options: FieldOptions = {}) {
  const decorators = getOptionalDecorators(options.optional, {
    example:
      (options.example as string | undefined) ??
      'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    description: options.description,
    ...options,
  });

  return applyDecorators(...decorators, IsUUID());
}

export function NumberField(options: FieldOptions<number>) {
  const decorators = getOptionalDecorators(options.optional, {
    example: options.example,
    description: options.description,
    ...options,
  });

  if (options.minimum !== undefined) {
    decorators.push(Min(options.minimum));
  }
  if (options.maximum !== undefined) {
    decorators.push(Max(options.maximum));
  }

  return applyDecorators(...decorators, IsNumber());
}

export function BooleanField(options: FieldOptions<boolean>) {
  const decorators = getOptionalDecorators(options.optional, {
    example: options.example,
    description: options.description,
  });

  return applyDecorators(
    ...decorators,
    // Multipart sends booleans as 'true'/'false' strings. Reads the raw input
    // because implicit conversion would already have made Boolean('false') true.
    Transform(({ obj, key }: { obj: Record<string, unknown>; key: string }) => {
      const value = obj[key];

      if (value === 'true') {
        return true;
      }
      if (value === 'false') {
        return false;
      }

      return value;
    }),
    IsBoolean(),
  );
}

export function BooleanQueryField(options: FieldOptions<BooleanStatusEnum>) {
  const decorators = getOptionalDecorators(options.optional, {
    example: options.example,
    description: options.description,
    enum: BooleanStatusEnum,
  });

  return applyDecorators(...decorators, IsEnum(BooleanStatusEnum));
}

export function UrlField(options: FieldOptions<string>) {
  const decorators = getOptionalDecorators(options.optional, {
    example: options.example,
    description: options.description,
    ...options,
  });

  return applyDecorators(...decorators, IsUrl());
}

export function GenderField(options: FieldOptions) {
  const decorators = getOptionalDecorators(options.optional, {
    example: options.example,
    description: options.description,
    enum: GenderEnum,
  });

  return applyDecorators(...decorators, IsEnum(GenderEnum));
}

export function StatusField(options: FieldOptions) {
  const decorators = getOptionalDecorators(options.optional, {
    example: options.example,
    description: options.description,
    enum: ActiveStatusEnum,
  });

  return applyDecorators(...decorators, IsEnum(ActiveStatusEnum));
}

export function CoordinatesField(options: FieldOptions<string>) {
  const decorators = getOptionalDecorators(options.optional, {
    example: options.example,
    description: options.description,
    type: 'string',
  });

  return applyDecorators(
    ...decorators,
    Transform(({ value }: { value?: string | null }) => {
      if (typeof value !== 'string') {
        return value;
      }

      const parts = value.split(',').map((coord) => coord.trim());

      // Anything other than exactly two numbers stays a string, which
      // ValidateNested rejects with the format message below.
      if (
        parts.length !== 2 ||
        parts.some((part) => part === '' || !Number.isFinite(Number(part)))
      ) {
        return value;
      }

      const [latitude, longitude] = parts.map(Number);
      return plainToInstance(CoordinatesDto, { latitude, longitude });
    }),
    ValidateNested({
      message: '$property must be in "latitude,longitude" format',
    }),
  );
}

// Multipart bodies send nested objects/arrays either as JSON strings or as
// bracket-notation fields (parsed by multer into prototype-less objects).
// Converts both to the DTO so ValidateNested runs. Use in place of @Type().
// Reads the raw input (obj[key]) because class-transformer's own conversion
// has already turned prototype-less objects into empty arrays by this point.
// Invalid JSON is passed through as-is so ValidateNested rejects it.
export function JsonNested(type: () => Type<object>) {
  return Transform(
    ({ obj, key }: { obj: Record<string, unknown>; key: string }) => {
      const value = obj[key];
      let parsed = value;

      if (typeof value === 'string') {
        try {
          parsed = JSON.parse(value);
        } catch {
          return value;
        }
      }

      if (parsed === null || typeof parsed !== 'object') {
        return parsed;
      }

      return plainToInstance(type(), parsed);
    },
  );
}
