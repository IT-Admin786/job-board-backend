// pending: waiting for (another) attempt. retained: kept because a contact
// still uses the image; set back to pending when a contact stops using it.
// deleting: claimed by the worker until next_attempt_at (its lease); a row
// left here by a crash is claimed again once the lease ends. deleted: the
// file is gone; kept so the url can't be assigned again.
export enum ProfileImageCleanupStatusEnum {
  PENDING = 'pending',
  RETAINED = 'retained',
  DELETING = 'deleting',
  DELETED = 'deleted',
}
