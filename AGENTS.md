# Overview
Guidelines for working in this project for agents. Please follow it when generating code for this project.

## Directory Structure
1. Entities are stored in `src/{schema-name}/entity` directory.
2. Shared files are stored in `src/shared` directory.
3. Shared decorators are stored in `src/shared/decorators` directory.
4. Shared types, enums are stored in `src/shared/types` directory.
5. Shared utils are stored in `src/shared/utils` directory.
6. Shared constants are stored in `src/shared/constants` directory.
7. Migrations are stored in `src/{schema-name}/migrations` directory.
8. Tests are stored in `src/{schema-name}/tests` directory.
9. Shared entities are stored in `src/shared/entity` directory.

## Naming Conventions
1. Use `PascalCase` for class names.
2. Use `camelCase` for variable, functions names.
3. Use `kebab-case` for file names.
4. Use `CONSTANT_CASE` for constants.
5. Use `snake_case` for database column names, relation names.

## Import patterns
1. Use alias (@/*) for imports instead of relative paths if the file is not in the same directory.
2. Import sequence should be 
   1. Installed/built-in packages.
   2. Local imports.

## Creating a new entity
1. Make sure you extend at least one base entity from shared entities class and use Common Decorators for matching column names e.g. `@NameColumn`, `@EmailColumn`, `@MobileColumn` etc.
3. Create an index for the deletedAt column with this naming format: `IDX_{schema-entity_name}_DELETED_AT`.
4. Do not add any indexes, or constriants other than deleted_at index to the entity let the developer handle that unless specified.
5. Use uuid fo primary key.
6. If you are adding a relation with a foreign key, make sure you defined the `@JoinColumn` for the relationship.
7. Keep the relations at the bottom of the entity class.
8. If the entity has a complete address including line 1, line 2, city, state, zip, country make sure to use `@BaseAddressEntity` inside of `src/shared/entity/base-address.entity.ts`.
9. Shared entities do not have any common schema or table.
