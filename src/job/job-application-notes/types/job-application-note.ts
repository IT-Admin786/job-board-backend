export type CreateJobApplicationNoteInput = {
  jobApplicationId: string;
  note: string;
  createdBy: string;
};

export type UpdateJobApplicationNoteInput = {
  note: string;
  updatedBy: string;
};
