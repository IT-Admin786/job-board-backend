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
import { ContactDocumentEntity } from '@/auth/contact-documents/entity';
import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactMembershipHistoryEntity } from '@/auth/contact-membership-history/entity';
import { ContactPermissionEntity } from '@/auth/contact-permissions/entity';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { EmailEntity } from '@/auth/emails/entity';
import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { OauthAccountEntity } from '@/auth/oauth-accounts/entity';
import { RoleEntity } from '@/auth/roles/entity';
import { SessionEntity } from '@/auth/sessions/entity';
import { VerificationTokenEntity } from '@/auth/verification-tokens/entity';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { SchoolEntity } from '@/school/schools/entity';
import {
  DateColumn,
  EnumColumn,
  GenderColumn,
  NameColumn,
  StringColumn,
  TextColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { GenderEnum, PreferredContactMethod } from '@/shared/types';
import { ContactTokenHistoryEntity } from '@/subscription/contact-token-history/entity';
import { ContactTokenEntity } from '@/subscription/contact-tokens/entity';

@Entity({ schema: 'auth', name: 'contacts' })
@Index('UQ_ACTIVE_USER_LINKEDIN_URL', ['linkedinUrl'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Index('IDX_CONTACT_DELETED_AT', ['deletedAt'])
export class ContactEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_id' })
  contactId: string;

  @NameColumn({ name: 'firstname' })
  firstName: string;

  @NameColumn({ name: 'lastname', nullable: true })
  lastName: string | null;

  @TextColumn({ name: 'bio', nullable: true })
  bio: string | null;

  @TextColumn({ name: 'website_url', nullable: true })
  websiteUrl: string | null;

  @TextColumn({ name: 'profile_url', nullable: true })
  profileUrl: string | null;

  @UuidColumn({ name: 'school_id', nullable: true })
  schoolId: string | null;

  @StringColumn({ name: 'unverified_school_name', nullable: true })
  unverifiedSchoolName: string | null;

  @TextColumn({ name: 'linkedin_url', nullable: true })
  linkedinUrl: string | null;

  @StringColumn({ name: 'password_hash', select: false, nullable: true })
  passwordHash: string | null;

  @GenderColumn({ name: 'gender', nullable: true })
  gender: GenderEnum | null;

  @Column({ name: 'dob', type: 'date', nullable: true })
  dob: Date | null;

  @Column({ name: 'credits_beyond_degree', type: 'integer', nullable: true })
  creditsBeyondDegree: number | null;

  @Column({ name: 'failed_login_attempts', type: 'int4', nullable: true })
  failedLoginAttempts: number | null;

  @DateColumn({ name: 'registered_at', nullable: true })
  registeredAt: Date | null;

  @DateColumn({ name: 'last_logged_at', nullable: true })
  lastLoggedAt: Date | null;

  @UuidColumn({ name: 'role_id' })
  roleId: string;

  @DateColumn({ name: 'deactivated_at', nullable: true })
  deactivatedAt: Date | null;

  // Do Not Disturb: when set, staff and employers can't mail or call the
  // contact. Only transactional mail (e.g. login OTPs) still goes out - see
  // EmailService.send().
  @DateColumn({ name: 'dnd_at', nullable: true })
  dndAt: Date | null;

  // How the candidate prefers to be contacted; set from their profile.
  @EnumColumn({
    name: 'preferred_contact_method',
    enum: PreferredContactMethod,
    nullable: true,
  })
  preferredContactMethod: PreferredContactMethod | null;

  // Relations

  @ManyToOne(() => RoleEntity, (role) => role.contacts)
  @JoinColumn({ name: 'role_id' })
  role: RoleEntity;

  @ManyToOne(() => SchoolEntity, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'school_id' })
  school: SchoolEntity | null;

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

  @OneToMany(
    () => ContactDocumentEntity,
    (contactDocument) => contactDocument.contact,
    { nullable: true },
  )
  documents: ContactDocumentEntity[] | null;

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

  @OneToMany(
    () => ContactMembershipHistoryEntity,
    (membershipHistory) => membershipHistory.contact,
  )
  membershipHistory: ContactMembershipHistoryEntity[];

  @OneToMany(() => ContactTokenEntity, (contactToken) => contactToken.contact)
  contactTokens: ContactTokenEntity[];

  @OneToMany(
    () => ContactTokenHistoryEntity,
    (contactTokenHistory) => contactTokenHistory.contact,
  )
  contactTokenHistory: ContactTokenHistoryEntity[];
}
