import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { BaseCertificationEntity } from '@/shared/entity';

@Entity({ schema: 'auth', name: 'contact_certifications' })
@Index('IDX_CONTACT_CERTIFICATIONS_DELETED_AT', ['deletedAt'])
// One active row per certificate of a contact: two certificates in the same
// area (e.g. a state licence and a national one) differ by certificate id.
@Index(
  'UQ_ACTIVE_CONTACT_CERTIFICATIONS_CONTACT_AREA_CERTIFICATE',
  ['contactId', 'certificationArea', 'certificateId'],
  { unique: true, where: `"deleted_at" IS NULL` },
)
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
