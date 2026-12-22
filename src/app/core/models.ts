export type UserRole = 'Claimant' | 'ClaimsOfficer' | 'Manager';
export type ClaimStatus = 'Submitted' | 'Assigned' | 'UnderAssessment' | 'AwaitingInformation' | 'Approved' | 'Rejected';
export type ClaimType = 'Motor' | 'Property';

export interface UserDto {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  market: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresAtUtc: string;
  user: UserDto;
}

export interface ClaimListItem {
  id: string;
  claimNumber: string;
  claimType: ClaimType;
  policyNumber: string;
  market: string;
  status: ClaimStatus;
  estimatedLoss: number;
  settlementAmount: number | null;
  submittedAtUtc: string;
  claimantName: string;
  assignedToName: string | null;
}

export interface StatusHistoryItem {
  fromStatus: string | null;
  toStatus: string;
  changedBy: string;
  notes: string;
  changedAtUtc: string;
}

export interface InformationRequestItem {
  id: string;
  requestText: string;
  requestedBy: string;
  requestedAtUtc: string;
  responseText: string | null;
  respondedAtUtc: string | null;
}

export interface AssessmentItem {
  decision: string;
  settlementAmount: number;
  notes: string;
  assessedBy: string;
  createdAtUtc: string;
}

export interface ClaimDetail extends ClaimListItem {
  incidentDateUtc: string;
  incidentLocation: string;
  description: string;
  updatedAtUtc: string;
  claimantEmail: string;
  history: StatusHistoryItem[];
  informationRequests: InformationRequestItem[];
  assessments: AssessmentItem[];
}

export interface DashboardSummary {
  totalClaims: number;
  submitted: number;
  assigned: number;
  underAssessment: number;
  awaitingInformation: number;
  approved: number;
  rejected: number;
  outstandingExposure: number;
  approvedSettlement: number;
  officerWorkload: { officerId: string; officerName: string; activeClaims: number }[];
}

export interface CreateClaimRequest {
  claimType: ClaimType;
  policyNumber: string;
  market: string;
  incidentDate: string;
  incidentLocation: string;
  description: string;
  estimatedLoss: number;
}
