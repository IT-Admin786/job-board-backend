import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';

export function IsUniqueMobiles(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isUniqueMobiles',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          if (!Array.isArray(value)) {
            // Let @IsArray() handle this error.
            return true;
          }

          const items = value as MobileNumberEntity[];

          const mobiles = new Set<string>();
          const mobileIds = new Set<string>();

          for (const item of items) {
            if (item?.mobile) {
              const normalizedMobile = item.mobile.trim().toLowerCase();
              if (mobiles.has(normalizedMobile)) {
                return false;
              }

              mobiles.add(normalizedMobile);
            }

            if (item?.mobileId) {
              if (mobileIds.has(item.mobileId)) {
                return false;
              }

              mobileIds.add(item.mobileId);
            }
          }

          return true;
        },

        defaultMessage(_args: ValidationArguments): string {
          return 'Mobiles must not contain duplicate mobile or mobile IDs.';
        },
      },
    });
  };
}
