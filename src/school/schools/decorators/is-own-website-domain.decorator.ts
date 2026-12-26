import { registerDecorator, ValidationOptions } from 'class-validator';

import { websiteDomain } from '@/shared/utils';

// The website must be on a domain someone can own, not a bare public suffix
// such as https://www.co.uk: employers are linked to a school by its domain
// (see ContactsService.changeEmployerSchool()).
export function IsOwnWebsiteDomain(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isOwnWebsiteDomain',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          // Let @IsUrl() handle this error.
          return typeof value !== 'string' || websiteDomain(value) !== null;
        },

        defaultMessage(): string {
          return "Enter the school's own website address";
        },
      },
    });
  };
}
