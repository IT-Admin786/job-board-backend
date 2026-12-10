import { applyDecorators } from '@nestjs/common';
import {
  Matches,
  ValidateIf,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

import {
  onlyAlpha,
  onlyAlphaNumeric,
  onlyAlphaNumericWithSpaces,
  onlyAlphaWithSpaces,
  slugRegex,
} from '@/shared/constants/regex';

export function IsAlpha(options?: ValidationOptions) {
  return applyDecorators(Matches(onlyAlpha, options));
}

export function IsOptionalNonNullable() {
  return applyDecorators(ValidateIf((_object, value) => value !== undefined));
}

export function IsOptionalNullable() {
  return applyDecorators(ValidateIf((_object, value) => value !== null));
}

export function IsSlug(options?: ValidationOptions) {
  const message = (args: ValidationArguments) => {
    return `${args.property} must be a valid slug`;
  };

  return applyDecorators(Matches(slugRegex, { message, ...options }));
}

export function IsAlphaWithSpaces(options?: ValidationOptions) {
  const message = (args: ValidationArguments) => {
    return `${args.property} must be only alpha characters with spaces`;
  };

  return applyDecorators(Matches(onlyAlphaWithSpaces, { message, ...options }));
}

export function IsAlphaNumeric(options?: ValidationOptions) {
  const message = (args: ValidationArguments) => {
    return `${args.property} must be only alphanumeric characters`;
  };

  return applyDecorators(Matches(onlyAlphaNumeric, { message, ...options }));
}

export function IsAlphaNumericWithSpaces(options?: ValidationOptions) {
  const message = (args: ValidationArguments) => {
    return `${args.property} must be only alphanumeric characters with spaces`;
  };

  return applyDecorators(
    Matches(onlyAlphaNumericWithSpaces, { message, ...options }),
  );
}
