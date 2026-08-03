import { Param, ParseIntPipe, ParseUUIDPipe } from '@nestjs/common';

export function IntParam(property: string) {
  return Param(property, new ParseIntPipe());
}

export function UuidParam(property: string) {
  return Param(property, new ParseUUIDPipe());
}
