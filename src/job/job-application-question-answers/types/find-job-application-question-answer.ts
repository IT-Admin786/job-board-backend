export interface JobApplicationQuestionAnswerFindOne {
  jobApplicationId: string;
  jobScreeningQuestionId: string;
  // Only set for checkbox questions, which take one answer per checked option.
  answerValue?: string;
}
