import { CoordinateType, PointType } from '@/shared/types';

export function isGeoPointObject(value: unknown): value is PointType {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  if (!('type' in value) || !('coordinates' in value)) {
    return false;
  }

  return (
    value.type === 'Point' &&
    Array.isArray(value.coordinates) &&
    value.coordinates.length === 2
  );
}

export function isValidLongitude(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= -180 &&
    value <= 180
  );
}

export function isValidLatitude(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= -90 &&
    value <= 90
  );
}

export function isValidCoordinates(coordinates: unknown): boolean {
  if (!Array.isArray(coordinates) || coordinates.length !== 2) {
    return false;
  }

  const [longitude, latitude] = coordinates as CoordinateType;

  return isValidLongitude(longitude) && isValidLatitude(latitude);
}

export function isValidGeoPoint(value: unknown): boolean {
  if (!isGeoPointObject(value)) {
    return false;
  }

  return isValidCoordinates(value.coordinates);
}
