import { BlockingType, Project, ProjectStep, StepStatus, WorkflowStep } from '../types';

export type WorkflowId = 'NON_LOAN' | 'LOAN' | 'CASH';

export interface EngineWorkflowStep {
  step_code: string;
  step_name: string;
  responsible_role: string;
  allowed_statuses: StepStatus[];
  blocking_type: BlockingType;
  dependency_steps: string[];
  required_documents: string[];
  audit_required: true;
}

function toUiStep(s: EngineWorkflowStep): WorkflowStep {
  return {
    code: s.step_code,
    name: s.step_name,
    responsibleRole: s.responsible_role,
    allowedStatuses: s.allowed_statuses,
    blockingType: s.blocking_type,
    dependencies: s.dependency_steps,
    requiredDocuments: s.required_documents,
    isAuditRequired: s.audit_required
  };
}

const NON_LOAN_WORKFLOW: EngineWorkflowStep[] = [
  {
    step_code: 'REG',
    step_name: 'Registration & Portal Upload',
    responsible_role: 'Agent-1',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: [],
    required_documents: ['KYC', 'Property Papers'],
    audit_required: true
  },
  {
    step_code: 'VA_UPLOAD',
    step_name: 'VA Upload',
    responsible_role: 'Agent-2',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.GREEN,
    dependency_steps: ['REG'],
    required_documents: ['VA_Form'],
    audit_required: true
  },
  {
    step_code: 'UPCL_PPA',
    step_name: 'UPCL PPA',
    responsible_role: 'Agent-2',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['REG'],
    required_documents: ['PPA_Draft'],
    audit_required: true
  },
  {
    step_code: 'NOTARY',
    step_name: 'Notary',
    responsible_role: 'Agent-3',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.GREEN,
    dependency_steps: ['UPCL_PPA'],
    required_documents: ['Notarized_PPA'],
    audit_required: true
  },
  {
    step_code: 'METER_RECEIPT',
    step_name: 'Meter Receipt',
    responsible_role: 'Agent-3',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['VA_UPLOAD', 'UPCL_PPA'],
    required_documents: ['Meter_Receipt'],
    audit_required: true
  },
  {
    step_code: 'METER_INSTALL',
    step_name: 'Meter Installation',
    responsible_role: 'Agent-3',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['METER_RECEIPT'],
    required_documents: ['Meter_Install_Photo'],
    audit_required: true
  },
  {
    step_code: 'PAY_10',
    step_name: '10% Payment Verification',
    responsible_role: 'Agent-4',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['REG'],
    required_documents: ['Payment_Receipt'],
    audit_required: true
  },
  {
    step_code: 'DISPATCH',
    step_name: 'Material Dispatch',
    responsible_role: 'Agent-5',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PAY_10'],
    required_documents: ['Delivery_Challan'],
    audit_required: true
  },
  {
    step_code: 'INSTALL',
    step_name: 'System Installation',
    responsible_role: 'Agent-5',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['DISPATCH', 'METER_INSTALL'],
    required_documents: ['Install_Photo'],
    audit_required: true
  },
  {
    step_code: 'JIR',
    step_name: 'Inspection & JIR',
    responsible_role: 'Agent-6',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['INSTALL'],
    required_documents: ['JIR_Report'],
    audit_required: true
  }
];

const LOAN_WORKFLOW: EngineWorkflowStep[] = [
  {
    step_code: 'LEAD',
    step_name: 'Lead Source / Lead ID',
    responsible_role: 'Calling-Team',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: [],
    required_documents: [],
    audit_required: true
  },
  {
    step_code: 'CUSTOMER_INFO',
    step_name: 'Customer Information',
    responsible_role: 'Calling-Team',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['LEAD'],
    required_documents: [],
    audit_required: true
  },
  {
    step_code: 'SITE_SURVEY',
    step_name: 'Site Survey / Documents Collected (Drive)',
    responsible_role: 'Sales',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['CUSTOMER_INFO'],
    required_documents: ['KYC', 'Address Proof', 'E-Bill', 'Site Photos'],
    audit_required: true
  },
  {
    step_code: 'REG_DONE',
    step_name: 'Registration Done',
    responsible_role: 'Agent-1',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['SITE_SURVEY'],
    required_documents: [],
    audit_required: true
  },
  {
    step_code: 'LOAN_DISBURSE_VERIFY',
    step_name: 'Loan Disbursement Verification',
    responsible_role: 'Agent-1',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['REG_DONE'],
    required_documents: ['Loan_Disbursement_Proof'],
    audit_required: true
  },
  {
    step_code: 'PPA_VA_PREP',
    step_name: 'PPA / VA Prepared',
    responsible_role: 'Agent-2',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['LOAN_DISBURSE_VERIFY'],
    required_documents: ['PPA_Draft', 'VA_Form'],
    audit_required: true
  },
  {
    step_code: 'PPA_VA_NOTARY',
    step_name: 'PPA / VA Notary Done',
    responsible_role: 'Agent-3',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PPA_VA_PREP'],
    required_documents: ['Notarized_PPA'],
    audit_required: true
  },
  {
    step_code: 'VA_PORTAL_UPLOAD',
    step_name: 'VA / Portal Uploaded',
    responsible_role: 'Agent-1',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.GREEN,
    dependency_steps: ['PPA_VA_NOTARY'],
    required_documents: ['VA_Portal_Screenshot'],
    audit_required: true
  },
  {
    step_code: 'PPA_SIGNED_UPCL',
    step_name: 'PPA Signed Document Received from UPCL',
    responsible_role: 'Agent-3',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PPA_VA_NOTARY'],
    required_documents: ['UPCL_PPA_Signed'],
    audit_required: true
  },
  {
    step_code: 'PPA_SAVED',
    step_name: 'PPA Saved in Client Folder',
    responsible_role: 'Agent-2',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PPA_SIGNED_UPCL'],
    required_documents: ['PPA_Filed'],
    audit_required: true
  },
  {
    step_code: 'METER_PAPER',
    step_name: 'Meter Paper Ready',
    responsible_role: 'Agent-2',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.GREEN,
    dependency_steps: ['PPA_SAVED'],
    required_documents: ['Meter_Papers'],
    audit_required: true
  },
  {
    step_code: 'DISPATCH',
    step_name: 'Material Dispatch',
    responsible_role: 'Agent-5',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['LOAN_DISBURSE_VERIFY', 'METER_PAPER'],
    required_documents: ['Delivery_Challan'],
    audit_required: true
  },
  {
    step_code: 'LOAN_INST2_VERIFY',
    step_name: 'Second Loan Installment Payment Verification',
    responsible_role: 'Accounts',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.GREEN,
    dependency_steps: ['DISPATCH'],
    required_documents: ['Loan_Installment_2_Proof'],
    audit_required: true
  },
  {
    step_code: 'PLANT_INSTALL',
    step_name: 'Plant Installation (Capture Technician Name in Remarks)',
    responsible_role: 'Agent-5',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['DISPATCH'],
    required_documents: ['Install_Photo'],
    audit_required: true
  },
  {
    step_code: 'PLANT_INSPECTION',
    step_name: 'Plant Inspection',
    responsible_role: 'Agent-5',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PLANT_INSTALL'],
    required_documents: ['Inspection_Photos'],
    audit_required: true
  },
  {
    step_code: 'METER_RECEIPT',
    step_name: 'Meter Receipt Generated',
    responsible_role: 'Agent-3',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PLANT_INSPECTION', 'METER_PAPER'],
    required_documents: ['Meter_Receipt'],
    audit_required: true
  },
  {
    step_code: 'METER_INSTALL',
    step_name: 'Meter Installation',
    responsible_role: 'Agent-3',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['METER_RECEIPT'],
    required_documents: ['Meter_Install_Photo'],
    audit_required: true
  },
  {
    step_code: 'JIR_DETAIL',
    step_name: 'JIR Detail Status',
    responsible_role: 'Agent-6',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['METER_INSTALL'],
    required_documents: ['JIR_Details'],
    audit_required: true
  },
  {
    step_code: 'LOAN_PAY_VERIFY',
    step_name: 'Loan Payment Verification',
    responsible_role: 'Accounts',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['JIR_DETAIL'],
    required_documents: ['Loan_Payment_Verification'],
    audit_required: true
  },
  {
    step_code: 'JIR_SUBMIT',
    step_name: 'JIR Submission',
    responsible_role: 'Agent-6',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['LOAN_PAY_VERIFY'],
    required_documents: ['JIR_Report'],
    audit_required: true
  },
  {
    step_code: 'FINAL_LOAN_PAY',
    step_name: 'Final Payment Status Update (Loan)',
    responsible_role: 'Accounts',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['JIR_SUBMIT'],
    required_documents: ['Final_Loan_Payment_Proof'],
    audit_required: true
  }
];

// Cash Payment Process Execution (defaults applied): all RED except PPA_SAVED (GREEN)
const CASH_WORKFLOW: EngineWorkflowStep[] = [
  {
    step_code: 'LEAD',
    step_name: 'Lead Source / Lead ID',
    responsible_role: 'Calling-Team',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: [],
    required_documents: [],
    audit_required: true
  },
  {
    step_code: 'CUSTOMER_INFO',
    step_name: 'Customer Information',
    responsible_role: 'Calling-Team',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['LEAD'],
    required_documents: [],
    audit_required: true
  },
  {
    step_code: 'PPA_VA_PREP',
    step_name: 'PPA / VA Prepared',
    responsible_role: 'Agent-2',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['REG_DONE'],
    required_documents: ['PPA_Draft', 'VA_Form'],
    audit_required: true
  },
  {
    step_code: 'PPA_VA_NOTARY',
    step_name: 'PPA / VA Notary Done',
    responsible_role: 'Agent-3',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PPA_VA_PREP'],
    required_documents: ['Notarized_PPA'],
    audit_required: true
  },
  {
    step_code: 'VA_PORTAL_UPLOAD',
    step_name: 'VA / Portal Uploaded',
    responsible_role: 'Agent-1',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PPA_VA_NOTARY'],
    required_documents: ['VA_Portal_Screenshot'],
    audit_required: true
  },
  {
    step_code: 'PPA_SIGNED_UPCL',
    step_name: 'PPA Signed Document Received from UPCL',
    responsible_role: 'Agent-3',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PPA_VA_NOTARY'],
    required_documents: ['UPCL_PPA_Signed'],
    audit_required: true
  },
  {
    step_code: 'PPA_SAVED',
    step_name: 'PPA Saved in Client Folder',
    responsible_role: 'Agent-2',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.GREEN,
    dependency_steps: ['PPA_SIGNED_UPCL'],
    required_documents: ['PPA_Filed'],
    audit_required: true
  },
  {
    step_code: 'PAY_10',
    step_name: 'Advance Payment Verified – 10%',
    responsible_role: 'Accounts',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['CUSTOMER_INFO'],
    required_documents: ['Payment_Receipt'],
    audit_required: true
  },
  {
    step_code: 'PAY_60',
    step_name: 'Second Payment Verified – 60% (Accounts)',
    responsible_role: 'Accounts',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['REG_DONE'],
    required_documents: ['Payment_Receipt'],
    audit_required: true
  },
  {
    step_code: 'SITE_SURVEY',
    step_name: 'Site Survey Done / Documents Collected',
    responsible_role: 'Sales',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PAY_10'],
    required_documents: ['Aadhaar', 'PAN', 'E-Bill', 'Bank Passbook', 'Site Photos', 'Google Location'],
    audit_required: true
  },
  {
    step_code: 'REG_DONE',
    step_name: 'Registration Done',
    responsible_role: 'Agent-1',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['SITE_SURVEY'],
    required_documents: ['KYC'],
    audit_required: true
  },
  {
    step_code: 'METER_PAPER',
    step_name: 'Meter Paper Ready',
    responsible_role: 'Agent-2',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.GREEN,
    dependency_steps: ['PPA_SIGNED_UPCL'],
    required_documents: ['Meter_Papers'],
    audit_required: true
  },
  {
    step_code: 'DISPATCH',
    step_name: 'Material Dispatch',
    responsible_role: 'Agent-5',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PAY_10'],
    required_documents: ['Delivery_Challan'],
    audit_required: true
  },
  {
    step_code: 'INSTALL_DATE',
    step_name: 'Plant Installation Date',
    responsible_role: 'Agent-5',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['DISPATCH'],
    required_documents: ['Installation_Schedule'],
    audit_required: true
  },
  {
    step_code: 'PLANT_INSPECTION',
    step_name: 'Plant Inspection Done',
    responsible_role: 'Agent-5',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['INSTALL_DATE'],
    required_documents: ['Inspection_Photos'],
    audit_required: true
  },
  {
    step_code: 'METER_RECEIPT_GEN',
    step_name: 'Meter Receipt Generated',
    responsible_role: 'Agent-3',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PLANT_INSPECTION', 'METER_PAPER'],
    required_documents: ['Meter_Receipt'],
    audit_required: true
  },
  {
    step_code: 'METER_INSTALLED',
    step_name: 'Meter Installed',
    responsible_role: 'Agent-3',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['METER_RECEIPT_GEN'],
    required_documents: ['Meter_Install_Photo'],
    audit_required: true
  },
  {
    step_code: 'PAY_30',
    step_name: 'Final Payment Received – 30% (Accounts)',
    responsible_role: 'Accounts',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PAY_60', 'METER_INSTALLED'],
    required_documents: ['Final_Payment_Receipt'],
    audit_required: true
  },
  {
    step_code: 'INC_CHECK',
    step_name: 'INC Details Checked',
    responsible_role: 'Agent-6',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['PAY_30'],
    required_documents: ['INC_Details'],
    audit_required: true
  },
  {
    step_code: 'JIR_SUBMIT',
    step_name: 'JIR Submitted',
    responsible_role: 'Agent-6',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['INC_CHECK'],
    required_documents: ['JIR_Report'],
    audit_required: true
  },
  {
    step_code: 'SUBSIDY_REDEEM',
    step_name: 'Subsidy Redeemed',
    responsible_role: 'Agent-6',
    allowed_statuses: [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE],
    blocking_type: BlockingType.RED,
    dependency_steps: ['JIR_SUBMIT'],
    required_documents: ['Subsidy_Claim'],
    audit_required: true
  }
];

const WORKFLOWS: Record<WorkflowId, EngineWorkflowStep[]> = {
  NON_LOAN: NON_LOAN_WORKFLOW,
  LOAN: LOAN_WORKFLOW,
  CASH: CASH_WORKFLOW
};

export function getWorkflowSteps(workflowType: Project['workflowType']): WorkflowStep[] {
  const id: WorkflowId = workflowType === 'LOAN' ? 'LOAN' : workflowType === 'CASH' ? 'CASH' : 'NON_LOAN';
  return WORKFLOWS[id].map(toUiStep);
}

export function ensureProjectSteps(project: Project): ProjectStep[] {
  const defs = getWorkflowSteps(project.workflowType);
  const now = new Date().toISOString();

  return defs.map(def => {
    const existing = project.steps.find(s => s.stepCode === def.code);
    if (existing) return existing;
    return {
      stepCode: def.code,
      status: StepStatus.PENDING,
      updatedBy: 'System',
      updatedAt: now,
      documents: []
    };
  });
}

function isComplete(status: StepStatus) {
  return status === StepStatus.YES;
}

export function isStepLocked(project: Project, stepCode: string): boolean {
  const defs = getWorkflowSteps(project.workflowType);
  const stepDef = defs.find(s => s.code === stepCode);
  if (!stepDef) return false;

  return stepDef.dependencies.some(depCode => {
    const depStep = project.steps.find(ps => ps.stepCode === depCode);
    const depDef = defs.find(ws => ws.code === depCode);

    if (!depDef) return false;
    if (depDef.blockingType !== BlockingType.RED) return false;

    // Cash flow special approval: if accounts/management bypass is granted,
    // allow steps that depend on PAY_30 to proceed.
    if (depCode === 'PAY_30' && Boolean((project as any).payments?.bypassApproved)) {
      return false;
    }
    return !depStep || !isComplete(depStep.status);
  });
}

export function canEditStep(project: Project, stepCode: string, actorRole: string): boolean {
  const defs = getWorkflowSteps(project.workflowType);
  const stepDef = defs.find(s => s.code === stepCode);
  if (!stepDef) return false;

  if (isStepLocked(project, stepCode)) return false;
  const assigned = project.stepAssignments?.[stepCode];
  return (assigned || stepDef.responsibleRole) === actorRole;
}
