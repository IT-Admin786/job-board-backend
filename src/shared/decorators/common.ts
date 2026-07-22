import { Column, type ColumnOptions } from 'typeorm';

export function NameColumn(options: ColumnOptions = {}) {
  return Column({
    ...options,
    type: 'varchar',
    length: options.length || 100,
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
