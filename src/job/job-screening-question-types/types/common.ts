export enum JobScreeningQuestionInputType {
  BOOLEAN = 'boolean',
  DATE = 'date',
  NUMERIC = 'numeric',
  RADIO = 'radio',
  CHECKBOX = 'checkbox',
}

// Input types whose answers are picked from a list of options.
export const OPTION_INPUT_TYPES: JobScreeningQuestionInputType[] = [
  JobScreeningQuestionInputType.RADIO,
  JobScreeningQuestionInputType.CHECKBOX,
];
