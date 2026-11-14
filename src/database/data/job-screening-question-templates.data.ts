import { JobProfileScreeningQuestionsSeed } from '@/database/types/seed-data';
import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';

const WEEKEND_QUESTION = 'Are you able to work occasional weekends?';
const SATURDAY_QUESTION =
  'Are you available for Saturday school or weekend events?';
const START_DATE_QUESTION = 'What is the earliest date you could start?';
const SCHEDULE_QUESTION = 'Which schedule are you looking for?';
const CREDENTIAL_QUESTION =
  'Do you currently hold a valid Education Specialist credential?';
const INTERN_CREDENTIAL_QUESTION =
  'Do you hold an intern or provisional special education credential?';
const IEP_QUESTION = 'Have you written IEP goals or led an IEP meeting?';
const CASELOAD_QUESTION =
  'What is the largest caseload (number of students) you have managed?';
const SETTINGS_QUESTION = 'Which program settings have you worked in?';
const BEHAVIOR_QUESTION =
  'Have you supported students with behavior intervention plans?';
const CPI_QUESTION =
  'Do you hold a current CPI or Safety-Care crisis prevention certification?';
const PARA_EXPERIENCE_QUESTION =
  'How many years have you worked as an instructional aide?';
const LANGUAGES_QUESTION =
  'Which languages can you use professionally with students and families?';
const LICENSE_QUESTION =
  'Do you hold a current SLP license or credential in this state?';
const CF_QUESTION = 'Are you a Clinical Fellow (CF) needing supervision?';
const TELEPRACTICE_QUESTION =
  'Have you provided speech therapy by telepractice?';

const PROGRAM_SETTING_OPTIONS = [
  { value: 'inclusion', label: 'Inclusion / general education' },
  { value: 'resource', label: 'Resource specialist program' },
  { value: 'special_day_class', label: 'Special day class' },
  { value: 'extensive_support', label: 'Extensive support needs program' },
];

const SCHEDULE_OPTIONS = [
  { value: 'full_time', label: 'Full time' },
  { value: 'part_time', label: 'Part time' },
  { value: 'either', label: 'Either' },
];

/**
 * Screening question templates per job profile, and the groups that bundle
 * similar ones. Some questions sit in more than one group on purpose, so the
 * many-to-many link can be checked.
 */
export const JOB_PROFILE_SCREENING_QUESTIONS: JobProfileScreeningQuestionsSeed[] =
  [
    {
      profile: 'Special Education Teacher',
      templates: [
        {
          question: CREDENTIAL_QUESTION,
          inputType: JobScreeningQuestionInputType.BOOLEAN,
          type: 'Valid Credential',
          idealAnswers: ['yes'],
          dealBreaker: true,
          required: true,
        },
        {
          question: INTERN_CREDENTIAL_QUESTION,
          inputType: JobScreeningQuestionInputType.BOOLEAN,
          type: 'Valid Credential',
          idealAnswers: ['yes'],
        },
        {
          question: IEP_QUESTION,
          inputType: JobScreeningQuestionInputType.BOOLEAN,
          type: 'IEP Experience',
          idealAnswers: ['yes'],
          required: true,
        },
        {
          question: CASELOAD_QUESTION,
          inputType: JobScreeningQuestionInputType.NUMERIC,
          type: 'Caseload Size',
        },
        {
          question: SETTINGS_QUESTION,
          inputType: JobScreeningQuestionInputType.CHECKBOX,
          type: 'Program Settings',
          options: PROGRAM_SETTING_OPTIONS,
          idealAnswers: ['resource', 'special_day_class'],
        },
        {
          question: WEEKEND_QUESTION,
          inputType: JobScreeningQuestionInputType.BOOLEAN,
          idealAnswers: ['yes'],
        },
        {
          question: SATURDAY_QUESTION,
          inputType: JobScreeningQuestionInputType.BOOLEAN,
          idealAnswers: ['yes'],
        },
        {
          question: START_DATE_QUESTION,
          inputType: JobScreeningQuestionInputType.DATE,
          type: 'Available Start Date',
        },
      ],
      groups: [
        {
          name: 'Credentials',
          description: 'Which credential the candidate holds',
          questions: [CREDENTIAL_QUESTION, INTERN_CREDENTIAL_QUESTION],
        },
        {
          name: 'Special education experience',
          description: 'IEP work, caseloads and program settings',
          questions: [IEP_QUESTION, CASELOAD_QUESTION, SETTINGS_QUESTION],
        },
        {
          name: 'Availability',
          description: 'Weekends and start date',
          questions: [WEEKEND_QUESTION, SATURDAY_QUESTION, START_DATE_QUESTION],
        },
        {
          // Shares the weekend questions with Availability.
          name: 'Weekend work',
          description: 'Different ways to ask about weekend work',
          questions: [WEEKEND_QUESTION, SATURDAY_QUESTION],
        },
      ],
    },
    {
      profile: 'Paraprofessional Aide',
      templates: [
        {
          question: PARA_EXPERIENCE_QUESTION,
          inputType: JobScreeningQuestionInputType.NUMERIC,
          type: 'Years of Experience',
        },
        {
          question: BEHAVIOR_QUESTION,
          inputType: JobScreeningQuestionInputType.BOOLEAN,
          idealAnswers: ['yes'],
        },
        {
          question: CPI_QUESTION,
          inputType: JobScreeningQuestionInputType.BOOLEAN,
          idealAnswers: ['yes'],
        },
        {
          question: SCHEDULE_QUESTION,
          inputType: JobScreeningQuestionInputType.RADIO,
          type: 'Schedule Preference',
          options: SCHEDULE_OPTIONS,
          idealAnswers: ['part_time', 'either'],
        },
        {
          question: WEEKEND_QUESTION,
          inputType: JobScreeningQuestionInputType.BOOLEAN,
        },
        {
          question: LANGUAGES_QUESTION,
          inputType: JobScreeningQuestionInputType.CHECKBOX,
          type: 'Professional Languages',
          options: [
            { value: 'english', label: 'English' },
            { value: 'spanish', label: 'Spanish' },
            { value: 'asl', label: 'American Sign Language' },
          ],
          idealAnswers: ['spanish'],
        },
      ],
      groups: [
        {
          name: 'Behavior support',
          description: 'Behavior plans and crisis prevention training',
          questions: [BEHAVIOR_QUESTION, CPI_QUESTION],
        },
        {
          name: 'Experience',
          questions: [PARA_EXPERIENCE_QUESTION, BEHAVIOR_QUESTION],
        },
        {
          name: 'Schedule',
          description: 'Hours and weekend work',
          questions: [SCHEDULE_QUESTION, WEEKEND_QUESTION],
        },
        {
          // An empty group, to check groups without templates.
          name: 'Classroom skills',
          description: 'No questions added yet',
          questions: [],
        },
      ],
    },
    {
      profile: 'Speech Language Pathologist',
      templates: [
        {
          question: LICENSE_QUESTION,
          inputType: JobScreeningQuestionInputType.BOOLEAN,
          type: 'Valid Credential',
          idealAnswers: ['yes'],
          dealBreaker: true,
          required: true,
        },
        {
          question: CF_QUESTION,
          inputType: JobScreeningQuestionInputType.BOOLEAN,
          idealAnswers: ['no'],
        },
        {
          question: TELEPRACTICE_QUESTION,
          inputType: JobScreeningQuestionInputType.BOOLEAN,
          idealAnswers: ['yes'],
        },
        {
          question: CASELOAD_QUESTION,
          inputType: JobScreeningQuestionInputType.NUMERIC,
          type: 'Caseload Size',
        },
        {
          question: START_DATE_QUESTION,
          inputType: JobScreeningQuestionInputType.DATE,
          type: 'Available Start Date',
        },
      ],
      groups: [
        {
          name: 'Licensing',
          description: 'License and Clinical Fellowship status',
          questions: [LICENSE_QUESTION, CF_QUESTION],
        },
        {
          name: 'Service delivery',
          questions: [TELEPRACTICE_QUESTION, CASELOAD_QUESTION],
        },
        {
          name: 'Availability',
          questions: [START_DATE_QUESTION],
        },
      ],
    },
  ];
