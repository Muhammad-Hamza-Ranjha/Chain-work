import type { Timestamp } from "firebase/firestore";

export const COLLECTIONS = {
  users: "users",
  gigs: "gigs",
  contracts: "contracts",
  reviews: "reviews",
  fraudAlerts: "fraudAlerts",
  kycSubmissions: "kycSubmissions",
  adminAuditLog: "adminAuditLog",
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

export type UserRole = "freelancer" | "client" | "admin" | "banned";
export type KycStatus = "pending" | "submitted" | "approved" | "rejected";

export interface User {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  walletAddress: string | null;
  kycStatus: KycStatus;
  fraudScore: number;
  profileImage: string | null;
  bio: string | null;
  skills?: string[];
  rating?: number;
  completionRate?: number;
  portfolioUrls?: string[];
  companyName?: string | null;
  preferredBudget?: number | null;
  /**
   * Optional E.164-ish phone number. Edited via /freelancer/profile or
   * /client/profile — not used in any flow yet, purely contact info.
   */
  phoneNumber?: string | null;
  /**
   * Mirror of Firebase Auth's emailVerified flag, snapshotted at signup
   * and again whenever the email changes. Source of truth lives in
   * Firebase Auth — read that for live status.
   */
  emailVerified?: boolean;
  /**
   * Captured when an admin promotes this user via /admin/users. On
   * demotion the user is reverted to this role (falls back to "client"
   * if absent — e.g. for the seeded admin). Never "admin" or "banned".
   */
  previousRole?: "freelancer" | "client" | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type GigStatus = "draft" | "published" | "unpublished";

export interface Gig {
  id: string;
  freelancerId: string;
  freelancerName: string;
  freelancerAvatar: string | null;
  freelancerRating: number;
  title: string;
  description: string;
  category: string;
  pricingBasic: number;
  pricingStandard: number;
  pricingPremium: number;
  deliveryDays: number;
  status: GigStatus;
  skills: string[];
  thumbnailUrl: string | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type ContractStatus =
  | "draft"
  | "active"
  | "delivered"
  | "disputed"
  | "completed"
  | "cancelled";

export interface Contract {
  id: string;
  clientId: string;
  freelancerId: string;
  clientName: string;
  clientAvatar: string | null;
  freelancerName: string;
  freelancerAvatar: string | null;
  gigId: string | null;
  gigTitle: string | null;
  title: string;
  totalAmount: number;
  status: ContractStatus;
  mockTxHash: string | null;
  escrowFunded: boolean;
  /**
   * Timestamp of the first transition into "disputed" status. Stays
   * populated even after the dispute is resolved so the dashboard can
   * still measure SLA against the original open time.
   */
  disputeOpenedAt?: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type MilestoneStatus =
  | "pending"
  | "delivered"
  | "approved"
  | "disputed"
  | "completed";

export interface Milestone {
  id: string;
  description: string;
  amount: number;
  deadline: Timestamp;
  status: MilestoneStatus;
  deliveryEvidence: string | null;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type ContractTransactionType =
  | "escrow_fund"
  | "milestone_release"
  | "refund";

export interface ContractTransaction {
  id: string;
  milestoneId: string | null;
  amount: number;
  type: ContractTransactionType;
  mockHash: string;
  createdAt: Timestamp;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string | null;
  content: string;
  readAt: Timestamp | null;
  createdAt: Timestamp;
}

export interface Review {
  id: string;
  reviewerId: string;
  reviewerName: string;
  reviewerAvatar: string | null;
  revieweeId: string;
  revieweeName: string;
  revieweeAvatar: string | null;
  contractId: string;
  contractTitle: string;
  gigId: string | null;
  rating: number;
  comment: string;
  createdAt: Timestamp;
}

export type FraudAlertStatus = "open" | "reviewed" | "dismissed" | "confirmed";

export interface FraudAlert {
  id: string;
  userId: string;
  userName: string;
  riskScore: number;
  detectedPattern: string;
  status: FraudAlertStatus;
  createdAt: Timestamp;
}

export type KycSubmissionStatus = "pending" | "approved" | "rejected";

export type KycDocumentType =
  | "passport"
  | "national_id"
  | "drivers_license";

export interface KycSubmission {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: UserRole;
  userFraudScore: number;
  documentUrl: string;
  documentPublicId: string;
  documentType: KycDocumentType;
  status: KycSubmissionStatus;
  reviewedById: string | null;
  reviewedAt: Timestamp | null;
  rejectionReason: string | null;
  createdAt: Timestamp;
}

/**
 * Plain-object versions of the Firestore documents above, safe to pass from
 * Server Components to Client Components. Every `Timestamp` field becomes a
 * `number` (epoch milliseconds). Build these with the helpers in
 * `@/lib/firebase/serialize`.
 */

export type SerializedUser = Omit<User, "createdAt" | "updatedAt"> & {
  createdAt: number;
  updatedAt: number;
};

export type SerializedGig = Omit<Gig, "createdAt" | "updatedAt"> & {
  createdAt: number;
  updatedAt: number;
};

export type SerializedContract = Omit<
  Contract,
  "createdAt" | "updatedAt" | "disputeOpenedAt"
> & {
  createdAt: number;
  updatedAt: number;
  disputeOpenedAt: number | null;
};

export type SerializedMilestone = Omit<
  Milestone,
  "deadline" | "createdAt" | "updatedAt"
> & {
  deadline: number;
  createdAt: number;
  updatedAt: number;
};

export type SerializedContractTransaction = Omit<
  ContractTransaction,
  "createdAt"
> & {
  createdAt: number;
};

export type SerializedMessage = Omit<Message, "readAt" | "createdAt"> & {
  readAt: number | null;
  createdAt: number;
};

export type SerializedReview = Omit<Review, "createdAt"> & {
  createdAt: number;
};

export type SerializedKycSubmission = Omit<
  KycSubmission,
  "reviewedAt" | "createdAt"
> & {
  reviewedAt: number | null;
  createdAt: number;
};

export type AdminAuditAction = "promote_admin" | "demote_admin";

export interface AdminAuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  targetId: string;
  targetName: string;
  action: AdminAuditAction;
  timestamp: Timestamp;
}

export type SerializedAdminAuditLogEntry = Omit<
  AdminAuditLogEntry,
  "timestamp"
> & {
  timestamp: number;
};
