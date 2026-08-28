export interface FieldOptions<T = string> {
  optional?: boolean;
  description?: string;
  example?: T;
  type?: 'string' | 'number' | 'boolean' | 'array';
}
