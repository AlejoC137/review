import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Menu,
  ChevronDown,
  Folder,
  Search,
  Plus,
  Check,
  LogOut,
  Settings,
  User,
  Hexagon,
  Database,
  BookOpen,
  LayoutGrid,
  FileText,
  Layers,
  Package,
  Calendar,
  Users,
  Target,
  ClipboardList,
  X,
  ArrowRight,
  Info,
} from 'lucide-react';
import SiteLogo from '../ui/SiteLogo';
import LanguageSwitcher from '../ui/LanguageSwitcher';
import { useAuth } from '../../context/AuthContext';

export default function TopBar({
  projects = [],
  activeProjectId = null,
  onMenuClick,
  onOpenCreateProject,
  onOpenAdminModal,
}) {
  const { user, isAdmin, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [isProjectMenuOpen, setIsProjectMenuOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const projectMenuRef = useRef(null);
  const searchInputRef = useRef(null);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  // Close project dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (projectMenuRef.current && !projectMenuRef.current.contains(event.target)) {
        setIsProjectMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard shortcut Ctrl+K / Cmd+K for quick jump
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsCommandOpen(false);
        setIsProjectMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isCommandOpen) {
      setCommandQuery('');
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [isCommandOpen]);

  // Build quick-jump commands
  const quickCommands = useMemo(() => {
    const items = [];

    if (activeProject) {
      const pid = activeProject.id;
      items.push(
        { group: `Proyecto: ${activeProject.name}`, label: 'Resumen / Datos del Proyecto', path: `/project/${pid}?tab=datos&subtab=resumen`, icon: Info },
        { group: `Proyecto: ${activeProject.name}`, label: 'BEP — Esquema', path: `/esquemas?projectId=${pid}`, icon: Hexagon },
        { group: `Proyecto: ${activeProject.name}`, label: 'BEP — Organizador / Deployer', path: `/planner?projectId=${pid}`, icon: ClipboardList },
        { group: `Proyecto: ${activeProject.name}`, label: 'BEP — Protocolos', path: `/project/${pid}?tab=protocolos`, icon: FileText },
        { group: `Proyecto: ${activeProject.name}`, label: 'BEP — PRE BEP', path: `/pre-bep?projectId=${pid}`, icon: Database },
        { group: `Proyecto: ${activeProject.name}`, label: 'BEP — Herramientas BIM', path: `/project/${pid}?tab=herramientas`, icon: Settings },
        { group: `Proyecto: ${activeProject.name}`, label: 'Sub Proyecto / Unidades', path: `/project/${pid}?tab=proyecto`, icon: Layers },
        { group: `Proyecto: ${activeProject.name}`, label: 'Niveles', path: `/levels?projectId=${pid}`, icon: Layers },
        { group: `Proyecto: ${activeProject.name}`, label: 'Gestor de Áreas', path: `/areas?projectId=${pid}`, icon: Layers },
        { group: `Proyecto: ${activeProject.name}`, label: 'Materiales', path: `/materials?projectId=${pid}`, icon: Package },
        { group: `Proyecto: ${activeProject.name}`, label: 'Documentos / CDE', path: `/documents?projectId=${pid}`, icon: FileText },
        { group: `Proyecto: ${activeProject.name}`, label: 'Calendario Sem/Mes', path: `/project/${pid}?tab=mes`, icon: Calendar },
        { group: `Proyecto: ${activeProject.name}`, label: 'Requisitos de Información', path: `/project/${pid}?tab=requisitos`, icon: Layers },
        { group: `Proyecto: ${activeProject.name}`, label: 'Equipo y Roles', path: `/project/${pid}?tab=equipo`, icon: Users },
        { group: `Proyecto: ${activeProject.name}`, label: 'Directorio', path: `/project/${pid}?tab=directorio`, icon: Target }
      );
    }

    projects.forEach((p) => {
      items.push({
        group: 'Cambiar de Proyecto',
        label: p.name,
        path: `/project/${p.id}?tab=datos`,
        icon: Folder,
      });
    });

    items.push(
      { group: 'Global', label: 'Todos los Proyectos', path: '/projects', icon: LayoutGrid },
      { group: 'Global', label: 'Plugin Revit (/fromPlugIn)', path: '/fromPlugIn', icon: Database },
      { group: 'Global', label: 'Esquemas & Acciones Revit', path: '/esquemas', icon: Hexagon },
      { group: 'Global', label: 'Cursos / Roadmap BIM', path: '/roadmap', icon: BookOpen },
      { group: 'Global', label: 'Diccionario BIM', path: '/dictionary', icon: BookOpen },
      { group: 'Global', label: 'Artículos y Recursos', path: '/resources', icon: FileText }
    );

    if (isAdmin) {
      items.push(
        { group: 'Admin', label: 'Esquema Admin', path: '/esquemaEdit', icon: Hexagon },
        { group: 'Admin', label: 'Artículos Admin', path: '/admin/resources', icon: FileText },
        { group: 'Admin', label: 'Materiales Global', path: '/materials', icon: Package },
        { group: 'Admin', label: 'Presentación', path: '/admin/presentation', icon: BookOpen }
      );
    }

    return items;
  }, [activeProject, projects, isAdmin]);

  const filteredCommands = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return quickCommands.slice(0, 14);
    return quickCommands.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [commandQuery, quickCommands]);

  const currentSectionLabel = useMemo(() => {
    const path = location.pathname;
    const tab = searchParams.get('tab');
    if (path === '/projects') return 'Proyectos';
    if (path === '/documents') return 'Documentos (CDE)';
    if (path === '/levels') return 'Niveles';
    if (path === '/areas') return 'Gestor de Áreas';
    if (path === '/materials') return 'Materiales';
    if (path === '/pre-bep') return 'PRE BEP';
    if (path.startsWith('/planner')) return 'Organizador / Deployer';
    if (path.startsWith('/esquema')) return 'Esquemas & Acciones';
    if (path === '/fromPlugIn') return 'Plugin Revit';
    if (path === '/roadmap' || path.startsWith('/module')) return 'Cursos BIM';
    if (path === '/dictionary') return 'Diccionario';
    if (path === '/resources' || path.startsWith('/resource')) return 'Artículos';
    if (path.startsWith('/project/')) {
      const map = {
        datos: 'Datos del Proyecto',
        protocolos: 'Protocolos',
        herramientas: 'Herramientas BIM',
        proyecto: 'Sub Proyecto',
        mes: 'Calendario',
        semanal: 'Calendario Semanal',
        requisitos: 'Requisitos',
        equipo: 'Equipo y Roles',
        directorio: 'Directorio',
      };
      return map[tab] || 'Resumen';
    }
    return '';
  }, [location.pathname, searchParams]);

  const handleSelectProject = (project) => {
    setIsProjectMenuOpen(false);
    navigate(`/project/${project.id}?tab=datos`);
  };

  return (
    <>
      <header className="h-14 bg-[#1c1c19] text-[#fcf9f4] border-b border-white/10 flex items-center justify-between px-3 md:px-4 shrink-0 z-40 print:hidden">
        {/* LEFT: Menu + Brand + Project Switcher + Context */}
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          <button
            type="button"
            onClick={onMenuClick}
            className="p-2 rounded-md text-[#fcf9f4]/80 hover:text-white hover:bg-white/10 md:hidden transition-colors"
            title="Abrir menú"
          >
            <Menu size={18} />
          </button>

          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="flex items-center gap-2 pr-2 md:pr-3 md:border-r border-white/15 shrink-0 hover:opacity-90 transition-opacity"
            title="Ir a Proyectos"
          >
            <SiteLogo className="w-5 h-5" color="#fcf9f4" />
            <span className="font-display font-bold tracking-[0.18em] text-xs uppercase hidden sm:inline">
              REVIEW
            </span>
          </button>

          {/* Project Switcher (Autodesk Forma style) */}
          <div className="relative" ref={projectMenuRef}>
            <button
              type="button"
              onClick={() => setIsProjectMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/15 text-xs transition-all max-w-[180px] sm:max-w-[260px]"
            >
              <Folder size={14} className="text-[#6cb4ee] shrink-0" />
              <span className="truncate font-medium">
                {activeProject ? activeProject.name : 'Seleccionar proyecto'}
              </span>
              <ChevronDown
                size={14}
                className={`text-white/60 shrink-0 transition-transform duration-200 ${
                  isProjectMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isProjectMenuOpen && (
              <div className="absolute left-0 mt-2 w-72 bg-[#fcf9f4] text-[#1c1c19] rounded-lg border border-[#1c1c19]/20 shadow-xl py-1.5 z-50">
                <div className="px-3 py-1.5 flex items-center justify-between border-b border-[#1c1c19]/10">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#72777f]">
                    Proyectos ({projects.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProjectMenuOpen(false);
                      navigate('/projects');
                    }}
                    className="text-[11px] font-semibold text-[#0f4369] hover:underline"
                  >
                    Ver todos
                  </button>
                </div>

                <div className="max-h-64 overflow-y-auto py-1">
                  {projects.length === 0 ? (
                    <div className="px-3 py-4 text-xs text-[#72777f] text-center">
                      No tienes proyectos asignados
                    </div>
                  ) : (
                    projects.map((proj) => {
                      const isSelected = proj.id === activeProjectId;
                      return (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => handleSelectProject(proj)}
                          className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                            isSelected
                              ? 'bg-[#0f4369]/10 text-[#0f4369] font-semibold'
                              : 'hover:bg-[#e5e2dd]/70 text-[#1c1c19]'
                          }`}
                        >
                          <span className="truncate">{proj.name}</span>
                          {isSelected && <Check size={14} className="shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="border-t border-[#1c1c19]/10 pt-1.5 px-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsProjectMenuOpen(false);
                      onOpenCreateProject?.();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-[#0f4369] hover:bg-[#0c3554] text-white text-xs font-semibold transition-colors"
                  >
                    <Plus size={14} />
                    Nuevo Proyecto
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Current section breadcrumb */}
          {currentSectionLabel && (
            <div className="hidden lg:flex items-center gap-2 text-xs text-white/60 pl-1 truncate">
              <span>/</span>
              <span className="text-white/90 font-medium truncate">
                {currentSectionLabel}
              </span>
            </div>
          )}
        </div>

        {/* RIGHT: Quick Search + Language + User + Config */}
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsCommandOpen(true)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-white/70 hover:text-white transition-colors"
            title="Ir rápido (Ctrl+K)"
          >
            <Search size={14} />
            <span className="hidden md:inline">Buscar...</span>
            <kbd className="hidden lg:inline-block ml-1 px-1.5 py-0.5 text-[10px] rounded bg-white/10 text-white/70 font-mono">
              Ctrl+K
            </kbd>
          </button>

          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>

          <button
            type="button"
            onClick={onOpenAdminModal}
            className="p-2 rounded-md text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            title="Configuración del sistema"
          >
            <Settings size={16} />
          </button>

          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-white/15">
            <div className="w-7 h-7 rounded-full bg-[#0f4369] flex items-center justify-center text-[11px] font-bold text-white uppercase">
              {(user?.userName || user?.email || 'U').slice(0, 1)}
            </div>
            <div className="flex flex-col leading-tight max-w-[120px]">
              <span className="text-xs font-medium text-white truncate">
                {user?.userName || user?.email?.split('@')[0] || 'Usuario'}
              </span>
              <span className="text-[10px] text-white/50 uppercase tracking-wider">
                {isAdmin ? 'Admin' : 'Miembro'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOut()}
            className="p-2 rounded-md text-white/70 hover:text-red-300 hover:bg-red-500/15 transition-colors"
            title="Cerrar sesión"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Command Palette / Quick Jump (Ctrl+K) */}
      {isCommandOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-[120] flex items-start justify-center pt-[12vh] px-4"
          onClick={() => setIsCommandOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[#fcf9f4] text-[#1c1c19] rounded-xl border border-[#1c1c19]/20 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[#1c1c19]/10 bg-white">
              <Search size={16} className="text-[#72777f] shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Ir a un proyecto, módulo, documento o vista..."
                className="flex-1 bg-transparent text-sm text-[#1c1c19] placeholder:text-[#72777f]/70 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setIsCommandOpen(false)}
                className="p-1 rounded hover:bg-[#e5e2dd] text-[#72777f]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto py-2">
              {filteredCommands.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-[#72777f]">
                  No se encontraron resultados para “{commandQuery}”.
                </div>
              ) : (
                filteredCommands.map((item, idx) => {
                  const Icon = item.icon;
                  const showGroup =
                    idx === 0 || filteredCommands[idx - 1].group !== item.group;
                  return (
                    <div key={`${item.group}-${item.label}-${idx}`}>
                      {showGroup && (
                        <div className="px-4 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#72777f]">
                          {item.group}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setIsCommandOpen(false);
                          navigate(item.path);
                        }}
                        className="w-full px-4 py-2 text-left flex items-center justify-between gap-3 hover:bg-[#0f4369]/10 text-sm transition-colors group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon size={15} className="text-[#0f4369] shrink-0" />
                          <span className="truncate font-medium">{item.label}</span>
                        </div>
                        <ArrowRight
                          size={14}
                          className="text-[#72777f] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
