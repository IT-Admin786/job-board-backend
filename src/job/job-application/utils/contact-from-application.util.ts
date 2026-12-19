import { CreateContactAddressDto } from '@/auth/contact-addresses/dto';
import { UpsertManyContactCertificationsDto } from '@/auth/contact-certifications/dto';
import { UpsertManyContactEducationsDto } from '@/auth/contact-educations/dto';
import { UpsertManyContactEmploymentHistoriesDto } from '@/auth/contact-employment-histories/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { DateFormat, isString, safeDateFormat } from '@/shared/utils';

// Label of the contact address copied from a job application's address.
export const APPLICATION_ADDRESS_LABEL = 'Permanent Address';

// Maps a job application's educations, employment histories,
// certifications and address to the items of the contact upsertMany DTOs, used when a
// contact is created from the application.

export function toContactEducations(
  application: Pick<JobApplicationEntity, 'educations'>,
): UpsertManyContactEducationsDto['educations'] {
  return (application.educations ?? []).map((education) => ({
    educationLevel: education.educationLevel,
    nameOfSchool: education.nameOfSchool,
    typeOfSchoolId: education.typeOfSchoolId,
    degree: education.degree,
    gpa: education.gpa,
    address: education.address,
    state: education.state,
    graduationDate: safeDateFormat(education.graduationDate, DateFormat.DATE),
    isCurrentlyPersuing: education.isCurrentlyPersuing,
  }));
}

// A history without a valid fromDate is left out: the contact's fromDate is
// required.
export function toContactEmploymentHistories(
  application: Pick<JobApplicationEntity, 'employmentHistories'>,
): UpsertManyContactEmploymentHistoriesDto['employmentHistories'] {
  const employmentHistories: UpsertManyContactEmploymentHistoriesDto['employmentHistories'] =
    [];

  for (const employmentHistory of application.employmentHistories ?? []) {
    const fromDate = safeDateFormat(
      employmentHistory.fromDate,
      DateFormat.DATE,
    );

    if (!isString(fromDate)) {
      continue;
    }

    employmentHistories.push({
      schoolId: employmentHistory.schoolId,
      schoolName: employmentHistory.schoolName,
      title: employmentHistory.title,
      employerName: employmentHistory.employerName,
      employerAddressLine1: employmentHistory.employerAddressLine1,
      employerAddressLine2: employmentHistory.employerAddressLine2,
      employerCity: employmentHistory.employerCity,
      employerState: employmentHistory.employerState,
      employerZipcode: employmentHistory.employerZipcode,
      employerMobile: employmentHistory.employerMobile,
      employerEmail: employmentHistory.employerEmail,
      supervisorName: employmentHistory.supervisorName,
      supervisorMobile: employmentHistory.supervisorMobile,
      supervisorEmail: employmentHistory.supervisorEmail,
      fromDate,
      toDate: safeDateFormat(employmentHistory.toDate, DateFormat.DATE),
      currentlyWorking: employmentHistory.currentlyWorking,
      canContactEmployer: employmentHistory.canContactEmployer,
      reasonForLeaving: employmentHistory.reasonForLeaving,
      description: employmentHistory.description,
    });
  }

  return employmentHistories;
}

export function toContactCertifications(
  application: Pick<JobApplicationEntity, 'certifications'>,
): UpsertManyContactCertificationsDto['certifications'] {
  return (application.certifications ?? []).map((certification) => ({
    certificationAreaId: certification.certificationAreaId ?? undefined,
    certificationArea: certification.certificationArea,
    certificateId: certification.certificateId,
    issueDate: safeDateFormat(certification.issueDate, DateFormat.DATE),
    expirationDate: safeDateFormat(
      certification.expirationDate,
      DateFormat.DATE,
    ),
    doesNotExpire: certification.doesNotExpire,
    address: certification.address,
  }));
}

// Null when the application has no address.
export function toContactAddress(
  application: Pick<JobApplicationEntity, 'address'>,
  contactId: string,
): CreateContactAddressDto | null {
  const { address } = application;

  if (address == null) {
    return null;
  }

  // Stored as [longitude, latitude].
  const [longitude, latitude] = address.location?.coordinates ?? [];

  return {
    contactId,
    label: APPLICATION_ADDRESS_LABEL,
    addressLine1: address.addressLine1 ?? undefined,
    addressLine2: address.addressLine2 ?? undefined,
    country: address.country,
    countryCode: address.countryCode,
    state: address.state,
    stateCode: address.stateCode ?? undefined,
    city: address.city,
    zipCode: address.zipCode,
    latitude,
    longitude,
  };
}
