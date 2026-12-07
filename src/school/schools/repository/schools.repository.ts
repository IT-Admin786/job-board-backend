import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { JobEntity } from '@/job/jobs/entity';
import { JobStatusEnum } from '@/job/types';
import {
  FindSchoolDto,
  FindSchoolPublicDto,
  UpdateSchoolDto,
} from '@/school/schools/dto';
import { SchoolEntity } from '@/school/schools/entity';
import {
  FindSchoolParams,
  SchoolCreate,
  SchoolFindOne,
  SchoolPublicSummary,
  SchoolState,
  SchoolWithTeamCount,
} from '@/school/schools/types';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '@/shared/constants';
import { EMPLOYER_ROLE } from '@/shared/constants/role';
import { SchoolSortByEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

// Same open job rule as the openJobsCount virtual column.
const SCHOOL_HAS_OPEN_JOB = `EXISTS (
  SELECT 1 FROM "job"."jobs" "openJob"
  WHERE "openJob"."school_id" = "school"."school_id"
  AND "openJob"."status" = :openStatus
  AND "openJob"."deleted_at" IS NULL
)`;

@Injectable()
export class SchoolRepository {
  constructor(
    @InjectRepository(SchoolEntity, 'postgres')
    private readonly repository: Repository<SchoolEntity>,
  ) {}

  async count(dto: FindSchoolDto) {
    const queryBuilder = this.repository.createQueryBuilder('school');

    if (dto.search) {
      queryBuilder.andWhere('school.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    return queryBuilder.getCount();
  }

  // onlyVerified leaves out the schools employers added.
  async findAll(params: FindSchoolParams) {
    const queryBuilder = this.repository
      .createQueryBuilder('school')
      .leftJoinAndSelect('school.address', 'address')
      .leftJoinAndSelect('school.district', 'district');

    if (params.search) {
      queryBuilder.andWhere('school.name ILIKE :search', {
        search: `%${params.search}%`,
      });
    }

    if (params.employerId) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where(
            'school.verifiedAt IS NOT NULL OR school.createdBy = :employerId',
            { employerId: params.employerId },
          );
        }),
      );
    }

    paginate(queryBuilder, { reqPage: params.page, reqLimit: params.limit });

    return queryBuilder
      .setFindOptions({
        relations: {
          address: true,
        },
      })
      .getManyAndCount();
  }

  // Verified schools only: the ones employers added stay out until staff
  // verify them. Only the columns the public listing shows are selected.
  async findAllPublic(dto: FindSchoolPublicDto) {
    const queryBuilder = this.repository
      .createQueryBuilder('school')
      .leftJoin('school.address', 'address')
      .leftJoin('school.district', 'district')
      .select([
        'school.schoolId',
        'school.name',
        'school.slug',
        'school.description',
        'school.website',
        'school.logoUrl',
        'school.coverImageUrl',
        'school.type',
        'school.levels',
        'school.studentCount',
        'school.openJobsCount',
        'school.districtId',
        'school.addressId',
        'district.districtId',
        'district.name',
        'address.addressId',
        'address.city',
        'address.state',
        'address.stateCode',
      ])
      .where('school.verifiedAt IS NOT NULL');

    if (dto.search) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('school.name ILIKE :search')
            .orWhere('district.name ILIKE :search')
            .orWhere('address.city ILIKE :search')
            .orWhere('address.state ILIKE :search');
        }),
        { search: `%${dto.search}%` },
      );
    }

    if (dto.stateCode) {
      queryBuilder.andWhere('address.stateCode = :stateCode', {
        stateCode: dto.stateCode,
      });
    }

    if (dto.types?.length) {
      queryBuilder.andWhere('school.type IN (:...types)', {
        types: dto.types,
      });
    }

    if (dto.levels?.length) {
      queryBuilder.andWhere(
        'school.levels && CAST(:levels AS "school"."schools_levels_enum"[])',
        { levels: dto.levels },
      );
    }

    if (dto.isHiringOnly) {
      queryBuilder.andWhere(SCHOOL_HAS_OPEN_JOB, {
        openStatus: JobStatusEnum.OPEN,
      });
    }

    switch (dto.sortBy ?? SchoolSortByEnum.MOST_OPEN_JOBS) {
      case SchoolSortByEnum.MOST_OPEN_JOBS:
        queryBuilder.orderBy('"school_openJobsCount"', 'DESC');
        break;
      case SchoolSortByEnum.LARGEST:
        queryBuilder.orderBy('school.studentCount', 'DESC', 'NULLS LAST');
        break;
      case SchoolSortByEnum.NAME_A_TO_Z:
        break;
    }

    // Also the tie-breaker so pages stay stable.
    queryBuilder.addOrderBy('school.name', 'ASC').addOrderBy('school.schoolId');

    // Address and district are many-to-one, so rows never repeat and
    // offset/limit pages correctly. paginate()'s skip/take would wrap the
    // query and lose the order on the computed open jobs count.
    const limit = Math.min(
      Math.max(dto.limit || DEFAULT_PAGE_LIMIT, 0),
      MAX_PAGE_LIMIT,
    );
    const page = Math.max(dto.page || 0, 1);
    queryBuilder.offset((page - 1) * limit).limit(limit);

    return queryBuilder.getManyAndCount();
  }

  // Totals for the public school listing header.
  async getPublicSummary(): Promise<SchoolPublicSummary> {
    const totalSchools = await this.repository
      .createQueryBuilder('school')
      .where('school.verifiedAt IS NOT NULL')
      .getCount();

    const totalOpenJobs = await this.repository.manager
      .createQueryBuilder(JobEntity, 'job')
      .innerJoin('job.school', 'school')
      .where('job.status = :openStatus', { openStatus: JobStatusEnum.OPEN })
      .andWhere('school.verifiedAt IS NOT NULL')
      .getCount();

    return { totalSchools, totalOpenJobs };
  }

  // States that have at least one listed school, for the state filter.
  async findPublicStates(): Promise<SchoolState[]> {
    return this.repository
      .createQueryBuilder('school')
      .innerJoin('school.address', 'address')
      .select('address.state', 'state')
      .addSelect('address.stateCode', 'stateCode')
      .where('school.verifiedAt IS NOT NULL')
      .andWhere('address.stateCode IS NOT NULL')
      .groupBy('address.state')
      .addGroupBy('address.stateCode')
      .orderBy('address.state', 'ASC')
      .getRawMany<SchoolState>();
  }

  async exists(dto: SchoolFindOne, ignoreId?: string) {
    if (!dto.name && !dto.slug) return null;

    const queryBuilder = this.repository.createQueryBuilder('school');

    if (dto.name) {
      queryBuilder.andWhere('school.name = :name', { name: dto.name });
    }

    if (dto.slug) {
      queryBuilder.andWhere('school.slug = :slug', { slug: dto.slug });
    }

    if (ignoreId) {
      queryBuilder.andWhere('school.schoolId <> :schoolId', {
        schoolId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findOne(dto: SchoolFindOne, ignoreId?: string) {
    if (!dto.name && !dto.slug) return null;

    const queryBuilder = this.repository
      .createQueryBuilder('school')
      .leftJoinAndSelect('school.address', 'address')
      .leftJoinAndSelect('school.district', 'district');

    if (dto.name) {
      queryBuilder.andWhere('school.name = :name', { name: dto.name });
    }

    if (dto.slug) {
      queryBuilder.andWhere('school.slug = :slug', { slug: dto.slug });
    }

    if (ignoreId) {
      queryBuilder.andWhere('school.schoolId <> :schoolId', {
        schoolId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findById(schoolId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        schoolId,
      },
      relations: {
        address: true,
        district: true,
      },
      withDeleted,
    });
  }

  // Loads the school with its (non soft-deleted) address and the number of
  // other active employers on the same school in a single query.
  async findWithTeamCount(
    schoolId: string,
    excludeContactId: string,
  ): Promise<SchoolWithTeamCount | null> {
    const { entities, raw } = await this.repository
      .createQueryBuilder('school')
      .leftJoinAndSelect('school.address', 'address')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(*)', 'count')
          .from(ContactEntity, 'contact')
          .innerJoin('contact.role', 'role')
          .where('contact.schoolId = school.schoolId')
          .andWhere('contact.contactId != :excludeContactId', {
            excludeContactId,
          })
          .andWhere('contact.deletedAt IS NULL')
          .andWhere('contact.deactivatedAt IS NULL')
          .andWhere('LOWER(role.name) = :employerRole', {
            employerRole: EMPLOYER_ROLE,
          });
      }, 'teamMemberCount')
      .where('school.schoolId = :schoolId', { schoolId })
      .getRawAndEntities();

    const school = entities[0];

    if (!school) {
      return null;
    }

    const teamMemberCountRaw = raw[0] as
      { teamMemberCount: string } | undefined;

    return {
      school,
      teamMemberCount: Number(teamMemberCountRaw?.teamMemberCount ?? 0),
    };
  }

  async findByIds(schoolIds: string[]) {
    return this.repository.find({
      where: { schoolId: In(schoolIds) },
    });
  }

  async create(dto: SchoolCreate) {
    const newSchool = this.repository.create(dto);
    return this.repository.save(newSchool);
  }

  async update(school: SchoolEntity, dto: UpdateSchoolDto) {
    this.repository.merge(school, dto);
    return this.repository.save(school);
  }

  async delete(schoolId: string) {
    return this.repository.softDelete({ schoolId });
  }

  async restore(schoolId: string) {
    return this.repository.restore({ schoolId });
  }
}
