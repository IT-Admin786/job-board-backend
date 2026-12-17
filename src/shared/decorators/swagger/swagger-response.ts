import { applyDecorators, HttpCode, Type } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiExtraModels,
  ApiOkResponse,
  ApiProduces,
  getSchemaPath,
} from '@nestjs/swagger';

// NOTE: Added full path import to prevent the cyclic import error
// Because dtos -> imports decorators
// So to prevent dtos -> imports decorators -> import dtos
// This happens because of index.ts import convention, because it starts to load all the files inside it
import {
  ApiPaginationResponseDto,
  ApiResponseDto,
} from '@/shared/dto/api-response.dto';

export function ApiCreatedSuccessResponse<TModel extends Type<object>>(
  model: TModel,
  description: string,
) {
  return applyDecorators(
    ApiExtraModels(ApiResponseDto, model),
    HttpCode(201),
    ApiCreatedResponse({
      description,
      schema: {
        allOf: [
          {
            $ref: getSchemaPath(ApiResponseDto),
          },
          {
            properties: {
              data: {
                $ref: getSchemaPath(model),
              },
            },
          },
        ],
      },
    }),
  );
}

export function ApiSuccessResponseNoData(description: string) {
  return applyDecorators(
    ApiOkResponse({
      description,
      schema: {
        allOf: [
          {
            $ref: getSchemaPath(ApiResponseDto),
          },
        ],
      },
    }),
  );
}

type ApiJpgResponseType = {
  description?: string;
};
export function ApiJpegResponse({ description }: ApiJpgResponseType) {
  return applyDecorators(
    ApiProduces('image/jpeg'),
    ApiOkResponse({
      description,
      content: {
        'image/jpeg': {
          schema: {
            type: 'string',
            format: 'binary',
          },
        },
      },
    }),
  );
}

export function ApiSuccessResponse<TModel extends Type<object>>(
  model: TModel,
  description: string,
) {
  return applyDecorators(
    ApiExtraModels(ApiResponseDto, model),
    HttpCode(200),
    ApiOkResponse({
      description,
      schema: {
        allOf: [
          {
            $ref: getSchemaPath(ApiResponseDto),
          },
          {
            properties: {
              data: {
                $ref: getSchemaPath(model),
              },
            },
          },
        ],
      },
    }),
  );
}

export function ApiSuccessArrayResponse<TModel extends Type<object>>(
  model: TModel,
) {
  return applyDecorators(
    ApiExtraModels(ApiResponseDto, model),

    ApiOkResponse({
      schema: {
        allOf: [
          {
            $ref: getSchemaPath(ApiResponseDto),
          },
          {
            properties: {
              data: {
                type: 'array',
                items: {
                  $ref: getSchemaPath(model),
                },
              },
            },
          },
        ],
      },
    }),
  );
}

// data is an array of primitive values, e.g. string[].
export function ApiSuccessPrimitiveArrayResponse(
  type: 'string' | 'number' | 'integer' | 'boolean',
  description: string,
  example?: unknown[],
) {
  return applyDecorators(
    ApiExtraModels(ApiResponseDto),
    HttpCode(200),
    ApiOkResponse({
      description,
      schema: {
        allOf: [
          {
            $ref: getSchemaPath(ApiResponseDto),
          },
          {
            properties: {
              data: {
                type: 'array',
                items: { type },
                ...(example !== undefined && { example }),
              },
            },
          },
        ],
      },
    }),
  );
}

export interface ApiPaginationResponseOptions {
  isArray?: boolean;
  // Extra top-level arrays sent next to data and total, keyed by field name.
  extraArrays?: Record<string, Type<object>>;
}

// data is a page of model items by default. With isArray: false, data is a
// single model object that holds the page itself (e.g. alongside extra
// aggregates) and total still counts the paginated items.
export function ApiPaginationResponse<TModel extends Type<object>>(
  model: TModel,
  description: string,
  { isArray = true, extraArrays = {} }: ApiPaginationResponseOptions = {},
) {
  const extraProperties = Object.fromEntries(
    Object.entries(extraArrays).map(([field, extraModel]) => [
      field,
      { type: 'array', items: { $ref: getSchemaPath(extraModel) } },
    ]),
  );

  return applyDecorators(
    ApiExtraModels(
      ApiPaginationResponseDto,
      model,
      ...Object.values(extraArrays),
    ),

    ApiOkResponse({
      description,
      schema: {
        allOf: [
          {
            $ref: getSchemaPath(ApiPaginationResponseDto),
          },
          {
            properties: {
              data: isArray
                ? { type: 'array', items: { $ref: getSchemaPath(model) } }
                : { $ref: getSchemaPath(model) },
              ...extraProperties,
            },
          },
        ],
      },
    }),
  );
}

// A Server-Sent Events endpoint: the body is a text/event-stream, never the
// JSON ApiResponseDto wrapper.
export function ApiSseResponse(description: string) {
  return applyDecorators(
    ApiProduces('text/event-stream'),
    ApiOkResponse({
      description,
      content: { 'text/event-stream': { schema: { type: 'string' } } },
    }),
  );
}
