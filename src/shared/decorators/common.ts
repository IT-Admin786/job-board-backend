import { Column, type ColumnOptions } from 'typeorm';

import { GenderEnum } from '@/shared/types';

export function StringColumn(options: ColumnOptions = {}) {
  return Column({
    transformer: {
      to: (value?: string) => value?.trim(),
      from: (value: string) => value,
    },
    ...options,
    type: 'varchar',
    length: options.length || 255,
  });
}

export function NameColumn(options: ColumnOptions = {}) {
  return Column({
    transformer: {
      to: (value?: string) => value?.trim(),
      from: (value: string) => value,
    },
    ...options,
    type: 'varchar',
    length: options.length || 100,
  });
}

export function TextColumn(options: ColumnOptions = {}) {
  return Column({
    transformer: {
      to: (value?: string) => value?.trim(),
      from: (value: string) => value,
    },
    ...options,
    type: 'text',
  });
}

export function EmailColumn(options: ColumnOptions = {}) {
  return Column({
    ...options,
    type: 'varchar',
    length: 255,
  });
}

export function MobileCountryCodeColumn(options: ColumnOptions = {}) {
  return Column({
    ...options,
    type: 'varchar',
    length: 10,
  });
}

export function MobileColumn(options: ColumnOptions = {}) {
  return Column({
    ...options,
    type: 'varchar',
    length: 20,
  });
}

export function GeoSpatialColumn(options: ColumnOptions = {}) {
  return Column({
    ...options,
    type: 'geography',
    spatialFeatureType: 'Point',
    srid: 4326,
    nullable: true,
  });
}

export function GenderColumn(options: ColumnOptions = {}) {
  return Column({
    ...options,
    name: options.name || 'gender',
    type: 'enum',
    enum: GenderEnum,
    nullable: options.nullable || true,
  });
}

export function UuidColumn(options: ColumnOptions = {}) {
  return Column('uuid', {
    ...options,
  });
}

export function BooleanColumn(options: ColumnOptions = {}) {
  return Column({
    ...options,
    type: 'boolean',
  });
}

export function DateColumn(options: ColumnOptions = {}) {
  return Column({
    ...options,
    type: 'timestamp',
  });
}

export function EnumColumn(options: ColumnOptions = {}) {
  return Column({
    ...options,
    type: 'enum',
    enum: options.enum,
  });
}
