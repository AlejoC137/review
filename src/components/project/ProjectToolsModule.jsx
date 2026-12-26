import React, { useState, useEffect } from 'react';
import {
  Settings, Database, Box, Sparkles, BookOpen, FileText, Package, Users,
  GripVertical, ArrowRight, Check
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ProjectNamingProtocolModule from './ProjectNamingProtocolModule';

const applySavedOrder = (items, savedIds) => {
  if (!Array.isArray(savedIds) || savedIds.length === 0) return items;
  const orderMap = new Map(savedIds.map((id, idx) => [id, idx]));
  return [...items].sort((a, b) => {
    const idxA = orderMap.has(a.id) ? orderMap.get(a.id) : Number.MAX_SAFE_INTEGER;
    const idxB = orderMap.has(b.id) ? orderMap.get(b.id) : Number.MAX_SAFE_INTEGER;
    return idxA - idxB;
  });
};

const readOrder = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const writeOrder = (key, ids) => {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
};

export default function ProjectToolsModule({ project, onTabChange }) {
  const [activeSubTab, setActiveSubTab] = useState('nomenclatura');
  const navigate = useNavigate();

  const projectKey = project?.id || 'GENERAL';
  const pluginsOrderKey = `review_tools_plugins_order_${projectKey}`;
  const iaOrderKey = `review_tools_ia_order_${projectKey}`;

  const [pluginOrder, setPluginOrder] = useState(() => readOrder(pluginsOrderKey));
  const [iaOrder, setIaOrder] = useState(() => readOrder(iaOrderKey));
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setPluginOrder(readOrder(`review_tools_plugins_order_${project?.id || 'GENERAL'}`));
    setIaOrder(readOrder(`review_tools_ia_order_${project?.id || 'GENERAL'}`));
  }, [project?.id]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const handleSubTabChange = (tab) => {
    setActiveSubTab(tab);
  };

  const basePlugins = [
    {
      id: 'revit-plugin',
      icon: Box,
      iconBg: 'bg-[#0f4369]/10 text-[#0f4369]',
      title: 'RevitToSupabase Plugin',
      description: 'Plugin oficial para Autodesk Revit. Permite la sincronización bidireccional entre el modelo BIM y la base de datos de proyecto.',
      detailLabel: 'Ruta en repositorio',
      detailValue: '/reviewPlugIn/RevitToSupabasePlugin.addin',
      actionLabel: 'Descargar Instalador (WIP)',
      disabled: true,
      titleAttr: 'Próximamente disponible para descarga directa',
      onClick: null
    },
    {
      id: 'keynotes-downloader',
      icon: Database,
      iconBg: 'bg-[#0f4369]/10 text-[#0f4369]',
      title: 'Descargador Keynotes',
      description: 'Exporta la base de datos de materiales del proyecto a un archivo de texto compatible con Revit Keynotes.',
      detailLabel: null,
      detailValue: null,
      actionLabel: 'Ir al Módulo de Materiales',
      disabled: false,
      titleAttr: 'Abrir módulo de materiales',
      onClick: () => navigate(`/materials?projectId=${project?.id}`)
    }
  ];

  const baseIaShortcuts = [
    {
      id: 'protocolos',
      icon: FileText,
      iconBg: 'bg-[#0f4369]/10 text-[#0f4369] border-[#0f4369]/15',
      title: 'Protocolos',
      description: 'Importar lista de protocolos y manuales mediante JSON.',
      actionLabel: 'Ir a Protocolos',
      onClick: () => navigate(`/project/${project?.id}?tab=protocolos`)
    },
    {
      id: 'materiales',
      icon: Package,
      iconBg: 'bg-rose-50 text-rose-700 border-rose-200',
      title: 'Materiales',
      description: 'Importar catálogo técnico de materiales del proyecto.',
      actionLabel: 'Ir a Materiales',
      onClick: () => navigate(`/materials?projectId=${project?.id}`)
    },
    {
      id: 'roles',
      icon: Users,
      iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      title: 'Roles y Equipo',
      description: 'Importar diccionario de roles y responsabilidades PEB.',
      actionLabel: 'Ir a Roles',
      onClick: () => navigate(`/project/${project?.id}?tab=equipo&subtab=roles`)
    },
    {
      id: 'especialidades',
      icon: BookOpen,
      iconBg: 'bg-amber-50 text-amber-700 border-amber-200',
      title: 'Especialidades',
      description: 'Importar estructura y lista de especialidades BIM.',
      actionLabel: 'Ir a Especialidades',
      onClick: () => navigate(`/project/${project?.id}?tab=datos&subtab=especialidades`)
    }
  ];

  const orderedPlugins = applySavedOrder(basePlugins, pluginOrder);
  const orderedIaShortcuts = applySavedOrder(baseIaShortcuts, iaOrder);

  const handleReorder = (listType, sourceId, targetId) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const currentList = listType === 'plugins' ? orderedPlugins : orderedIaShortcuts;
    const ids = currentList.map((item) => item.id);
    const fromIdx = ids.indexOf(sourceId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const updated = [...ids];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);

    if (listType === 'plugins') {
      setPluginOrder(updated);
      writeOrder(pluginsOrderKey, updated);
    } else {
      setIaOrder(updated);
      writeOrder(iaOrderKey, updated);
    }
    showToast('Orden guardado en este proyecto');
  };

  return (
    <div className="flex flex-col h-full bg-[#fcf9f4] overflow-hidden relative">
      {/* Inline Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[200] flex items-center gap-2 px-4 py-2.5 bg-[#1c1c19] text-white text-xs font-medium rounded-xl shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Check size={14} className="text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header with Sub-tabs */}
      <div className="flex-none px-6 py-4 border-b border-[#1c1c19]/12 bg-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#0f4369] text-white rounded-xl flex items-center justify-center shadow-sm">
            <Settings size={18} />
          </div>
          <div>
            <span className="text-[11px] font-medium text-[#72777f] uppercase tracking-wider block leading-tight">
              Toolset · {project?.name || 'Proyecto'}
            </span>
            <h2 className="text-lg font-bold text-[#1c1c19] tracking-tight leading-tight">
              Herramientas BIM
            </h2>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 bg-[#f6f3ee] border border-[#1c1c19]/12 p-1 rounded-lg">
          <button
            onClick={() => handleSubTabChange('nomenclatura')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeSubTab === 'nomenclatura'
                ? 'bg-white text-[#0f4369] shadow-sm'
                : 'text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            Protocolo Nomenclatura
          </button>
          <button
            onClick={() => handleSubTabChange('plugins')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeSubTab === 'plugins'
                ? 'bg-white text-[#0f4369] shadow-sm'
                : 'text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            Plugins y Exportadores
          </button>
          <button
            onClick={() => handleSubTabChange('ia')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeSubTab === 'ia'
                ? 'bg-white text-[#0f4369] shadow-sm'
                : 'text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            Importadores IA (JSON)
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto bg-[#fcf9f4]">
        {activeSubTab === 'nomenclatura' ? (
          <div className="h-full">
            <ProjectNamingProtocolModule project={project} pebInfo={{ code: 'CCWE' }} />
          </div>
        ) : activeSubTab === 'plugins' ? (
          <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#72777f]">
                Arrastra las tarjetas para priorizar tus herramientas de integración y exportación.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {orderedPlugins.map((plugin) => {
                const Icon = plugin.icon;
                const isDragging = draggingId === plugin.id;
                const isDragOver = dragOverId === plugin.id && draggingId !== plugin.id;

                return (
                  <div
                    key={plugin.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggingId(plugin.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', plugin.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverId !== plugin.id) setDragOverId(plugin.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === plugin.id) setDragOverId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const sourceId = e.dataTransfer.getData('text/plain') || draggingId;
                      handleReorder('plugins', sourceId, plugin.id);
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    className={`bg-white border rounded-xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
                      isDragging ? 'opacity-50 scale-[0.98]' : ''
                    } ${
                      isDragOver
                        ? 'border-[#0f4369] ring-2 ring-[#0f4369]/25 bg-[#0f4369]/[0.02]'
                        : 'border-[#1c1c19]/12'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-4 pb-4 border-b border-[#1c1c19]/12">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${plugin.iconBg}`}>
                            <Icon size={20} />
                          </div>
                          <h3 className="text-base font-bold text-[#1c1c19] tracking-tight">
                            {plugin.title}
                          </h3>
                        </div>
                        <span
                          className="p-1 rounded-md text-[#72777f]/60 hover:text-[#1c1c19] hover:bg-[#f6f3ee] cursor-grab active:cursor-grabbing transition-colors"
                          title="Arrastrar para reordenar"
                        >
                          <GripVertical size={16} />
                        </span>
                      </div>
                      <p className="text-sm text-[#72777f] leading-relaxed mb-4">
                        {plugin.description}
                      </p>
                      {plugin.detailValue && (
                        <div className="bg-[#f6f3ee] p-3 rounded-lg border border-[#1c1c19]/12 text-xs font-mono text-[#72777f]">
                          <span className="block text-[11px] font-sans font-medium text-[#72777f] mb-1">
                            {plugin.detailLabel}:
                          </span>
                          <span className="font-semibold text-[#1c1c19] break-all">
                            {plugin.detailValue}
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={plugin.onClick || undefined}
                      disabled={plugin.disabled}
                      title={plugin.titleAttr}
                      className={`mt-6 w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 ${
                        plugin.disabled
                          ? 'bg-[#f6f3ee] text-[#72777f] border border-[#1c1c19]/12 cursor-not-allowed'
                          : 'bg-[#0f4369] text-white shadow-sm hover:bg-[#0c3654]'
                      }`}
                    >
                      <span>{plugin.actionLabel}</span>
                      {!plugin.disabled && <ArrowRight size={14} />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : activeSubTab === 'ia' ? (
          <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
            <div className="flex items-center gap-4 bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <Sparkles size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1c1c19] tracking-tight">
                  Accesos Directos · Importadores IA
                </h3>
                <p className="text-xs text-[#72777f] mt-0.5">
                  Navegación rápida hacia las secciones con integración JSON / IA. Arrastra para personalizar el orden.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {orderedIaShortcuts.map((shortcut) => {
                const Icon = shortcut.icon;
                const isDragging = draggingId === shortcut.id;
                const isDragOver = dragOverId === shortcut.id && draggingId !== shortcut.id;

                return (
                  <div
                    key={shortcut.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggingId(shortcut.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', shortcut.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverId !== shortcut.id) setDragOverId(shortcut.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === shortcut.id) setDragOverId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const sourceId = e.dataTransfer.getData('text/plain') || draggingId;
                      handleReorder('ia', sourceId, shortcut.id);
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    className={`bg-white border rounded-xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col gap-4 ${
                      isDragging ? 'opacity-50 scale-[0.98]' : ''
                    } ${
                      isDragOver
                        ? 'border-[#0f4369] ring-2 ring-[#0f4369]/25 bg-[#0f4369]/[0.02]'
                        : 'border-[#1c1c19]/12'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${shortcut.iconBg}`}>
                        <Icon size={18} />
                      </div>
                      <span
                        className="p-1 rounded-md text-[#72777f]/60 hover:text-[#1c1c19] hover:bg-[#f6f3ee] cursor-grab active:cursor-grabbing transition-colors"
                        title="Arrastrar para reordenar"
                      >
                        <GripVertical size={15} />
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-[#1c1c19]">{shortcut.title}</h4>
                      <p className="text-xs text-[#72777f] mt-1 leading-relaxed">
                        {shortcut.description}
                      </p>
                    </div>

                    <button
                      onClick={shortcut.onClick}
                      className="mt-auto px-3.5 py-2 bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-lg text-xs font-semibold text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-all w-full flex justify-between items-center"
                    >
                      <span>{shortcut.actionLabel}</span>
                      <Sparkles size={13} className="text-amber-500" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
