import { Column } from 'typeorm';

import { EmailColumn, MobileColumn, NameColumn } from '@/shared/decorators';
import { BaseEntity } from './base.entity';

export class BaseEmploymentHistoryEntity extends BaseEntity {
  @Column({ name: 'school_id', type: 'varchar', nullable: true })
  schoolId: string | null;

  @NameColumn({ name: 'school_name' })
  schoolName: string;

  @NameColumn({ name: 'title' })
  title: string;

  @Column({ name: 'employer_address_line_1', type: 'varchar', nullable: true })
  employerAddressLine1: string | null;

  @Column({ name: 'employer_address_line_2', type: 'varchar', nullable: true })
  employerAddressLine2: string | null;

  @NameColumn({ name: 'employer_name', nullable: true })
  employerName: string | null;

  @Column({ name: 'employer_state', type: 'varchar', nullable: true })
  employerState: string | null;

  @Column({ name: 'employer_city', type: 'varchar', nullable: true })
  employerCity: string | null;

  @Column({ name: 'employer_zipcode', type: 'varchar', nullable: true })
  employerZipcode: string | null;

  @MobileColumn({ name: 'employer_mobile', nullable: true })
  employerMobile: string | null;

  @EmailColumn({ name: 'employer_email', nullable: true })
  employerEmail: string | null;

  @NameColumn({ name: 'supervisor_name', nullable: true })
  supervisorName: string | null;

  @MobileColumn({ name: 'supervisor_mobile', nullable: true })
  supervisorMobile: string | null;

  @EmailColumn({ name: 'supervisor_email', nullable: true })
  supervisorEmail: string | null;

  @Column({ name: 'from_date', type: 'date' })
  fromDate: Date;

  @Column({ name: 'to_date', type: 'date', nullable: true })
  toDate: Date | null;

  @Column({ name: 'can_contact_employer', type: 'boolean', default: true })
  canContactEmployer: boolean;

  @Column({ name: 'reason_for_leaving', type: 'text', nullable: true })
  reasonForLeaving: string | null;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'currently_working', type: 'boolean', nullable: true })
  currentlyWorking: boolean | null;
}
