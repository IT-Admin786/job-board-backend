// Who runs and funds the school.
export enum SchoolSectorEnum {
  PUBLIC = 'public',
  PRIVATE = 'private',
}

// The kind of school, in either sector.
export enum SchoolTypeEnum {
  TRADITIONAL = 'traditional',
  CHARTER = 'charter',
  MAGNET = 'magnet',
  SPECIAL_EDUCATION = 'special_education',
  ALTERNATIVE = 'alternative',
  VOCATIONAL = 'vocational',
  ONLINE = 'online',
}

// In school order: the database compares grades by this order.
export enum SchoolGradeEnum {
  PRE_K = 'pre_k',
  KINDERGARTEN = 'kindergarten',
  GRADE_1 = 'grade_1',
  GRADE_2 = 'grade_2',
  GRADE_3 = 'grade_3',
  GRADE_4 = 'grade_4',
  GRADE_5 = 'grade_5',
  GRADE_6 = 'grade_6',
  GRADE_7 = 'grade_7',
  GRADE_8 = 'grade_8',
  GRADE_9 = 'grade_9',
  GRADE_10 = 'grade_10',
  GRADE_11 = 'grade_11',
  GRADE_12 = 'grade_12',
}

export enum SchoolLevelEnum {
  ELEMENTARY = 'elementary',
  MIDDLE = 'middle',
  HIGH = 'high',
  K_12 = 'k_12',
}

export enum SchoolSortByEnum {
  MOST_OPEN_JOBS = 'most_open_jobs',
  NAME_A_TO_Z = 'name_a_to_z',
  LARGEST = 'largest',
}
