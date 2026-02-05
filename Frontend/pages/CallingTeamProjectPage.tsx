import React, { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Project, UserRole } from '../types';
import { ProjectDetail } from './ProjectDetail';
import { ArrowLeft } from 'lucide-react';

interface CallingTeamProjectPageProps {
  projects: Project[];
  onUpdateProject: (p: Project) => void;
}

export const CallingTeamProjectPage: React.FC<CallingTeamProjectPageProps> = ({ projects, onUpdateProject }) => {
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
        <button onClick={() => navigate('/calling/projects')} className="text-sm font-black text-primary hover:underline flex items-center gap-2">
          <ArrowLeft size={16} /> Back
        </button>
        <div className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/60 p-6 text-slate-500 dark:text-slate-300">Project not found.</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button onClick={() => navigate('/calling/projects')} className="text-sm font-black text-primary hover:underline flex items-center gap-2">
        <ArrowLeft size={16} /> Back
      </button>

      <ProjectDetail
        project={project}
        user={{ name: 'Calling Team', role: UserRole.CALLING_TEAM, agentCategory: 'Calling-Team' }}
        onUpdate={onUpdateProject}
      />
    </div>
  );
};
