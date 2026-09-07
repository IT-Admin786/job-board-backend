import { applyDecorators, HttpCode, Type } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiExtraModels,
  ApiOkResponse,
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

export function ApiPaginationResponse<TModel extends Type<object>>(
  model: TModel,
  description: string,
) {
  return applyDecorators(
    ApiExtraModels(ApiPaginationResponseDto, model),

    ApiOkResponse({
      description,
      schema: {
        allOf: [
          {
            $ref: getSchemaPath(ApiPaginationResponseDto),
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
