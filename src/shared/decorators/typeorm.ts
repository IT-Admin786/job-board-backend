import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraintInterface,
} from 'class-validator';

import { isValidCoordinates, isValidGeoPoint } from '@/shared/utils';

export class GeoPointValidator implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return isValidGeoPoint(value);
  }

  defaultMessage(args: ValidationArguments) {
    return `${args.property} must be a valid GeoJSON object with coordinates [longitude, latitude].`;
  }
}

export function IsGeoPoint(validationOptions?: ValidationOptions) {
  return function (target: object, propertyName: string) {
    registerDecorator({
      name: 'IsGeoPoint',
      target: target.constructor,
      propertyName,
      options: validationOptions,
      validator: GeoPointValidator,
    });
  };
}

export class CoordinatesValidator implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return isValidCoordinates(value);
  }

  defaultMessage(args: ValidationArguments) {
    return `${args.property} must be a valid coordinates [longitude, latitude].`;
  }
}

export function IsGeoCoordinates(validationOptions?: ValidationOptions) {
  return function (target: object, propertyName: string) {
    registerDecorator({
      name: 'IsGeoCoordinates',
      target: target.constructor,
      propertyName,
      options: validationOptions,
      validator: CoordinatesValidator,
    });
  };
}
