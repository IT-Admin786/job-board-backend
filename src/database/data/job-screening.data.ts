import { JobScreeningQuestionTypeSeed } from '@/database/types/seed-data';
import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';

/**
 * Reusable screening question types (with their default options) that admins
 * pick from when adding screening questions to a job.
 */
export const JOB_SCREENING_QUESTION_TYPES: JobScreeningQuestionTypeSeed[] = [
  {
    name: 'Work Authorization',
    questionTemplate:
      'Are you legally authorized to work in the United States?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Visa Sponsorship',
    questionTemplate:
      'Will you now or in the future require visa sponsorship for employment?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Valid Credential',
    questionTemplate:
      'Do you currently hold a valid credential or license required for this role?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Background Check',
    questionTemplate:
      'Are you willing to complete a Live Scan fingerprint background check and TB clearance?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'IEP Experience',
    questionTemplate: 'Have you written IEP goals or led an IEP meeting?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Years of Experience',
    questionTemplate:
      'How many years of experience do you have working with students with disabilities?',
    inputType: JobScreeningQuestionInputType.NUMERIC,
  },
  {
    name: 'Caseload Size',
    questionTemplate:
      'What is the largest caseload (number of students) you have managed?',
    inputType: JobScreeningQuestionInputType.NUMERIC,
  },
  {
    name: 'Available Start Date',
    questionTemplate: 'What is the earliest date you could start?',
    inputType: JobScreeningQuestionInputType.DATE,
  },
  {
    name: 'Highest Education Level',
    questionTemplate:
      'What is the highest level of education you have completed?',
    inputType: JobScreeningQuestionInputType.RADIO,
    options: [
      { value: 'high_school', label: 'High School Diploma / GED' },
      { value: 'associate', label: "Associate's Degree" },
      { value: 'bachelor', label: "Bachelor's Degree" },
      { value: 'master', label: "Master's Degree" },
      { value: 'doctorate', label: 'Doctorate' },
    ],
  },
  {
    name: 'Schedule Preference',
    questionTemplate: 'Which schedule are you looking for?',
    inputType: JobScreeningQuestionInputType.RADIO,
    options: [
      { value: 'full_time', label: 'Full time' },
      { value: 'part_time', label: 'Part time' },
      { value: 'either', label: 'Either' },
    ],
  },
  {
    name: 'Program Settings',
    questionTemplate: 'Which program settings have you worked in?',
    inputType: JobScreeningQuestionInputType.CHECKBOX,
    options: [
      { value: 'inclusion', label: 'Inclusion / general education' },
      { value: 'resource', label: 'Resource specialist program' },
      { value: 'special_day_class', label: 'Special day class' },
      { value: 'extensive_support', label: 'Extensive support needs program' },
      { value: 'early_childhood', label: 'Early childhood / preschool' },
      { value: 'non_public_school', label: 'Non-public school' },
    ],
  },
  {
    name: 'Professional Languages',
    questionTemplate:
      'Which languages can you use professionally with students and families?',
    inputType: JobScreeningQuestionInputType.CHECKBOX,
    options: [
      { value: 'english', label: 'English' },
      { value: 'spanish', label: 'Spanish' },
      { value: 'asl', label: 'American Sign Language' },
      { value: 'mandarin', label: 'Mandarin Chinese' },
      { value: 'vietnamese', label: 'Vietnamese' },
      { value: 'tagalog', label: 'Tagalog' },
    ],
  },
  {
    name: "Driver's License",
    questionTemplate:
      "Do you have a valid driver's license and reliable transportation between school sites?",
    inputType: JobScreeningQuestionInputType.BOOLEAN,
    deactivated: true,
  },
];
