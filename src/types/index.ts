export type UserRole = 'super_admin' | 'admin' | 'guide' | 'agency';
export type AdminLevel = 'super_admin' | 'admin';

/** Single audit log entry tracking admin actions */
export interface AuditLog {
  id: string;
  adminId: string;
  adminName: string;
  adminEmail: string;
  action: string;
  resource: string;
  resourceId?: string;
  details: string;
  timestamp: string;
}

/** System configuration settings */
export interface SystemSetting {
  id: string;
  key: string;
  value: string | string[] | Record<string, unknown>;
  type: 'text' | 'json' | 'array';
  label: string;
  description: string;
  updatedAt: string;
  updatedBy: string;
}
export type UserStatus = 'pending' | 'approved' | 'rejected' | 'deactivated';
export type AvailabilityStatus = 'available' | 'unavailable';
export type JobStatus = 'open' | 'assigned' | 'completed' | 'cancelled';
export type AllocationStatus = 'applied' | 'pending' | 'offered' | 'confirmed' | 'rejected' | 'declined' | 'expired' | 'completed' | 'cancelled';
export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Guide {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  NIC: string;
  licenseNo: string;
  languages: string[];
  /** Fluency level per language (0–1). E.g. { 'English': 0.9, 'French': 0.6 } */
  fluency?: Record<string, number>;
  specializations: string[];
  district: string;
  /** Districts the guide serves (may be multiple). */
  districts?: string[];
  /** Regions the guide covers. */
  regions?: string[];
  profilePhoto: string;
  bio: string;
  availabilityStatus: AvailabilityStatus;
  totalJobsCompleted: number;
  averageRating: number;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Agency {
  id: string;
  userId: string;
  agencyName: string;
  email: string;
  phone: string;
  registrationNo: string;
  address: string;
  district: string;
  logo: string;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface JobPosting {
  id: string;
  agencyId: string;
  agencyName: string;
  title: string;
  destination: string;
  district: string;
  /** Region classification for suitability scoring. */
  region?: string;
  startDate: Date;
  endDate: Date;
  requiredLanguages: string[];
  requiredSpecializations: string[];
  guidesNeeded: number;
  requirements: string;
  description: string;
  budget: string;
  coverImage: string;
  status: JobStatus;
  responseWindowMinutes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScoreBreakdown {
  fairness: number;      // 0-1, from last-90-day job count
  suitability: number;   // 0-1, language + specialization + district fit
  rating: number;        // 0-1, normalized guide rating
  composite: number;     // 0.6·fairness + 0.25·suitability + 0.15·rating
}

export interface GuideAllocation {
  id: string;
  jobId: string;
  guideId: string;
  agencyId: string;
  guideName?: string;
  agencyName?: string;
  jobTitle?: string;
  status: AllocationStatus;
  allocationDate: Date;
  startDate: Date;
  endDate: Date;
  compositeScore?: number;
  scoreBreakdown?: ScoreBreakdown;
  offerExpiry?: Date;
  offerRound?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Notification {
  id: string;
  recipientId: string;
  recipientRole: UserRole;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link?: string;
  data?: Record<string, unknown>;
  createdAt: Date;
}

export interface BlockedDate {
  id: string;
  guideId: string;
  date: string;
  reason: string;
  createdAt: Date;
}

export interface MatchReasons {
  available: boolean;
  languageMatch: boolean;
  specializationMatch: boolean;
  districtMatch: boolean;
  fairOpportunity: boolean;
}

export interface MatchedGuide extends Guide {
  matchReasons: MatchReasons;
  scoreBreakdown?: ScoreBreakdown;
}

export interface Feedback {
  id: string;
  guideId: string;
  guideName: string;
  allocationId: string;
  jobTitle: string;
  agencyName: string;
  guestName: string;
  guestEmail: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

export interface SystemCheck {
  name: string;
  status: 'pass' | 'fail' | 'loading';
  message: string;
}
