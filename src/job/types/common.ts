export enum JobStatusEnum {
  PENDING = 'pending',
  OPEN = 'open',
  ClOSED = 'closed',
  PAUSED = 'paused',
}

export enum JobApplicationStatusEnum {
  DRAFT = 'draft',
  APPLIED = 'applied',
  SHORTLISTED = 'shortlisted',
  HIRED = 'hired',
  REJECTED = 'rejected',
}

export enum ResumeParseStatusEnum {
  UPLOADED = 'uploaded',
  PARSE_PENDING = 'parse_pending',
  PARSED = 'parsed',
  PARSE_FAILED = 'parse_failed',
}

export enum JobLocationTypeEnum {
  REMOTE = 'remote',
  ON_SITE = 'on_site',
  HYBRID = 'hybrid',
}

export enum JobContractTypeEnum {
  FULL_TIME = 'full_time',
  PART_TIME = 'part_time',
  CONTRACT = 'contract',
  TEMPORARY = 'temporary',
  INTERNSHIP = 'internship',
}

export enum JobPayCycleEnum {
  HOURLY = 'hourly',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
}

export enum JobShowPayByEnum {
  HOURLY = 'hourly',
  ANNUALLY = 'annually',
}

export enum JobProfileTemplateTypeEnum {
  DESCRIPTION = 'description',
  RESPONSIBILITIES = 'responsibilities',
  REQUIREMENTS = 'requirements',
  PREFERRED_QUALIFICATIONS = 'preferred_qualifications',
}
