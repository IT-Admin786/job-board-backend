import argon2 from 'argon2';
import { ILike, type DataSource, type EntityManager } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { ContactEntity } from '@/auth/contacts/entity';
import { EmailEntity } from '@/auth/emails/entity';
import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { RoleEntity } from '@/auth/roles/entity';
import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { LanguageEntity } from '@/common/languages/entity';
import { SchoolTypeEntity } from '@/common/school-types/entity';
import {
  CANDIDATES,
  CITY_AREA_CODES,
  EMPLOYERS,
  PROFILE_CERTIFICATIONS,
  REFERENCE_PEOPLE,
} from '@/database/data/contacts.data';
import { JOB_PROFILES } from '@/database/data/job-profiles.data';
import { CandidateSeed, ReferencePersonSeed } from '@/database/types/seed-data';
import {
  addDays,
  buildCandidateEmail,
  buildFictionalMobile,
  buildPersonEmail,
  daysFromNow,
  DEMO_CONTACT_PASSWORD,
  toTenDigitMobile,
  yearsAgo,
} from '@/database/utils/seed-helpers';
import {
  findDistrictAnchorSchool,
  findSchoolsInState,
} from '@/database/utils/seed-queries';
import { SchoolEntity } from '@/school/schools/entity';
import { APPLICANT_ROLE_NAME, EMPLOYER_ROLE } from '@/shared/constants/role';
import { EmailTypeEnum, MobileTypeEnum } from '@/shared/types';
import { fullName } from '@/shared/utils';

const REASONS_FOR_LEAVING = [
  'Relocated closer to family',
  'Looking for a larger district with more growth opportunities',
  'Contract ended at the close of the school year',
  'Moved into a role that matched my new credential',
];

type EmploymentStint = {
  school: SchoolEntity;
  supervisor: ReferencePersonSeed;
  fromDate: Date;
  toDate: Date | null;
};

type LookupMaps = {
  languageIdByName: Map<string, string>;
  schoolTypeIdByName: Map<string, string>;
  areaIdByName: Map<string, string>;
  areaTypeIdByName: Map<string, string>;
  schoolsByState: Map<string, SchoolEntity[]>;
};

/**
 * Creates employer contacts (one per showcase district, attached to the
 * district's anchor school) and candidate contacts with a complete profile:
 * emails, mobiles, home address, education, employment history at real
 * schools in their state, languages, references and certifications.
 * Re-runnable: skips contacts whose email already exists.
 */
export class ContactSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const roleRepository = dataSource.getRepository(RoleEntity);
    const employerRole = await roleRepository.findOne({
      where: { name: ILike(EMPLOYER_ROLE) },
    });
    const candidateRole = await roleRepository.findOne({
      where: { name: ILike(APPLICANT_ROLE_NAME) },
    });

    if (!employerRole || !candidateRole) {
      console.log('[WARN] Contact roles missing, skipping contact seeding');
      return;
    }

    const passwordHash = await argon2.hash(DEMO_CONTACT_PASSWORD);

    await this.createEmployers(dataSource, employerRole.roleId, passwordHash);
    await this.createCandidates(
      dataSource,
      candidateRole.roleId,
      passwordHash,
      await this.loadLookups(dataSource),
    );
  }

  private async createEmployers(
    dataSource: DataSource,
    roleId: string,
    passwordHash: string,
  ) {
    for (const [index, seed] of EMPLOYERS.entries()) {
      if (await this.emailExists(dataSource, seed.email)) {
        continue;
      }

      const school = await findDistrictAnchorSchool(dataSource, seed.district);

      if (!school) {
        console.log(`[WARN] No school for district "${seed.district}"`);
        continue;
      }

      await dataSource.transaction(async (manager) => {
        const contact = await manager.save(
          manager.create(ContactEntity, {
            firstName: seed.firstName,
            lastName: seed.lastName,
            gender: seed.gender,
            bio: `${seed.title} at ${school.name}, ${school.district.name}.`,
            profileUrl: seed.photo,
            schoolId: school.schoolId,
            roleId,
            passwordHash,
            registeredAt: daysFromNow(-150 + index * 7),
            lastLoggedAt: daysFromNow(-(index % 3)),
          }),
        );

        await this.createEmailAndMobile(
          manager,
          contact.contactId,
          seed.email,
          seed.mobile,
          EmailTypeEnum.WORK,
          MobileTypeEnum.WORK,
        );
      });
    }
  }

  private async createCandidates(
    dataSource: DataSource,
    roleId: string,
    passwordHash: string,
    lookups: LookupMaps,
  ) {
    for (const [index, seed] of CANDIDATES.entries()) {
      const email = buildCandidateEmail(seed, index);

      if (await this.emailExists(dataSource, email)) {
        continue;
      }

      const areaCode = CITY_AREA_CODES[seed.address.city];
      const stints = await this.buildEmploymentStints(
        dataSource,
        seed,
        index,
        lookups.schoolsByState,
      );

      await dataSource.transaction(async (manager) => {
        const contact = await manager.save(
          manager.create(ContactEntity, {
            firstName: seed.firstName,
            lastName: seed.lastName,
            gender: seed.gender,
            dob: new Date(seed.dob),
            bio: seed.bio,
            profileUrl: seed.photo,
            roleId,
            passwordHash,
            registeredAt: daysFromNow(-(40 + index * 9)),
            lastLoggedAt: daysFromNow(-(index % 12)),
          }),
        );
        const { contactId } = contact;

        await this.createEmailAndMobile(
          manager,
          contactId,
          email,
          buildFictionalMobile(areaCode, index),
          EmailTypeEnum.PERSONAL,
          MobileTypeEnum.PERSONAL,
        );

        await manager.save(
          manager.create(ContactAddressEntity, {
            contactId,
            label: 'Home',
            addressLine1: seed.address.line1,
            addressLine2: null,
            city: seed.address.city,
            state: seed.address.state,
            stateCode: seed.address.stateCode,
            country: 'United States',
            countryCode: 'US',
            zipCode: seed.address.zip,
            location: null,
          }),
        );

        await manager.save(
          seed.educations.map((education) =>
            manager.create(ContactEducationEntity, {
              contactId,
              educationLevel: education.level,
              typeOfSchool: education.schoolType,
              typeOfSchoolId:
                lookups.schoolTypeIdByName.get(education.schoolType) ?? null,
              nameOfSchool: education.school,
              address: null,
              state: education.state,
              graduationDate: new Date(education.year, 4, 20),
              isCurrentlyPersuing: education.current ?? false,
              degree: education.degree,
              gpa: education.gpa ?? null,
            }),
          ),
        );

        await manager.save(
          seed.languages.map((language) =>
            manager.create(ContactLanguageEntity, {
              contactId,
              languageId: lookups.languageIdByName.get(language.name),
              languageName: language.name,
              speakingAbility: language.ability,
              readingAbility: language.ability,
              writingAbility: language.ability,
            }),
          ),
        );

        await this.createEmploymentHistories(
          manager,
          contactId,
          seed,
          index,
          areaCode,
          stints,
        );
        await this.createReferences(manager, contactId, areaCode, stints);
        await this.createCertifications(
          manager,
          contactId,
          seed,
          index,
          lookups,
        );
      });
    }
  }

  /**
   * Current job (and, for experienced candidates, a previous one) at real
   * schools in the candidate's state, picked deterministically by index.
   */
  private async buildEmploymentStints(
    dataSource: DataSource,
    seed: CandidateSeed,
    index: number,
    schoolsByState: Map<string, SchoolEntity[]>,
  ): Promise<EmploymentStint[]> {
    const stateCode = seed.address.stateCode;

    if (!schoolsByState.has(stateCode)) {
      schoolsByState.set(
        stateCode,
        await findSchoolsInState(dataSource, stateCode),
      );
    }

    const schools = schoolsByState.get(stateCode) ?? [];

    if (schools.length === 0) {
      return [];
    }

    const years = seed.yearsOfExperience;
    const poolSize = REFERENCE_PEOPLE.length;
    const currentStart = yearsAgo(
      years >= 3 ? Math.floor(years / 2) : Math.max(years, 1),
    );
    const stints: EmploymentStint[] = [
      {
        school: schools[(index * 7) % schools.length],
        supervisor: REFERENCE_PEOPLE[(index * 2) % poolSize],
        fromDate: currentStart,
        toDate: null,
      },
    ];

    if (years >= 3) {
      stints.push({
        school: schools[(index * 7 + 3) % schools.length],
        supervisor: REFERENCE_PEOPLE[(index * 2 + 1) % poolSize],
        fromDate: yearsAgo(years),
        toDate: addDays(currentStart, -60),
      });
    }

    return stints;
  }

  private async createEmploymentHistories(
    manager: EntityManager,
    contactId: string,
    seed: CandidateSeed,
    index: number,
    areaCode: string | undefined,
    stints: EmploymentStint[],
  ) {
    const responsibilities =
      JOB_PROFILES.find((profile) => profile.name === seed.profile)?.templates
        .responsibilities ?? [];
    const description = responsibilities.slice(0, 2).join('. ');

    await manager.save(
      stints.map((stint, stintIndex) =>
        manager.create(ContactEmploymentHistoryEntity, {
          contactId,
          schoolId: stint.school.schoolId,
          schoolName: stint.school.name,
          title: seed.profile,
          employerName: stint.school.district.name,
          employerAddressLine1: stint.school.address?.addressLine1 ?? null,
          employerAddressLine2: null,
          employerCity: stint.school.address?.city ?? null,
          employerState: stint.school.address?.state ?? null,
          employerZipcode: stint.school.address?.zipCode ?? null,
          employerMobile: toTenDigitMobile(stint.school.contactMobile),
          employerEmail: null,
          supervisorName: fullName(
            stint.supervisor.firstName,
            stint.supervisor.lastName,
          ),
          supervisorEmail: buildPersonEmail(stint.supervisor),
          supervisorMobile: this.referenceMobile(areaCode, stint.supervisor),
          fromDate: stint.fromDate,
          toDate: stint.toDate,
          currentlyWorking: stint.toDate === null,
          canContactEmployer: stint.toDate !== null || index % 2 === 0,
          reasonForLeaving:
            stint.toDate === null
              ? null
              : REASONS_FOR_LEAVING[
                  (index + stintIndex) % REASONS_FOR_LEAVING.length
                ],
          description: description ? `${description}.` : null,
        }),
      ),
    );
  }

  /** The supervisors of each stint double as the candidate's references. */
  private async createReferences(
    manager: EntityManager,
    contactId: string,
    areaCode: string | undefined,
    stints: EmploymentStint[],
  ) {
    await manager.save(
      stints.map((stint) =>
        manager.create(ContactReferenceEntity, {
          contactId,
          label: 'Work',
          firstName: stint.supervisor.firstName,
          lastName: stint.supervisor.lastName,
          title: stint.supervisor.title,
          relationship: stint.supervisor.relationship,
          email: buildPersonEmail(stint.supervisor),
          mobile: this.referenceMobile(areaCode, stint.supervisor),
          addressLine1: stint.school.address?.addressLine1 ?? null,
          addressLine2: null,
          city: stint.school.address?.city ?? '',
          state: stint.school.address?.state ?? '',
          stateCode: stint.school.address?.stateCode ?? null,
          country: 'United States',
          countryCode: 'US',
          zipCode: stint.school.address?.zipCode ?? '',
          location: null,
          fromDate: stint.fromDate,
          toDate: stint.toDate ?? new Date(),
          referenceLetter: null,
        }),
      ),
    );
  }

  private async createCertifications(
    manager: EntityManager,
    contactId: string,
    seed: CandidateSeed,
    index: number,
    lookups: LookupMaps,
  ) {
    const certifications = PROFILE_CERTIFICATIONS[seed.profile] ?? [];

    await manager.save(
      certifications.map((certification, certIndex) => {
        // Issued 30+ days ago and, when it expires, still valid for 30+ days.
        const spread = (index * 37 + certIndex * 53) % 300;
        const issueDate = certification.validYears
          ? daysFromNow(
              -(30 + (spread % (certification.validYears * 365 - 60))),
            )
          : daysFromNow(-(400 + spread * 3));

        return manager.create(ContactCertificationEntity, {
          contactId,
          certificationArea: certification.area,
          certificationAreaId: lookups.areaIdByName.get(certification.area),
          areaType: {
            certificationAreaTypeId: lookups.areaTypeIdByName.get(
              certification.areaType,
            ),
          } as CertificationAreaTypeEntity,
          certificateId: `${certification.prefix}-${String(
            (482137 + index * 7919 + certIndex * 104729) % 1000000,
          ).padStart(6, '0')}`,
          issueDate,
          expirationDate: certification.validYears
            ? new Date(
                issueDate.getFullYear() + certification.validYears,
                issueDate.getMonth(),
                issueDate.getDate(),
              )
            : null,
          doesNotExpire: certification.validYears === null,
          address:
            certification.issuer ??
            `${seed.address.state} Department of Education`,
        });
      }),
    );
  }

  private referenceMobile(
    areaCode: string | undefined,
    person: ReferencePersonSeed,
  ) {
    return buildFictionalMobile(
      areaCode,
      60 + REFERENCE_PEOPLE.indexOf(person),
    );
  }

  private async createEmailAndMobile(
    manager: EntityManager,
    contactId: string,
    email: string,
    mobile: string,
    emailType: EmailTypeEnum,
    mobileType: MobileTypeEnum,
  ) {
    await manager.save(
      manager.create(EmailEntity, {
        contactId,
        email,
        emailType,
        isPrimary: true,
        verifiedAt: daysFromNow(-30),
      }),
    );

    await manager.save(
      manager.create(MobileNumberEntity, {
        contactId,
        mobile,
        mobileType,
        isPrimary: true,
        verifiedAt: daysFromNow(-30),
      }),
    );
  }

  private async emailExists(dataSource: DataSource, email: string) {
    return dataSource.getRepository(EmailEntity).exists({ where: { email } });
  }

  private async loadLookups(dataSource: DataSource): Promise<LookupMaps> {
    const toMap = <T>(
      rows: T[],
      key: (row: T) => string,
      id: (row: T) => string,
    ) => new Map(rows.map((row) => [key(row), id(row)]));

    return {
      languageIdByName: toMap(
        await dataSource.getRepository(LanguageEntity).find(),
        (row) => row.name,
        (row) => row.languageId,
      ),
      schoolTypeIdByName: toMap(
        await dataSource.getRepository(SchoolTypeEntity).find(),
        (row) => row.name,
        (row) => row.schoolTypeId,
      ),
      areaIdByName: toMap(
        await dataSource.getRepository(CertificationAreaEntity).find(),
        (row) => row.name,
        (row) => row.certificationAreaId,
      ),
      areaTypeIdByName: toMap(
        await dataSource.getRepository(CertificationAreaTypeEntity).find(),
        (row) => row.name,
        (row) => row.certificationAreaTypeId,
      ),
      schoolsByState: new Map(),
    };
  }
}
