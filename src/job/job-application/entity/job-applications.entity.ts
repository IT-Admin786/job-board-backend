import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import { ApplicationLanguageEntity } from '@/job/entity/application-languages.entity';
import { JobCertificationEntity } from '@/job/entity/job-certifications.entity';
import { JobReferenceEntity } from '@/job/entity/job-references.entity';
import { JobApplicationAddressEntity } from '@/job/job-application-addresses/entity';
import { JobApplicationQuestionAnswerEntity } from '@/job/job-application-question-answers/entity';
import { PreferredContactMethod } from '@/job/job-application/types';
import { JobAttachmentEntity } from '@/job/job-attachments/entity';
import { JobEducationEntity } from '@/job/job-educations/entity';
import { JobEmploymentHistoryEntity } from '@/job/job-employment-histories/entity';
import { JobEntity } from '@/job/jobs/entity';
import { JobApplicationStatusEnum } from '@/job/types';
import {
  EmailColumn,
  GenderColumn,
  MobileColumn,
  NameColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { GenderEnum } from '@/shared/types';

@Entity({ schema: 'job', name: 'job_applications' })
@Index('UQ_JOB_APPLICATION_EMAIL_JOB_ID', ['email', 'jobId'], {
  unique: true,
  where: `deleted_at IS NULL`,
})
@Index('UQ_JOB_APPLICATION_PRIMARY_MOBILE_JOB_ID', ['primaryMobile', 'jobId'], {
  unique: true,
  where: `deleted_at IS NULL`,
})
export class JobApplicationEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_application_id' })
  jobApplicationId: string;

  // Nullable: only file and jobId are required to upload a resume — see
  // UploadResumeDto. contactId is filled in only when the caller supplies
  // it (there's no logged-in session in this API yet to derive it from).
  @Column({ name: 'contact_id', type: 'uuid', nullable: true })
  contactId: string | null;

  @Column({ name: 'job_id', type: 'uuid' })
  jobId: string;

  @NameColumn({ name: 'firstname', nullable: true })
  firstName: string | null;

  @NameColumn({ name: 'middlename', nullable: true })
  middleName: string | null;

  @NameColumn({ name: 'lastname', nullable: true })
  lastName: string | null;

  // No column existed for this before JBB-46: email lives on ContactEntity,
  // but a resume-parsed candidate email may differ from the logged-in
  // contact's account email, so it's duplicated here the same way
  // firstName/lastName/primaryMobile already are.
  @EmailColumn({ name: 'email', nullable: true })
  email: string | null;

  @Column({ name: 'has_worked_here_before', type: 'bool', default: false })
  hasWorkedHereBefore: boolean;

  @Column({
    name: 'social_security_number',
    type: 'varchar',
    length: 255,
    nullable: true,
    // Sensitive: never loaded by default, so it can't leak into responses.
    select: false,
  })
  socialSecurityNumber: string | null; // It is like PAN card number in USA

  @MobileColumn({ name: 'primary_mobile', nullable: true })
  primaryMobile: string | null;

  @MobileColumn({ name: 'alternate_mobile', nullable: true })
  alternateMobile: string | null;

  @Column({ name: 'is_authorized_to_work', type: 'bool', nullable: true })
  isAuthorizedToWork: boolean | null;

  @Column({ name: 'willing_to_relocate', type: 'bool', nullable: true })
  willingToRelocate: boolean | null;

  @GenderColumn({ nullable: true })
  gender: GenderEnum | null;

  @Column({ name: 'dob', type: 'date', nullable: true })
  dob: Date | null;

  @Column({ name: 'ethnicity', type: 'varchar', length: 255, nullable: true })
  ethincity: string | null; // black, white, asian

  @Column({
    name: 'referral_source',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  referralSource: string | null;

  // Postgres decimals are returned as strings.
  @Column({ name: 'years_of_experience', type: 'decimal', nullable: true })
  yearsOfExperience: string | null;

  @Column({ name: 'linkedin_url', type: 'text', nullable: true })
  linkedinUrl: string | null;

  // Resume-parsed location (Affinda person.location) — kept flat here the
  // same way email/primaryMobile are, rather than in
  // JobApplicationAddressEntity, which requires a curated stateCode/zipCode/
  // label this free-text parser output can't reliably provide.
  @Column({ name: 'city', type: 'varchar', length: 100, nullable: true })
  city: string | null;

  @Column({ name: 'state', type: 'varchar', length: 100, nullable: true })
  state: string | null;

  @Column({ name: 'country', type: 'varchar', length: 100, nullable: true })
  country: string | null;

  @Column({ name: 'postal_code', type: 'varchar', length: 20, nullable: true })
  postalCode: string | null;

  @Column({ name: 'agree_to_terms', type: 'bool', nullable: true })
  agreeToTerms: boolean | null;

  @Column({ name: 'e_signature', type: 'text', nullable: true })
  eSignature: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: JobApplicationStatusEnum,
    default: JobApplicationStatusEnum.DRAFT,
  })
  status: JobApplicationStatusEnum;

  @Column({ name: 'reviewed_at', type: 'timestamp', nullable: true })
  reviewedAt: Date | null;

  @Column({ name: 'reviewed_by', type: 'uuid', nullable: true })
  reviewedBy: string | null;

  @Column({ name: 'applied_at', type: 'timestamp', nullable: true })
  appliedAt: Date | null;

  @Column({ name: 'remark', type: 'varchar', length: 255, nullable: true })
  remark: string | null;

  @UuidColumn({ name: 'resume_id', nullable: true })
  resumeId: string | null;

  @UuidColumn({ name: 'cover_letter_id', nullable: true })
  coverLetterId: string | null;

  @Column({
    name: 'preferred_contact_method',
    type: 'enum',
    enum: PreferredContactMethod,
    default: PreferredContactMethod.BOTH,
  })
  preferredContactMethod: PreferredContactMethod;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.jobApplications, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity | null;

  @ManyToOne(() => ContactEntity, (contact) => contact.reviewedApplications, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'reviewed_by' })
  reviewer: ContactEntity | null;

  @OneToMany(
    () => ApplicationLanguageEntity,
    (language) => language.jobApplication,
    {
      nullable: true,
    },
  )
  languages: ApplicationLanguageEntity[] | null;

  @OneToMany(
    () => JobAttachmentEntity,
    (attachment) => attachment.jobApplication,
    {
      nullable: true,
    },
  )
  attachments: JobAttachmentEntity[] | null;

  @OneToOne(() => JobAttachmentEntity, (attachment) => attachment.coverLetter, {
    nullable: true,
    cascade: true,
  })
  @JoinColumn({ name: 'cover_letter_id' })
  coverLetter: JobAttachmentEntity | null;

  @OneToOne(() => JobAttachmentEntity, (attachment) => attachment.resume, {
    nullable: true,
    cascade: true,
  })
  @JoinColumn({ name: 'resume_id' })
  resume: JobAttachmentEntity | null;

  @OneToOne(
    () => JobApplicationAddressEntity,
    (address) => address.jobApplication,
    {
      nullable: true,
      cascade: true,
      orphanedRowAction: 'delete',
    },
  )
  address: JobApplicationAddressEntity | null;

  @OneToMany(
    () => JobEducationEntity,
    (education) => education.jobApplication,
    {
      nullable: true,
      cascade: true,
    },
  )
  educations: JobEducationEntity[] | null;

  @OneToMany(
    () => JobEmploymentHistoryEntity,
    (employmentHistory) => employmentHistory.jobApplication,
    {
      nullable: true,
      cascade: true,
    },
  )
  employmentHistories: JobEmploymentHistoryEntity[] | null;

  @OneToMany(
    () => JobCertificationEntity,
    (certification) => certification.jobApplication,
    {
      nullable: true,
      cascade: true,
    },
  )
  certifications: JobCertificationEntity[] | null;

  @OneToMany(
    () => JobReferenceEntity,
    (reference) => reference.jobApplication,
    {
      nullable: true,
    },
  )
  references: JobReferenceEntity[] | null;

  @OneToMany(
    () => JobApplicationQuestionAnswerEntity,
    (questionAnswer) => questionAnswer.jobApplication,
  )
  questionAnswers: JobApplicationQuestionAnswerEntity[];

  @ManyToOne(() => JobEntity, (job) => job.applications, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'job_id' })
  job: JobEntity;
}
