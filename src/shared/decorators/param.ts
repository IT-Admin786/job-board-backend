import {
  BadRequestException,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  PipeTransform,
} from '@nestjs/common';

import { slugRegex } from '@/shared/constants/regex';

class ParseSlugPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!slugRegex.test(value)) {
      throw new BadRequestException(
        `Validation failed. "${value}" is not a valid slug`,
      );
    }

    return value;
  }
}

export function IntParam(property: string) {
  return Param(property, new ParseIntPipe());
}

export function UuidParam(property: string) {
  return Param(property, new ParseUUIDPipe());
}

export function SlugParam(property: string) {
  return Param(property, new ParseSlugPipe());
}
