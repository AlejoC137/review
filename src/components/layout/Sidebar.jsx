import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  FileText,
  Layers,
  Package,
  Calendar,
  Users,
  ClipboardList,
  Database,
  Hexagon,
  BookOpen,
  Settings,
  Info,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  X,
  LayoutGrid,
  Download,
  Trash2,
  FolderOpen,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { startTutorial } from '../../config/tutorialConfig';
import { projectExporterService } from '../../services/projectExporterService';

function SidebarLink({ to, icon: Icon, label, isActive, isCollapsed, onClick, badge }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      title={isCollapsed ? label : undefined}
      className={`
        group flex items-center rounded-md transition-all duration-150 relative
        ${isCollapsed ? 'justify-center h-9 w-9 mx-auto px-0' : 'h-9 px-2.5 gap-2.5 w-full'}
        ${
          isActive
            ? 'bg-[#0f4369] text-white font-semibold shadow-sm'
            : 'text-[#493f36] hover:text-[#1c1c19] hover:bg-[#e5e2dd]/75 font-medium'
        }
      `}
    >
      <Icon
        size={16}
        className={`shrink-0 transition-colors ${
          isActive ? 'text-white' : 'text-[#72777f] group-hover:text-[#0f4369]'
        }`}
      />
      {!isCollapsed && (
        <>
          <span className="text-[13px] truncate flex-1">{label}</span>
          {badge && (
            <span
              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                isActive ? 'bg-white/20 text-white' : 'bg-[#e5e2dd] text-[#493f36]'
              }`}
            >
              {badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar({
  isOpen,
  onClose,
  activeProject = null,
  onDeleteProject,
  onOpenAdminModal,
}) {
  const location = useLocation();
  const { isAdmin } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sidebarCollapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('sidebarCollapsed', String(isCollapsed));
    } catch {
      // ignore
    }
  }, [isCollapsed]);

  const pid = activeProject?.id;
  const path = location.pathname;
  const search = location.search;

  const isTabActive = (tab) => path === `/project/${pid}` && search.includes(`tab=${tab}`);

  // Single-level flat project navigation (Autodesk Forma / Docs pattern)
  const projectNavItems = pid
    ? [
        {
          label: 'Datos y Resumen',
          to: `/project/${pid}?tab=datos`,
          icon: Info,
          isActive: path === `/project/${pid}` && (search.includes('tab=datos') || !search.includes('tab=')),
        },
        {
          label: 'BEP & Protocolos',
          to: `/project/${pid}?tab=protocolos`,
          icon: ShieldCheck,
          isActive:
            isTabActive('protocolos') ||
            isTabActive('modeling_rules') ||
            isTabActive('herramientas') ||
            path === '/pre-bep' ||
            path.startsWith('/planner'),
        },
        {
          label: 'Documentos (CDE)',
          to: `/documents?projectId=${pid}`,
          icon: FolderOpen,
          isActive: path === '/documents',
        },
        {
          label: 'Sub Proyectos',
          to: `/project/${pid}?tab=proyecto`,
          icon: Layers,
          isActive: isTabActive('proyecto'),
        },
        {
          label: 'Niveles y Áreas',
          to: `/levels?projectId=${pid}`,
          icon: LayoutGrid,
          isActive: path === '/levels' || path === '/areas',
        },
        {
          label: 'Materiales',
          to: `/materials?projectId=${pid}`,
          icon: Package,
          isActive: path === '/materials',
        },
        {
          label: 'Calendario',
          to: `/project/${pid}?tab=mes`,
          icon: Calendar,
          isActive: isTabActive('mes') || isTabActive('semanal'),
        },
        {
          label: 'Requisitos',
          to: `/project/${pid}?tab=requisitos`,
          icon: ClipboardList,
          isActive: isTabActive('requisitos'),
        },
        {
          label: 'Equipo y Directorio',
          to: `/project/${pid}?tab=equipo`,
          icon: Users,
          isActive: isTabActive('equipo') || isTabActive('directorio'),
        },
      ]
    : [];

  const globalNavItems = [
    {
      label: 'Todos los Proyectos',
      to: '/projects',
      icon: LayoutGrid,
      isActive: path === '/projects',
    },
    {
      label: 'Plugin Revit',
      to: '/fromPlugIn',
      icon: Database,
      isActive: path === '/fromPlugIn',
    },
    {
      label: 'Esquemas Revit',
      to: pid ? `/esquemas?projectId=${pid}` : '/esquemas',
      icon: Hexagon,
      isActive: path.startsWith('/esquema'),
    },
    {
      label: 'Cursos / Roadmap',
      to: '/roadmap',
      icon: BookOpen,
      isActive: path === '/roadmap' || path.startsWith('/module') || path === '/dictionary' || path.startsWith('/resource'),
    },
  ];

  const handleLinkClick = () => {
    if (onClose) onClose();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-40 md:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed md:relative inset-y-0 left-0 z-50 md:z-20 shrink-0
          bg-[#f6f3ee] border-r border-[#1c1c19]/12
          flex flex-col transition-all duration-200 ease-out print:hidden
          ${isCollapsed ? 'w-16' : 'w-60'}
          ${isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'}
        `}
      >
        {/* Mobile Header */}
        <div className="flex items-center justify-between px-4 h-14 border-b border-[#1c1c19]/10 md:hidden">
          <span className="text-xs font-bold uppercase tracking-widest text-[#1c1c19]">
            Navegación
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[#e5e2dd] text-[#1c1c19]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Desktop Collapse Handle */}
        <button
          type="button"
          onClick={() => setIsCollapsed((prev) => !prev)}
          className="hidden md:flex absolute -right-3 top-6 w-6 h-6 rounded-full bg-white border border-[#1c1c19]/20 text-[#493f36] hover:text-[#0f4369] hover:border-[#0f4369] items-center justify-center shadow-sm transition-colors z-30"
          title={isCollapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
        >
          {isCollapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
        </button>

        {/* Scrollable Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 flex flex-col gap-5">
          {/* Active Project Context Section (flat 1-level) */}
          {activeProject && (
            <div className="flex flex-col gap-1">
              {!isCollapsed && (
                <div className="px-2.5 pb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#72777f] truncate">
                    Proyecto Activo
                  </span>
                  {isAdmin && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await projectExporterService.exportProjectToJson(
                              activeProject.id,
                              activeProject.name
                            );
                          } catch (err) {
                            alert('Error al descargar plantilla: ' + err.message);
                          }
                        }}
                        className="p-1 rounded text-[#72777f] hover:text-[#0f4369] hover:bg-[#e5e2dd] transition-colors"
                        title="Exportar Plantilla JSON"
                      >
                        <Download size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject?.(activeProject)}
                        className="p-1 rounded text-[#72777f] hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Eliminar Proyecto"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {projectNavItems.map((item) => (
                <SidebarLink
                  key={item.label}
                  {...item}
                  isCollapsed={isCollapsed}
                  onClick={handleLinkClick}
                />
              ))}
            </div>
          )}

          {/* Divider */}
          {activeProject && <div className="h-px bg-[#1c1c19]/10 mx-2" />}

          {/* Global Workspace Section */}
          <div className="flex flex-col gap-1">
            {!isCollapsed && (
              <span className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#72777f]">
                Espacio Global
              </span>
            )}
            {globalNavItems.map((item) => (
              <SidebarLink
                key={item.label}
                {...item}
                isCollapsed={isCollapsed}
                onClick={handleLinkClick}
              />
            ))}
          </div>

          {/* Admin Section (Flat, minimal) */}
          {isAdmin && (
            <>
              <div className="h-px bg-[#1c1c19]/10 mx-2" />
              <div className="flex flex-col gap-1">
                {!isCollapsed && (
                  <span className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#72777f]">
                    Administración
                  </span>
                )}
                <SidebarLink
                  to="/esquemaEdit"
                  icon={Hexagon}
                  label="Esquema Admin"
                  isActive={path.startsWith('/esquemaEdit')}
                  isCollapsed={isCollapsed}
                  onClick={handleLinkClick}
                />
                <SidebarLink
                  to="/admin/resources"
                  icon={FileText}
                  label="Artículos Admin"
                  isActive={path.startsWith('/admin/resource')}
                  isCollapsed={isCollapsed}
                  onClick={handleLinkClick}
                />
                <SidebarLink
                  to="/admin/presentation"
                  icon={Target}
                  label="Presentación"
                  isActive={path === '/admin/presentation'}
                  isCollapsed={isCollapsed}
                  onClick={handleLinkClick}
                />
              </div>
            </>
          )}
        </nav>

        {/* Bottom Utility Actions */}
        <div className="p-2.5 border-t border-[#1c1c19]/10 flex flex-col gap-1">
          <button
            id="tutorial-btn"
            type="button"
            onClick={() => startTutorial(location.pathname)}
            title={isCollapsed ? 'Ayuda / Tutorial' : undefined}
            className={`flex items-center rounded-md text-[#0f4369] hover:bg-[#0f4369]/10 transition-colors ${
              isCollapsed ? 'justify-center h-9 w-9 mx-auto' : 'h-9 px-2.5 gap-2.5 w-full'
            }`}
          >
            <HelpCircle size={16} className="shrink-0" />
            {!isCollapsed && <span className="text-[13px] font-medium truncate">Ayuda / Tutorial</span>}
          </button>

          <button
            type="button"
            onClick={onOpenAdminModal}
            title={isCollapsed ? 'Configuración' : undefined}
            className={`flex items-center rounded-md text-[#493f36] hover:text-[#1c1c19] hover:bg-[#e5e2dd]/75 transition-colors ${
              isCollapsed ? 'justify-center h-9 w-9 mx-auto' : 'h-9 px-2.5 gap-2.5 w-full'
            }`}
          >
            <Settings size={16} className="shrink-0 text-[#72777f]" />
            {!isCollapsed && <span className="text-[13px] font-medium truncate">Configuración</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
