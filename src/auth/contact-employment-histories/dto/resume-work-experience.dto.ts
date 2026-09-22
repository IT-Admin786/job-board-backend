import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// A single work-experience entry as extracted from a resume — owned by the
// contact-employment-histories module since ResumeService persists matching
// entries onto ContactEmploymentHistoryEntity (see
// ResumeService.syncEmploymentHistories). Deliberately a distinct shape from
// that entity: every field here may be null (unconfirmed by the parser),
// there's no persisted id, and fields like employer address/supervisor
// details that the entity has are never extracted from a resume.
export class ResumeWorkExperienceDto {
  @ApiPropertyOptional({ example: 'Acme Technologies', nullable: true })
  organization: string | null;

  @ApiPropertyOptional({ example: 'Senior Software Engineer', nullable: true })
  jobTitle: string | null;

  @ApiPropertyOptional({ example: '2021-01-01', nullable: true })
  startDate: string | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  endDate: string | null;

  @ApiProperty({ example: true })
  isCurrent: boolean;
}
