import {
  Column,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseEntity } from '@/shared/entity';
import {
  EmailColumn,
  MobileColumn,
  MobileCountryCodeColumn,
  NameColumn,
} from '@/shared/decorators';
import { GenderEnum } from '@/shared/types';
import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { ContactAddressEntity } from '@/auth/contact-addresses/entity/contact-addresses.entity';
import { ContactCertificationEntity } from '@/auth/entity/contact-certifications.entity';
import { ContactEducationEntity } from '@/auth/entity/contact-educations.entity';
import { ContactEmploymentHistoryEntity } from '@/auth/entity/contact-employment-histories.entity';
import { ContactLanguageEntity } from '@/auth/entity/contact-languages.entity';
import { ContactPermissionEntity } from '@/auth/entity/contact-permissions.entity';
import { ContactReferenceEntity } from '@/auth/entity/contact-references.entity';
import { RoleEntity } from '@/auth/entity/roles.entity';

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

  @MobileCountryCodeColumn({ name: 'mobile_country_code' })
  mobileCountryCode: number;

  @MobileColumn({ name: 'mobile' })
  mobile: number;

  @Column({ name: 'mobile_verified_at', type: 'timestamp', nullable: true })
  mobileVerifiedAt: Date | null;

  @MobileCountryCodeColumn({
    name: 'alternate_mobile_country_code',
    nullable: true,
  })
  alternateMobileCountryCode: number | null;

  @MobileColumn({ name: 'alternate_mobile', nullable: true })
  alternateMobile: number | null;

  @Column({
    name: 'alternate_mobile_verified_at',
    type: 'timestamp',
    nullable: true,
  })
  alternateMobileVerifiedAt: Date | null;

  @MobileCountryCodeColumn({ name: 'work_mobile_country_code', nullable: true })
  workMobileCountryCode: number | null;

  @MobileColumn({ name: 'work_mobile', type: 'varchar', nullable: true })
  workMobile: number | null;

  @Column({
    name: 'work_mobile_verified_at',
    type: 'timestamp',
    nullable: true,
  })
  workMobileVerifiedAt: Date | null;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash: string;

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

  @Column({ name: 'last_logged_at', type: 'timestamp' })
  lastLoggedAt: Date | null;

  @Column('uuid', { name: 'role_id' })
  roleId: string;

  @ManyToOne(() => RoleEntity, (role) => role.contacts)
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
}
