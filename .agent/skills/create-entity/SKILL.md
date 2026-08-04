---
name: create-entity
description: Create a new common or schema entity, use this skill when user asks to create any new entity.
---

# Overview
This skill is used to create a **new entity**. The entity can be a **common** entity or a **schema** entity.


## Terminologies
1. Schema/Table Entity: Entity that are created to represent actual table inside a schema in postgresql.
2. Common Entity: A class that is created to share code for common columns so schema entities extend them.

## Naming Conventions
1. Common Entities: `base-{entity-name}.entity.ts`
2. Schema/Table Entity: `{entity-name}.entity.ts`
3. Both the entities's class name should be singular and table names should be plural.

## Common Guidelines
1. Make sure you extend at least one base entity from shared entities class.
2. Use Common Decorators strictly for matching column names e.g. `@NameColumn` for a name column, `@EmailColumn` for an email column, `@MobileColumn` for a mobile column, etc.
3. If the entity has a complete address including fields similar to line 1, line 2, city, state, zip, country make sure to use `@BaseAddressEntity` inside of `@/shared/entity/base-address.entity.ts`.
4. If `BaseAddressEntity` is being extended make sure to add the country, state and city relationships in the child entity as well as in the `CountryEntity`, `StateEntity`, `CityEntity`.

## Creating a new entity
1. Create an index for the deletedAt column with this naming format: `IDX_{schema-entity_name}_DELETED_AT`.
2. Do not add any indexes, or constriants other than deleted_at index to the entity let the developer handle that unless specified.
3. Use uuid fo primary key.
4. If you are adding a relation with a foreign key, make sure you defined the `@JoinColumn` for the relationship.
5. Keep the relations at the bottom of the entity class.
6. Import the entity into the `{table-name}.module.ts`.
7. Export entities out of the `index.ts` file placed inside the entity directory.

## Creating a Common Entity
1. For this **project** shared entities do not have any schema or table just a normal class with `@Columns` or custom decorator columns that can be then extended to create actual entities.
2. Make sure to extend the `BaseEntity` or any other relevant base class for e.g. lets say a common entity has address so extend `BaseAddressEntity` instead of `BaseEntity`.
3. Do not add `@Index`, `@JoinColumn`, `@Entity` to common entity.
4. Do not add primary key column to common entities nor any relations those will be defined inside the actual schema entities.
5. Do not add any **foreign key id** columns to common entities.
