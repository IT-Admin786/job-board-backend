import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

import { EmailEntity } from '@/auth/emails/entity';

export function IsUniqueEmails(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isUniqueEmails',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          if (!Array.isArray(value)) {
            // Let @IsArray() handle this error.
            return true;
          }

          const items = value as EmailEntity[];

          const emails = new Set<string>();
          const emailIds = new Set<string>();

          for (const item of items) {
            if (item?.email) {
              const normalizedEmail = item.email.trim().toLowerCase();
              if (emails.has(normalizedEmail)) {
                return false;
              }

              emails.add(normalizedEmail);
            }

            if (item?.emailId) {
              if (emailIds.has(item.emailId)) {
                return false;
              }

              emailIds.add(item.emailId);
            }
          }

          return true;
        },

        defaultMessage(_args: ValidationArguments): string {
          return (
            'Emails must not contain duplicate email ' +
            'addresses or email IDs.'
          );
        },
      },
    });
  };
}
