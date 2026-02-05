import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Project, UserRole } from '../types';
import { WorkflowTimeline } from '../features/timeline/WorkflowTimeline';
import { DocumentVault } from '../features/documents/DocumentVault';
import { QuotationModule } from '../features/materials/QuotationModule';
import { canEditStep, ensureProjectSteps } from '../services/workflowEngine';
import { uploadProjectDocument } from '../services/documentService';
import { getDriveService } from '../services/driveService';
import { ArrowLeft } from 'lucide-react';
import { apiFetch } from '../services/apiClient';

interface AgentProjectPageProps {
  user: { name: string; role: UserRole; agentCategory?: string };
  projects: Project[];
  onUpdateProject: (p: Project) => void;
}

type AgentProjectSection = 'workflow' | 'quotation' | 'documents';

export const AgentProjectPage: React.FC<AgentProjectPageProps> = ({ user, projects, onUpdateProject }) => {
  const params = useParams();
  const navigate = useNavigate();

  const projectId = String(params.projectId || '');
  const sectionParam = String(params.section || 'workflow');
  const section: AgentProjectSection = (sectionParam === 'workflow' || sectionParam === 'quotation' || sectionParam === 'documents')
    ? sectionParam
    : 'workflow';

  const project = useMemo(() => projects.find(p => p.id === projectId) || null, [projects, projectId]);

  const [materials, setMaterials] = useState<{ id: string; name: string; category: string; price: number; gstPercent: number; isActive: boolean }[]>([]);
  const [options, setOptions] = useState<{ id: string; materialId: string; name: string; price?: number | null; ratePerWatt?: number | null; isActive: boolean }[]>([]);

  const token = localStorage.getItem('auth_token') || '';

  const webEditAllowed =
    user.role === UserRole.ADMIN ||
    user.role === UserRole.MANAGER ||
    user.role === UserRole.CALLING_TEAM ||
    user.role === UserRole.ACCOUNTS;

  const isStepEditable = (stepCode: string) => {
    if (!webEditAllowed) return false;
    if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) return true;
    return canEditStep(project as Project, stepCode, user.agentCategory || '');
  };

  const toBase64 = (file: File) => {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.onload = () => {
        const res = String(reader.result || '');
        const commaIdx = res.indexOf(',');
        resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
      };
      reader.readAsDataURL(file);
    });
  };

  const drive = getDriveService({ enabled: String(import.meta.env.VITE_DRIVE_ENABLED || '').toLowerCase() === 'true' });

  const clientFolderName = project?.clientFolder?.localId || `${project?.customerName || 'client'}_${project?.id || ''}`;

  useEffect(() => {
    if (!project) return;
    if (section === 'quotation') {
      if (!token) return;
      (async () => {
        try {
          const res = await apiFetch('/api/materials', {
            cache: 'no-store',
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) return;
          const mats = Array.isArray(data.materials) ? data.materials : [];
          const opts = Array.isArray(data.options) ? data.options : [];
          setMaterials(mats.map((m: any) => ({
            id: String(m.id),
            name: String(m.name),
            category: String(m.category),
            price: Number(m.price || 0),
            gstPercent: Number(m.gstPercent || 0),
            isActive: Boolean(m.isActive)
          })));
          setOptions(opts.map((o: any) => ({
            id: String(o.id),
            materialId: String(o.materialId),
            name: String(o.name),
            price: o.price == null ? null : Number(o.price),
            ratePerWatt: o.ratePerWatt == null ? null : Number(o.ratePerWatt),
            isActive: Boolean(o.isActive)
          })));
        } catch {
          return;
        }
      })();
    }
  }, [project, section, token]);

  useEffect(() => {
    if (!project) return;
    if (section !== sectionParam) {
      navigate(`/agent/project/${project.id}/workflow`, { replace: true });
    }
  }, [project, section, sectionParam, navigate]);

  if (!project) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate('/agent/queue')} className="text-sm font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-2">
          <ArrowLeft size={16} /> Back to Project Queue
        </button>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-slate-500">Project not found.</div>
      </div>
    );
  }

  const canEditQuotation =
    webEditAllowed &&
    (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/agent/queue')} className="text-sm font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-2">
          <ArrowLeft size={16} /> Back to Project Queue
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Project ID: {project.id}</span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400">{project.workflowType} FLOW</span>
          </div>
          <h2 className="text-3xl font-bold mb-1">{project.customerName}</h2>
          <p className="text-slate-400">{project.city}, {project.state} • {project.capacityKW} kW System</p>
        </div>

        <div className="p-6">
          {section === 'workflow' && (
            <WorkflowTimeline
              project={project}
              onUpdateStep={(stepCode, status, notes) => {
                const updatedSteps = project.steps.map(s =>
                  s.stepCode === stepCode
                    ? { ...s, status, notes, updatedAt: new Date().toISOString(), updatedBy: user.name }
                    : s
                );
                onUpdateProject({ ...project, steps: updatedSteps });
              }}
              isEditable={(code) => isStepEditable(code)}
              canAssign={user.role === UserRole.ADMIN || user.role === UserRole.CALLING_TEAM}
              onAssignStep={(stepCode, assigneeRole) => {
                onUpdateProject({
                  ...project,
                  stepAssignments: {
                    ...(project.stepAssignments || {}),
                    [stepCode]: assigneeRole
                  }
                });
              }}
            />
          )}

          {section === 'quotation' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Quotation</h3>
                  <p className="text-xs text-slate-400">Materials come from the Materials master (database).</p>
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Finance Type</label>
                  <select
                    value={project.workflowType}
                    onChange={(e) => {
                      const nextType = e.target.value as Project['workflowType'];
                      const updated = { ...project, workflowType: nextType };
                      const withSteps = { ...updated, steps: ensureProjectSteps(updated) };
                      onUpdateProject(withSteps);
                    }}
                    className="px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    disabled={user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER}
                  >
                    <option value="NON_LOAN">NON_LOAN</option>
                    <option value="LOAN">LOAN</option>
                    <option value="CASH">CASH</option>
                  </select>
                </div>
              </div>

              <QuotationModule
                project={project}
                onUpdate={(updatedQuotation) => onUpdateProject({ ...project, quotation: updatedQuotation })}
                isLocked={project.quotation.isLocked}
                canEdit={canEditQuotation}
                canUnlock={user.role === UserRole.ADMIN && project.quotation.isLocked}
                canApprove={user.role === UserRole.ADMIN || user.role === UserRole.MANAGER}
                generatedByName={user.name}
                materials={materials.filter(m => m.isActive)}
                options={options.filter(o => o.isActive)}
              />
            </div>
          )}

          {section === 'documents' && (
            <DocumentVault
              project={project}
              canUpload={(stepCode) => isStepEditable(stepCode)}
              clientFolderName={clientFolderName}
              onChangeClientFolderName={(name) => {
                const trimmed = String(name || '').trim();
                const safe = trimmed || `client_${project.id}`;
                onUpdateProject({
                  ...project,
                  clientFolder: {
                    localId: safe,
                    createdAt: project.clientFolder?.createdAt || new Date().toISOString(),
                    driveFolderId: undefined
                  }
                });
              }}
              onOpen={(docId) => {
                const doc = (project.documents || []).find(d => d.id === docId);
                if (!doc?.driveFileId) return;
                (async () => {
                  try {
                    if (String(import.meta.env.VITE_DRIVE_ENABLED || '').toLowerCase() === 'true') {
                      await drive.makePublic(doc.driveFileId);
                    }
                  } catch {
                    return;
                  }

                  window.open(`https://drive.google.com/file/d/${doc.driveFileId}/view`, '_blank', 'noopener,noreferrer');
                })();
              }}
              onDelete={async (docId) => {
                const doc = (project.documents || []).find(d => d.id === docId);
                if (!doc) return;

                try {
                  if (String(import.meta.env.VITE_DRIVE_ENABLED || '').toLowerCase() === 'true' && doc.driveFileId) {
                    await drive.deleteFile(doc.driveFileId);
                  }
                } catch {
                  return;
                }

                const nextDocs = (project.documents || []).filter(d => d.id !== docId);
                const nextSteps = (project.steps || []).map(s => {
                  if (s.stepCode !== doc.stepCode) return s;
                  const suffix = ` (v${doc.version})`;
                  const label = `${doc.fileName}${suffix}`;
                  return {
                    ...s,
                    documents: (s.documents || []).filter(x => x !== label)
                  };
                });

                onUpdateProject({ ...project, documents: nextDocs, steps: nextSteps });
              }}
              onUpload={async (stepCode, tag, file) => {
                let updatedProject = uploadProjectDocument({
                  project,
                  stepCode,
                  tag,
                  fileName: file.name,
                  uploadedBy: user.name
                });

                try {
                  if (String(import.meta.env.VITE_DRIVE_ENABLED || '').toLowerCase() === 'true') {
                    const clientKey = String(updatedProject.clientFolder?.localId || '').trim() || `client_${updatedProject.id}`;
                    const clientFolder = await drive.ensureClientFolder(clientKey);
                    if (clientFolder.folderId) {
                      updatedProject = {
                        ...updatedProject,
                        clientFolder: {
                          localId: clientKey,
                          createdAt: updatedProject.clientFolder?.createdAt || new Date().toISOString(),
                          driveFolderId: clientFolder.folderId
                        }
                      };
                    }
                    const stageFolder = await drive.ensureStageFolder(clientFolder.folderId, tag);
                    const bytesBase64 = await toBase64(file);
                    const driveRes = await drive.uploadFile({
                      folderId: stageFolder.folderId,
                      fileName: file.name,
                      bytesBase64,
                      mimeType: file.type || 'application/octet-stream'
                    });

                    const docs = updatedProject.documents || [];
                    const last = docs[docs.length - 1];
                    if (last) {
                      const patched = docs.map(d => d.id === last.id ? { ...d, driveFileId: driveRes.fileId } : d);
                      updatedProject = { ...updatedProject, documents: patched };
                    }
                  }
                } catch {
                  return;
                }

                onUpdateProject(updatedProject);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
