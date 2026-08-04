# Overview
Guidelines for working in this project for agents. Please follow it when generating code for this project.

## Directory Structure
1. Entities are stored in `src/{schema-name}/{table-name}/entity` directory.
2. Table module files are stored in `src/{schema-name}/{table-name}/`.
3. Schema module files are stored in `src/{schema-name}/`.
2. Shared files are stored in `src/shared` directory.
3. Shared decorators are stored in `src/shared/decorators` directory.
4. Shared types, enums are stored in `src/shared/types` directory.
5. Shared utils are stored in `src/shared/utils` directory.
6. Shared constants are stored in `src/shared/constants` directory.
7. Migrations are stored in `src/migrations` directory.
8. Tests are stored in `src/{schema-name}/tests` directory.
9. Shared entities are stored in `src/shared/entity` directory.

## Naming Conventions
1. Use `PascalCase` for class names.
2. Use `camelCase` for variable, functions names.
3. Use `kebab-case` for file names.
4. Use `CONSTANT_CASE` for constants and enum keys.
5. Use `snake_case` for database column names, relation names.

## Import patterns
1. Always use alias (@/*) for imports instead of relative paths only expception is if the file is in the same directory or sub directory.
2. Import sequence should be 
   1. Installed/built-in packages.
   2. Local imports.
