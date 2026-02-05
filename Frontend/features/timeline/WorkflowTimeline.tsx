
import React, { useEffect, useMemo, useState } from 'react';
import { Project, WorkflowStep, StepStatus, BlockingType } from '../../types';
import { STEP_ICONS } from '../../constants';
import { getWorkflowSteps, isStepLocked } from '../../services/workflowEngine';
import { CheckCircle2, Circle, AlertCircle, Clock, ChevronRight, Lock } from 'lucide-react';

interface WorkflowTimelineProps {
  project: Project;
  onUpdateStep: (code: string, status: StepStatus, notes?: string) => void;
  isEditable: (code: string) => boolean;
  canAssign?: boolean;
  onAssignStep?: (stepCode: string, assigneeRole: string) => void;
}

export const WorkflowTimeline: React.FC<WorkflowTimelineProps> = ({ project, onUpdateStep, isEditable, canAssign = false, onAssignStep }) => {
  const workflowSteps = getWorkflowSteps(project.workflowType);
  const assigneeOptions = ['Agent-1', 'Agent-2', 'Agent-3', 'Agent-4', 'Agent-5', 'Agent-6', 'Accounts', 'Sales', 'Calling-Team'];

  const notesByCode = useMemo(() => {
    const map: Record<string, string> = {};
    (project.steps || []).forEach(s => {
      map[s.stepCode] = String((s as any).notes || '');
    });
    return map;
  }, [project.steps]);

  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    setDraftNotes(notesByCode);
  }, [notesByCode]);

  return (
    <div className="relative space-y-6 before:absolute before:left-6 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
      {workflowSteps.map((step, index) => {
        const projectStep = project.steps.find(s => s.stepCode === step.code)!;
        const locked = isStepLocked(project, step.code);
        const editable = isEditable(step.code) && !locked;
        const assigned = project.stepAssignments?.[step.code];
        const displayRole = assigned || step.responsibleRole;

        return (
          <div key={step.code} className={`relative flex gap-6 items-start group ${locked ? 'opacity-50' : ''}`}>
            {/* Icon Node */}
            <div className={`relative z-10 w-12 h-12 shrink-0 rounded-full flex items-center justify-center transition-all border-4 bg-white ${projectStep.status === StepStatus.YES
                ? 'border-emerald-500 text-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                : projectStep.status === StepStatus.ISSUE
                  ? 'border-red-500 text-red-500'
                  : 'border-slate-100 text-slate-400'
              }`}>
              {projectStep.status === StepStatus.YES ? <CheckCircle2 size={24} /> : STEP_ICONS[step.code]}
            </div>

            {/* Content Card */}
            <div className={`flex-1 bg-white p-5 rounded-xl border border-slate-100 transition-all ${!locked && 'hover:border-indigo-200 hover:shadow-sm'}`}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="font-bold text-slate-800 flex items-center gap-2">
                    {step.name}
                    {step.blockingType === BlockingType.RED && (
                      <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">Red Step</span>
                    )}
                  </h4>
                  <p className="text-xs text-slate-400 font-medium">Responsibility: {displayRole}</p>
                </div>
                <div className="flex items-center gap-2">
                  {canAssign && onAssignStep && (
                    <select
                      value={displayRole}
                      onChange={(e) => onAssignStep(step.code, e.target.value)}
                      className="text-[10px] bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-600"
                    >
                      {assigneeOptions.map(o => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  )}
                  {locked && <Lock size={16} className="text-slate-300" />}
                </div>
              </div>

              {editable ? (
                <div className="flex flex-wrap gap-2 mt-4">
                  {step.allowedStatuses.map(status => (
                    <button
                      key={status}
                      onClick={() => onUpdateStep(step.code, status, draftNotes[step.code] || '')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${projectStep.status === status
                          ? (status === StepStatus.YES ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-red-600 border-red-600 text-white')
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
                        }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-2 text-xs">
                  {projectStep.status === StepStatus.PENDING ? (
                    <span className="text-slate-400 italic">Awaiting completion of previous steps</span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${projectStep.status === StepStatus.YES ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                        {projectStep.status}
                      </span>
                      <span className="text-slate-400">• Updated by {projectStep.updatedBy}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Remarks</label>
                <textarea
                  value={draftNotes[step.code] || ''}
                  onChange={(e) => setDraftNotes(prev => ({ ...prev, [step.code]: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                  rows={2}
                  disabled={!editable}
                />
              </div>

              {projectStep.documents.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-50 flex gap-2 overflow-x-auto">
                  {projectStep.documents.map((doc) => (
                    <div key={doc} className="flex items-center gap-2 px-2 py-1 bg-slate-50 border border-slate-100 rounded text-[10px] text-slate-600">
                      <FileText size={12} /> {doc}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const FileText: React.FC<{ size?: number; className?: string }> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
    <polyline points="14.5 2 14.5 7.5 20 7.5" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <line x1="10" y1="9" x2="8" y2="9" />
  </svg>
);
