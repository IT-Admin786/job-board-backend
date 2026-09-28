import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactPermissionEntity } from '@/auth/contact-permissions/entity';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { EmailEntity } from '@/auth/emails/entity';
import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { OauthAccountEntity } from '@/auth/oauth-accounts/entity';
import { RoleEntity } from '@/auth/roles/entity';
import { SessionEntity } from '@/auth/sessions/entity';
import { VerificationTokenEntity } from '@/auth/verification-tokens/entity';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { EmailColumn, MobileColumn, NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { GenderEnum } from '@/shared/types';

@Entity({ schema: 'auth', name: 'contacts' })
@Index('UQ_ACTIVE_USER_EMAIL', ['email'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Index('UQ_ACTIVE_USER_ALTERNATE_EMAIL', ['alternateEmail'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Index('UQ_ACTIVE_USER_WORK_EMAIL', ['workEmail'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Index('UQ_ACTIVE_USER_ALTERNATE_WORK_EMAIL', ['alternateWorkEmail'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Index('UQ_ACTIVE_USER_MOBILE', ['mobile'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Index('UQ_ACTIVE_USER_ALTERNATE_MOBILE', ['alternateMobile'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Index('UQ_ACTIVE_USER_WORK_MOBILE', ['workMobile'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Index('IDX_CONTACT_DELETED_AT', ['deletedAt'])
export class ContactEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_id' })
  contactId: string;

  @NameColumn({ name: 'firstname' })
  firstName: string;

  @NameColumn({ name: 'lastname' })
  lastName: string;

  @Column({ name: 'bio', type: 'text', nullable: true })
  bio: string | null;

  @Column({ name: 'website_url', type: 'text', nullable: true })
  websiteUrl: string | null;

  @Column({ name: 'profile_url', type: 'text', nullable: true })
  profileUrl: string | null;

  // Resume-parsed candidate field (see ResumeService/ContactsService). Flat
  // rather than via ContactAddressEntity, unlike city/state/country/
  // postalCode below — those live on ContactAddressEntity (see
  // ContactAddressesService.syncResumeAddress) since that data belongs on
  // an address record, never duplicated back onto Contact.
  @Column({ name: 'linkedin_url', type: 'text', nullable: true })
  linkedinUrl: string | null;

  @EmailColumn({ name: 'email' })
  email: string;

  @Column({ name: 'email_verified_at', type: 'timestamp', nullable: true })
  emailVerifiedAt: Date | null;

  @EmailColumn({ name: 'alternate_email', nullable: true })
  alternateEmail: string | null;

  @Column({
    name: 'alternate_email_verified_at',
    type: 'timestamp',
    nullable: true,
  })
  alternateEmailVerifiedAt: Date | null;

  @EmailColumn({ name: 'work_email', nullable: true })
  workEmail: string | null;

  @Column({ name: 'work_email_verified_at', type: 'timestamp', nullable: true })
  workEmailVerifiedAt: Date | null;

  @EmailColumn({ name: 'alternate_work_email', nullable: true })
  alternateWorkEmail: string | null;

  @Column({
    name: 'alternate_work_email_verified_at',
    type: 'timestamp',
    nullable: true,
  })
  alternateWorkEmailVerifiedAt: Date | null;

  // Nullable: a resume-applicant Contact (see ContactsService.
  // createApplicantContact) may have no phone number — never fabricated.
  @MobileColumn({ name: 'mobile', nullable: true })
  mobile: string | null;

  @Column({ name: 'mobile_verified_at', type: 'timestamp', nullable: true })
  mobileVerifiedAt: Date | null;

  @MobileColumn({ name: 'alternate_mobile', nullable: true })
  alternateMobile: string | null;

  @Column({
    name: 'alternate_mobile_verified_at',
    type: 'timestamp',
    nullable: true,
  })
  alternateMobileVerifiedAt: Date | null;

  @MobileColumn({ name: 'work_mobile', type: 'varchar', nullable: true })
  workMobile: string | null;

  @Column({
    name: 'work_mobile_verified_at',
    type: 'timestamp',
    nullable: true,
  })
  workMobileVerifiedAt: Date | null;

  // Nullable: a resume-applicant Contact (see ContactsService.
  // createApplicantContact) has no login credentials to supply. There is
  // no login flow anywhere in this codebase today (verified) — any future
  // authentication implementation MUST treat password_hash IS NULL as
  // "cannot authenticate" and reject it before attempting a password
  // comparison. Never treat null as "no password required".
  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    select: false,
    nullable: true,
  })
  passwordHash: string | null;

  @Column({ name: 'gender', type: 'enum', enum: GenderEnum, nullable: true })
  gender: GenderEnum | null;

  @Column({ name: 'dob', type: 'date', nullable: true })
  dob: Date | null;

  @Column({ name: 'credits_beyond_degree', type: 'integer', nullable: true })
  creditsBeyondDegree: number | null;

  @Column({ name: 'failed_login_attempts', type: 'int4', nullable: true })
  failedLoginAttempts: number | null;

  @Column({ name: 'registered_at', type: 'timestamp', nullable: true })
  registeredAt: Date | null;

  @Column({ name: 'last_logged_at', type: 'timestamp', nullable: true })
  lastLoggedAt: Date | null;

  @Column('uuid', { name: 'role_id' })
  roleId: string;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  @ManyToOne(() => RoleEntity, (role) => role.contacts)
  @JoinColumn({ name: 'role_id' })
  role: RoleEntity;

  // Relations

  @OneToMany(
    () => ContactPermissionEntity,
    (contactPermission) => contactPermission.contact,
    { nullable: true },
  )
  contactPermissions: ContactPermissionEntity[] | null;

  @OneToMany(() => JobApplicationEntity, (application) => application.contact, {
    nullable: true,
  })
  jobApplications: JobApplicationEntity[] | null;

  @OneToMany(
    () => JobApplicationEntity,
    (application) => application.reviewer,
    {
      nullable: true,
    },
  )
  reviewedApplications: JobApplicationEntity[] | null;

  @OneToMany(
    () => ContactLanguageEntity,
    (contactLanguage) => contactLanguage.contact,
    { nullable: true },
  )
  languages: ContactLanguageEntity[] | null;

  @OneToMany(
    () => ContactEducationEntity,
    (contactEducation) => contactEducation.contact,
    { nullable: true },
  )
  educations: ContactEducationEntity[] | null;

  @OneToMany(
    () => ContactReferenceEntity,
    (contactReference) => contactReference.contact,
    { nullable: true },
  )
  references: ContactReferenceEntity[] | null;

  @OneToMany(
    () => ContactAddressEntity,
    (contactAddress) => contactAddress.contact,
    { nullable: true },
  )
  addresses: ContactAddressEntity[] | null;

  @OneToMany(
    () => ContactEmploymentHistoryEntity,
    (contactEmploymentHistory) => contactEmploymentHistory.contact,
    { nullable: true },
  )
  employmentHistories: ContactEmploymentHistoryEntity[] | null;

  @OneToMany(
    () => ContactCertificationEntity,
    (contactCertification) => contactCertification.contact,
    { nullable: true },
  )
  certifications: ContactCertificationEntity[] | null;

  @OneToMany(() => EmailEntity, (email) => email.contact, {
    nullable: true,
  })
  emails: EmailEntity[] | null;

  @OneToMany(() => MobileNumberEntity, (mobile) => mobile.contact, {
    nullable: true,
  })
  mobiles: MobileNumberEntity[] | null;

  @OneToMany(() => OauthAccountEntity, (oauth) => oauth.contact, {
    nullable: true,
  })
  oauthAccounts: OauthAccountEntity[] | null;

  @OneToMany(() => SessionEntity, (session) => session.contact, {
    nullable: true,
  })
  sessions: SessionEntity[] | null;

  @OneToMany(
    () => VerificationTokenEntity,
    (verificationToken) => verificationToken.contact,
    {
      nullable: true,
    },
  )
  verificationTokens: VerificationTokenEntity[] | null;
}
