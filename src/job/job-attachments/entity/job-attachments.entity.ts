import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { NormalizedResumeData } from '@/job/job-application/schemas';
import { ResumeParseStatusEnum } from '@/job/types';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_attachments' })
export class JobAttachmentEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_attachment_id' })
  jobAttachmentId: string;

  @Column({ name: 'job_application_id', type: 'uuid', nullable: false })
  jobApplicationId: string;

  // Original, sanitized filename — display only, never used as a filesystem path.
  @NameColumn({ name: 'name', length: 255 })
  name: string;

  // URL returned by FileUploadService/FileStorageProvider.upload() — never
  // derived from user input, so it cannot be used for path traversal.
  @Column({ name: 'attachment_url', type: 'text' })
  attachmentUrl: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 255, nullable: true })
  mimeType: string | null;

  @Column({ name: 'size', type: 'integer', nullable: true })
  size: number | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: ResumeParseStatusEnum,
    default: ResumeParseStatusEnum.UPLOADED,
  })
  status: ResumeParseStatusEnum;

  @Column({ name: 'parsed_at', type: 'timestamp', nullable: true })
  parsedAt: Date | null;

  // Normalized structured resume data (skills, education, work history,
  // certifications, languages, websites, summary, currentEmployer) that has
  // no clean home in existing normalized tables — see the migration for why.
  // Typed as the exact shape ResumeService ever stores here (rather than
  // Record<string, unknown>) so TypeORM's QueryDeepPartialEntity can accept
  // it directly on update, without an `as unknown as` bridge — see
  // ResumeService.parseAndPersist.
  @Column({ name: 'parsed_data', type: 'jsonb', nullable: true })
  parsedData: NormalizedResumeData | null;

  // Sanitized, user-safe message only — never a raw stack trace or the
  // Affinda API key/response body. See AffindaResumeParserService.
  @Column({ name: 'parse_error', type: 'text', nullable: true })
  parseError: string | null;

  @Column({ name: 'parse_attempts', type: 'integer', default: 0 })
  parseAttempts: number;

  // Relations

  @OneToOne(() => JobApplicationEntity, (application) => application.resume, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  resume: JobApplicationEntity | null;

  @OneToOne(
    () => JobApplicationEntity,
    (application) => application.coverLetter,
    {
      onDelete: 'SET NULL',
      nullable: true,
    },
  )
  coverLetter: JobApplicationEntity | null;

  @ManyToOne(
    () => JobApplicationEntity,
    (application) => application.attachments,
    {
      nullable: false,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity;
}
