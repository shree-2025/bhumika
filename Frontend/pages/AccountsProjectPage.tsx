import React, { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Project, UserRole } from '../types';
import { ProjectDetail } from './ProjectDetail';
import { ArrowLeft } from 'lucide-react';

interface AccountsProjectPageProps {
  projects: Project[];
  onUpdateProject: (p: Project) => void;
}

export const AccountsProjectPage: React.FC<AccountsProjectPageProps> = ({ projects, onUpdateProject }) => {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const idRaw = String(projectId || '');
  const id = (() => {
    try {
      return decodeURIComponent(idRaw);
    } catch {
      return idRaw;
    }
  })();
  const project = useMemo(() => projects.find(p => p.id === id) || null, [projects, id]);

  if (!project) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate('/accounts/queue')} className="text-sm font-medium text-primary hover:text-primary/90 flex items-center gap-2">
          <ArrowLeft size={16} /> Back
        </button>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-slate-500">Project not found.</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button onClick={() => navigate('/accounts/queue')} className="text-sm font-medium text-primary hover:text-primary/90 flex items-center gap-2">
        <ArrowLeft size={16} /> Back
      </button>

      <ProjectDetail
        project={project}
        user={{ name: 'Accounts', role: UserRole.ACCOUNTS, agentCategory: 'Accounts' }}
        onUpdate={onUpdateProject}
      />
    </div>
  );
};
