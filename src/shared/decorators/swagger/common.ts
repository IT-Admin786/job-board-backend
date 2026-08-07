import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsString,
  Length,
  Matches,
} from 'class-validator';

import { onlyNumeric } from '@/shared/constants/regex';
import { FieldOptions } from '@/shared/types';
import { getOptionalDecorators } from '@/shared/utils';

export function NameField(options: FieldOptions) {
  const decorators: PropertyDecorator[] = getOptionalDecorators(
    options.example,
    options.description,
    options.optional,
  );

  decorators.push(IsString());
  decorators.push(Length(2, 100));

  return applyDecorators(...decorators);
}

export function EmailField(options: FieldOptions) {
  const decorators: PropertyDecorator[] = getOptionalDecorators(
    options.example,
    options.description,
    options.optional,
  );

  decorators.push(IsEmail());
  decorators.push(
    Transform(({ value }: { value: string }) => value.toLowerCase()),
  );

  return applyDecorators(...decorators);
}

export function MobileCountryCodeField(options: FieldOptions) {
  const decorators: PropertyDecorator[] = getOptionalDecorators(
    options.example,
    options.description,
    options.optional,
  );

  decorators.push(IsString());
  decorators.push(Length(1, 10));
  decorators.push(Matches(onlyNumeric));

  return applyDecorators(...decorators);
}

export function MobileField(options: FieldOptions) {
  const decorators: PropertyDecorator[] = getOptionalDecorators(
    options.example,
    options.description,
    options.optional,
  );
  decorators.push(IsString());
  decorators.push(Length(6, 20));
  decorators.push(Matches(onlyNumeric));

  return applyDecorators(...decorators);
}

export function DateField(options: FieldOptions) {
  const optionalDecorators = getOptionalDecorators(
    options.example,
    options.description,
    options.optional,
  );
  return applyDecorators(...optionalDecorators, IsDateString());
}
