
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Project, UserRole, ApprovalRequest, StepStatus } from '../types';
import { useSearchParams } from 'react-router-dom';
import { 
  Clock, 
  ShieldAlert, 
  CheckCircle, 
  ArrowUpRight, 
  AlertTriangle, 
  Zap, 
  Percent, 
  CreditCard,
  Search,
  Filter,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

interface ManagerDashboardProps {
  projects: Project[];
  onSelectProject: (id: string) => void;
  onUpdateProject: (p: Project) => void;
  view: 'dashboard' | 'approvals' | 'projects' | 'delay_alerts';
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({ projects, onSelectProject, onUpdateProject, view }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const globalQ = String(searchParams.get('q') || '');
  const [searchQuery, setSearchQuery] = useState(globalQ);
  const [statusTab, setStatusTab] = useState<'PENDING' | 'ONGOING' | 'COMPLETED'>('PENDING');

  useEffect(() => {
    setSearchQuery(globalQ);
  }, [globalQ]);

  const toast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    window.dispatchEvent(new CustomEvent('app-toast', { detail: { message, type } }));
  };

  const toggleBypass80 = (projectId: string, enabled: boolean) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    onUpdateProject({
      ...project,
      payments: {
        ...(project.payments as any),
        bypassApproved: enabled
      }
    });
  };

  // Delay Alerts Logic: Projects stuck in current step for > 48 hours
  const delayedProjects = useMemo(() => {
    const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
    return projects.filter(p => {
      const currentStep = p.steps.find(s => s.stepCode === p.currentStepCode);
      return currentStep && new Date(currentStep.updatedAt) < fortyEightHoursAgo;
    });
  }, [projects]);

  // Approval Queue Logic
  const allPendingRequests = useMemo(() => {
    return projects.flatMap(p => 
      p.pendingRequests
        .filter(r => r.status === 'PENDING')
        .map(r => ({ ...r, projectName: p.customerName, projectId: p.id }))
    );
  }, [projects]);

  const approvalsSummary = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    projects.forEach(p => {
      p.pendingRequests.forEach(r => {
        if (r.status === 'PENDING') pending += 1;
        else if (r.status === 'APPROVED') approved += 1;
        else if (r.status === 'REJECTED') rejected += 1;
      });
    });
    return { pending, approved, rejected, total: pending + approved + rejected };
  }, [projects]);

  const handleApproval = (projectId: string, requestId: string, approved: boolean) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;

    const request = project.pendingRequests.find(r => r.id === requestId);
    if (!request) return;

    const updatedRequests = project.pendingRequests.map(r => 
      r.id === requestId ? { ...r, status: approved ? 'APPROVED' : 'REJECTED' as const } : r
    );

    let updatedProject = { ...project, pendingRequests: updatedRequests };

    if (approved) {
      if (request.type === 'PAYMENT_BYPASS') {
        updatedProject.payments = { ...updatedProject.payments, bypassApproved: true };
      } else if (request.type === 'WORKFLOW_OVERRIDE') {
        // Logic to jump current blocking step
        const currentStepIdx = updatedProject.steps.findIndex(s => s.stepCode === updatedProject.currentStepCode);
        if (currentStepIdx < updatedProject.steps.length - 1) {
            updatedProject.steps[currentStepIdx].status = StepStatus.YES;
            updatedProject.currentStepCode = updatedProject.steps[currentStepIdx + 1].stepCode;
        }
      } else if (request.type === 'DISCOUNT_5_10') {
        // Request approval recorded; quotation lock is not affected here.
      }
    }

    onUpdateProject(updatedProject);
    toast(approved ? 'Request approved.' : 'Request rejected.', approved ? 'success' : 'info');
  };

  const filteredProjects = projects.filter(p => 
    p.customerName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const delayedOnly = filteredProjects.filter(p => delayedProjects.some(dp => dp.id === p.id));

  const getSystemType = (p: Project) => {
    const t = (p.quotation as any)?.systemType;
    return t ? String(t) : 'UNKNOWN';
  };

  const projectKpis = useMemo(() => {
    const classify = (p: Project) => {
      const total = p.steps.length || 0;
      const yesCount = p.steps.filter(s => s.status === StepStatus.YES).length;
      if (total > 0 && yesCount === total) return 'COMPLETED' as const;
      if (yesCount === 0) return 'PENDING' as const;
      return 'ONGOING' as const;
    };

    let pending = 0;
    let ongoing = 0;
    let completed = 0;
    projects.forEach(p => {
      const st = classify(p);
      if (st === 'COMPLETED') completed += 1;
      else if (st === 'ONGOING') ongoing += 1;
      else pending += 1;
    });
    return { pending, ongoing, completed, total: pending + ongoing + completed };
  }, [projects]);

  const projectStatusDistribution = useMemo(() => {
    const total = Math.max(1, projectKpis.total);
    return {
      completedPct: Math.round((projectKpis.completed / total) * 100),
      inProgressPct: Math.round((projectKpis.ongoing / total) * 100),
      issuesPct: Math.round((projectKpis.pending / total) * 100)
    };
  }, [projectKpis]);

  const getProgress = (p: Project) => {
    const total = p.steps.length || 0;
    const yesCount = p.steps.filter(s => s.status === StepStatus.YES).length;
    const pct = total > 0 ? Math.round((yesCount / total) * 100) : 0;
    const label = total > 0 ? `${yesCount}/${total} steps` : 'No steps';
    return { pct, label, yesCount, total };
  };

  const getProjectStatus = (p: Project) => {
    const total = p.steps.length || 0;
    const yesCount = p.steps.filter(s => s.status === StepStatus.YES).length;
    if (total > 0 && yesCount === total) return 'COMPLETED' as const;
    if (yesCount === 0) return 'PENDING' as const;
    return 'ONGOING' as const;
  };

  const prevCompletedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const completedIds = new Set(
      projects
        .filter(p => {
          const total = p.steps.length || 0;
          const yesCount = p.steps.filter(s => s.status === StepStatus.YES).length;
          return total > 0 && yesCount === total;
        })
        .map(p => p.id)
    );
    const prev = prevCompletedRef.current;
    let hasNewCompleted = false;
    completedIds.forEach(id => {
      if (!prev.has(id)) hasNewCompleted = true;
    });
    if (hasNewCompleted && statusTab !== 'COMPLETED') {
      setStatusTab('COMPLETED');
    }
    prevCompletedRef.current = completedIds;
  }, [projects, statusTab]);

  const getStartDateText = (p: Project) => {
    const reg = (p.steps || []).find(s => s.stepCode === 'REG');
    const dt = reg?.updatedAt || p.steps?.[0]?.updatedAt;
    if (!dt) return '—';
    const d = new Date(dt);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString();
  };

  const filteredTrackerProjects = useMemo(() => {
    return filteredProjects.filter(p => getProjectStatus(p) === statusTab);
  }, [filteredProjects, statusTab]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {view === 'dashboard' && (
        <div className="space-y-6">
          {/* Dashboard cards removed */}
        </div>
      )}

      {view === 'approvals' && (
        <div className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl rounded-3xl border border-slate-200/70 dark:border-slate-800/60 shadow-sm overflow-hidden">
          <div className="p-8">
            <div className="space-y-6">
              {allPendingRequests.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {allPendingRequests.map((req) => (
                    <div key={req.id} className="p-6 bg-white/60 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-800/60 rounded-2xl hover:border-primary/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex items-start gap-5">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                          req.type === 'PAYMENT_BYPASS' ? 'bg-amber-100 text-amber-600' : 
                          req.type === 'WORKFLOW_OVERRIDE' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
                        }`}>
                          {req.type === 'PAYMENT_BYPASS' ? <CreditCard size={28} /> : 
                           req.type === 'WORKFLOW_OVERRIDE' ? <Zap size={28} /> : <Percent size={28} />}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-black text-slate-800 text-lg">{req.projectName}</h4>
                            <span className="text-[10px] text-indigo-400 font-black uppercase tracking-widest">{req.projectId}</span>
                          </div>
                          <p className="text-sm font-bold text-slate-600 mb-2">
                            {req.type === 'PAYMENT_BYPASS' ? 'Payment Bypass Request' : 
                             req.type === 'WORKFLOW_OVERRIDE' ? 'Workflow Override' : 'Discount Approval (5-10%)'}
                          </p>
                          <div className="p-3 bg-white/70 dark:bg-slate-950/30 border border-slate-200/60 dark:border-slate-800/60 rounded-xl text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                             <span className="font-black text-slate-700 uppercase mr-2">Reason:</span> {req.details}
                          </div>
                          <p className="text-[10px] text-slate-400 font-bold mt-3 uppercase">Requested by {req.requestedBy} • {new Date(req.requestedAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => handleApproval(req.projectId!, req.id, false)}
                          className="px-5 py-2.5 text-sm font-black text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                        >
                          Reject
                        </button>
                        <button 
                          onClick={() => handleApproval(req.projectId!, req.id, true)}
                          className="px-7 py-2.5 bg-primary text-white text-sm font-black rounded-xl hover:bg-primary/90 transition-all"
                        >
                          Approve
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-24 text-center">
                  <div className="w-20 h-20 bg-slate-900/5 dark:bg-slate-900/40 rounded-full flex items-center justify-center mx-auto mb-6 border border-slate-200/70 dark:border-slate-800/60">
                    <CheckCircle size={40} className="text-slate-200" />
                  </div>
                  <h3 className="text-xl font-black text-slate-800">Queue is Empty</h3>
                  <p className="text-slate-400 font-medium">No pending overrides or bypass requests.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {view === 'projects' && (
        <div className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl rounded-3xl border border-slate-200/70 dark:border-slate-800/60 overflow-hidden shadow-sm">
          <div className="p-8">
            <div className="space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                <div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Project Execution Status Tracker</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400 font-semibold">Monitor and update workflow progress across active installations</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 lg:items-center gap-4">
                <div />

                <div className="relative w-full lg:max-w-[520px] lg:justify-self-center">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by customer or project code..."
                    value={searchQuery}
                    onChange={(e) => {
                      const next = String(e.target.value || '');
                      setSearchQuery(next);
                      const p = new URLSearchParams(searchParams);
                      if (next.trim()) p.set('q', next);
                      else p.delete('q');
                      setSearchParams(p, { replace: true });
                    }}
                    className="w-full pl-12 pr-4 py-3 bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/70 rounded-2xl text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div className="inline-flex items-center gap-2 bg-white/60 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl p-2 lg:justify-self-end">
                  <button
                    onClick={() => setStatusTab('PENDING')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${statusTab === 'PENDING' ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-900/60'}`}
                  >
                    Pending ({projectKpis.pending})
                  </button>
                  <button
                    onClick={() => setStatusTab('ONGOING')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${statusTab === 'ONGOING' ? 'bg-primary/15 text-primary border border-primary/15' : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-900/60'}`}
                  >
                    Ongoing ({projectKpis.ongoing})
                  </button>
                  <button
                    onClick={() => setStatusTab('COMPLETED')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${statusTab === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 border border-emerald-500/15' : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-900/60'}`}
                  >
                    Completed ({projectKpis.completed})
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5">
                {filteredTrackerProjects.map(p => {
                  const prog = getProgress(p);
                  const isDelayed = delayedProjects.some(dp => dp.id === p.id);
                  const status = getProjectStatus(p);

                  return (
                    <div
                      key={p.id}
                      className="rounded-3xl border border-slate-200/70 dark:border-slate-800/60 bg-white/60 dark:bg-slate-900/40 p-6"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-lg font-black text-slate-900 dark:text-white">{p.customerName}</div>
                          <div className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Start Date: {getStartDateText(p)}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-black uppercase tracking-widest">
                            <span className="text-slate-500 dark:text-slate-400">{p.city}</span>
                            <span className="text-slate-300 dark:text-slate-600">•</span>
                            <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/15">{getSystemType(p).replaceAll('_', ' ')}</span>
                            {isDelayed ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-200 border border-rose-500/15">
                                <Clock size={12} /> Delayed
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <div className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                            status === 'COMPLETED'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 border-emerald-500/15'
                              : status === 'PENDING'
                                ? 'bg-rose-500/10 text-rose-700 dark:text-rose-200 border-rose-500/15'
                                : 'bg-primary/10 text-primary border-primary/15'
                          }`}>
                            {status === 'COMPLETED' ? 'Completed' : status === 'PENDING' ? 'Pending' : 'Ongoing'}
                          </div>
                          <div className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">{prog.pct}% • {prog.label}</div>
                        </div>
                      </div>

                      <div className="mt-5">
                        <div className="flex items-center justify-between">
                          <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Workflow Timeline</div>
                          <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Current: {p.currentStepCode || '—'}</div>
                        </div>

                        <div className="mt-3 rounded-3xl border border-sky-500/20 bg-sky-950/70 dark:bg-sky-950/50 p-4 overflow-hidden">
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-[10px] font-black uppercase tracking-widest text-sky-200/85">Timeline</div>
                            <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-sky-200/70">
                              <div className="inline-flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-sky-400" /> Completed
                              </div>
                              <div className="inline-flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-amber-400" /> In Progress
                              </div>
                              <div className="inline-flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-slate-400" /> Pending
                              </div>
                            </div>
                          </div>

                          <div
                            className="mt-4 overflow-x-auto"
                            style={{ scrollbarGutter: 'stable' }}
                          >
                            <div
                              className="relative w-max min-w-full pb-2"
                              style={{
                                scrollbarWidth: 'thin' as any,
                                scrollbarColor: 'rgba(56,189,248,0.55) rgba(148,163,184,0.15)'
                              }}
                            >
                              {(() => {
                                const steps = (p.steps || []);
                                const n = steps.length;
                                const currentIdx = Math.max(0, steps.findIndex(x => x.stepCode === p.currentStepCode));
                                const lastDone = Math.max(-1, ...steps.map((x, i) => (x.status === StepStatus.YES ? i : -1)));
                                const fillIdx = Math.max(lastDone, -1);
                                const base = n > 1 ? (fillIdx / (n - 1)) * 100 : 0;
                                const partial = n > 1 && currentIdx > fillIdx ? (0.5 / (n - 1)) * 100 : 0;
                                const pct = Math.max(0, Math.min(100, base + partial));

                                return (
                                  <div className="absolute left-4 right-4 top-4 h-[2px]">
                                    <div className="absolute inset-0 bg-sky-200/15" />
                                    <div className="absolute inset-y-0 left-0 bg-sky-400/60" style={{ width: `${pct}%` }} />
                                  </div>
                                );
                              })()}
                              <div className="inline-flex items-start gap-4 pr-4">
                                {p.steps.map((s, idx) => {
                                  const isCurrent = s.stepCode === p.currentStepCode && s.status !== StepStatus.YES;
                                  const isCompleted = s.status === StepStatus.YES;
                                  const isIssue = s.status === StepStatus.ISSUE;

                                  const dotClass = isIssue
                                    ? 'bg-rose-500 ring-rose-500/30'
                                    : isCurrent
                                      ? 'bg-amber-400 ring-amber-400/30'
                                      : isCompleted
                                        ? 'bg-sky-400 ring-sky-400/30'
                                        : 'bg-slate-400 ring-slate-400/20';

                                  const labelClass = isIssue
                                    ? 'text-rose-200'
                                    : isCurrent
                                      ? 'text-amber-200'
                                      : isCompleted
                                        ? 'text-sky-200'
                                        : 'text-sky-200/70';

                                  return (
                                    <div key={s.stepCode} className="flex flex-col items-center text-center w-20 shrink-0">
                                      <div className={`w-9 h-9 rounded-full ring-4 ${dotClass} flex items-center justify-center text-[11px] font-black text-slate-950`}>
                                        {idx + 1}
                                      </div>
                                      <div
                                        title={s.stepCode.replaceAll('_', ' ')}
                                        className={`mt-2 text-[10px] font-black uppercase tracking-widest ${labelClass} whitespace-nowrap overflow-hidden text-ellipsis max-w-[5.5rem]`}
                                      >
                                        {s.stepCode.replaceAll('_', ' ')}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                    </div>
                  );
                })}

                {filteredTrackerProjects.length === 0 && (
                  <div className="rounded-3xl border border-dashed border-slate-300/70 dark:border-slate-700/60 bg-white/60 dark:bg-slate-900/40 p-10 text-center text-slate-500 dark:text-slate-400">
                    No projects match the current filters.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'delay_alerts' && (
        <div className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl rounded-3xl border border-slate-200/70 dark:border-slate-800/60 shadow-sm overflow-hidden">
          <div className="p-8">
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div className="relative flex-1">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Filter delayed projects..." 
                    value={searchQuery}
                    onChange={(e) => {
                      const next = String(e.target.value || '');
                      setSearchQuery(next);
                      const p = new URLSearchParams(searchParams);
                      if (next.trim()) p.set('q', next);
                      else p.delete('q');
                      setSearchParams(p, { replace: true });
                    }}
                    className="w-full pl-12 pr-4 py-3 bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/70 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200/70 dark:border-slate-800/60 bg-white/60 dark:bg-slate-950/20">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/70 dark:bg-slate-900/50 text-slate-500 dark:text-slate-300 font-black uppercase tracking-widest text-[10px]">
                    <tr>
                      <th className="px-6 py-5">Customer Profile</th>
                      <th className="px-6 py-5">Stuck Step</th>
                      <th className="px-6 py-5">Last Update</th>
                      <th className="px-6 py-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60 font-medium">
                    {delayedOnly.map(p => {
                      const currentStep = p.steps.find(s => s.stepCode === p.currentStepCode);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors">
                          <td className="px-6 py-5">
                            <div className="font-black text-slate-900 dark:text-white">{p.customerName}</div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase">{p.city}</div>
                          </td>
                          <td className="px-6 py-5">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 text-rose-700 dark:text-rose-200 border border-rose-500/15 text-[10px] font-black uppercase tracking-wider">
                              <Clock size={12} /> Delayed
                            </span>
                          </td>
                          <td className="px-6 py-5 text-xs text-slate-500 dark:text-slate-400">
                            {currentStep ? new Date(currentStep.updatedAt).toLocaleString() : 'N/A'}
                          </td>
                          <td className="px-6 py-5 text-right">
                            <button 
                              onClick={() => onSelectProject(p.id)}
                              className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/70 text-slate-500 hover:text-primary hover:bg-primary/5 transition-all ml-auto"
                            >
                              <ArrowUpRight size={20} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
