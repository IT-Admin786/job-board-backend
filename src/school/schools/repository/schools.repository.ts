import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { FindSchoolDto, UpdateSchoolDto } from '@/school/schools/dto';
import { SchoolEntity } from '@/school/schools/entity';
import {
  FindSchoolParams,
  SchoolCreate,
  SchoolFindOne,
  SchoolWithTeamCount,
} from '@/school/schools/types';
import { EMPLOYER_ROLE } from '@/shared/constants/role';
import { paginate } from '@/shared/utils';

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
