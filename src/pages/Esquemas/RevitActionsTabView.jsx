import React, { useState, useMemo } from 'react';
import {
  Cpu,
  Layers,
  Plus,
  Trash2,
  Copy,
  Check,
  Wand2,
  FileJson,
  ArrowUp,
  ArrowDown,
  Filter,
  Sliders,
  Play,
  FolderTree,
  ListOrdered,
  Eye,
  Code2,
  Sparkles,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { REVIT_CATEGORIES, REVIT_TOOLS, DEFAULT_REVIT_ACTION } from './constants';
import {
  extractRevitActionsFromTree,
  compileRevitPluginJsonPayload,
  generateRevitSchemaAiPrompt
} from './schemaAiPrompt';

const PROCESS_PRESETS = [
  {
    id: 'preset_walls_qaqc',
    title: '🧱 Proceso: Auditoría y Despiece de Muros',
    branchName: 'PROCESO: AUDITORÍA Y ALBAÑILERÍA DE MUROS',
    description: 'Normaliza parámetros de muros e inicia conversión constructiva a ladrillos 3D.',
    actions: [
      {
        name: 'Codificar Muros Interiores 15cm',
        description: 'Asigna comentarios y resistencia al fuego a muros interiores.',
        revitAction: {
          enabled: true,
          order: 1,
          phase: 'Fase 1: Normalización',
          category: 'Walls',
          tool: 'modify_parameters',
          filter: { type_name: '15', family_name: 'Basic Wall', level_name: '', search_text: '' },
          element_ids: [],
          parameters: { Comments: 'MURO AUDITADO ISO 19650', 'Fire Rating': '60 min' }
        }
      },
      {
        name: 'Despiezar Muros en Ladrillos 3D',
        description: 'Ejecuta el generador de ladrillos y mortero de pega.',
        revitAction: {
          enabled: true,
          order: 2,
          phase: 'Fase 2: Modelado Constructivo',
          category: 'Walls',
          tool: 'convert_walls_to_bricks',
          filter: { type_name: 'Ladrillo', family_name: '', level_name: '', search_text: '' },
          element_ids: [],
          parameters: { BrickFamily: 'Ladrillo Estándar', MortarThicknessMm: '15', IncludeVerticalJoints: 'true' }
        }
      }
    ]
  },
  {
    id: 'preset_docs_iso',
    title: '📐 Proceso: Documentación ISO 19650 (Planos y Tablas)',
    branchName: 'PROCESO: ENTREGABLES Y CÓMPUTOS BIM',
    description: 'Estandariza metadatos de láminas y crea tablas de cuantificación.',
    actions: [
      {
        name: 'Crear Tabla de Cuantificación de Muros',
        description: 'Genera ViewSchedule con longitud, área, volumen y comentarios.',
        revitAction: {
          enabled: true,
          order: 1,
          phase: 'Fase 1: Cómputos',
          category: 'Schedules',
          tool: 'create_schedule',
          filter: { type_name: '', family_name: '', level_name: '', search_text: '' },
          element_ids: [],
          parameters: {
            ScheduleName: 'ARCA_COMPUTO_MUROS_BIM',
            TargetCategory: 'Walls',
            Fields: 'Family and Type,Base Constraint,Length,Area,Volume,Comments'
          }
        }
      },
      {
        name: 'Actualizar Cajetín de Planos Arquitectónicos',
        description: 'Actualiza responsables y nombres en láminas serie A.',
        revitAction: {
          enabled: true,
          order: 2,
          phase: 'Fase 2: Planimetría',
          category: 'Sheets',
          tool: 'manage_sheets',
          filter: { type_name: '', family_name: '', level_name: '', search_text: 'A-' },
          element_ids: [],
          parameters: {
            'Drawn By': 'ARCA REVIEW IA',
            'Approved By': 'COORDINACIÓN BIM'
          }
        }
      }
    ]
  },
  {
    id: 'preset_finishes',
    title: '🪵 Proceso: Acabados de Pisos y Materiales',
    branchName: 'PROCESO: ACABADOS Y MATERIALIDAD',
    description: 'Sincroniza materiales BIM y ejecuta despiece de baldosas en pisos.',
    actions: [
      {
        name: 'Crear Material Acabado Cerámico BIM',
        description: 'Registra material estandarizado y lo aplica a pisos filtrados.',
        revitAction: {
          enabled: true,
          order: 1,
          phase: 'Fase 1: Materiales',
          category: 'Floors',
          tool: 'sync_materials',
          filter: { type_name: 'Cerámica', family_name: '', level_name: '', search_text: '' },
          element_ids: [],
          parameters: {
            MaterialName: 'ARCA_Ceramica_Antideslizante',
            ColorHex: '#CBD5E1',
            ApplyToElements: 'true'
          }
        }
      },
      {
        name: 'Despiezar Pisos en Baldosas 60x60',
        description: 'Genera piezas 3D de acabado sobre los suelos seleccionados.',
        revitAction: {
          enabled: true,
          order: 2,
          phase: 'Fase 2: Despiece 3D',
          category: 'Floors',
          tool: 'convert_floors_to_tiles',
          filter: { type_name: 'Cerámica', family_name: '', level_name: '', search_text: '' },
          element_ids: [],
          parameters: { TileWidthMm: '600', TileLengthMm: '600', JointMm: '3' }
        }
      }
    ]
  }
];

const RevitActionsTabView = ({
  mapData,
  schemaTitle,
  onSaveNodeContent,
  onDeleteNode,
  onAddActionNodeToBranch,
  onInjectPresetBranch,
  onOpenUniversalJsonModal,
  onSwitchToCanvas
}) => {
  const [groupMode, setGroupMode] = useState('branch'); // 'branch' | 'category' | 'sequence'
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterTool, setFilterTool] = useState('ALL');
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showJsonPanel, setShowJsonPanel] = useState(true);
  const [showNewActionForm, setShowNewActionForm] = useState(false);

  // New Action Form State
  const [targetBranchId, setTargetBranchId] = useState('root');
  const [newActionName, setNewActionName] = useState('');
  const [newActionDesc, setNewActionDesc] = useState('');
  const [newActionCategory, setNewActionCategory] = useState('Walls');
  const [newActionTool, setNewActionTool] = useState('modify_parameters');
  const [newFilterType, setNewFilterType] = useState('');
  const [newFilterFamily, setNewFilterFamily] = useState('');
  const [newFilterLevel, setNewFilterLevel] = useState('');
  const [newParamKey, setNewParamKey] = useState('Comments');
  const [newParamVal, setNewParamVal] = useState('ACTUALIZADO DESDE ARCA REVIEW');

  // Collect all branches (depth 0 and depth 1) for the target branch selector
  const availableBranches = useMemo(() => {
    if (!mapData) return [];
    const list = [{ id: mapData.id || 'root', name: `📍 [RAÍZ] ${mapData.name}` }];
    if (Array.isArray(mapData.children)) {
      mapData.children.forEach((ch) => {
        list.push({ id: ch.id, name: `📂 ${ch.name}` });
      });
    }
    return list;
  }, [mapData]);

  // Extract all Revit actions from the schema tree
  const allActions = useMemo(() => extractRevitActionsFromTree(mapData), [mapData]);

  const filteredActions = useMemo(() => {
    return allActions.filter((item) => {
      if (filterCategory !== 'ALL' && item.category !== filterCategory) return false;
      if (filterTool !== 'ALL' && item.tool !== filterTool) return false;
      return true;
    });
  }, [allActions, filterCategory, filterTool]);

  // Group actions according to groupMode
  const groupedActions = useMemo(() => {
    if (groupMode === 'sequence') {
      return [{ groupTitle: 'Secuencia global de ejecución en Revit', items: filteredActions }];
    }
    const map = new Map();
    filteredActions.forEach((act) => {
      const key =
        groupMode === 'category'
          ? REVIT_CATEGORIES.find((c) => c.id === act.category)?.label || act.category
          : act.processBranch || 'Proceso Principal';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(act);
    });
    return Array.from(map.entries()).map(([groupTitle, items]) => ({ groupTitle, items }));
  }, [filteredActions, groupMode]);

  const compiledPayload = useMemo(
    () => compileRevitPluginJsonPayload(mapData, schemaTitle),
    [mapData, schemaTitle]
  );

  const handleCopyPluginJson = () => {
    navigator.clipboard.writeText(JSON.stringify(compiledPayload, null, 2));
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 3000);
  };

  const handleCopyRevitPrompt = () => {
    const prompt = generateRevitSchemaAiPrompt({
      mapData,
      targetNode: null,
      customTopic: schemaTitle
    });
    navigator.clipboard.writeText(prompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 3000);
  };

  const handleUpdateAction = (actionItem, updatedFields) => {
    if (!onSaveNodeContent) return;
    const nextRevitAction = {
      ...DEFAULT_REVIT_ACTION,
      category: actionItem.category,
      tool: actionItem.tool,
      enabled: actionItem.enabled,
      order: actionItem.order,
      phase: actionItem.phase,
      filter: { ...actionItem.filter },
      element_ids: [...(actionItem.element_ids || [])],
      parameters: { ...(actionItem.parameters || {}) },
      ...updatedFields
    };
    onSaveNodeContent(actionItem.nodeId, {
      blockType: 'revit_action',
      revitAction: nextRevitAction
    });
  };

  const handleMoveOrder = (actionItem, delta) => {
    const nextOrder = Math.max(1, (actionItem.order || 1) + delta);
    handleUpdateAction(actionItem, { order: nextOrder });
  };

  const handleCreateNewAction = (e) => {
    e.preventDefault();
    if (!onAddActionNodeToBranch) return;
    const toolObj = REVIT_TOOLS.find((t) => t.id === newActionTool);
    const title =
      newActionName.trim() ||
      `${toolObj?.label || newActionTool} → ${newActionCategory}`;

    const params = {};
    if (newParamKey.trim()) {
      params[newParamKey.trim()] = newParamVal;
    } else if (toolObj?.defaultParameters) {
      Object.assign(params, toolObj.defaultParameters);
    }

    onAddActionNodeToBranch(targetBranchId || 'root', {
      name: title,
      description: newActionDesc.trim() || `Acción configurada para categoría ${newActionCategory}`,
      blockType: 'revit_action',
      bgColor: '#e0f2fe',
      revitAction: {
        enabled: true,
        order: allActions.length + 1,
        phase: 'Fase 1: Ejecución BIM',
        category: newActionCategory,
        tool: newActionTool,
        filter: {
          type_name: newFilterType.trim(),
          family_name: newFilterFamily.trim(),
          level_name: newFilterLevel.trim(),
          search_text: ''
        },
        element_ids: [],
        parameters: params
      }
    });

    setNewActionName('');
    setNewActionDesc('');
    setShowNewActionForm(false);
  };

  return (
    <div className="w-full h-full pt-20 pb-10 px-6 overflow-y-auto bg-[#fcf9f4] text-[#1c1c19]">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* TOP BANNER & KPI HEADER */}
        <div className="bg-[#1c1c19] text-white rounded-2xl shadow-md p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-[#1c1c19]/12">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-amber-400 text-[#1c1c19] text-[11px] font-semibold">
                Automatización Revit API
              </span>
              <span className="text-xs text-sky-300 font-medium">
                {allActions.length} acciones ({allActions.filter((a) => a.enabled).length} activas)
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              Orquestador de Acciones Revit — {schemaTitle || mapData?.name}
            </h1>
            <p className="text-xs text-white/75 max-w-3xl leading-relaxed">
              Organiza las ramas de tu esquema como secuencias ejecutables basadas en categorías y herramientas de Revit. Todo cambio aquí se sincroniza con los nodos del mapa y genera el paquete JSON para el Plugin de Revit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyRevitPrompt}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border flex items-center gap-2 transition-colors ${
                copiedPrompt
                  ? 'bg-emerald-400 text-[#1c1c19] border-emerald-300'
                  : 'bg-[#0f4369] text-white border-white/20 hover:bg-white hover:text-[#1c1c19]'
              }`}
            >
              {copiedPrompt ? <Check size={14} /> : <Wand2 size={14} className="text-amber-300" />}
              {copiedPrompt ? 'Prompt IA copiado' : 'Copiar prompt IA'}
            </button>

            <button
              type="button"
              onClick={onOpenUniversalJsonModal}
              className="px-4 py-2 bg-white text-[#1c1c19] hover:bg-amber-300 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors"
            >
              <FileJson size={14} />
              Inyectar JSON
            </button>

            <button
              type="button"
              onClick={handleCopyPluginJson}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors shadow-sm ${
                copiedPayload
                  ? 'bg-emerald-500 text-white'
                  : 'bg-amber-400 text-[#1c1c19] hover:bg-amber-300'
              }`}
            >
              {copiedPayload ? <Check size={14} /> : <Play size={14} />}
              {copiedPayload ? 'Cola copiada' : 'Copiar cola plugin'}
            </button>
          </div>
        </div>

        {/* QUICK PRESET PROCESSES BAR */}
        <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-4 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-[#0f4369]" />
              <span className="text-xs font-semibold text-[#0f4369]">
                Insertar proceso tipo en el esquema:
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PROCESS_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onInjectPresetBranch && onInjectPresetBranch(preset)}
                  className="px-3 py-1.5 bg-[#f6f3ee] hover:bg-[#0f4369] hover:text-white text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg text-[11px] font-semibold transition-colors"
                >
                  + {preset.title}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowNewActionForm(!showNewActionForm)}
                className="px-3 py-1.5 bg-[#0f4369] text-white hover:bg-[#0c3554] rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 shadow-sm"
              >
                <Plus size={13} /> Nueva acción
              </button>
            </div>
          </div>

          {/* COLLAPSIBLE NEW ACTION BUILDER */}
          {showNewActionForm && (
            <form
              onSubmit={handleCreateNewAction}
              className="mt-4 pt-4 border-t border-[#1c1c19]/10 grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#fcf9f4] rounded-xl p-4"
            >
              <div>
                <label className="block text-[11px] font-semibold text-[#0f4369] mb-1">
                  1. Rama / Proceso destino
                </label>
                <select
                  value={targetBranchId}
                  onChange={(e) => setTargetBranchId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                >
                  {availableBranches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#0f4369] mb-1">
                  2. Categoría de Revit
                </label>
                <select
                  value={newActionCategory}
                  onChange={(e) => setNewActionCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                >
                  {REVIT_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#0f4369] mb-1">
                  3. Herramienta / Acción
                </label>
                <select
                  value={newActionTool}
                  onChange={(e) => setNewActionTool(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold bg-[#0f4369] text-white border border-[#0f4369] rounded-lg focus:outline-none"
                >
                  {REVIT_TOOLS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.icon} {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#0f4369] mb-1">
                  4. Nombre del paso
                </label>
                <input
                  type="text"
                  value={newActionName}
                  onChange={(e) => setNewActionName(e.target.value)}
                  placeholder="Ej. Codificar Muros Nivel 1"
                  className="w-full px-3 py-2 text-xs font-medium bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                  Filtro: Tipo contiene
                </label>
                <input
                  type="text"
                  value={newFilterType}
                  onChange={(e) => setNewFilterType(e.target.value)}
                  placeholder="Ej. 15cm / Ladrillo"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                  Filtro: Nivel
                </label>
                <input
                  type="text"
                  value={newFilterLevel}
                  onChange={(e) => setNewFilterLevel(e.target.value)}
                  placeholder="Ej. Nivel 1"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                  Parámetro inicial (Clave = Valor)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newParamKey}
                    onChange={(e) => setNewParamKey(e.target.value)}
                    placeholder="Comments"
                    className="w-1/2 px-2.5 py-1.5 text-xs bg-white border border-[#1c1c19]/12 rounded-lg"
                  />
                  <input
                    type="text"
                    value={newParamVal}
                    onChange={(e) => setNewParamVal(e.target.value)}
                    placeholder="Valor..."
                    className="w-1/2 px-2.5 py-1.5 text-xs bg-white border border-[#1c1c19]/12 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 bg-[#0f4369] hover:bg-[#0c3554] text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
                >
                  + Agregar
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewActionForm(false)}
                  className="px-3 py-2 bg-white hover:bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </form>
          )}
        </div>

        {/* FILTER & GROUPING TOOLBAR */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-xl p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#72777f] mr-1">
              Organizar por:
            </span>
            {[
              { id: 'branch', label: 'Rama / Proceso', icon: FolderTree },
              { id: 'category', label: 'Categoría Revit', icon: Layers },
              { id: 'sequence', label: 'Secuencia', icon: ListOrdered },
            ].map((m) => {
              const Icon = m.icon;
              const active = groupMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setGroupMode(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-[#0f4369] text-white border-[#0f4369] shadow-sm'
                      : 'bg-white text-[#1c1c19] border-[#1c1c19]/12 hover:border-[#0f4369]/40'
                  }`}
                >
                  <Icon size={12} /> {m.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-white border border-[#1c1c19]/12 focus:outline-none focus:border-[#0f4369]"
            >
              <option value="ALL">Todas las categorías ({REVIT_CATEGORIES.length})</option>
              {REVIT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.label}
                </option>
              ))}
            </select>

            <select
              value={filterTool}
              onChange={(e) => setFilterTool(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-white border border-[#1c1c19]/12 focus:outline-none focus:border-[#0f4369]"
            >
              <option value="ALL">Todas las herramientas ({REVIT_TOOLS.length})</option>
              {REVIT_TOOLS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.icon} {t.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowJsonPanel(!showJsonPanel)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 transition-colors ${
                showJsonPanel
                  ? 'bg-[#1c1c19] text-white border-[#1c1c19]'
                  : 'bg-white text-[#1c1c19] border-[#1c1c19]/12 hover:bg-[#fcf9f4]'
              }`}
            >
              <Code2 size={13} /> {showJsonPanel ? 'Ocultar JSON' : 'Ver JSON'}
            </button>
          </div>
        </div>

        {/* MAIN WORKSPACE GRID: ACTIONS LIST + LIVE PLUGIN JSON PREVIEW */}
        <div className={`grid grid-cols-1 ${showJsonPanel ? 'lg:grid-cols-12' : ''} gap-5`}>
          {/* LEFT / MAIN COLUMN: ORGANIZED ACTIONS */}
          <div className={showJsonPanel ? 'lg:col-span-8 space-y-5' : 'space-y-5'}>
            {groupedActions.length === 0 ? (
              <div className="bg-white border border-dashed border-[#1c1c19]/20 rounded-xl p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-xl bg-[#0f4369]/8 text-[#0f4369] flex items-center justify-center mx-auto">
                  <Cpu size={24} />
                </div>
                <h3 className="text-base font-bold text-[#1c1c19]">
                  No hay acciones de Revit en este filtro
                </h3>
                <p className="text-xs text-[#72777f] max-w-md mx-auto">
                  Convierte cualquier nodo del mapa en una Acción de Revit con el icono de chip, usa un proceso tipo arriba, o inyecta un JSON generado con IA.
                </p>
              </div>
            ) : (
              groupedActions.map((group) => (
                <div
                  key={group.groupTitle}
                  className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm overflow-hidden"
                >
                  {/* Group Header */}
                  <div className="bg-[#0f4369] text-white px-4 py-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FolderTree size={15} className="text-amber-300 shrink-0" />
                      <h3 className="text-xs font-semibold truncate">
                        {group.groupTitle}
                      </h3>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-white/15 text-[11px] font-semibold shrink-0">
                      {group.items.length} {group.items.length === 1 ? 'acción' : 'acciones'}
                    </span>
                  </div>

                  {/* Group Action Cards */}
                  <div className="divide-y divide-[#1c1c19]/10">
                    {group.items.map((item) => {
                      const catInfo =
                        REVIT_CATEGORIES.find((c) => c.id === item.category) || REVIT_CATEGORIES[0];
                      const toolInfo =
                        REVIT_TOOLS.find((t) => t.id === item.tool) || REVIT_TOOLS[0];

                      return (
                        <div
                          key={item.nodeId}
                          className={`p-4 transition-colors ${
                            item.enabled ? 'bg-white' : 'bg-[#f6f3ee]/70 opacity-65'
                          }`}
                        >
                          {/* Top Row: Order, Toggle, Title, Category, Tool, Controls */}
                          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                            <div className="flex items-start gap-3">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateAction(item, { enabled: !item.enabled })
                                }
                                className={`mt-0.5 p-1 rounded-lg border transition-colors ${
                                  item.enabled
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-[#f6f3ee] text-[#72777f] border-[#1c1c19]/15'
                                }`}
                                title={
                                  item.enabled
                                    ? 'Habilitada para ejecutar en Revit'
                                    : 'Deshabilitada'
                                }
                              >
                                {item.enabled ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                              </button>

                              <div>
                                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                                  <span className="px-2 py-0.5 rounded-md bg-[#1c1c19] text-amber-300 font-mono text-[11px] font-semibold">
                                    Paso #{item.order}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-sky-50 text-[#0f4369] border border-sky-200/70 text-[11px] font-semibold">
                                    {catInfo.icon} {catInfo.label}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-[#0f4369] text-white text-[11px] font-semibold">
                                    {toolInfo.icon} {toolInfo.label}
                                  </span>
                                  <span className="text-[11px] text-[#72777f]">
                                    {item.fullPath}
                                  </span>
                                </div>
                                <h4 className="text-sm font-semibold text-[#1c1c19]">
                                  {item.nodeName}
                                </h4>
                                {item.description && (
                                  <p className="text-xs text-[#72777f] mt-0.5">
                                    {item.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Action Card Controls */}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleMoveOrder(item, -1)}
                                className="p-1.5 bg-[#f6f3ee] hover:bg-[#1c1c19] hover:text-white border border-[#1c1c19]/12 rounded-lg transition-colors"
                                title="Subir orden"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveOrder(item, 1)}
                                className="p-1.5 bg-[#f6f3ee] hover:bg-[#1c1c19] hover:text-white border border-[#1c1c19]/12 rounded-lg transition-colors"
                                title="Bajar orden"
                              >
                                <ArrowDown size={13} />
                              </button>
                              {onSwitchToCanvas && (
                                <button
                                  type="button"
                                  onClick={() => onSwitchToCanvas(item.nodeId)}
                                  className="px-2.5 py-1.5 bg-[#f6f3ee] hover:bg-[#0f4369] hover:text-white border border-[#1c1c19]/12 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors"
                                  title="Ver nodo en el Mapa Visual"
                                >
                                  <Eye size={12} /> Mapa
                                </button>
                              )}
                              {onDeleteNode && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteNode(item.nodeId)}
                                  className="p-1.5 text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 rounded-lg transition-colors"
                                  title="Eliminar acción del esquema"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Inline Quick Editors: Category, Tool, Filters & Parameters */}
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#fcf9f4] p-3.5 rounded-xl border border-[#1c1c19]/10">
                            {/* Category & Tool Selectors */}
                            <div className="md:col-span-4 space-y-2">
                              <div>
                                <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                                  Categoría Revit
                                </label>
                                <select
                                  value={item.category}
                                  onChange={(e) =>
                                    handleUpdateAction(item, { category: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                                >
                                  {REVIT_CATEGORIES.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.icon} {c.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                                  Herramienta Revit
                                </label>
                                <select
                                  value={item.tool}
                                  onChange={(e) =>
                                    handleUpdateAction(item, { tool: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                                >
                                  {REVIT_TOOLS.map((t) => (
                                    <option key={t.id} value={t.id}>
                                      {t.icon} {t.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Filters */}
                            <div className="md:col-span-4 space-y-1.5">
                              <span className="flex items-center gap-1 text-[11px] font-semibold text-[#0f4369]">
                                <Filter size={11} /> Filtros de selección
                              </span>
                              <div className="grid grid-cols-2 gap-1.5">
                                <input
                                  type="text"
                                  value={item.filter?.type_name || ''}
                                  onChange={(e) =>
                                    handleUpdateAction(item, {
                                      filter: { ...item.filter, type_name: e.target.value }
                                    })
                                  }
                                  placeholder="Tipo..."
                                  className="px-2 py-1.5 text-[11px] bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                                />
                                <input
                                  type="text"
                                  value={item.filter?.family_name || ''}
                                  onChange={(e) =>
                                    handleUpdateAction(item, {
                                      filter: { ...item.filter, family_name: e.target.value }
                                    })
                                  }
                                  placeholder="Familia..."
                                  className="px-2 py-1.5 text-[11px] bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                                />
                                <input
                                  type="text"
                                  value={item.filter?.level_name || ''}
                                  onChange={(e) =>
                                    handleUpdateAction(item, {
                                      filter: { ...item.filter, level_name: e.target.value }
                                    })
                                  }
                                  placeholder="Nivel..."
                                  className="px-2 py-1.5 text-[11px] bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                                />
                                <input
                                  type="text"
                                  value={item.filter?.search_text || ''}
                                  onChange={(e) =>
                                    handleUpdateAction(item, {
                                      filter: { ...item.filter, search_text: e.target.value }
                                    })
                                  }
                                  placeholder="Texto/Plano..."
                                  className="px-2 py-1.5 text-[11px] bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                                />
                              </div>
                            </div>

                            {/* Parameters */}
                            <div className="md:col-span-4 space-y-1.5">
                              <span className="flex items-center gap-1 text-[11px] font-semibold text-[#0f4369]">
                                <Sliders size={11} /> Parámetros objetivo
                              </span>
                              <div className="space-y-1.5 max-h-24 overflow-y-auto">
                                {Object.entries(item.parameters || {}).map(([pk, pv]) => (
                                  <div key={pk} className="flex items-center gap-1.5">
                                    <span className="px-2 py-1 bg-[#1c1c19] text-white rounded-md font-mono text-[11px] font-medium truncate max-w-[100px]">
                                      {pk}
                                    </span>
                                    <input
                                      type="text"
                                      value={pv}
                                      onChange={(e) =>
                                        handleUpdateAction(item, {
                                          parameters: {
                                            ...item.parameters,
                                            [pk]: e.target.value
                                          }
                                        })
                                      }
                                      className="flex-1 px-2 py-1 text-[11px] bg-white border border-[#1c1c19]/12 rounded-md focus:outline-none focus:border-[#0f4369]"
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* RIGHT COLUMN: LIVE REVIT PLUGIN PAYLOAD & RECEIVER INSTRUCTIONS */}
          {showJsonPanel && (
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-[#1c1c19] text-white rounded-2xl shadow-md border border-[#1c1c19]/12 p-5 sticky top-24">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <span className="text-[11px] font-semibold text-amber-300">
                      Salida Review Plugin (.RVT)
                    </span>
                    <h3 className="text-sm font-bold tracking-tight">
                      JSON de cola de acciones
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyPluginJson}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 text-[#1c1c19] hover:bg-white text-[11px] font-semibold flex items-center gap-1 transition-colors shrink-0"
                  >
                    {copiedPayload ? <Check size={12} /> : <Copy size={12} />}
                    {copiedPayload ? 'Copiado' : 'Copiar'}
                  </button>
                </div>

                <p className="text-xs text-white/75 mb-3 leading-relaxed">
                  Pega este JSON en la pestaña{' '}
                  <strong className="text-amber-300">Esquemas &amp; Acciones IA</strong> dentro del Plugin de Revit para simular y ejecutar toda la secuencia en tu modelo activo.
                </p>

                <pre className="w-full h-[420px] overflow-y-auto p-3.5 bg-black/60 text-emerald-300 font-mono text-[11px] rounded-xl border border-white/10 leading-relaxed">
                  {JSON.stringify(compiledPayload, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RevitActionsTabView;
