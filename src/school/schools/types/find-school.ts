import { FindSchoolDto } from '@/school/schools/dto';

export interface SchoolFindOne {
  name?: string;
  slug?: string;
}

export interface FindSchoolParams extends FindSchoolDto {
  employerId?: string;
}
