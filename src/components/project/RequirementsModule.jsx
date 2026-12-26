import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText, FilePlus, Layers, Eye, Plus, Edit3, X, Save, RefreshCw, Trash2,
  GripVertical, Check
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { projectService } from '../../services/projectService';
import { supabase } from '../../services/supabaseClient';
import { buildTreeFromFlatNodes } from '../../utils/schemaUtils';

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

export default function RequirementsModule({ project }) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState('Todos');
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [staffList, setStaffList] = useState([]);

  // Drag & Drop display order (localStorage, no DB changes)
  const orderKey = `review_requirements_order_${project?.id || 'GENERAL'}`;
  const [reqOrder, setReqOrder] = useState(() => readOrder(orderKey));
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [toast, setToast] = useState(null);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
  const [selectedReq, setSelectedReq] = useState(null);

  const [formData, setFormData] = useState({
    id: null,
    req_code: '',
    name: '',
    format_type: '.DOC',
    roles: '',
    description: '',
    category: 'Iniciales'
  });

  const categories = ['Todos', 'Iniciales', 'Operativos', 'Gestión', 'Entregables Finales', 'Plantillas'];

  useEffect(() => {
    setReqOrder(readOrder(`review_requirements_order_${project?.id || 'GENERAL'}`));
    fetchRequirements();
  }, [project?.id]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const fetchRequirements = async () => {
    try {
      setLoading(true);
      const data = await projectService.getInformationRequirements(project?.id);
      setRequirements(data || []);

      const staff = await projectService.getStaff();
      setStaffList(staff || []);
    } catch (err) {
      console.error("Error fetching requirements or staff:", err);
    } finally {
      setLoading(false);
    }
  };

  const orderedRequirements = useMemo(() => {
    if (!Array.isArray(reqOrder) || reqOrder.length === 0) return requirements;
    const orderMap = new Map(reqOrder.map((id, idx) => [String(id), idx]));
    return [...requirements].sort((a, b) => {
      const idxA = orderMap.has(String(a.id)) ? orderMap.get(String(a.id)) : Number.MAX_SAFE_INTEGER;
      const idxB = orderMap.has(String(b.id)) ? orderMap.get(String(b.id)) : Number.MAX_SAFE_INTEGER;
      return idxA - idxB;
    });
  }, [requirements, reqOrder]);

  const filteredData = activeTab === 'Todos'
    ? orderedRequirements.filter(req => req.category !== 'Plantillas')
    : orderedRequirements.filter(req => req.category === activeTab);

  const totalInstancias = requirements.filter(r => r.category !== 'Plantillas').length;

  const handleDropReorder = (sourceId, targetId) => {
    if (!sourceId || !targetId || String(sourceId) === String(targetId)) return;

    const allIds = orderedRequirements.map((r) => String(r.id));
    const fromIdx = allIds.indexOf(String(sourceId));
    const toIdx = allIds.indexOf(String(targetId));
    if (fromIdx === -1 || toIdx === -1) return;

    const updated = [...allIds];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);

    setReqOrder(updated);
    writeOrder(orderKey, updated);
    showToast('Orden de requisitos actualizado');
  };

  const getRoleColor = (role) => {
    if (!role) return 'bg-[#f6f3ee] text-[#72777f] border-[#1c1c19]/12';
    if (role.includes('Appointing Party')) return 'bg-blue-50 text-blue-700 border-blue-200';
    if (role.includes('Lead Appointed Party')) return 'bg-purple-50 text-purple-700 border-purple-200';
    if (role.includes('Task Teams')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    return 'bg-[#f6f3ee] text-[#1c1c19] border-[#1c1c19]/12';
  };

  const getTypeIcon = (type) => {
    if (type === '.DOC') return <FileText size={13} />;
    if (type === '.FORM') return <Edit3 size={13} />;
    return <FileText size={13} />;
  };

  const openCreateModal = (template = null) => {
    setModalMode('create');
    if (template) {
      setFormData({
        id: null,
        req_code: template.req_code,
        name: `Copia de ${template.name}`,
        format_type: template.format_type || '.DOC',
        roles: template.roles || '',
        description: template.description || '',
        category: template.category === 'Plantillas' ? 'Iniciales' : (template.category || 'Iniciales')
      });
    } else {
      setFormData({
        id: null,
        req_code: '',
        name: '',
        format_type: '.DOC',
        roles: '',
        description: '',
        category: 'Iniciales'
      });
    }
    setIsModalOpen(true);
  };

  const openEditModal = (req) => {
    setModalMode('edit');
    setSelectedReq(req);
    setFormData({
      id: req.id,
      req_code: req.req_code || '',
      name: req.name || '',
      format_type: req.format_type || '.DOC',
      roles: req.roles || '',
      description: req.description || '',
      category: req.category || 'Iniciales'
    });
    setIsModalOpen(true);
  };

  const openViewModal = (req) => {
    setModalMode('view');
    setSelectedReq(req);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    try {
      if (modalMode === 'edit') {
        const { id, ...updates } = formData;
        await projectService.updateInformationRequirement(id, updates);
      } else {
        await projectService.createInformationRequirement({
          ...formData,
          project_id: project?.id || null
        });
      }
      setIsModalOpen(false);
      fetchRequirements();
    } catch (err) {
      console.error("Error saving requirement:", err);
      alert("Error al guardar el requisito.");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("¿Estás seguro de eliminar este requisito de información?")) {
      try {
        await projectService.deleteInformationRequirement(id);
        fetchRequirements();
      } catch (err) {
        console.error("Error deleting requirement:", err);
        alert("Error al eliminar el requisito.");
      }
    }
  };

  const handleSyncBep = async () => {
    if (!project?.id) return;
    setIsSyncing(true);
    try {
      console.log(`[Sync] Iniciando sincronización de Requisitos del BEP...`);
      // 1. Fetch BEP schema for this project
      const { data: schemas, error: schemaError } = await supabase
        .from('esquemas')
        .select('id')
        .eq('project', project.id)
        .limit(1);

      if (schemaError || !schemas || schemas.length === 0) {
        alert("No se encontró un esquema BEP asociado a este proyecto.");
        setIsSyncing(false);
        return;
      }

      // Fetch all nodes for this schema
      const { data: nodes, error: nodesErr } = await supabase
        .from('esquema_nodes')
        .select('*')
        .eq('esquema_id', schemas[0].id);

      if (nodesErr || !nodes || nodes.length === 0) {
        alert("No se encontraron nodos en esquema_nodes para este esquema.");
        setIsSyncing(false);
        return;
      }

      const mapData = buildTreeFromFlatNodes(nodes);
      if (!mapData || !mapData.children || mapData.children.length === 0) {
        alert("El esquema BEP está vacío o no tiene la estructura esperada.");
        setIsSyncing(false);
        return;
      }

      const newRequirements = [];

      // 2. Traverse mapData recursively to gather all nodes with category === 'Requisito'
      const processNodeAsync = async (node) => {
        if (node.category === 'Requisito') {
          console.log(`[Sync] Procesando requisito (como plantilla) encontrado en el esquema: "${node.name}" (${node.category})`);

          // Check if requirement with this name already exists in the current list
          const exists = requirements.some(r => r.name.toLowerCase() === node.name.toLowerCase());

          if (!exists) {
            console.log(`[Sync]   -> No existe. Agregando a la lista de creación...`);
            newRequirements.push({
              req_code: 'TPL',
              name: node.name,
              format_type: '.DOC',
              roles: node.roles || '',
              description: node.description || `Plantilla base sincronizada desde el Esquema BEP.`,
              category: 'Plantillas',
              project_id: project.id
            });
          } else {
            console.log(`[Sync]   -> Ya existe. Ignorando para evitar duplicados.`);
          }
        }

        if (node.children && node.children.length > 0) {
          for (const child of node.children) {
            await processNodeAsync(child);
          }
        }
      };

      await processNodeAsync(mapData);

      if (newRequirements.length > 0) {
        console.log(`[Sync] Insertando ${newRequirements.length} requisitos nuevos en la base de datos...`);
        const { error: insErr } = await supabase.from('information_requirements').insert(newRequirements);
        if (insErr) {
          console.error(`[Sync Error] Error al crear requisitos:`, insErr);
          alert("Ocurrió un error al crear los requisitos en la base de datos.");
        } else {
          console.log(`[Sync] ¡Sincronización de requisitos finalizada con éxito!`);
          alert(`¡${newRequirements.length} Requisitos de Información sincronizados con éxito!`);
          fetchRequirements();
        }
      } else {
        console.log(`[Sync] No se encontraron nuevos requisitos para sincronizar.`);
        alert("No hay nuevos requisitos para sincronizar. Todos los etiquetados ya existen.");
      }

    } catch (err) {
      console.error("Error syncing requirements:", err);
      alert("Ocurrió un error al sincronizar los requisitos del BEP.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteAllTemplates = async () => {
    if (!window.confirm("¿Estás seguro de ELIMINAR TODAS LAS PLANTILLAS? (No afectará las instancias creadas).")) {
      return;
    }

    try {
      setLoading(true);
      const { error } = await supabase
        .from('information_requirements')
        .delete()
        .eq('project_id', project.id)
        .eq('category', 'Plantillas');

      if (error) throw error;

      alert("Se eliminaron todas las plantillas. Puedes volver a sincronizar para restaurarlas.");
      fetchRequirements();
    } catch (err) {
      console.error("Error al eliminar plantillas:", err);
      alert("Error al intentar eliminar las plantillas.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto h-full flex flex-col overflow-hidden relative bg-[#fcf9f4]">
      {/* Inline Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[200] flex items-center gap-2 px-4 py-2.5 bg-[#1c1c19] text-white text-xs font-medium rounded-xl shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Check size={14} className="text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header Section */}
      <div className="flex-none flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5 pb-4 border-b border-[#1c1c19]/12">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#0f4369] text-white rounded-xl flex items-center justify-center shadow-sm shrink-0">
            <Layers size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#1c1c19] tracking-tight leading-tight">
              Requisitos de Información
            </h2>
            <p className="text-xs text-[#72777f] mt-0.5">
              Gestión documental y protocolos normativos ISO 19650 · Arrastra las tarjetas para priorizar
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleDeleteAllTemplates}
            className="flex items-center gap-2 px-3.5 py-2 bg-white border border-red-200 text-red-600 rounded-lg text-xs font-semibold shadow-sm hover:bg-red-50 transition-all"
            title="Eliminar todas las plantillas"
          >
            <Trash2 size={14} /> Purgar plantillas
          </button>
          <button
            onClick={handleSyncBep}
            disabled={isSyncing}
            className="flex items-center gap-2 px-3.5 py-2 bg-white border border-[#1c1c19]/12 text-[#1c1c19] rounded-lg text-xs font-semibold shadow-sm hover:bg-[#f6f3ee] transition-all disabled:opacity-50"
          >
            <RefreshCw size={14} className={isSyncing ? "animate-spin text-[#0f4369]" : "text-[#72777f]"} />
            {isSyncing ? 'Sincronizando...' : 'Sincronizar plantillas'}
          </button>
          <button
            onClick={() => openCreateModal()}
            className="flex items-center gap-2 px-4 py-2 bg-[#0f4369] text-white rounded-lg text-xs font-semibold shadow-sm hover:bg-[#0c3654] transition-all"
          >
            <Plus size={14} /> Crear nuevo
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex-none flex flex-wrap items-center gap-1.5 mb-5">
        {categories.map(cat => {
          const count = cat === 'Todos' ? totalInstancias : requirements.filter(r => r.category === cat).length;
          const isActive = activeTab === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveTab(cat)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                isActive
                  ? 'bg-[#0f4369] text-white border-[#0f4369] shadow-sm'
                  : 'bg-white text-[#72777f] border-[#1c1c19]/12 hover:text-[#1c1c19] hover:bg-[#f6f3ee]'
              }`}
            >
              <span>{cat}</span>
              <span className={`px-1.5 py-0.5 rounded-md text-[11px] font-medium ${
                isActive ? 'bg-white/20 text-white' : 'bg-[#f6f3ee] text-[#72777f]'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Grid of Requirements */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 pb-8">
        {loading ? (
          <div className="text-center p-12 text-[#72777f] text-sm animate-pulse">
            Cargando requisitos...
          </div>
        ) : filteredData.length === 0 ? (
          <div className="text-center p-12 text-[#72777f] text-sm bg-white border border-dashed border-[#1c1c19]/20 rounded-xl">
            No hay requisitos registrados en esta categoría.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredData.map(req => {
              const isDragging = String(draggingId) === String(req.id);
              const isDragOver = String(dragOverId) === String(req.id) && String(draggingId) !== String(req.id);

              return (
                <div
                  key={req.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggingId(req.id);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(req.id));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (String(dragOverId) !== String(req.id)) setDragOverId(req.id);
                  }}
                  onDragLeave={() => {
                    if (String(dragOverId) === String(req.id)) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const sourceId = e.dataTransfer.getData('text/plain') || draggingId;
                    handleDropReorder(sourceId, req.id);
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  className={`group relative bg-white border rounded-xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between min-h-[168px] ${
                    isDragging ? 'opacity-50 scale-[0.98]' : ''
                  } ${
                    isDragOver
                      ? 'border-[#0f4369] ring-2 ring-[#0f4369]/25 bg-[#0f4369]/[0.02]'
                      : 'border-[#1c1c19]/12'
                  }`}
                >
                  {/* Card Header */}
                  <div className="flex justify-between items-start gap-3 mb-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className="mt-2 p-0.5 rounded text-[#72777f]/50 hover:text-[#1c1c19] cursor-grab active:cursor-grabbing shrink-0 transition-colors"
                        title="Arrastrar para reordenar"
                      >
                        <GripVertical size={15} />
                      </span>
                      <div className="min-w-[44px] h-11 px-2 flex items-center justify-center rounded-xl border border-[#0f4369]/15 bg-[#0f4369]/5 shrink-0">
                        <span className="font-bold text-sm tracking-tight text-[#0f4369]">
                          {req.req_code || 'DOC'}
                        </span>
                      </div>
                      <div className="min-w-0 pt-0.5">
                        <h3 className="text-sm font-bold text-[#1c1c19] leading-snug line-clamp-2">
                          {req.name}
                        </h3>
                        <span className="text-[11px] font-medium text-[#72777f] mt-0.5 block">
                          {req.category}
                        </span>
                      </div>
                    </div>

                    <span className="shrink-0 text-[11px] font-mono font-semibold px-2.5 py-1 rounded-lg border border-[#1c1c19]/12 bg-[#f6f3ee] text-[#1c1c19] flex items-center gap-1.5">
                      {getTypeIcon(req.format_type)} {req.format_type}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="flex-1 mb-4 pl-7">
                    <p className="text-xs text-[#72777f] line-clamp-2 leading-relaxed">
                      {req.description || 'Sin descripción registrada.'}
                    </p>
                  </div>

                  {/* Footer */}
                  <div className="flex flex-wrap justify-between items-end gap-3 border-t border-[#1c1c19]/10 pt-3 mt-auto">
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-[#72777f] block mb-1">
                        Responsable
                      </span>
                      <span className={`text-[11px] font-semibold px-2.5 py-1 border rounded-lg inline-block truncate max-w-[200px] ${getRoleColor(req.roles)}`}>
                        {req.roles || 'No definido'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openViewModal(req)}
                        className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/12 text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-all"
                        title="Ver Detalles"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        onClick={() => openEditModal(req)}
                        className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/12 text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-all"
                        title="Editar requisito"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        onClick={() => openCreateModal(req)}
                        className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/12 text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-all"
                        title="Crear instancia basada en esto"
                      >
                        <FilePlus size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(req.id)}
                        className="flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-red-200 text-red-500 hover:bg-red-500 hover:text-white hover:border-red-500 transition-all ml-1"
                        title="Eliminar requisito"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        .md-editor table { border-collapse: collapse; width: 100%; margin-bottom: 1.5rem; background: white; border-radius: 0.75rem; overflow: hidden; border: 1px solid rgba(28,28,25,0.12); }
        .md-editor th, .md-editor td { border: 1px solid rgba(28,28,25,0.12); padding: 10px 14px; text-align: left; font-size: 0.85rem; }
        .md-editor th { background-color: #f6f3ee; font-weight: 700; color: #1c1c19; letter-spacing: 0.02em; }
        .md-editor tr:hover td { background-color: #fcf9f4; }
        .md-editor h1 { font-size: 1.75em; font-weight: 800; margin-top: 1.75rem; margin-bottom: 0.75rem; letter-spacing: -0.02em; border-bottom: 1px solid rgba(28,28,25,0.12); padding-bottom: 0.5rem; color: #1c1c19; }
        .md-editor h2 { font-size: 1.35em; font-weight: 700; margin-top: 1.5rem; margin-bottom: 0.6rem; color: #0f4369; }
        .md-editor h3 { font-size: 1.125em; font-weight: 700; margin-top: 1.25rem; margin-bottom: 0.4rem; color: #1c1c19; }
        .md-editor ul { list-style-type: disc; margin-left: 1.5rem; margin-bottom: 1rem; }
        .md-editor ol { list-style-type: decimal; margin-left: 1.5rem; margin-bottom: 1rem; }
        .md-editor p { margin-bottom: 0.9rem; line-height: 1.65; font-size: 0.92rem; color: #2b2b27; }
        .md-editor strong { font-weight: 700; color: #1c1c19; }
        .md-editor blockquote { border-left: 3px solid #0f4369; padding: 0.75rem 1rem; color: #493f36; background: #f6f3ee; border-radius: 0 0.5rem 0.5rem 0; margin-bottom: 1rem; }
      `}</style>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#1c1c19]/45 backdrop-blur-sm z-50 flex items-center justify-center p-4 lg:p-6">
          <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">

            {/* Modal Header */}
            <div className="flex-none px-6 py-4 border-b border-[#1c1c19]/12 flex justify-between items-center bg-[#f6f3ee]">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 bg-[#0f4369] text-white rounded-xl flex items-center justify-center shadow-sm">
                  {modalMode === 'view' ? <Eye size={18} /> : (modalMode === 'edit' ? <Edit3 size={18} /> : <FilePlus size={18} />)}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#1c1c19] tracking-tight leading-tight">
                    {modalMode === 'view' ? 'Documento de Requisito' : (modalMode === 'edit' ? 'Editar Documento' : 'Nuevo Documento')}
                  </h3>
                  <p className="text-xs text-[#72777f] mt-0.5">
                    {modalMode === 'view' ? selectedReq?.req_code : 'Editor de Especificación Técnica'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 bg-white border border-[#1c1c19]/12 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#fcf9f4] transition-colors shadow-sm"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-hidden bg-white flex">
              {modalMode === 'view' && selectedReq ? (
                <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-10 bg-[#fcf9f4]">
                  <div className="max-w-4xl mx-auto space-y-6">
                    {/* Header Doc */}
                    <div className="border border-[#1c1c19]/12 rounded-xl p-6 bg-white shadow-sm relative">
                      <div className="flex flex-col sm:flex-row gap-5 sm:items-center justify-between">
                        <div className="flex items-center gap-5">
                          <div className="px-4 py-3 rounded-xl bg-[#0f4369]/8 border border-[#0f4369]/15 text-3xl font-bold text-[#0f4369]">
                            {selectedReq.req_code}
                          </div>
                          <div>
                            <h1 className="text-2xl font-bold text-[#1c1c19] leading-tight">
                              {selectedReq.name}
                            </h1>
                            <div className="flex flex-wrap gap-2 mt-2.5">
                              <span className="text-xs font-medium px-2.5 py-1 rounded-lg border border-[#1c1c19]/12 bg-[#f6f3ee] text-[#1c1c19] flex items-center gap-1.5">
                                {getTypeIcon(selectedReq.format_type)} Formato: {selectedReq.format_type}
                              </span>
                              <span className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${getRoleColor(selectedReq.roles)}`}>
                                Responsable: {selectedReq.roles || 'No definido'}
                              </span>
                              <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-[#1c1c19] text-white">
                                {selectedReq.category}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Markdown Content */}
                    <div className="md-editor bg-white border border-[#1c1c19]/12 rounded-xl p-6 lg:p-8 shadow-sm">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {selectedReq.description || '*Sin contenido.*'}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
                  {/* Edit Form / Left Pane */}
                  <div className="w-full lg:w-1/2 flex flex-col border-b lg:border-b-0 lg:border-r border-[#1c1c19]/12 overflow-y-auto bg-white custom-scrollbar">
                    <div className="p-6 space-y-5 flex-1 flex flex-col">
                      {modalMode === 'create' && (
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#72777f]">
                            Plantilla Base (Opcional)
                          </label>
                          <select
                            onChange={(e) => {
                              const templateId = e.target.value;
                              if (!templateId) return;
                              const template = requirements.find(r => r.id === templateId);
                              if (template) {
                                setFormData({
                                  ...formData,
                                  req_code: template.req_code,
                                  name: template.name,
                                  format_type: template.format_type || '.DOC',
                                  roles: template.roles || '',
                                  description: template.description || '',
                                });
                              }
                            }}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-dashed border-[#0f4369]/50 text-sm font-medium outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369] transition-all cursor-pointer bg-[#0f4369]/[0.03] text-[#0f4369]"
                          >
                            <option value="">-- Seleccionar plantilla de esquema --</option>
                            {requirements.filter(r => r.category === 'Plantillas').map(tpl => (
                              <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#72777f]">
                            Código de Documento
                          </label>
                          <input
                            type="text"
                            value={formData.req_code}
                            onChange={(e) => setFormData({ ...formData, req_code: e.target.value })}
                            placeholder="Ej: PEB, AIR, EIR"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] font-semibold text-sm text-[#1c1c19] outline-none focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#72777f]">
                            Formato
                          </label>
                          <select
                            value={formData.format_type}
                            onChange={(e) => setFormData({ ...formData, format_type: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] font-semibold text-sm text-[#1c1c19] outline-none focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all cursor-pointer"
                          >
                            <option value=".DOC">.DOC (Documento / PEB)</option>
                            <option value=".FORM">.FORM (Formulario)</option>
                            <option value=".XLS">.XLS (Hoja de cálculo)</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#72777f]">
                          Título del Documento
                        </label>
                        <input
                          type="text"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Ej: Plan de Ejecución BIM"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] font-semibold text-sm text-[#1c1c19] outline-none focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#72777f]">
                            Roles / Autores
                          </label>
                          <select
                            value={formData.roles}
                            onChange={(e) => setFormData({ ...formData, roles: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] font-medium text-xs text-[#1c1c19] outline-none focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all cursor-pointer"
                          >
                            <option value="">-- Seleccionar autor / rol --</option>
                            {staffList.map(s => (
                              <option key={s.id} value={s.name}>{s.name} {s.role ? `(${s.role})` : ''}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#72777f]">
                            Categoría Estratégica
                          </label>
                          <select
                            value={formData.category}
                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] font-medium text-xs text-[#1c1c19] outline-none focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all cursor-pointer"
                          >
                            <option value="Iniciales">Iniciales</option>
                            <option value="Operativos">Operativos</option>
                            <option value="Gestión">Gestión</option>
                            <option value="Entregables Finales">Entregables Finales</option>
                            <option value="Plantillas">Plantillas</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1.5 flex-1 flex flex-col">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-semibold text-[#72777f]">
                            Contenido del Documento
                          </label>
                          <span className="text-[11px] font-medium text-[#72777f] bg-[#f6f3ee] px-2 py-0.5 rounded-md border border-[#1c1c19]/12">
                            Markdown compatible
                          </span>
                        </div>
                        <textarea
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          placeholder="Escribe aquí el contenido del documento usando Markdown (# Título, - Lista, | Tabla |...)"
                          className="w-full flex-1 min-h-[300px] p-4 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-sm outline-none focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 font-mono leading-relaxed resize-none custom-scrollbar"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Preview Form / Right Pane */}
                  <div className="hidden lg:flex w-1/2 flex-col bg-[#fcf9f4] overflow-hidden">
                    <div className="flex-none px-5 py-3 border-b border-[#1c1c19]/12 bg-[#f6f3ee] flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#1c1c19] flex items-center gap-2">
                        <Eye size={14} className="text-[#0f4369]" /> Vista Previa en Tiempo Real
                      </span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                      <div className="md-editor bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm max-w-full">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {formData.description || '*El documento está vacío. Escribe en el editor para ver los cambios aquí.*'}
                        </ReactMarkdown>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex-none px-6 py-4 border-t border-[#1c1c19]/12 bg-[#f6f3ee] flex justify-end gap-3 relative z-10">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-2.5 bg-white border border-[#1c1c19]/12 rounded-lg text-xs font-semibold text-[#1c1c19] hover:bg-[#fcf9f4] shadow-sm transition-all"
              >
                Cerrar
              </button>
              {(modalMode === 'create' || modalMode === 'edit') && (
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-5 py-2.5 bg-[#0f4369] text-white rounded-lg text-xs font-semibold hover:bg-[#0c3654] shadow-sm transition-all"
                >
                  <Save size={15} /> {modalMode === 'edit' ? 'Guardar Cambios' : 'Crear Documento'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
