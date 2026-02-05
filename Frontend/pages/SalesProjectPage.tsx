import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Project, UserRole } from '../types';
import { ProjectDetail } from './ProjectDetail';

interface SalesProjectPageProps {
  user: { name: string; role: UserRole; agentCategory?: string };
  projects: Project[];
  onUpdateProject: (p: Project) => void;
}

export const SalesProjectPage: React.FC<SalesProjectPageProps> = ({ user, projects, onUpdateProject }) => {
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

  const project = projects.find(p => p.id === id);
  if (!project) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8">
        <div className="text-slate-800 font-bold">Project not found</div>
        <button
          className="mt-4 px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg"
          onClick={() => navigate('/sales/queue')}
        >
          Back to Sales Queue
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        className="px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg"
        onClick={() => navigate('/sales/queue')}
      >
        Back to Sales Queue
      </button>

      <ProjectDetail project={project} user={user} onUpdate={onUpdateProject} />
    </div>
  );
};
