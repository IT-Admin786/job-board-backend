import { SystemConfigSeed } from '@/database/types/seed-data';
import { IS_SCHOOL_REQUIRED_TO_POST_JOB_CONFIG_KEY } from '@/shared/constants/job';
import { InputTypesEnum } from '@/shared/types';

/**
 * System configs that are not created by a migration. Values are stored as
 * strings; booleans as 'true' / 'false'.
 */
export const SYSTEM_CONFIGS: SystemConfigSeed[] = [
  {
    configKey: 'TOTAL_WORKING_HOURS_IN_AMERICAN_YEAR',
    configValue: '1662',
    inputType: InputTypesEnum.NUMBER,
    description:
      'Working hours in a US school year, used by the public job filters to convert hourly pay to an annual salary (and back)',
  },
  {
    configKey: 'IS_AUTH_ENABLED',
    configValue: 'true',
    inputType: InputTypesEnum.BOOLEAN,
    description:
      'Shows sign in / sign up for candidates on the public web portal',
  },
  {
    configKey: 'IS_EMPLOYER_MODULE_ENABLED',
    configValue: 'true',
    inputType: InputTypesEnum.BOOLEAN,
    description:
      'Shows the employer sign in, onboarding and dashboard on the public web portal',
  },
  {
    configKey: IS_SCHOOL_REQUIRED_TO_POST_JOB_CONFIG_KEY,
    configValue: 'true',
    inputType: InputTypesEnum.BOOLEAN,
    description:
      'When on, an employer must be linked to a school before posting a job; when off, jobs can be posted without a school',
  },
];
