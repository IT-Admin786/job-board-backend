export enum JobApplicationActivityTypeEnum {
  APPLIED = 'applied',
  STATUS_CHANGED = 'status_changed',
  REVIEWED = 'reviewed',
  NOTE_ADDED = 'note_added',
  NOTE_UPDATED = 'note_updated',
  NOTE_DELETED = 'note_deleted',
}

export type RecordJobApplicationActivityInput = {
  jobApplicationId: string;
  activityType: JobApplicationActivityTypeEnum;
  description: string;
  // null when the action isn't done by a logged-in contact (system, admin).
  performedBy?: string | null;
  metadata?: Record<string, unknown> | null;
};
