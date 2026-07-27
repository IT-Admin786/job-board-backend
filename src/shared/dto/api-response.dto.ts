export type ApiResponseDto<T> = {
  success: boolean;
  message: string;
  data: T;
  total?: number;
};
