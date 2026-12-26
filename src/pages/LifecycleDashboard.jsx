import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Briefcase, Calendar, ChevronRight, User, Trash2, Search, FolderOpen } from 'lucide-react';
import { lifecycleService } from '../services/lifecycleService';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import CreateProjectModal from '../components/project/CreateProjectModal';
import DeleteProjectModal from '../components/project/DeleteProjectModal';

function LifecycleDashboard() {
  const { user, isAdmin } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedProjectToDelete, setSelectedProjectToDelete] = useState(null);
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const data = await lifecycleService.getProjects(user, isAdmin);
        setProjects(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error loading projects:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, [user, isAdmin]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.responsible_party || '').toLowerCase().includes(q) ||
        (p.lifecycles?.name || '').toLowerCase().includes(q)
    );
  }, [projects, searchQuery]);

  const handleCreateProject = () => {
    setIsCreateModalOpen(true);
  };

  const handleProjectCreated = async () => {
    try {
      const data = await lifecycleService.getProjects(user, isAdmin);
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error refreshing projects after creation:', err);
    }
  };

  return (
    <>
      <div className="p-6 md:p-10 max-w-7xl mx-auto w-full">
        {loading ? (
          <div className="h-64 flex flex-col justify-center items-center">
            <div className="w-8 h-8 rounded-full border-2 border-[#0f4369]/20 border-t-[#0f4369] animate-spin mb-3" />
            <div className="text-xs font-medium text-[#72777f] uppercase tracking-wider">
              {t('project.loading_projects')}
            </div>
          </div>
        ) : (
          <>
            {/* Clean Forma-style Header */}
            <header id="lifecycle-header" className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1c1c19]/10 pb-6">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0f4369] mb-1">
                  <FolderOpen size={13} />
                  <span>{t('project.control_label')}</span>
                </div>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#1c1c19]">
                  Proyectos
                </h1>
                <p className="text-sm text-[#72777f] mt-1">
                  Selecciona un proyecto para abrir su entorno de datos, BEP y entregables.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar proyecto..."
                    className="pl-9 pr-3 py-2 w-56 md:w-64 rounded-lg bg-white border border-[#1c1c19]/15 text-sm text-[#1c1c19] placeholder:text-[#72777f]/70 focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                  />
                </div>

                <button
                  id="new-project-btn"
                  onClick={handleCreateProject}
                  className="inline-flex items-center gap-2 bg-[#0f4369] hover:bg-[#0c3554] text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition-all active:scale-[0.99]"
                >
                  <Plus size={16} strokeWidth={2.5} />
                  {t('project.new_project_btn')}
                </button>
              </div>
            </header>

            {/* Projects Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-12">
              {filteredProjects.map((project, idx) => (
                <div
                  key={project.id}
                  id={idx === 0 ? 'project-card-sample' : undefined}
                  onClick={() => navigate(`/project/${project.id}?tab=datos`)}
                  className="group relative bg-white rounded-xl border border-[#1c1c19]/12 p-5 cursor-pointer transition-all duration-200 hover:border-[#0f4369]/50 hover:shadow-md flex flex-col justify-between min-h-[210px]"
                >
                  <div>
                    <div className="flex justify-between items-start gap-3 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-[#0f4369]/8 text-[#0f4369] flex items-center justify-center group-hover:bg-[#0f4369] group-hover:text-white transition-colors">
                        <Briefcase size={20} />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold bg-[#f6f3ee] text-[#493f36] border border-[#1c1c19]/10 px-2 py-0.5 rounded uppercase">
                          {project.id.split('-')[0]}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedProjectToDelete(project);
                            }}
                            className="p-1.5 rounded-md text-[#72777f] hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Eliminar Proyecto (Solo Admin)"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-[#1c1c19] group-hover:text-[#0f4369] transition-colors leading-snug mb-3">
                      {project.name}
                    </h3>

                    <div className="space-y-1.5 text-[#72777f]">
                      <div className="flex items-center gap-2 text-xs">
                        <User size={13} className="text-[#0f4369]/70 shrink-0" />
                        <span className="truncate">{project.responsible_party || 'Equipo General'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <Calendar size={13} className="text-[#0f4369]/70 shrink-0" />
                        <span className="truncate">
                          {t('project.template_label', { name: project.lifecycles?.name || 'Estándar' })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 mt-5 border-t border-[#1c1c19]/8">
                    <span className="text-xs font-semibold text-[#0f4369] flex items-center gap-1 group-hover:gap-1.5 transition-all">
                      {t('project.open_lifecycle')}
                      <ChevronRight size={15} />
                    </span>
                    <span className="text-[11px] font-medium text-[#72777f]">CDE Activo</span>
                  </div>
                </div>
              ))}

              {filteredProjects.length === 0 && (
                <div className="col-span-full py-16 px-8 text-center rounded-xl border border-dashed border-[#1c1c19]/20 bg-white/70 flex flex-col items-center justify-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#f6f3ee] flex items-center justify-center text-[#0f4369]">
                    <Briefcase size={24} />
                  </div>
                  <div className="max-w-md">
                    <h3 className="text-base font-bold text-[#1c1c19] mb-1">
                      {searchQuery ? 'Sin resultados para tu búsqueda' : 'No tienes proyectos asignados'}
                    </h3>
                    <p className="text-xs text-[#72777f] mb-5">
                      {searchQuery
                        ? `No encontramos proyectos que coincidan con “${searchQuery}”.`
                        : 'Crea un nuevo proyecto para empezar a gestionar tu información y BEP.'}
                    </p>
                    {!searchQuery && (
                      <button
                        onClick={handleCreateProject}
                        className="inline-flex items-center gap-2 bg-[#0f4369] hover:bg-[#0c3554] text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                      >
                        <Plus size={16} />
                        {t('project.new_project_btn')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <CreateProjectModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onProjectCreated={handleProjectCreated}
      />

      <DeleteProjectModal
        isOpen={Boolean(selectedProjectToDelete)}
        onClose={() => setSelectedProjectToDelete(null)}
        project={selectedProjectToDelete}
        onProjectDeleted={handleProjectCreated}
      />
    </>
  );
}

export default LifecycleDashboard;
