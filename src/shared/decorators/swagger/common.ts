import { applyDecorators } from '@nestjs/common';
import { plainToInstance, Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsNumber,
  IsString,
  IsUUID,
  Length,
  Matches,
  ValidateNested,
} from 'class-validator';

import { onlyNumeric } from '@/shared/constants/regex';
import { CoordinatesDto } from '@/shared/dto/swagger';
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

export function StringField(options: FieldOptions) {
  const decorators = getOptionalDecorators(
    options.example,
    options.description,
    options.optional,
  );

  return applyDecorators(...decorators, IsString());
}

export function UuidField(options: FieldOptions) {
  const decorators = getOptionalDecorators(
    options.example,
    options.description,
    options.optional,
  );

  return applyDecorators(...decorators, IsUUID());
}

export function NumberField(options: FieldOptions<number>) {
  const decorators = getOptionalDecorators(
    options.example,
    options.description,
    options.optional,
  );

  return applyDecorators(...decorators, IsNumber());
}

export function CoordinatesField(options: FieldOptions<string>) {
  const decorators = getOptionalDecorators(
    options.example,
    options.description,
    options.optional,
    options.type,
  );

  return applyDecorators(
    ...decorators,
    Transform(({ value }: { value?: string | null }) => {
      if (typeof value !== 'string') return value;
      const [latitude, longitude] = value
        .split(',')
        .map((coord) => Number(coord.trim()));
      return plainToInstance(CoordinatesDto, { latitude, longitude });
    }),
    ValidateNested(),
  );
}
