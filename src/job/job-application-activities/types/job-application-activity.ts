import { JobApplicationStatusEnum } from '@/job/types';

export enum JobApplicationActivityTypeEnum {
  APPLIED = 'applied',
  STATUS_CHANGED = 'status_changed',
  REVIEWED = 'reviewed',
  NOTE_ADDED = 'note_added',
  NOTE_UPDATED = 'note_updated',
  NOTE_DELETED = 'note_deleted',
}

// Activities shown on the candidate's application timeline. Notes are the
// employer's own and stay hidden.
export const CANDIDATE_TIMELINE_ACTIVITY_TYPES = [
  JobApplicationActivityTypeEnum.APPLIED,
  JobApplicationActivityTypeEnum.REVIEWED,
  JobApplicationActivityTypeEnum.STATUS_CHANGED,
];

export type RecordJobApplicationActivityInput = {
  jobApplicationId: string;
  activityType: JobApplicationActivityTypeEnum;
  description: string;
  // The status the application moved to; only for applied and
  // status_changed activities.
  status?: JobApplicationStatusEnum | null;
  // null when the action isn't done by a logged-in contact (system, admin).
  performedBy?: string | null;
};
