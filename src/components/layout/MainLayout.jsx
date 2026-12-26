import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams, Outlet } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import TopBar from './TopBar';
import Sidebar from './Sidebar';
import AdminModal from '../admin/AdminModal';
import CreateProjectModal from '../project/CreateProjectModal';
import DeleteProjectModal from '../project/DeleteProjectModal';
import { useAuth } from '../../context/AuthContext';
import { lifecycleService } from '../../services/lifecycleService';

const LAST_PROJECT_STORAGE_KEY = 'review_active_project_id';

export default function MainLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedProjectToDelete, setSelectedProjectToDelete] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAdmin, isDemo } = useAuth();

  const refreshProjects = async () => {
    try {
      const data = await lifecycleService.getProjects(user, isAdmin);
      setProjects(Array.isArray(data) ? data : []);
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.error('Failed to fetch projects:', err);
      setProjects([]);
      return [];
    }
  };

  useEffect(() => {
    refreshProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isAdmin]);

  // Detect active project from route (/project/:id) or query (?projectId=...)
  const routeProjectId = useMemo(() => {
    const match = location.pathname.match(/^\/project\/([^/]+)/);
    if (match) return match[1];
    return searchParams.get('projectId') || null;
  }, [location.pathname, searchParams]);

  const [lastProjectId, setLastProjectId] = useState(() => {
    try {
      return localStorage.getItem(LAST_PROJECT_STORAGE_KEY) || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (routeProjectId) {
      setLastProjectId(routeProjectId);
      try {
        localStorage.setItem(LAST_PROJECT_STORAGE_KEY, routeProjectId);
      } catch {
        // ignore storage errors
      }
    }
  }, [routeProjectId]);

  const activeProjectId = useMemo(() => {
    if (routeProjectId) return routeProjectId;
    if (lastProjectId && projects.some((p) => p.id === lastProjectId)) return lastProjectId;
    return projects[0]?.id || null;
  }, [routeProjectId, lastProjectId, projects]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  const handleProjectCreated = async (newProject) => {
    await refreshProjects();
    if (newProject?.id) {
      navigate(`/project/${newProject.id}?tab=datos`);
    }
  };

  const handleProjectDeleted = async () => {
    const deletedId = selectedProjectToDelete?.id;
    setSelectedProjectToDelete(null);
    await refreshProjects();
    if (deletedId && (location.pathname.includes(deletedId) || activeProjectId === deletedId)) {
      try {
        localStorage.removeItem(LAST_PROJECT_STORAGE_KEY);
      } catch {
        // ignore
      }
      navigate('/projects');
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#fcf9f4] overflow-hidden font-sans text-[#1c1c19] print:h-auto print:overflow-visible print:block">
      {/* DEMO MODE BANNER */}
      {isDemo && (
        <div className="bg-[#1c1c19] text-[#fcf9f4] w-full px-4 py-1.5 border-b-2 border-red-500 flex items-center justify-center gap-2 z-50 print:hidden text-xs">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span className="font-semibold uppercase tracking-wider">Modo Demo</span>
          <span className="opacity-70 hidden md:inline">
            — Vista de solo lectura. Modificaciones bloqueadas.
          </span>
        </div>
      )}

      {/* TOP BAR: Global Autodesk Forma-style Dark Context Bar */}
      <TopBar
        projects={projects}
        activeProjectId={activeProjectId}
        onMenuClick={() => setIsSidebarOpen(true)}
        onOpenCreateProject={() => setIsCreateModalOpen(true)}
        onOpenAdminModal={() => setIsAdminModalOpen(true)}
      />

      {/* BODY: Contextual Sidebar + Main Workspace */}
      <div className="flex-1 flex overflow-hidden relative print:h-auto print:overflow-visible print:block">
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          activeProject={activeProject}
          onDeleteProject={(proj) => setSelectedProjectToDelete(proj)}
          onOpenAdminModal={() => setIsAdminModalOpen(true)}
        />

        <main className="flex-1 flex flex-col relative overflow-y-auto custom-scrollbar transition-all duration-300 ease-in-out print:h-auto print:overflow-visible print:block">
          <Outlet />
        </main>
      </div>

      {/* Shared Modals */}
      <AdminModal isOpen={isAdminModalOpen} onClose={() => setIsAdminModalOpen(false)} />
      <CreateProjectModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onProjectCreated={handleProjectCreated}
      />
      <DeleteProjectModal
        isOpen={Boolean(selectedProjectToDelete)}
        onClose={() => setSelectedProjectToDelete(null)}
        project={selectedProjectToDelete}
        onProjectDeleted={handleProjectDeleted}
      />
    </div>
  );
}
