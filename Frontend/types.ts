
export enum UserRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  CALLING_TEAM = 'CALLING_TEAM',
  SALES_PERSON = 'SALES_PERSON',
  ACCOUNTS = 'ACCOUNTS',
  AGENT = 'AGENT',
  INSTALLER = 'INSTALLER'
}

export type StateLocation = 'Uttarakhand' | 'Uttar Pradesh';

export enum StepStatus {
  YES = 'YES',
  NO = 'NO',
  LATER = 'LATER',
  ISSUE = 'ISSUE',
  PENDING = 'PENDING'
}

export enum BlockingType {
  RED = 'RED',
  GREEN = 'GREEN'
}

export type ApprovalType = 'PAYMENT_BYPASS' | 'WORKFLOW_OVERRIDE' | 'DISCOUNT_5_10';

export interface ApprovalRequest {
  id: string;
  type: ApprovalType;
  requestedBy: string;
  requestedAt: string;
  details: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface WorkflowStep {
  code: string;
  name: string;
  responsibleRole: string;
  allowedStatuses: StepStatus[];
  blockingType: BlockingType;
  dependencies: string[];
  requiredDocuments: string[];
  isAuditRequired: boolean;
}

export interface ProjectStep {
  stepCode: string;
  status: StepStatus;
  updatedBy: string;
  updatedAt: string;
  notes?: string;
  documents: string[];
}

export interface Material {
  id: string;
  name: string;
  category: string;
  price: number;
  gstPercent: number;
}

export interface MaterialOption {
  id: string;
  materialId: string;
  name: string;
  price?: number;
  ratePerWatt?: number;
}

export interface QuotationLineItem {
  id: string;
  materialId: string;
  optionId?: string;
  quantity: number;
  price: number;
  gstPercent: number;
  total: number;
}

export type DocumentTag = 'KYC' | 'PPA' | 'VA' | 'METER' | 'JIR' | 'OTHER';

export interface ProjectClientFolder {
  localId: string;
  createdAt: string;
  driveFolderId?: string;
}

export interface ProjectDocument {
  id: string;
  stepCode: string;
  tag: DocumentTag;
  fileName: string;
  version: number;
  uploadedBy: string;
  uploadedAt: string;
  driveFileId?: string;
}

export interface Project {
  id: string;
  customerName: string;
  city: string;
  state: StateLocation;
  capacityKW: number;
  currentStepCode: string;
  workflowType: 'LOAN' | 'NON_LOAN' | 'CASH';
  steps: ProjectStep[];
  stepAssignments?: Record<string, string>;
  teamId?: string;
  roleAssignments?: Record<string, string>;
  clientFolder?: ProjectClientFolder;
  documents?: ProjectDocument[];
  quotation: {
    lineItems: QuotationLineItem[];
    systemType?: string;
    lineItemsBySystem?: Record<string, QuotationLineItem[]>;
    structureCharge: 'NORMAL' | 'HIGH' | 'CUSTOM';
    lumpSumCharge: number;
    discountPercent: number;
    isLocked: boolean;
  };
  payments: {
    totalPaid: number;
    milestones: {
      initial10: boolean;
      second80: boolean;
      final10: boolean;
    };
    bypassApproved: boolean;
  };
  pendingRequests: ApprovalRequest[];
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  city: string;
  teamId?: string;
  source: string;
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'LOST';
  createdAt: string;
}

export interface Employee {
  id: string;
  name: string;
  role: UserRole;
  city: string;
  state?: string;
  cities?: string[];
  states?: string[];
  mobile?: string;
  status: 'ACTIVE' | 'INACTIVE';
  category?: string;
  teamIds?: string[];
  agentCategories?: string[];
}

export interface AuditLog {
  id: string;
  projectId: string;
  userId: string;
  userName: string;
  action: string;
  timestamp: string;
  details: string;
}
