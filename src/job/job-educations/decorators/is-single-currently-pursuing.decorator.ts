import { registerDecorator, ValidationOptions } from 'class-validator';

// At most one education in the list may be marked as currently pursuing,
// the same rule the contact profile enforces.
export function IsSingleCurrentlyPursuing(
  validationOptions?: ValidationOptions,
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isSingleCurrentlyPursuing',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          if (!Array.isArray(value)) {
            // Let @IsArray() handle this error.
            return true;
          }

          const items = value as ({ isCurrentlyPersuing?: unknown } | null)[];
          const pursuingCount = items.filter(
            (item) => item?.isCurrentlyPersuing === true,
          ).length;

          return pursuingCount <= 1;
        },

        defaultMessage(): string {
          return 'Only one education can be marked as currently pursuing';
        },
      },
    });
  };
}
