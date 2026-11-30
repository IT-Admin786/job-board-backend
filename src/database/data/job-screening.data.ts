import {
  ScreeningQuestionCategorySeed,
  ScreeningQuestionSeed,
} from '@/database/types/seed-data';
import { JobScreeningQuestionInputType } from '@/job/screening-questions/types';

/**
 * Categories the screening questions are grouped under. The deactivated one
 * has no questions.
 */
export const SCREENING_QUESTION_CATEGORIES: ScreeningQuestionCategorySeed[] = [
  { name: 'Eligibility and Compliance' },
  { name: 'Credentials and Certifications' },
  { name: 'Experience' },
  { name: 'Education and Skills' },
  { name: 'Availability and Preferences' },
  { name: 'Legacy Questions', deactivated: true },
];

/**
 * Reusable screening question types (with their category and default options) that admins
 * pick from when adding screening questions to a job.
 */
export const SCREENING_QUESTIONS: ScreeningQuestionSeed[] = [
  {
    name: 'Work Authorization',
    category: 'Eligibility and Compliance',
    questionTemplate:
      'Are you legally authorized to work in the United States?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Visa Sponsorship',
    category: 'Eligibility and Compliance',
    questionTemplate:
      'Will you now or in the future require visa sponsorship for employment?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Valid Credential',
    category: 'Credentials and Certifications',
    questionTemplate:
      'Do you currently hold a valid credential or license required for this role?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Background Check',
    category: 'Eligibility and Compliance',
    questionTemplate:
      'Are you willing to complete a Live Scan fingerprint background check and TB clearance?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'IEP Experience',
    category: 'Experience',
    questionTemplate: 'Have you written IEP goals or led an IEP meeting?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Years of Experience',
    category: 'Experience',
    questionTemplate:
      'How many years of experience do you have working with students with disabilities?',
    inputType: JobScreeningQuestionInputType.NUMERIC,
  },
  {
    name: 'Caseload Size',
    category: 'Experience',
    questionTemplate:
      'What is the largest caseload (number of students) you have managed?',
    inputType: JobScreeningQuestionInputType.NUMERIC,
  },
  {
    name: 'Available Start Date',
    category: 'Availability and Preferences',
    questionTemplate: 'What is the earliest date you could start?',
    inputType: JobScreeningQuestionInputType.DATE,
  },
  {
    name: 'Highest Education Level',
    category: 'Education and Skills',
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
    category: 'Availability and Preferences',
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
    category: 'Experience',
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
    category: 'Education and Skills',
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
    name: 'Credential Status',
    category: 'Credentials and Certifications',
    questionTemplate: 'What is the status of your teaching credential?',
    inputType: JobScreeningQuestionInputType.RADIO,
    options: [
      { value: 'clear', label: 'Clear' },
      { value: 'preliminary', label: 'Preliminary' },
      { value: 'intern', label: 'Intern' },
      { value: 'emergency_permit', label: 'Emergency permit' },
      { value: 'in_progress', label: 'In progress' },
      { value: 'none', label: 'No credential' },
    ],
  },
  {
    name: 'Credential Expiration Date',
    category: 'Credentials and Certifications',
    questionTemplate: 'When does your current credential or license expire?',
    inputType: JobScreeningQuestionInputType.DATE,
  },
  {
    name: 'Special Education Credential',
    category: 'Credentials and Certifications',
    questionTemplate:
      'Do you hold a special education credential, such as an Education Specialist (Mild/Moderate or Extensive Support Needs) credential?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Years of Classroom Teaching',
    category: 'Experience',
    questionTemplate:
      'How many years of classroom teaching experience do you have?',
    inputType: JobScreeningQuestionInputType.NUMERIC,
  },
  {
    name: 'Grade Levels Taught',
    category: 'Experience',
    questionTemplate: 'Which grade levels have you taught or supported?',
    inputType: JobScreeningQuestionInputType.CHECKBOX,
    options: [
      { value: 'preschool', label: 'Preschool / TK' },
      { value: 'elementary', label: 'Elementary (K–5)' },
      { value: 'middle', label: 'Middle school (6–8)' },
      { value: 'high', label: 'High school (9–12)' },
      { value: 'adult_transition', label: 'Adult transition (18–22)' },
    ],
  },
  {
    name: 'Subject Areas',
    category: 'Education and Skills',
    questionTemplate: 'Which subject areas are you qualified to teach?',
    inputType: JobScreeningQuestionInputType.CHECKBOX,
    options: [
      { value: 'english_language_arts', label: 'English language arts' },
      { value: 'math', label: 'Math' },
      { value: 'science', label: 'Science' },
      { value: 'social_studies', label: 'Social studies' },
      { value: 'life_skills', label: 'Life skills / functional academics' },
      {
        value: 'english_language_development',
        label: 'English language development',
      },
    ],
  },
  {
    name: 'Student Populations',
    category: 'Experience',
    questionTemplate: 'Which student populations have you worked with?',
    inputType: JobScreeningQuestionInputType.CHECKBOX,
    options: [
      { value: 'autism', label: 'Autism' },
      {
        value: 'specific_learning_disability',
        label: 'Specific learning disability',
      },
      { value: 'emotional_disturbance', label: 'Emotional disturbance' },
      { value: 'intellectual_disability', label: 'Intellectual disability' },
      {
        value: 'speech_language_impairment',
        label: 'Speech or language impairment',
      },
      { value: 'deaf_hard_of_hearing', label: 'Deaf / hard of hearing' },
      { value: 'visual_impairment', label: 'Visual impairment' },
      { value: 'orthopedic_impairment', label: 'Orthopedic impairment' },
      { value: 'other_health_impairment', label: 'Other health impairment' },
      { value: 'multiple_disabilities', label: 'Multiple disabilities' },
    ],
  },
  {
    name: 'Instructional Methods',
    category: 'Education and Skills',
    questionTemplate:
      'Which instructional methods or programs are you trained in?',
    inputType: JobScreeningQuestionInputType.CHECKBOX,
    options: [
      { value: 'aba', label: 'Applied Behavior Analysis (ABA)' },
      { value: 'orton_gillingham', label: 'Orton-Gillingham' },
      { value: 'wilson_reading', label: 'Wilson Reading System' },
      { value: 'structured_literacy', label: 'Structured literacy' },
      { value: 'teacch', label: 'TEACCH' },
      { value: 'pecs', label: 'PECS' },
      { value: 'udl', label: 'Universal Design for Learning (UDL)' },
    ],
  },
  {
    name: 'Behavior Intervention Plans',
    category: 'Experience',
    questionTemplate:
      'Have you written or implemented a Behavior Intervention Plan (BIP)?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Behavior Analysis Certification',
    category: 'Credentials and Certifications',
    questionTemplate: 'Which behavior analysis certification do you hold?',
    inputType: JobScreeningQuestionInputType.RADIO,
    options: [
      { value: 'bcba', label: 'BCBA' },
      { value: 'bcaba', label: 'BCaBA' },
      { value: 'rbt', label: 'RBT' },
      { value: 'none', label: 'None' },
    ],
  },
  {
    name: 'Crisis Intervention Training',
    category: 'Credentials and Certifications',
    questionTemplate:
      'Are you currently certified in a crisis prevention and intervention program such as CPI or PCM?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'CPR and First Aid',
    category: 'Credentials and Certifications',
    questionTemplate: 'Do you hold current CPR and First Aid certification?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Assessment Experience',
    category: 'Experience',
    questionTemplate:
      'Have you administered standardized assessments (such as WJ-IV, WIAT or CELF) for special education eligibility?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'AAC Experience',
    category: 'Experience',
    questionTemplate:
      'Which communication supports have you used with students?',
    inputType: JobScreeningQuestionInputType.CHECKBOX,
    options: [
      { value: 'speech_generating_device', label: 'Speech-generating devices' },
      { value: 'core_vocabulary_board', label: 'Core vocabulary boards' },
      { value: 'picture_exchange', label: 'Picture exchange' },
      { value: 'sign_language', label: 'Sign language' },
      { value: 'none', label: 'None' },
    ],
  },
  {
    name: 'Paraprofessional Supervision',
    category: 'Experience',
    questionTemplate:
      'Have you supervised or directed paraprofessionals or instructional aides?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Personal Care Support',
    category: 'Experience',
    questionTemplate:
      'Are you comfortable assisting students with personal care needs such as toileting, feeding and lifting?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Mandated Reporter Training',
    category: 'Eligibility and Compliance',
    questionTemplate: 'Have you completed mandated reporter training?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Extended School Year',
    category: 'Availability and Preferences',
    questionTemplate:
      'Are you available to work during Extended School Year (ESY) in the summer?',
    inputType: JobScreeningQuestionInputType.BOOLEAN,
  },
  {
    name: 'Service Delivery Mode',
    category: 'Availability and Preferences',
    questionTemplate: 'How would you prefer to deliver services?',
    inputType: JobScreeningQuestionInputType.RADIO,
    options: [
      { value: 'in_person', label: 'In person' },
      { value: 'teletherapy', label: 'Teletherapy' },
      { value: 'hybrid', label: 'Hybrid' },
      { value: 'no_preference', label: 'No preference' },
    ],
  },
  {
    name: 'Position Type',
    category: 'Availability and Preferences',
    questionTemplate: 'Which type of position are you looking for?',
    inputType: JobScreeningQuestionInputType.RADIO,
    options: [
      { value: 'permanent', label: 'Permanent' },
      { value: 'long_term_substitute', label: 'Long-term substitute' },
      { value: 'short_term_substitute', label: 'Day-to-day substitute' },
      { value: 'contract', label: 'Contract' },
    ],
  },
  {
    name: "Driver's License",
    category: 'Eligibility and Compliance',
    questionTemplate:
      "Do you have a valid driver's license and reliable transportation between school sites?",
    inputType: JobScreeningQuestionInputType.BOOLEAN,
    deactivated: true,
  },
];
