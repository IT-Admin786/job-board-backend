// What a data import or export holds: one value per module that has one.
export enum DataTransferTypeEnum {
  CONTACTS = 'contacts',
}

export enum DataTransferStatusEnum {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}
