import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Info,
  FileText,
  Settings,
  Hexagon,
  ClipboardList,
  Database,
  Users,
  Target,
  Calendar,
  Layers,
  ExternalLink,
  Ruler,
} from 'lucide-react';

// Integrated Modules
import HousesModule from '../components/project/HousesModule';
import TeamModule from '../components/project/TeamModule';
import CalendarModule from '../components/project/CalendarModule';
import CallsModule from '../components/project/CallsModule';
import ActionInspectorPanel from '../components/project/ActionInspectorPanel';
import MonthlyModule from '../components/project/MonthlyModule';
import ProtocolsModule from '../components/project/ProtocolsModule';
import DirectoryModule from '../components/project/DirectoryModule';
import RequirementsModule from '../components/project/RequirementsModule';
import ProjectDataModule from '../components/project/ProjectDataModule';
import ProjectToolsModule from '../components/project/ProjectToolsModule';
import ModelingRulesModule from '../components/project/ModelingRulesModule';

const DATOS_SUBTABS = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'peb_info', label: 'Info General' },
  { id: 'software', label: 'Software' },
  { id: 'lod_tdi', label: 'Matriz LOD / TDI' },
  { id: 'objetivos', label: 'Objetivos' },
  { id: 'unidades', label: 'Unidades' },
  { id: 'cronograma', label: 'Cronograma' },
];

export default function MainProject({ project }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'datos');
  const activeSubTab = searchParams.get('subtab') || 'resumen';

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) {
      setActiveTab(tab);
    } else {
      setActiveTab('datos');
    }
  }, [searchParams]);

  const onTabChange = (tab, subtab = null) => {
    const params = { tab };
    if (subtab) params.subtab = subtab;
    setSearchParams(params);
  };

  const sectionMeta = useMemo(() => {
    const map = {
      datos: { title: 'Datos del Proyecto', icon: Info },
      protocolos: { title: 'BEP & Protocolos', icon: FileText },
      modeling_rules: { title: 'Reglas de Modelado (ModelingRules)', icon: Ruler },
      herramientas: { title: 'Herramientas BIM', icon: Settings },
      proyecto: { title: 'Sub Proyectos / Unidades', icon: Layers },
      mes: { title: 'Calendario', icon: Calendar },
      semanal: { title: 'Calendario Semanal', icon: Calendar },
      requisitos: { title: 'Requisitos de Información', icon: ClipboardList },
      equipo: { title: 'Equipo y Roles', icon: Users },
      directorio: { title: 'Directorio', icon: Target },
      llamados: { title: 'Llamados', icon: FileText },
    };
    return map[activeTab] || { title: 'Proyecto', icon: Info };
  }, [activeTab]);

  const renderHorizontalTabs = () => {
    if (activeTab === 'datos') {
      return (
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {DATOS_SUBTABS.map((sub) => {
            const active = activeSubTab === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => onTabChange('datos', sub.id)}
                className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? 'border-[#0f4369] text-[#0f4369] font-semibold'
                    : 'border-transparent text-[#72777f] hover:text-[#1c1c19] hover:border-[#1c1c19]/20'
                }`}
              >
                {sub.label}
              </button>
            );
          })}
        </div>
      );
    }

    if (activeTab === 'protocolos' || activeTab === 'herramientas' || activeTab === 'modeling_rules') {
      const pid = project?.id;
      return (
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onTabChange('protocolos')}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'protocolos'
                ? 'border-[#0f4369] text-[#0f4369] font-semibold'
                : 'border-transparent text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            <FileText size={13} />
            Protocolos
          </button>
          <button
            type="button"
            onClick={() => onTabChange('modeling_rules')}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'modeling_rules'
                ? 'border-[#0f4369] text-[#0f4369] font-semibold'
                : 'border-transparent text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            <Ruler size={13} />
            ModelingRules
          </button>
          <button
            type="button"
            onClick={() => onTabChange('herramientas')}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'herramientas'
                ? 'border-[#0f4369] text-[#0f4369] font-semibold'
                : 'border-transparent text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            <Settings size={13} />
            Herramientas BIM
          </button>
          <span className="h-4 w-px bg-[#1c1c19]/15 mx-1 shrink-0" />
          <button
            type="button"
            onClick={() => navigate(`/esquemas?projectId=${pid}`)}
            className="px-2.5 py-2 text-xs font-medium whitespace-nowrap text-[#72777f] hover:text-[#0f4369] flex items-center gap-1.5 transition-colors"
          >
            <Hexagon size={13} />
            Esquema
            <ExternalLink size={11} className="opacity-50" />
          </button>
          <button
            type="button"
            onClick={() => navigate(`/planner?projectId=${pid}`)}
            className="px-2.5 py-2 text-xs font-medium whitespace-nowrap text-[#72777f] hover:text-[#0f4369] flex items-center gap-1.5 transition-colors"
          >
            <ClipboardList size={13} />
            Organizador / Deployer
            <ExternalLink size={11} className="opacity-50" />
          </button>
          <button
            type="button"
            onClick={() => navigate(`/pre-bep?projectId=${pid}`)}
            className="px-2.5 py-2 text-xs font-medium whitespace-nowrap text-[#72777f] hover:text-[#0f4369] flex items-center gap-1.5 transition-colors"
          >
            <Database size={13} />
            PRE BEP
            <ExternalLink size={11} className="opacity-50" />
          </button>
        </div>
      );
    }

    if (activeTab === 'equipo' || activeTab === 'directorio') {
      return (
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onTabChange('equipo')}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'equipo'
                ? 'border-[#0f4369] text-[#0f4369] font-semibold'
                : 'border-transparent text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            <Users size={13} />
            Equipo y Roles
          </button>
          <button
            type="button"
            onClick={() => onTabChange('directorio')}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'directorio'
                ? 'border-[#0f4369] text-[#0f4369] font-semibold'
                : 'border-transparent text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            <Target size={13} />
            Directorio
          </button>
        </div>
      );
    }

    if (activeTab === 'mes' || activeTab === 'semanal') {
      return (
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onTabChange('mes')}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === 'mes'
                ? 'border-[#0f4369] text-[#0f4369] font-semibold'
                : 'border-transparent text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            Vista Mensual
          </button>
          <button
            type="button"
            onClick={() => onTabChange('semanal')}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === 'semanal'
                ? 'border-[#0f4369] text-[#0f4369] font-semibold'
                : 'border-transparent text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            Vista Semanal
          </button>
        </div>
      );
    }

    return null;
  };

  const renderContent = () => {
    const props = { project, onTabChange };
    switch (activeTab) {
      case 'datos':
        return <ProjectDataModule {...props} />;
      case 'mes':
        return <MonthlyModule {...props} />;
      case 'semanal':
        return <CalendarModule {...props} />;
      case 'proyecto':
        return <HousesModule {...props} />;
      case 'equipo':
        return <TeamModule {...props} />;
      case 'llamados':
        return <CallsModule {...props} />;
      case 'protocolos':
        return <ProtocolsModule {...props} />;
      case 'modeling_rules':
        return <ModelingRulesModule {...props} />;
      case 'directorio':
        return <DirectoryModule {...props} />;
      case 'requisitos':
        return <RequirementsModule {...props} />;
      case 'herramientas':
        return <ProjectToolsModule {...props} />;
      default:
        return <ProjectDataModule {...props} />;
    }
  };

  const SectionIcon = sectionMeta.icon;
  const subTabsNode = renderHorizontalTabs();

  return (
    <div className="flex flex-col h-full bg-[#fcf9f4] font-sans relative overflow-hidden">
      {/* Autodesk Forma-style Workspace Header */}
      <div className="flex-none bg-white border-b border-[#1c1c19]/10 px-4 md:px-6 pt-3 z-10">
        <div className={`flex items-center justify-between gap-4 ${subTabsNode ? 'pb-2' : 'pb-3'}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
              <SectionIcon size={15} />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#72777f] truncate">
                {project?.name || 'Proyecto activo'}
              </div>
              <h1 className="text-base font-bold text-[#1c1c19] leading-tight truncate">
                {sectionMeta.title}
              </h1>
            </div>
          </div>
        </div>

        {subTabsNode && (
          <div className="-mx-1">
            {subTabsNode}
          </div>
        )}
      </div>

      {/* Main Workspace Content */}
      <div className="flex-1 overflow-hidden relative">
        <div className="h-full overflow-y-auto custom-scrollbar">
          {renderContent()}
        </div>
      </div>

      <ActionInspectorPanel />
    </div>
  );
}
