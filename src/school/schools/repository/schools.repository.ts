import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Brackets,
  In,
  IsNull,
  Not,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { JobEntity } from '@/job/jobs/entity';
import { JobStatusEnum } from '@/job/types';
import { FindSchoolDto, FindSchoolPublicDto } from '@/school/schools/dto';
import { SchoolEntity } from '@/school/schools/entity';
import {
  FindSchoolParams,
  SchoolCreate,
  SchoolFindOne,
  SchoolPublicSummary,
  SchoolUpdate,
  SchoolWithOpenJobsCount,
  SchoolWithTeamCount,
} from '@/school/schools/types';
import { EMPLOYER_ROLE } from '@/shared/constants/role';
import { CoordinatesDto } from '@/shared/dto/swagger';
import {
  SchoolLevelEnum,
  SchoolSectorEnum,
  SchoolSortByEnum,
  SchoolTypeEnum,
} from '@/shared/types';
import { getRadialWhereClause, paginate } from '@/shared/utils';

@Injectable()
export class SchoolRepository {
  constructor(
    @InjectRepository(SchoolEntity, 'postgres')
    private readonly repository: Repository<SchoolEntity>,
  ) {}

  async count(dto: FindSchoolDto) {
    const queryBuilder = this.repository.createQueryBuilder('school');

    if (dto.search != null && dto.search !== '') {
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

    if (params.search != null && params.search !== '') {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('school.name ILIKE :search', {
            search: `%${params.search}%`,
          });

          qb.orWhere('district.name ILIKE :search', {
            search: `%${params.search}%`,
          });
        }),
      );
    }

    if (params.employerId != null && params.employerId !== '') {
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

  private createSchoolQuery(isHiringOnly?: boolean) {
    const queryBuilder = this.repository
      .createQueryBuilder('school')
      .leftJoinAndSelect('school.address', 'address')
      .leftJoinAndSelect('school.district', 'district')
      .addSelect('COUNT(openJob.jobId)', 'open_jobs_count')
      .where('school.verifiedAt IS NOT NULL')
      .setParameter('openStatus', JobStatusEnum.OPEN)
      // One row per school; address and district are one per school too.
      .groupBy('school.schoolId')
      .addGroupBy('address.addressId')
      .addGroupBy('district.districtId');

    // Hiring only: the inner join drops schools without an open job.
    if (isHiringOnly === true) {
      queryBuilder.innerJoin(
        'school.jobs',
        'openJob',
        'openJob.status = :openStatus',
      );
    } else {
      queryBuilder.leftJoin(
        'school.jobs',
        'openJob',
        'openJob.status = :openStatus',
      );
    }

    return queryBuilder;
  }

  private applySearchFilter(
    queryBuilder: SelectQueryBuilder<SchoolEntity>,
    search?: string,
  ): void {
    if (search == null || search === '') {
      return;
    }

    queryBuilder.andWhere(
      new Brackets((qb) => {
        qb.where('school.name ILIKE :search')
          .orWhere('district.name ILIKE :search')
          .orWhere('address.city ILIKE :search')
          .orWhere('address.state ILIKE :search');
      }),
      { search: `%${search}%` },
    );
  }

  private applyLocationFilters(
    queryBuilder: SelectQueryBuilder<SchoolEntity>,
    dto: {
      stateCode?: string;
      zipCode?: string;
      coordinates?: CoordinatesDto;
      radialDistanceInMiles?: number;
    },
  ): void {
    if (dto.stateCode != null && dto.stateCode !== '') {
      queryBuilder.andWhere('address.stateCode = :stateCode', {
        stateCode: dto.stateCode,
      });
    }

    // A school without an address has no zip code, so it is left out.
    if (dto.zipCode != null && dto.zipCode !== '') {
      queryBuilder.andWhere('address.zipCode = :zipCode', {
        zipCode: dto.zipCode,
      });
    }

    // A school without an address has no location, so it is left out.
    if (dto.coordinates != null) {
      getRadialWhereClause(
        queryBuilder,
        'address.location',
        dto.coordinates,
        dto.radialDistanceInMiles,
      );
    }
  }

  private applyClassificationFilters(
    queryBuilder: SelectQueryBuilder<SchoolEntity>,
    dto: {
      sectors?: SchoolSectorEnum[];
      types?: SchoolTypeEnum[];
      levels?: SchoolLevelEnum[];
    },
  ): void {
    if (dto.sectors != null && dto.sectors.length > 0) {
      queryBuilder.andWhere('school.sector IN (:...sectors)', {
        sectors: dto.sectors,
      });
    }

    if (dto.types != null && dto.types.length > 0) {
      queryBuilder.andWhere('school.type IN (:...types)', {
        types: dto.types,
      });
    }

    if (dto.levels != null && dto.levels.length > 0) {
      queryBuilder.andWhere(
        'school.levels && CAST(:levels AS "school"."schools_levels_enum"[])',
        { levels: dto.levels },
      );
    }
  }

  private applySorting(
    queryBuilder: SelectQueryBuilder<SchoolEntity>,
    sortBy?: SchoolSortByEnum,
  ): void {
    switch (sortBy ?? SchoolSortByEnum.MOST_OPEN_JOBS) {
      case SchoolSortByEnum.MOST_OPEN_JOBS:
        queryBuilder.orderBy('open_jobs_count', 'DESC');
        break;

      case SchoolSortByEnum.LARGEST:
        queryBuilder.orderBy('school.studentCount', 'DESC', 'NULLS LAST');
        break;

      case SchoolSortByEnum.NAME_A_TO_Z:
        break;
    }

    // Also the tie-breaker so pages stay stable.
    queryBuilder.addOrderBy('school.name', 'ASC').addOrderBy('school.schoolId');
  }

  // Verified schools only: the ones employers added stay out until staff
  // verify them. Each school comes with the number of its open jobs.
  async findAllPublic(
    dto: FindSchoolPublicDto,
  ): Promise<[SchoolWithOpenJobsCount[], number]> {
    const queryBuilder = this.createSchoolQuery(dto.isHiringOnly);

    this.applySearchFilter(queryBuilder, dto.search);
    this.applyLocationFilters(queryBuilder, dto);
    this.applyClassificationFilters(queryBuilder, dto);
    this.applySorting(queryBuilder, dto.sortBy);

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    const total = await queryBuilder.getCount();
    const { entities, raw } = await queryBuilder.getRawAndEntities<{
      school_school_id: string;
      open_jobs_count: string;
    }>();

    const openJobsCounts = new Map(
      raw.map((row) => [row.school_school_id, Number(row.open_jobs_count)]),
    );

    return [
      entities.map((school) => ({
        ...school,
        openJobsCount: openJobsCounts.get(school.schoolId) ?? 0,
      })),
      total,
    ];
  }

  // A listed (verified) school with the number of its open jobs.
  async findOnePublicBySlug(
    slug: string,
  ): Promise<SchoolWithOpenJobsCount | null> {
    const school = await this.repository.findOne({
      where: { slug, verifiedAt: Not(IsNull()) },
      relations: { address: true, district: true },
    });

    if (school == null) {
      return null;
    }

    const openJobsCount = await this.repository.manager.count(JobEntity, {
      where: { schoolId: school.schoolId, status: JobStatusEnum.OPEN },
    });

    return { ...school, openJobsCount };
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

  async exists(dto: SchoolFindOne, ignoreId?: string) {
    if (
      (dto.name == null || dto.name === '') &&
      (dto.slug == null || dto.slug === '')
    ) {
      return null;
    }

    const queryBuilder = this.repository.createQueryBuilder('school');

    if (dto.name != null && dto.name !== '') {
      queryBuilder.andWhere('school.name = :name', { name: dto.name });
    }

    if (dto.slug != null && dto.slug !== '') {
      queryBuilder.andWhere('school.slug = :slug', { slug: dto.slug });
    }

    if (ignoreId != null && ignoreId !== '') {
      queryBuilder.andWhere('school.schoolId <> :schoolId', {
        schoolId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findOne(dto: SchoolFindOne, ignoreId?: string) {
    if (
      (dto.name == null || dto.name === '') &&
      (dto.slug == null || dto.slug === '')
    ) {
      return null;
    }

    const queryBuilder = this.repository
      .createQueryBuilder('school')
      .leftJoinAndSelect('school.address', 'address')
      .leftJoinAndSelect('school.district', 'district');

    if (dto.name != null && dto.name !== '') {
      queryBuilder.andWhere('school.name = :name', { name: dto.name });
    }

    if (dto.slug != null && dto.slug !== '') {
      queryBuilder.andWhere('school.slug = :slug', { slug: dto.slug });
    }

    if (ignoreId != null && ignoreId !== '') {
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

    const school = entities.at(0);

    if (school == null) {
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

  async update(school: SchoolEntity, dto: SchoolUpdate) {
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
