import type {
  ContactImportColumn,
  ContactImportSheetKey,
} from '@/common/data-imports/types';

const TEXT_50 = 'Text, up to 50 characters';
const TEXT_100 = 'Text, up to 100 characters';
const TEXT_255 = 'Text, up to 255 characters';
const TEXT_500 = 'Text, up to 500 characters';
const TEXT_5000 = 'Text, up to 5000 characters';
const DATE = 'Date cell, or text as YYYY-MM-DD';
const EMAIL = 'Email address';
const MOBILE =
  'Digits only, 6-20, no country code or "+" (format the column as Text)';
const CONTACT_TYPE = 'One of: personal, work, unknown (default unknown)';
const LANGUAGE_ABILITY = 'One of: None, Basic, Moderate, Fluent (default None)';

const CONTACT_KEY_COLUMN: ContactImportColumn = {
  heading: 'contact_key',
  required: 'Yes',
  format: TEXT_50,
  example: 'C001',
};

const ADDRESS_COLUMNS: ContactImportColumn[] = [
  { heading: 'label', required: 'Yes', format: TEXT_255, example: 'Home' },
  { heading: 'address_line_1', format: TEXT_255, example: '1 Main St' },
  { heading: 'address_line_2', format: TEXT_255, example: 'Apt 4' },
  { heading: 'city', required: 'Yes', format: TEXT_100, example: 'Austin' },
  { heading: 'state', required: 'Yes', format: TEXT_100, example: 'Texas' },
  { heading: 'state_code', format: 'Text, up to 10 characters', example: 'TX' },
  {
    heading: 'country',
    required: 'Yes',
    format: TEXT_100,
    example: 'United States',
  },
  {
    heading: 'country_code',
    format: 'Text, up to 3 characters (default US)',
    example: 'US',
  },
  {
    heading: 'zip_code',
    required: 'Yes',
    format: 'Text, up to 10 characters',
    example: '73301',
    text: true,
  },
  {
    heading: 'latitude',
    format: 'Number from -90 to 90 (give with longitude)',
    example: '30.2672',
  },
  {
    heading: 'longitude',
    format: 'Number from -180 to 180 (give with latitude)',
    example: '-97.7431',
  },
];

// The columns of each sheet of the contacts workbook, in file order. The
// headings are what the import DTOs read (see ../dto), so the template and
// the export use exactly these.
export const CONTACT_IMPORT_COLUMNS: Record<
  ContactImportSheetKey,
  ContactImportColumn[]
> = {
  contacts: [
    CONTACT_KEY_COLUMN,
    {
      heading: 'role',
      required: 'Yes',
      format: 'One of: candidate, employer',
      example: 'candidate',
    },
    {
      heading: 'first_name',
      required: 'Yes',
      format: TEXT_100,
      example: 'Priya',
    },
    { heading: 'last_name', format: TEXT_100, example: 'Shah' },
    { heading: 'dob', format: DATE, example: '1990-04-03' },
    {
      heading: 'gender',
      format: 'One of: MALE, FEMALE, PREFER_NOT_TO_SAY, OTHER',
      example: 'female',
    },
    {
      heading: 'linkedin_url',
      format: TEXT_500,
      example: 'https://linkedin.com/in/priya-shah',
    },
    {
      heading: 'website_url',
      format: TEXT_500,
      example: 'https://priya.example.com',
    },
    { heading: 'bio', format: TEXT_5000, example: 'Special education teacher' },
    {
      heading: 'school_name',
      required: 'For employers',
      format: TEXT_255,
      example: 'Lincoln High School',
    },
    {
      heading: 'dnd',
      format:
        'yes / no (default no). Do Not Disturb: staff and employers cannot mail or call the contact. An import never turns it off',
      example: 'no',
    },
  ],
  emails: [
    CONTACT_KEY_COLUMN,
    {
      heading: 'email',
      required: 'Yes',
      format: EMAIL,
      example: 'priya.shah@example.com',
    },
    { heading: 'type', format: CONTACT_TYPE, example: 'personal' },
  ],
  phones: [
    CONTACT_KEY_COLUMN,
    {
      heading: 'mobile',
      required: 'Yes',
      format: MOBILE,
      example: '4155550101',
      text: true,
    },
    { heading: 'type', format: CONTACT_TYPE, example: 'personal' },
  ],
  employment: [
    CONTACT_KEY_COLUMN,
    {
      heading: 'school_name',
      required: 'Yes',
      format: TEXT_100,
      example: 'Lincoln High School',
    },
    {
      heading: 'title',
      required: 'Yes',
      format: TEXT_100,
      example: 'Math Teacher',
    },
    { heading: 'employer_name', format: TEXT_100, example: 'Austin ISD' },
    { heading: 'employer_address_line_1', format: TEXT_255 },
    { heading: 'employer_address_line_2', format: TEXT_255 },
    { heading: 'employer_city', format: TEXT_100 },
    { heading: 'employer_state', format: TEXT_100 },
    {
      heading: 'employer_zipcode',
      format: 'Text, up to 10 characters',
      example: '73301',
      text: true,
    },
    { heading: 'employer_mobile', format: MOBILE, text: true },
    { heading: 'employer_email', format: EMAIL },
    { heading: 'supervisor_name', format: TEXT_100 },
    { heading: 'supervisor_mobile', format: MOBILE, text: true },
    { heading: 'supervisor_email', format: EMAIL },
    {
      heading: 'from_date',
      required: 'Yes',
      format: DATE,
      example: '2015-08-01',
    },
    { heading: 'to_date', format: DATE, example: '2019-06-30' },
    {
      heading: 'currently_working',
      format: 'yes / no (default no)',
      example: 'no',
    },
    {
      heading: 'can_contact_employer',
      format: 'yes / no (default yes)',
      example: 'yes',
    },
    { heading: 'reason_for_leaving', format: TEXT_5000 },
    { heading: 'description', format: TEXT_5000 },
  ],
  educations: [
    CONTACT_KEY_COLUMN,
    {
      heading: 'education_level',
      required: 'Yes',
      format: 'One of: Graduate, Undergraduate, High School, GED',
      example: 'Graduate',
    },
    { heading: 'school_type', format: TEXT_100 },
    {
      heading: 'name_of_school',
      required: 'Yes',
      format: TEXT_255,
      example: 'University of Texas',
    },
    { heading: 'address', format: TEXT_255 },
    { heading: 'state', format: TEXT_100, example: 'Texas' },
    { heading: 'graduation_date', format: DATE, example: '2012-05-15' },
    {
      heading: 'is_currently_pursuing',
      format: 'yes / no (default no)',
      example: 'no',
    },
    { heading: 'degree', format: TEXT_100, example: 'M.Ed.' },
    { heading: 'gpa', format: 'Number from 0 to 10', example: '3.8' },
  ],
  certifications: [
    CONTACT_KEY_COLUMN,
    {
      heading: 'certification_area',
      required: 'Yes',
      format: TEXT_255,
      example: 'Special Education',
    },
    { heading: 'certificate_id', format: TEXT_255, example: 'TX-123456' },
    { heading: 'issue_date', format: DATE, example: '2016-01-10' },
    { heading: 'expiration_date', format: DATE, example: '2026-01-10' },
    {
      heading: 'does_not_expire',
      format: 'yes / no (default no)',
      example: 'no',
    },
    { heading: 'address', format: TEXT_255 },
  ],
  languages: [
    CONTACT_KEY_COLUMN,
    {
      heading: 'language_name',
      required: 'Yes',
      format: TEXT_255,
      example: 'Spanish',
    },
    {
      heading: 'speaking_ability',
      format: LANGUAGE_ABILITY,
      example: 'Fluent',
    },
    {
      heading: 'reading_ability',
      format: LANGUAGE_ABILITY,
      example: 'Moderate',
    },
    { heading: 'writing_ability', format: LANGUAGE_ABILITY, example: 'Basic' },
  ],
  addresses: [CONTACT_KEY_COLUMN, ...ADDRESS_COLUMNS],
  references: [
    CONTACT_KEY_COLUMN,
    {
      heading: 'first_name',
      required: 'Yes',
      format: TEXT_100,
      example: 'Priya',
    },
    {
      heading: 'last_name',
      required: 'Yes',
      format: TEXT_100,
      example: 'Shah',
    },
    {
      heading: 'title',
      required: 'Yes',
      format: TEXT_100,
      example: 'Math Teacher',
    },
    {
      heading: 'relationship',
      required: 'Yes',
      format: TEXT_255,
      example: 'Supervisor',
    },
    {
      heading: 'email',
      required: 'Yes',
      format: EMAIL,
      example: 'priya.shah@example.com',
    },
    {
      heading: 'mobile',
      required: 'Yes',
      format: MOBILE,
      example: '4155550101',
      text: true,
    },
    {
      heading: 'from_date',
      required: 'Yes',
      format: DATE,
      example: '2015-08-01',
    },
    {
      heading: 'to_date',
      required: 'Yes',
      format: DATE,
      example: '2019-06-30',
    },
    { heading: 'reference_letter', format: TEXT_500 },
    ...ADDRESS_COLUMNS,
  ],
};
