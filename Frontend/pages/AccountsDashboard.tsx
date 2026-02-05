import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Project, StepStatus } from '../types';
import { canEditStep, getWorkflowSteps, isStepLocked } from '../services/workflowEngine';
import { useSearchParams } from 'react-router-dom';
import { Search, IndianRupee, CheckCircle, Clock } from 'lucide-react';

interface AccountsDashboardProps {
  projects: Project[];
  onSelectProject: (id: string | null) => void;
  onUpdateProject: (p: Project) => void;
  view: 'dashboard' | 'projects' | 'payments';
}

export const AccountsDashboard: React.FC<AccountsDashboardProps> = ({ projects, onSelectProject, onUpdateProject, view }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const globalQ = String(searchParams.get('q') || '');
  const [searchQuery, setSearchQuery] = useState(globalQ);
  const [statusTab, setStatusTab] = useState<'PENDING' | 'ONGOING' | 'COMPLETED'>('PENDING');
  const [paymentsTab, setPaymentsTab] = useState<'LOAN' | 'CASH'>('CASH');
  const [remarksDraft, setRemarksDraft] = useState<Record<string, Record<string, string>>>({});
  const [paymentTypePick, setPaymentTypePick] = useState<Record<string, 'LOAN' | 'CASH'>>({});
  const [paymentPick, setPaymentPick] = useState<Record<string, 'PAY_10' | 'PAY_60' | 'PAY_30'>>({});
  const [rowSyncState, setRowSyncState] = useState<Record<string, 'idle' | 'saving' | 'saved'>>({});
  const rowSyncTimersRef = useRef<Record<string, number>>({});

  const toast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    window.dispatchEvent(new CustomEvent('app-toast', { detail: { message, type } }));
  };

  useEffect(() => {
    setSearchQuery(globalQ);
  }, [globalQ]);

  const setSearchQueryAndUrl = (next: string) => {
    setSearchQuery(next);
    const p = new URLSearchParams(searchParams);
    if (next.trim()) p.set('q', next);
    else p.delete('q');
    setSearchParams(p, { replace: true });
  };

  const setRowSaving = (projectId: string) => {
    setRowSyncState(prev => ({ ...prev, [projectId]: 'saving' }));
    const prevTimer = rowSyncTimersRef.current[projectId];
    if (prevTimer) window.clearTimeout(prevTimer);
    rowSyncTimersRef.current[projectId] = window.setTimeout(() => {
      setRowSyncState(prev => ({ ...prev, [projectId]: 'saved' }));
      const t2 = window.setTimeout(() => {
        setRowSyncState(prev => ({ ...prev, [projectId]: 'idle' }));
      }, 1400);
      rowSyncTimersRef.current[projectId] = t2;
    }, 450);
  };

  const getStartDateText = (p: Project) => {
    const reg = (p.steps || []).find(s => s.stepCode === 'REG');
    const dt = reg?.updatedAt || p.steps?.[0]?.updatedAt;
    if (!dt) return '—';
    const d = new Date(dt);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString();
  };

  const getProgress = (p: Project) => {
    const total = p.steps.length || 0;
    const yesCount = p.steps.filter(s => s.status === StepStatus.YES).length;
    const pct = total > 0 ? Math.round((yesCount / total) * 100) : 0;
    const label = total > 0 ? `${yesCount}/${total} steps` : 'No steps';
    return { pct, label };
  };

  const accountsQueueProjects = useMemo(() => {
    return projects.filter(p => {
      const wf = getWorkflowSteps(p.workflowType);
      const accountSteps = wf.filter(s => s.responsibleRole === 'Accounts').map(s => s.code);
      if (accountSteps.length === 0) return false;
      return accountSteps.some(code => p.steps.find(ps => ps.stepCode === code)?.status !== StepStatus.YES);
    });
  }, [projects]);

  const paymentCompletedCount = useMemo(() => {
    return projects.filter(p => {
      const pay10 = p.steps.find(s => s.stepCode === 'PAY_10')?.status === StepStatus.YES;
      const payFinal = p.steps.find(s => s.stepCode === 'PAY_30')?.status === StepStatus.YES;
      return Boolean(pay10 && payFinal);
    }).length;
  }, [projects]);

  const kpis = useMemo(() => {
    return {
      total: projects.length,
      pending: accountsQueueProjects.length,
      completed: paymentCompletedCount
    };
  }, [accountsQueueProjects.length, paymentCompletedCount, projects.length]);

  const filteredQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return accountsQueueProjects;
    return accountsQueueProjects.filter(p => p.customerName.toLowerCase().includes(q) || p.id.toLowerCase().includes(q));
  }, [accountsQueueProjects, searchQuery]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(p => p.customerName.toLowerCase().includes(q) || p.id.toLowerCase().includes(q));
  }, [projects, searchQuery]);

  const getProjectStatus = (p: Project) => {
    const total = p.steps?.length || 0;
    if (total === 0) return 'PENDING' as const;
    const yesCount = (p.steps || []).filter(s => s.status === StepStatus.YES).length;
    const hasIssue = (p.steps || []).some(s => s.status === StepStatus.ISSUE);
    if (yesCount === total) return 'COMPLETED' as const;
    if (hasIssue) return 'ONGOING' as const;
    return yesCount > 0 ? 'ONGOING' as const : 'PENDING' as const;
  };

  const prevCompletedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const completedIds = new Set(projects.filter(p => getProjectStatus(p) === 'COMPLETED').map(p => p.id));
    const prev = prevCompletedRef.current;
    let hasNewCompleted = false;
    completedIds.forEach(id => {
      if (!prev.has(id)) hasNewCompleted = true;
    });
    if (hasNewCompleted && statusTab !== 'COMPLETED') {
      setStatusTab('COMPLETED');
    }
    prevCompletedRef.current = completedIds;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects]);

  const projectStatusCounts = useMemo(() => {
    const counts = { pending: 0, ongoing: 0, completed: 0 };
    filteredProjects.forEach(p => {
      const st = getProjectStatus(p);
      if (st === 'COMPLETED') counts.completed += 1;
      else if (st === 'ONGOING') counts.ongoing += 1;
      else counts.pending += 1;
    });
    return counts;
  }, [filteredProjects]);

  const projectRowsForTab = useMemo(() => {
    return filteredProjects.filter(p => getProjectStatus(p) === statusTab);
  }, [filteredProjects, statusTab]);

  const getPaymentTypeForRow = (p: Project) => {
    return paymentTypePick[p.id] || (p.workflowType === 'LOAN' ? 'LOAN' : 'CASH');
  };

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = projects.filter(p => getPaymentTypeForRow(p) === paymentsTab);
    if (!q) return base;
    return base.filter(p => p.customerName.toLowerCase().includes(q) || p.id.toLowerCase().includes(q));
  }, [paymentsTab, paymentTypePick, projects, searchQuery]);

  const paymentsCounts = useMemo(() => {
    const counts = { loan: 0, cash: 0 };
    projects.forEach(p => {
      const t = getPaymentTypeForRow(p);
      if (t === 'LOAN') counts.loan += 1;
      else counts.cash += 1;
    });
    return counts;
  }, [paymentTypePick, projects]);

  const paymentStepCodes = ['PAY_10', 'PAY_60', 'PAY_30'] as const;
  const getPaymentOptions = (type: 'LOAN' | 'CASH') => {
    if (type === 'LOAN') {
      return [
        { label: '10%', code: 'PAY_10' as const },
        { label: '60%', code: 'PAY_60' as const },
        { label: '30%', code: 'PAY_30' as const }
      ];
    }
    return [
      { label: '10%', code: 'PAY_10' as const },
      { label: '80%', code: 'PAY_60' as const },
      { label: '10%', code: 'PAY_30' as const }
    ];
  };

  const setPaymentStepStatus = (projectId: string, stepCode: typeof paymentStepCodes[number], status: StepStatus) => {
    const p = projects.find(x => x.id === projectId);
    if (!p) return;

    const actorRole = 'Accounts';
    if (isStepLocked(p, stepCode)) return;
    if (!canEditStep(p, stepCode, actorRole)) return;

    const nextNotes = remarksDraft?.[projectId]?.[stepCode] || '';
    const updatedSteps = (p.steps || []).map(s =>
      s.stepCode === stepCode
        ? { ...s, status, notes: nextNotes, updatedAt: new Date().toISOString(), updatedBy: 'Accounts' }
        : s
    );

    setRowSaving(projectId);
    onUpdateProject({ ...p, steps: updatedSteps });
  };

  return (
    <div className="space-y-6">
      {view === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/70 dark:border-slate-800/60 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-500/10 text-amber-700 dark:text-amber-200 rounded-2xl flex items-center justify-center border border-amber-500/15">
                  <Clock size={22} />
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 font-black uppercase tracking-wider">Pending</p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white">{kpis.pending}</p>
                </div>
              </div>
            </div>
            <div className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/70 dark:border-slate-800/60 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-primary/10 text-primary rounded-2xl flex items-center justify-center border border-primary/15">
                  <IndianRupee size={22} />
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 font-black uppercase tracking-wider">Total</p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white">{kpis.total}</p>
                </div>
              </div>
            </div>
            <div className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/70 dark:border-slate-800/60 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 rounded-2xl flex items-center justify-center border border-emerald-500/15">
                  <CheckCircle size={22} />
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 font-black uppercase tracking-wider">Completed</p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white">{kpis.completed}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl rounded-3xl border border-slate-200/70 dark:border-slate-800/60 overflow-hidden shadow-sm">
            <div className="p-6 border-b border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-slate-900 dark:text-white">Pending Payment Queue</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Projects requiring Accounts action</div>
              </div>
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">{filteredQueue.length} items</div>
            </div>
            <div className="p-6 grid grid-cols-1 gap-4">
              {filteredQueue.slice(0, 6).map(p => (
                <button
                  key={p.id}
                  onClick={() => onSelectProject(p.id)}
                  className="text-left bg-white/60 dark:bg-slate-900/40 rounded-2xl border border-slate-200/70 dark:border-slate-800/60 p-5 hover:border-primary/30 transition-colors"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="font-black text-slate-900 dark:text-white">{p.customerName}</div>
                      <div className="mt-1 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">{p.city}</div>
                    </div>
                    <div className="text-xs font-bold text-slate-500 dark:text-slate-400">{getProgress(p).pct}%</div>
                  </div>
                </button>
              ))}
              {filteredQueue.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300/70 dark:border-slate-700/60 bg-white/60 dark:bg-slate-900/40 p-10 text-center text-slate-500 dark:text-slate-400">
                  No pending Accounts steps right now.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {view === 'projects' && (
        <div className="space-y-6">
          <div className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/70 dark:border-slate-800/60 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-3 lg:items-center gap-4">
              <div>
                <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Projects</div>
                <div className="text-sm text-slate-500 dark:text-slate-400 font-semibold">Track all projects and jump to details</div>
              </div>

              <div className="relative w-full lg:max-w-[520px] lg:justify-self-center">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by customer or project code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQueryAndUrl(String(e.target.value || ''))}
                  className="w-full pl-12 pr-4 py-3 bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/70 rounded-2xl text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="inline-flex items-center gap-2 bg-white/60 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl p-2 lg:justify-self-end">
                <button
                  onClick={() => setStatusTab('PENDING')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${statusTab === 'PENDING' ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-900/60'}`}
                >
                  Pending ({projectStatusCounts.pending})
                </button>
                <button
                  onClick={() => setStatusTab('ONGOING')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${statusTab === 'ONGOING' ? 'bg-primary/15 text-primary border border-primary/15' : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-900/60'}`}
                >
                  Ongoing ({projectStatusCounts.ongoing})
                </button>
                <button
                  onClick={() => setStatusTab('COMPLETED')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${statusTab === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 border border-emerald-500/15' : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-900/60'}`}
                >
                  Completed ({projectStatusCounts.completed})
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5">
          {projectRowsForTab.map(p => {
            const prog = getProgress(p);
            return (
              <div
                key={p.id}
                className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl rounded-3xl border border-slate-200/70 dark:border-slate-800/60 p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-lg font-black text-slate-900 dark:text-white">{p.customerName}</div>
                    <div className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Start Date: {getStartDateText(p)}</div>
                    <div className="mt-1 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">{p.city} • {p.state}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-black text-slate-900 dark:text-white">{prog.pct}%</div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">{prog.label}</div>
                  </div>
                </div>

                <div className="mt-5 rounded-3xl border border-sky-500/20 bg-sky-950/70 dark:bg-sky-950/50 p-4 overflow-hidden">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-[10px] font-black uppercase tracking-widest text-sky-200/85">Workflow Timeline</div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-sky-200/70">Current: {p.currentStepCode || '—'}</div>
                  </div>

                  <div className="mt-4 overflow-x-auto" style={{ scrollbarGutter: 'stable' }}>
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
                        {(p.steps || []).map((s, idx) => {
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
            );
          })}
          {projectRowsForTab.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300/70 dark:border-slate-700/60 bg-white/60 dark:bg-slate-900/40 p-10 text-center text-slate-500 dark:text-slate-400">
              No projects found.
            </div>
          )}
          </div>
        </div>
      )}

      {view === 'payments' && (
        <div className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/60 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-200/60 dark:border-slate-800/60">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="text-sm font-black text-slate-900 dark:text-white">Payments</div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative w-full sm:w-72">
                  <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search payments..."
                    value={searchQuery}
                    onChange={(e) => setSearchQueryAndUrl(String(e.target.value || ''))}
                    className="w-full pl-10 pr-4 py-2 bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/70 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div className="inline-flex items-center gap-2 bg-white/60 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl p-2">
                  <button
                    onClick={() => setPaymentsTab('LOAN')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${paymentsTab === 'LOAN' ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-900/60'}`}
                  >
                    Loan ({paymentsCounts.loan})
                  </button>
                  <button
                    onClick={() => setPaymentsTab('CASH')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${paymentsTab === 'CASH' ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-900/60'}`}
                  >
                    Cash ({paymentsCounts.cash})
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[1200px]">
              <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur text-slate-400 font-black uppercase tracking-widest text-[10px]">
                <tr>
                  <th className="px-6 py-4 min-w-[200px]">Project</th>
                  <th className="px-6 py-4 min-w-[140px]">Payment Type</th>
                  <th className="px-6 py-4 min-w-[120px]">Payment %</th>
                  <th className="px-6 py-4 min-w-[140px]">Status</th>
                  <th className="px-6 py-4 min-w-[300px]">Remark</th>
                  <th className="px-6 py-4 min-w-[180px]">Registration</th>
                  <th className="px-6 py-4 min-w-[180px]">Meter Installed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-4 min-w-[200px]">
                      <div className="font-bold text-slate-800">{p.customerName}</div>
                      <div className="text-xs text-slate-500">{p.city}</div>
                      {rowSyncState[p.id] && rowSyncState[p.id] !== 'idle' && (
                        <div className="mt-2 text-[10px] font-black uppercase tracking-widest">
                          <span className={rowSyncState[p.id] === 'saving' ? 'text-amber-600' : 'text-emerald-700'}>
                            {rowSyncState[p.id] === 'saving' ? 'Saving…' : 'Saved'}
                          </span>
                        </div>
                      )}
                    </td>

                    <td className="px-6 py-4 min-w-[140px]">
                      <select
                        value={paymentTypePick[p.id] || (p.workflowType === 'LOAN' ? 'LOAN' : 'CASH')}
                        onChange={(e) => setPaymentTypePick(prev => ({ ...prev, [p.id]: e.target.value as any }))}
                        className="w-32 px-3 py-2 border border-slate-200/70 dark:border-slate-700/70 rounded-xl text-xs bg-white/80 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                      >
                        <option value="LOAN">Loan</option>
                        <option value="CASH">Cash</option>
                      </select>
                    </td>

                    <td className="px-6 py-4 min-w-[120px]">
                      {(() => {
                        const payType = paymentTypePick[p.id] || (p.workflowType === 'LOAN' ? 'LOAN' : 'CASH');
                        const paymentOptions = getPaymentOptions(payType);
                        return (
                          <select
                            value={paymentPick[p.id] || 'PAY_10'}
                            onChange={(e) => setPaymentPick(prev => ({ ...prev, [p.id]: e.target.value as any }))}
                            className="w-28 px-3 py-2 border border-slate-200/70 dark:border-slate-700/70 rounded-xl text-xs bg-white/80 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                          >
                            {paymentOptions.map(o => (
                              <option key={o.code} value={o.code}>{o.label}</option>
                            ))}
                          </select>
                        );
                      })()}
                    </td>

                    {(() => {
                      const selected = paymentPick[p.id] || 'PAY_10';
                      const ws = getWorkflowSteps(p.workflowType).find(s => s.code === selected);
                      const allowed = (ws?.allowedStatuses || [StepStatus.YES, StepStatus.NO, StepStatus.LATER, StepStatus.ISSUE]).filter(x => x === StepStatus.YES || x === StepStatus.LATER);
                      const step = (p.steps || []).find(s => s.stepCode === selected);
                      const locked = isStepLocked(p, selected);
                      const canEdit = !locked && canEditStep(p, selected, 'Accounts');
                      const currentNotes = remarksDraft?.[p.id]?.[selected] ?? String((step as any)?.notes || '');

                      return (
                        <>
                          <td className="px-6 py-4 min-w-[140px]">
                            {canEdit ? (
                              <select
                                value={step?.status || StepStatus.PENDING}
                                onChange={(e) => setPaymentStepStatus(p.id, selected, e.target.value as StepStatus)}
                                className="w-32 px-3 py-2 border border-slate-200/70 dark:border-slate-700/70 rounded-xl text-xs bg-white/80 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                              >
                                <option value={StepStatus.PENDING}>PENDING</option>
                                {allowed.map(s => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                            ) : (
                              <div className="w-32 px-3 py-2 border border-slate-200/70 dark:border-slate-700/70 rounded-xl text-xs bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-300">
                                {(step?.status || StepStatus.PENDING).replaceAll('_', ' ')}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 min-w-[300px]">
                            <input
                              value={currentNotes}
                              onChange={(e) =>
                                setRemarksDraft(prev => ({
                                  ...prev,
                                  [p.id]: { ...(prev[p.id] || {}), [selected]: e.target.value }
                                }))
                              }
                              onBlur={() => setRowSaving(p.id)}
                              disabled={!canEdit}
                              placeholder={!canEdit ? '—' : locked ? 'Locked' : 'Remarks'}
                              className="w-60 px-3 py-2 border border-slate-200/70 dark:border-slate-700/70 rounded-xl text-xs bg-white/80 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
                            />
                          </td>
                        </>
                      );
                    })()}

                    <td className="px-6 py-4 min-w-[180px]">
                      <div className="w-40 px-3 py-2 border border-slate-200/70 dark:border-slate-700/70 rounded-xl text-xs bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-300">
                        {((p.steps || []).find(s => s.stepCode === 'REG_DONE')?.status || StepStatus.PENDING).replaceAll('_', ' ')}
                      </div>
                    </td>

                    <td className="px-6 py-4 min-w-[180px]">
                      <div className="w-40 px-3 py-2 border border-slate-200/70 dark:border-slate-700/70 rounded-xl text-xs bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-300">
                        {((p.steps || []).find(s => s.stepCode === 'METER_INSTALLED')?.status || StepStatus.PENDING).replaceAll('_', ' ')}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredPayments.length === 0 && (
                  <tr>
                    <td className="px-6 py-10 text-center text-slate-400" colSpan={6}>No projects found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
