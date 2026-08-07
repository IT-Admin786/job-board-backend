---
name: implement-crud
description: Implement CRUD api endpoints. Use this skill whenever user asks to implement/create/add crud api endpoints to table modules.
---

# Overview

A skill to implement CRUD api endpoints for any `table module`.

## Terminologies

1. create: Create a new record with controller method `create`.
2. findAll: Find all records with controller method `findAll`.
3. findOneById: Find one record with controller method `findOneById`.
4. update: Update a record with controller method `update`.
5. remove: Soft delete a record with controller method `remove` using deletedAt property.
6. restore: Restore a record with controller method `restore` using deletedAt property.
7. deactivate: Deactivate a record with controller method `deactivate` using deactivatedAt property.
8. activate: Activate a record with controller method `activate` using deactivatedAt property.

## Common Guidelines

1. Following endpoints must be implemented for every table module:
    1. `POST /{table-name-in-plural}` Create a new record with controller method create.
    2. `GET /{table-name-in-plural}` Find all records with controller method findAll.
    3. `GET /{table-name-in-plural}/{id}` Find one record with controller method findOneById.
    4. `PUT /{table-name-in-plural}/{id}` Update a record with controller method update.
    5. `DELETE /{table-name-in-plural}/{id}` Delete a record with controller method remove.
    6. `PATCH /{table-name-in-plural}/{id}/restore` Restore a record with controller method restore.
    7. `PATCH /{table-name-in-plural}/{id}/deactivate` Deactivate a record with controller method deactivate.
    8. `PATCH /{table-name-in-plural}/{id}/activate` Activate a record with controller method activate.
2. Max SQL query limit is 100 for every request.
3. Make sure to check if the object already exists before creating a new one by getting the object using findOneById method in create, update, remove, activate, deactivate, and restore endpoints.
4. When updating ignore the current object id when checking for existence.
5. Always keep response logic in controller, business logic in service, and data access layer in repository.
6. Use `UuidParam` and `IntParam` common decorators from `@/shared/decorators` to validate and document id parameters inside controllers.
7. Create a method inside controller, service and repository for an endpoint for example for findAll endpoint create a findAll method in controller, service, and repository.

## Creating request and response DTOs

1. When creating the create dto, try to use as many matching shared decorators as possible from `@/shared/decorators` to document the request body.
2. Always update the create dtos for every api endpoint to validate request body and document it in swagger.
3. Always create a find dto to validate request query params and document it in swagger.
4. Use `ApiPaginationResponseDto`, `ApiResponseDto`, and `BaseResponseDto` from `@/shared/dto` to create response DTOs.
5. Use shared decorators from `@/shared/decorators/swagger` to document api endpoints.
6. Use `ApiCreatedSuccessResponse` for create and `ApiSuccessResponse` for update, and findOneById  controller methods.
7. Use `ApiSuccessResponseNoData` for remove, restore, deactivate, and activate controller method.

## findAll endpoint

1. Use `ApiSuccessResponse` from `@/shared/decorators` to return a response.
2. Conditionally add filters to query builder inside repository method.

## update endpoint

1. Use this.repository.merge inside repository method to update.

## remove endpoint

1. Always soft delete in this method.

## deactivate endpoint

1. Use `ActiveStatusEnum` from `@/shared/types` to deactivate or activate.
