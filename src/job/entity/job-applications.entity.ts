import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import { ApplicationLanguageEntity } from '@/job/entity/application-languages.entity';
import { JobApplicationAddressEntity } from '@/job/entity/job-application-addresses.entity';
import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { JobEducationEntity } from '@/job/entity/job-educations.entity';
import { JobReferenceEntity } from '@/job/entity/job-references.entity';
import { JobApplicationStatusEnum } from '@/job/types';
import {
  EmailColumn,
  GenderColumn,
  MobileColumn,
  NameColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { GenderEnum } from '@/shared/types';

@Entity({ schema: 'job', name: 'job_applications' })
export class JobApplicationEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_application_id' })
  jobApplicationId: string;

  @Column({ name: 'contact_id', type: 'uuid' })
  contactId: string;

  @Column({ name: 'job_id', type: 'uuid' })
  jobId: string;

  @NameColumn({ name: 'firstname' })
  firstName: string;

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

  @Column({ name: 'social_security_number', type: 'varchar', length: 255 })
  socialSecurityNumber: string; // It is like PAN card number in USA

  @MobileColumn({ name: 'primary_mobile' })
  primaryMobile: string;

  @MobileColumn({ name: 'alternate_mobile', nullable: true })
  alternateMobile: string | null;

  @Column({ name: 'is_authorized_to_work', type: 'bool' })
  isAuthorizedToWork: boolean;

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

  @Column({ name: 'years_of_experience', type: 'decimal' })
  yearsOfExperience: number;

  @Column({ name: 'cover_letter', type: 'text', nullable: true })
  coverLetter: string | null;

  @Column({ name: 'linkedin_url', type: 'text', nullable: true })
  linkedinUrl: string | null;

  @Column({ name: 'agree_to_terms', type: 'bool' })
  agreeToTerms: boolean;

  @Column({ name: 'e_signature', type: 'text' })
  eSignature: string;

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

  @OneToMany(
    () => JobApplicationAddressEntity,
    (address) => address.jobApplication,
    {
      nullable: true,
    },
  )
  addresses: JobApplicationAddressEntity[] | null;

  @OneToMany(
    () => JobEducationEntity,
    (education) => education.jobApplication,
    {
      nullable: true,
    },
  )
  educations: JobEducationEntity[] | null;

  @OneToMany(
    () => JobReferenceEntity,
    (reference) => reference.jobApplication,
    {
      nullable: true,
    },
  )
  references: JobReferenceEntity[] | null;
}
