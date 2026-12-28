export type Role = 'admin' | 'staff' | 'processor' | 'agent' | 'accountant' | string;

export type AccountStatus = 'active' | 'inactive';

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Follow-up'
  | 'Interested'
  | 'Qualified'
  | 'Application Started'
  | 'Converted'
  | 'Lost';

export type LeadSource =
  | 'Website'
  | 'Referral'
  | 'Facebook'
  | 'Instagram'
  | 'WhatsApp'
  | 'Walk-in'
  | 'Advertisement'
  | 'Education Expo'
  | 'Other';

export type ApplicationStatus =
  | 'Draft'
  | 'Documents Pending'
  | 'Ready for Submission'
  | 'Submitted'
  | 'Under Review'
  | 'Conditional Offer'
  | 'Unconditional Offer'
  | 'Visa Processing'
  | 'Visa Approved'
  | 'Visa Rejected'
  | 'Completed'
  | 'Withdrawn';

export type DocumentCategory =
  | 'Passport'
  | 'CNIC'
  | 'Academic Certificates'
  | 'Transcripts'
  | 'English Test'
  | 'CV'
  | 'Statement of Purpose'
  | 'Recommendation Letter'
  | 'Financial Documents'
  | 'Offer Letter'
  | 'Visa Documents'
  | 'Other';

export type DocumentStatus = 'Required' | 'Uploaded' | 'Under Review' | 'Verified' | 'Rejected';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  phone?: string;
  liveLocation?: string;
  consultantId?: string;
  consultantName?: string;
  referralNumber?: string;
  office?: string;
  accessibleTabs?: string[];
  rating?: number;
  ratingFeedback?: string;
}

export interface Staff extends User {
  role: 'staff' | 'processor' | 'agent' | 'accountant' | 'admin' | string;
  phone: string;
  office: string;
  city: string;
  designation: string;
  referralNumber: string; // e.g. AICD000001
  status: AccountStatus;
  joiningDate: string;
  liveLocation?: string;
  consultantId?: string;
  consultantName?: string;
  accessibleTabs?: string[];
  rating?: number;
  ratingFeedback?: string;
  userId?: string;
}

export interface Admin extends User {
  role: 'admin';
  phone?: string;
}

export interface Program {
  id: string;
  name: string;
  degree: 'Bachelor' | 'Master' | 'PhD' | 'Diploma';
  duration: string;
  tuitionFee: string;
  applicationFee: string;
  intake: string;
  requirements: string[];
}

export interface University {
  id: string;
  name: string;
  country: string;
  city: string;
  campus: string;
  website: string;
  logo: string;
  ranking: number;
  description: string;
  programs: Program[];
  intake: string;
  applicationFee: string;
  tuitionFee: string;
  requirements: string[];
  processingTime: string;
  status: AccountStatus;
}

export interface PassportInfo {
  passportNumber: string;
  issueCountry: string;
  expiryDate: string;
}

export interface AcademicInfo {
  highestQualification: string;
  institution: string;
  gpaOrPercentage: string;
  passingYear: string;
  englishTestName?: string;
  englishScore?: string;
}

export interface VisaInfo {
  visaType: string;
  appliedDate?: string;
  appointmentDate?: string;
  status: string;
  remarks?: string;
}

export interface Note {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  preferredUniversity: string;
  visaType: string;
  applicationId?: string;
  applicationStatus?: ApplicationStatus;
  forwardedToProcessor?: boolean;
  referralNumber: string; // Links to Staff referral code e.g. AICD000001
  assignedStaffId: string;
  staffName?: string;
  registeredDate: string;
  lastActivity: string;

  // Detailed client info
  passport?: PassportInfo;
  academic?: AcademicInfo;
  preferredDestination?: string;
  preferredUniversitiesList?: string[];
  visaInfo?: VisaInfo;
  intakePlanning?: string;
  platform?: string;
  campaignName?: string;
  metaLeadId?: string;
  inboxUrl?: string;
  notes?: Note[];
  cnic?: string;
  passportNumber?: string;
  approvalStatus?: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  consentStatus?: 'NOT_PREPARED' | 'PENDING_STUDENT' | 'AGREED';
  consentAgreement?: {
    agreementDate: string;
    referenceNumber: string;
    country: string;
    totalFee: number;
    initialPayment: number;
    secondPayment: number;
    thirdPayment: number;
    preparedByName?: string;
    preparedAt?: string;
  };
  consentProof?: {
    readCarefully: boolean;
    agreedToFeesAndTerms: boolean;
    confirmedAccuracyAndSigned: boolean;
    agreedAt?: string;
    ipAddress?: string;
    userAgent?: string;
  };
  totalFee?: number;
  paidFee?: number;
  paymentStatus?: string;
  paymentMethod?: string;
  feeDueDate?: string;
  nextInstallmentAmount?: number;
  paymentHistory?: {
    id: string;
    amount: number;
    method: string;
    status: string;
    date: string;
    recordedBy?: string;
    remarks?: string;
  }[];
}

export type LeadPriority = 'HOT' | 'WARM' | 'COLD';

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  interestedUniversity: string;
  interestedProgram: string;
  source: LeadSource;
  assignedStaffId: string;
  status: LeadStatus;
  createdDate: string;
  lastFollowUp: string;
  qualification?: string;
  cgpaOrPercentage?: string;
  intakePlanning?: string;
  platform?: string;
  campaignName?: string;
  formName?: string;
  sheetName?: string;
  metaLeadId?: string;
  inboxUrl?: string;
  notes?: Note[];
  priority?: LeadPriority;
  nextFollowUpDate?: string;
  checklist?: { [key: string]: boolean };
}

export interface SheetAssignment {
  id?: string;
  sheetName: string;
  country?: string;
  assignedStaffId: string;
  assignedStaffName: string;
  assignedReferralNumber: string;
  autoAssignNewLeads: boolean;
  assignedDate?: string;
}

export interface Application {
  id: string; // APP-2026-0001
  applicationId?: string;
  studentId: string;
  studentName: string;
  staffId: string;
  staffName: string;
  referralNumber: string;
  universityId: string;
  universityName: string;
  programName: string;
  country: string;
  intake: string;
  visaType: string;
  submittedDate?: string;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
  notes?: Note[];
}

export interface DocumentItem {
  id: string;
  applicationId: string;
  studentId: string;
  studentName: string;
  category: DocumentCategory;
  name: string;
  size: string;
  status: DocumentStatus;
  uploadedAt?: string;
  fileUrl?: string;
}

export interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: Role;
  receiverId: string;
  receiverName: string;
  receiverRole?: Role;
  subject: string;
  content: string;
  sentAt: string;
  isRead: boolean;
}

export interface Activity {
  id: string;
  entityType: 'Application' | 'Lead' | 'Student' | 'Document' | 'Staff';
  entityId: string;
  actorId: string;
  actorName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  type: 'info' | 'success' | 'warning' | 'error';
  metadata?: any;
  link?: string;
}
