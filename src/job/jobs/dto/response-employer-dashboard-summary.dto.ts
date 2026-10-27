import { NumberField } from '@/shared/decorators';

export class EmployerDashboardSummaryResponseDto {
  @NumberField({ example: 12 })
  activeJobs: number;

  @NumberField({ example: 340 })
  totalApplicants: number;

  @NumberField({ example: 3 })
  expiringSoon: number;
}
