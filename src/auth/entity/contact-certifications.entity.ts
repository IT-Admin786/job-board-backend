import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseCertificationEntity } from '@/shared/entity';
import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import { CertificationAreaEntity } from '@/common/entity/certification-areas.entity';
import { CertificationAreaTypeEntity } from '@/common/entity/certification-area-types.entity';

@Entity({ schema: 'auth', name: 'contact_certifications' })
@Index('IDX_CONTACT_CERTIFICATIONS_DELETED_AT', ['deletedAt'])
export class ContactCertificationEntity extends BaseCertificationEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_certification_id' })
  contactCertificationId: string;

  @Column('uuid', { name: 'contact_id' })
  contactId: string;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.certifications, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;

  @ManyToOne(
    () => CertificationAreaEntity,
    (certificationArea) => certificationArea.contactCertifications,
    {
      onDelete: 'SET NULL',
    },
  )
  @JoinColumn({ name: 'certification_area_id' })
  area: CertificationAreaEntity;

  @ManyToOne(
    () => CertificationAreaTypeEntity,
    (certificationAreaType) => certificationAreaType.contactCertifications,
    {
      onDelete: 'SET NULL',
    },
  )
  @JoinColumn({ name: 'certification_area_type_id' })
  areaType: CertificationAreaTypeEntity;
}
