import { NumberField } from '@/shared/decorators';

export class MetricsResponseDto {
  @NumberField({})
  openRoles: number;

  @NumberField({})
  localEmployers: number;

  @NumberField({})
  candidatesHired: number;
}
