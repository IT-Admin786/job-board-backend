import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsISO8601,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

// Field decorators for the row DTOs of an Excel import (see WithValidation).
// They also convert what Excel gives for a cell - a number, boolean or Date -
// into the value the column needs. Empty cells never reach the DTO, so a
// field is required unless `optional`, and an optional field keeps its
// default value when the cell is empty.

type ExcelFieldOptions = {
  optional?: boolean;
};

const YES_VALUES = new Set(['yes', 'y', 'true', '1']);
const NO_VALUES = new Set(['no', 'n', 'false', '0']);

function Presence(optional = false) {
  return optional
    ? IsOptional()
    : IsNotEmpty({ message: '$property is required' });
}

export function ExcelStringField(
  options: ExcelFieldOptions & { maxLength: number },
) {
  return applyDecorators(
    Presence(options.optional),
    // A number typed into a text column, e.g. a zip code.
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'number' ? String(value) : value,
    ),
    IsString({ message: '$property must be text' }),
    MaxLength(options.maxLength),
  );
}

export function ExcelEmailField(options: ExcelFieldOptions = {}) {
  return applyDecorators(
    Presence(options.optional),
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.toLowerCase() : value,
    ),
    IsEmail({}, { message: '$property is not a valid email' }),
    MaxLength(255),
  );
}

// Digits only, without a country code. Spaces, dashes, dots and brackets
// are removed, so "(415) 555-0101" is read as 4155550101.
export function ExcelMobileField(options: ExcelFieldOptions = {}) {
  return applyDecorators(
    Presence(options.optional),
    Transform(({ value }: { value: unknown }) => {
      // Excel stores a typed phone number as a number.
      if (typeof value === 'number' && Number.isSafeInteger(value)) {
        return String(value);
      }
      return typeof value === 'string' ? value.replace(/[\s().-]/g, '') : value;
    }),
    Matches(/^\d{6,20}$/, {
      message:
        '$property must be 6 to 20 digits without a country code, e.g. 4155550101',
    }),
  );
}

// A date cell, or text written as YYYY-MM-DD. Read as a 'YYYY-MM-DD' string.
export function ExcelDateField(options: ExcelFieldOptions = {}) {
  return applyDecorators(
    Presence(options.optional),
    Transform(({ value }: { value: unknown }) =>
      // Date cells are read as UTC midnight.
      value instanceof Date && !Number.isNaN(value.getTime())
        ? value.toISOString().slice(0, 10)
        : value,
    ),
    Matches(/^\d{4}-\d{2}-\d{2}$/, {
      message: '$property must be a date cell or YYYY-MM-DD',
    }),
    IsISO8601(
      { strict: true },
      { message: '$property must be a real date, e.g. 1990-01-31' },
    ),
  );
}

// yes/no, y/n, true/false or 1/0.
export function ExcelBooleanField(options: ExcelFieldOptions = {}) {
  return applyDecorators(
    Presence(options.optional),
    Transform(({ value }: { value: unknown }) => {
      if (typeof value !== 'string' && typeof value !== 'number') return value;

      const text = String(value).toLowerCase();
      if (YES_VALUES.has(text)) return true;
      if (NO_VALUES.has(text)) return false;
      return value;
    }),
    IsBoolean({ message: '$property must be yes or no' }),
  );
}

// Matches the enum's values ignoring case, spaces and underscores, so
// "high school" is read as "High School".
export function ExcelEnumField(
  enumObject: Record<string, string>,
  options: ExcelFieldOptions = {},
) {
  const values = Object.values(enumObject);
  const normalize = (value: string) =>
    value.toLowerCase().replace(/[\s_-]+/g, ' ');

  return applyDecorators(
    Presence(options.optional),
    Transform(({ value }: { value: unknown }) => {
      if (typeof value !== 'string') return value;
      return (
        values.find((option) => normalize(option) === normalize(value)) ?? value
      );
    }),
    IsEnum(enumObject, {
      message: `$property must be one of: ${values.join(', ')}`,
    }),
  );
}

export function ExcelNumberField(
  options: ExcelFieldOptions & { min: number; max: number },
) {
  const message = `$property must be a number from ${options.min} to ${options.max}`;

  return applyDecorators(
    Presence(options.optional),
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? Number(value) : value,
    ),
    IsNumber({}, { message }),
    Min(options.min, { message }),
    Max(options.max, { message }),
  );
}

export function ExcelLatitudeField(options: ExcelFieldOptions = {}) {
  return applyDecorators(
    Presence(options.optional),
    IsLatitude({ message: '$property is not a valid latitude' }),
    Transform(({ value }: { value: unknown }) => Number(value)),
  );
}

export function ExcelLongitudeField(options: ExcelFieldOptions = {}) {
  return applyDecorators(
    Presence(options.optional),
    IsLongitude({ message: '$property is not a valid longitude' }),
    Transform(({ value }: { value: unknown }) => Number(value)),
  );
}
