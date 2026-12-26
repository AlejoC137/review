import React, { useState, useEffect } from 'react';
import ResourceList from './ResourceList';
import {
  Layers, FileText, Edit2, Save, Link as LinkIcon, Unlink,
  ExternalLink, ArrowRight, Eye, Search, Trash2, Database, X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useResources } from '../../hooks/useResources';
import { useNavigate } from 'react-router-dom';
import ContentBlockEditor from './ContentBlockEditor';
import { BROLL_IMAGES } from '../../services/brollImages';
import { useRoadmap } from '../../context/RoadmapContext';
import { supabase } from '../../services/supabaseClient';

export default function ModuleDetailCard({ moduleData: initialData }) {
  const { isAdmin } = useAuth();
  const { updateModule, updateModuleBlocks, uploadModuleImage } = useRoadmap();
  const {
    moduleResources,
    fetchResourcesForModule,
    linkResourceToModule,
    unlinkResourceFromModule,
    createResource,
    loading: resourcesLoading
  } = useResources();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [moduleData, setModuleData] = useState(initialData);
  const [blocks, setBlocks] = useState(initialData.blocks || []);

  useEffect(() => {
    if (isEditing) return;
    if (initialData.blocks && initialData.blocks.length > 0) {
      setBlocks(initialData.blocks);
    } else if (initialData.parameters) {
      setBlocks([{ type: 'text', content: initialData.parameters, id: 'initial-migration' }]);
    } else {
      setBlocks([]);
    }
  }, [initialData.id, initialData.blocks, isEditing]);

  const [showResourceAggregator, setShowResourceAggregator] = useState(false);
  const [showExternalLinkForm, setShowExternalLinkForm] = useState(false);
  const [showSchemaExternalLinkForm, setShowSchemaExternalLinkForm] = useState(false);
  const [externalLinkData, setExternalLinkData] = useState({ title: '', url: '' });
  const [isCreatingLink, setIsCreatingLink] = useState(false);

  const [aggregatorTab, setAggregatorTab] = useState('resources');
  const [allEsquemaNodes, setAllEsquemaNodes] = useState([]);
  const [searchEsquema, setSearchEsquema] = useState('');
  const [associatedEsquemas, setAssociatedEsquemas] = useState([]);

  useEffect(() => {
    if (moduleData?.id) {
      fetchResourcesForModule(moduleData.id);

      const fetchAssociatedEsquemas = async () => {
        const { data } = await supabase
          .from('esquema_nodes_modules')
          .select('node_id, esquema_id, esquemas ( id, name )')
          .eq('module_id', moduleData.id);

        if (data && data.length > 0) {
          const nodeIds = data.map(link => link.node_id);
          const { data: nodesData } = await supabase
            .from('esquema_nodes')
            .select('id, name')
            .in('id', nodeIds);

          const nodeNameMap = {};
          if (nodesData) {
            nodesData.forEach(n => {
              nodeNameMap[n.id] = n.name;
            });
          }

          const formatted = data.map(link => {
            const esq = link.esquemas;
            if (!esq) return null;
            return {
              esquema_id: esq.id,
              esquema_name: esq.name,
              node_id: link.node_id,
              node_name: nodeNameMap[link.node_id] || `[ELIMINADO] ${link.node_id}`
            };
          }).filter(Boolean);

          setAssociatedEsquemas(formatted);
        } else {
          setAssociatedEsquemas([]);
        }
      };

      fetchAssociatedEsquemas();

      const fetchAllNodes = async () => {
        const { data } = await supabase
          .from('esquema_nodes')
          .select('id, name, esquema_id, esquemas ( name )');
        if (data) {
          const flattened = data.map(node => ({
            esquema_id: node.esquema_id,
            esquema_name: node.esquemas?.name || 'Esquema',
            node_id: node.id,
            node_name: node.name
          }));
          setAllEsquemaNodes(flattened);
        }
      };
      fetchAllNodes();
    }
  }, [moduleData?.id, fetchResourcesForModule]);

  const handleLinkEsquemaNode = async (node) => {
    if (associatedEsquemas.find(a => a.esquema_id === node.esquema_id && a.node_id === node.node_id)) {
      alert("This node is already associated with this module.");
      return;
    }

    const { error } = await supabase.from('esquema_nodes_modules').insert([{
      esquema_id: node.esquema_id,
      node_id: node.node_id,
      module_id: moduleData.id
    }]);

    if (!error) {
      setAssociatedEsquemas(prev => [...prev, node]);
      setSearchEsquema('');
    }
  };

  const handleUnlinkEsquemaNode = async (esquemaId, nodeId) => {
    if (!window.confirm("¿Seguro que deseas desconectar este esquema de este módulo?")) return;
    const { error } = await supabase
      .from('esquema_nodes_modules')
      .delete()
      .eq('esquema_id', esquemaId)
      .eq('node_id', nodeId)
      .eq('module_id', moduleData.id);

    if (!error) {
      setAssociatedEsquemas(prev => prev.filter(a => !(a.esquema_id === esquemaId && a.node_id === nodeId)));
    }
  };

  const handleSave = async () => {
    setIsEditing(false);
    try {
      await updateModule(moduleData.id, {
        title: moduleData.title,
        description: moduleData.description,
        parameters: blocks.filter(b => b.type === 'text').map(b => b.content).join('\n\n'),
        notes: moduleData.notes,
        sort_order: moduleData.sort_order,
        image_url: moduleData.image_url
      });
      await updateModuleBlocks(moduleData.id, blocks);
    } catch (err) {
      console.error("Error saving module:", err);
      alert("Error al guardar los cambios.");
    }
  };

  const handleLinkResource = async (resource) => {
    if (moduleResources.find(r => r.id === resource.id)) {
      alert("This resource is already linked to the module.");
      return;
    }
    await linkResourceToModule(moduleData.id, resource.id);
    setShowResourceAggregator(false);
  };

  const handleCreateExternalLink = async () => {
    if (!externalLinkData.title || !externalLinkData.url) {
      alert("Por favor ingresa un título y una URL.");
      return;
    }

    setIsCreatingLink(true);
    try {
      const newResource = await createResource({
        title: externalLinkData.title,
        url: externalLinkData.url,
        category: 'Documentos',
        description: `Link externo agregado a ${moduleData.title}`,
        sort_order: (moduleResources.length > 0) ? Math.max(...moduleResources.map(r => r.sort_order || 0)) + 1 : 0
      });

      if (newResource?.id) {
        await linkResourceToModule(moduleData.id, newResource.id);
        setExternalLinkData({ title: '', url: '' });
        setShowExternalLinkForm(false);
      }
    } catch (err) {
      console.error(err);
      alert("Error al crear el enlace.");
    } finally {
      setIsCreatingLink(false);
    }
  };

  if (!moduleData) return null;

  const inputClass =
    'w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3 py-2 text-xs text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369] transition-colors';

  return (
    <>
      <div className="w-full bg-white border border-[#1c1c19]/12 rounded-2xl shadow-sm relative overflow-hidden">
        {/* Top Meta Bar */}
        <div className="border-b border-[#1c1c19]/10 px-5 md:px-10 py-4 bg-[#f6f3ee] flex justify-between items-center gap-3">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-7 h-7 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
              <Layers size={15} />
            </div>
            <span className="text-xs font-semibold text-[#0f4369] truncate">
              {moduleData.phaseTitle || "Introduction"}
            </span>
            <span className="text-[#1c1c19]/25 shrink-0">/</span>
            <span className="text-xs font-mono text-[#72777f] truncate">
              MOD_{moduleData.id}
            </span>
          </div>

          {isAdmin && (
            <button
              onClick={() => isEditing ? handleSave() : setIsEditing(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                isEditing
                  ? 'bg-[#0f4369] text-white hover:bg-[#0b3350] shadow-sm'
                  : 'bg-white text-[#1c1c19] border border-[#1c1c19]/15 hover:bg-[#fcf9f4]'
              }`}
            >
              {isEditing ? <><Save size={14} /> Guardar cambios</> : <><Edit2 size={14} /> Editar módulo</>}
            </button>
          )}
        </div>

        {/* Module Header */}
        <div className="p-6 md:p-10 pb-6 md:pb-8">
          {isEditing ? (
            <input
              type="text"
              value={moduleData.title}
              onChange={(e) => setModuleData({ ...moduleData, title: e.target.value })}
              className="w-full bg-[#fcf9f4] border border-[#0f4369]/40 rounded-xl p-3 text-2xl md:text-4xl text-[#1c1c19] font-bold mb-5 focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
            />
          ) : (
            <h1 className="text-2xl md:text-4xl text-[#1c1c19] font-bold tracking-tight mb-5 max-w-4xl leading-tight">
              {moduleData.title}
            </h1>
          )}

          {isEditing ? (
            <textarea
              value={moduleData.description || `Detailed overview of the "${moduleData.title}" module requirements...`}
              onChange={(e) => setModuleData({ ...moduleData, description: e.target.value })}
              className="w-full h-28 bg-[#fcf9f4] border border-[#0f4369]/40 rounded-xl p-3 text-[#1c1c19] text-sm mb-6 focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
            />
          ) : (
            <p className="text-[#1c1c19]/80 text-sm md:text-base max-w-3xl leading-relaxed mb-6 border-l-2 border-[#0f4369] pl-4">
              {moduleData.description || `Detailed overview of the "${moduleData.title}" module requirements...`}
            </p>
          )}

          {isEditing && (
            <div className="flex flex-col gap-4 mb-6 p-5 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl">
              <div>
                <label className="text-xs font-medium text-[#72777f] block mb-1.5">Nota técnica interna (pie de documento)</label>
                <textarea
                  value={moduleData.notes || ''}
                  onChange={(e) => setModuleData({ ...moduleData, notes: e.target.value })}
                  placeholder="Ej. Asegurar precisión de 0px en todos los planos de coordenadas."
                  className={`${inputClass} h-20 resize-none`}
                />
              </div>

              <div className="flex items-center gap-3">
                <label className="text-xs font-medium text-[#72777f]">Orden (sort_order):</label>
                <input
                  type="number"
                  value={moduleData.sort_order || 0}
                  onChange={(e) => setModuleData({ ...moduleData, sort_order: parseInt(e.target.value, 10) || 0 })}
                  className="w-20 px-2.5 py-1.5 bg-white border border-[#1c1c19]/15 rounded-lg text-sm font-mono text-center focus:outline-none focus:border-[#0f4369]"
                  min="0"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#72777f] block mb-2">Imagen de fondo</label>
                <div className="flex gap-2 flex-wrap bg-white border border-[#1c1c19]/10 rounded-lg p-3">
                  <button
                    onClick={() => setModuleData({ ...moduleData, image_url: null })}
                    className={`w-16 h-10 rounded-md border text-[11px] font-medium transition-colors ${
                      !moduleData.image_url ? 'border-[#0f4369] bg-[#0f4369]/10 text-[#0f4369]' : 'border-[#1c1c19]/12 bg-[#fcf9f4] text-[#72777f] hover:border-[#1c1c19]/30'
                    }`}
                  >
                    Ninguna
                  </button>
                  {BROLL_IMAGES.map((img) => (
                    <button
                      key={img}
                      onClick={() => setModuleData({ ...moduleData, image_url: img })}
                      className={`w-16 h-10 rounded-md border overflow-hidden relative transition-all ${
                        moduleData.image_url === img ? 'border-[#0f4369] ring-2 ring-[#0f4369]/25' : 'border-[#1c1c19]/12 hover:border-[#1c1c19]/30'
                      }`}
                    >
                      <img src={img} className="w-full h-full object-cover" alt="Broll" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Schemas & Resources Grid */}
        <div className="p-6 md:p-10 bg-[#fcf9f4] border-t border-[#1c1c19]/10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            {/* Associated BIM Schemas */}
            <div className="w-full space-y-4">
              <div className="flex flex-wrap justify-between items-center border-b border-[#1c1c19]/10 pb-3 gap-2">
                <h3 className="text-sm font-semibold text-[#1c1c19] flex items-center gap-2">
                  <Database size={16} className="text-[#0f4369]" />
                  Esquemas BIM asociados
                </h3>
                {isAdmin && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        setAggregatorTab('esquemas');
                        setShowResourceAggregator(true);
                        setShowSchemaExternalLinkForm(false);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-[#0f4369]/25 text-[#0f4369] bg-white hover:bg-[#0f4369]/5 transition-colors"
                    >
                      <LinkIcon size={12} /> Vincular esquema
                    </button>
                    <button
                      onClick={() => {
                        setShowSchemaExternalLinkForm(!showSchemaExternalLinkForm);
                        setShowResourceAggregator(false);
                      }}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors ${
                        showSchemaExternalLinkForm
                          ? 'bg-red-600 text-white border-red-600'
                          : 'text-red-700 border-red-200 bg-white hover:bg-red-50'
                      }`}
                    >
                      <ExternalLink size={12} /> {showSchemaExternalLinkForm ? "Cancelar" : "Enlace externo"}
                    </button>
                  </div>
                )}
              </div>

              {showSchemaExternalLinkForm && isAdmin && (
                <div className="p-4 bg-white border border-red-200 rounded-xl shadow-sm space-y-3">
                  <h4 className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
                    <ExternalLink size={13} /> Crear enlace externo para esquema
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] font-medium text-[#72777f] block mb-1">Título de referencia</label>
                      <input
                        type="text"
                        value={externalLinkData.title}
                        onChange={(e) => setExternalLinkData({ ...externalLinkData, title: e.target.value })}
                        placeholder="Ej. Norma técnica complementaria"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#72777f] block mb-1">URL / Enlace</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={externalLinkData.url}
                          onChange={(e) => setExternalLinkData({ ...externalLinkData, url: e.target.value })}
                          placeholder="https://..."
                          className={inputClass}
                        />
                        <button
                          onClick={handleCreateExternalLink}
                          disabled={isCreatingLink}
                          className="bg-[#0f4369] text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-[#0b3350] transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          {isCreatingLink ? "Guardando..." : "Añadir"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-5">
                {associatedEsquemas.length === 0 ? (
                  <div className="p-6 border border-dashed border-[#1c1c19]/15 rounded-xl text-center bg-white">
                    <p className="text-xs text-[#72777f]">No hay esquemas BIM vinculados a este módulo.</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#72777f] block">
                        Ecosistemas BIM vinculados
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {Array.from(new Set(associatedEsquemas.map(a => a.esquema_id))).map(id => {
                          const esq = associatedEsquemas.find(a => a.esquema_id === id);
                          return (
                            <button
                              key={id}
                              onClick={() => navigate(`/esquemas/${id}`)}
                              className="bg-[#0f4369] text-white px-3.5 py-2 rounded-lg hover:bg-[#0b3350] shadow-sm transition-colors inline-flex items-center gap-2 text-xs font-medium"
                            >
                              <Database size={13} />
                              <span>{esq.esquema_name}</span>
                              <ArrowRight size={13} />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#72777f] block">
                        Puntos de información específicos
                      </span>
                      {associatedEsquemas.map((assoc, i) => (
                        <div key={i} className="group bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm p-3 flex flex-col sm:flex-row sm:items-center gap-3">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="w-9 h-9 shrink-0 rounded-lg bg-[#0f4369]/8 text-[#0f4369] flex items-center justify-center">
                              <Database size={16} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-[11px] font-medium text-[#0f4369] block truncate">{assoc.esquema_name}</span>
                              <h4 className="text-xs font-semibold text-[#1c1c19] truncate">{assoc.node_name}</h4>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => navigate(`/esquemas/${assoc.esquema_id}?selectedNode=${assoc.node_id}`)}
                              className="bg-[#f6f3ee] text-[#0f4369] p-1.5 rounded-lg hover:bg-[#0f4369] hover:text-white transition-colors"
                              title="Ver este esquema"
                            >
                              <Eye size={14} />
                            </button>
                            {isAdmin && (
                              <button
                                onClick={() => handleUnlinkEsquemaNode(assoc.esquema_id, assoc.node_id)}
                                className="bg-white border border-red-200 text-red-600 p-1.5 rounded-lg opacity-70 group-hover:opacity-100 hover:bg-red-50 transition-colors"
                                title="Quitar asociación"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Module Resources */}
            <div className="w-full space-y-4">
              <div className="flex flex-wrap justify-between items-center border-b border-[#1c1c19]/10 pb-3 gap-2">
                <h3 className="text-sm font-semibold text-[#1c1c19] flex items-center gap-2">
                  <FileText size={16} className="text-[#0f4369]" />
                  Recursos del módulo
                </h3>
                {isAdmin && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        setAggregatorTab('resources');
                        setShowResourceAggregator(!showResourceAggregator);
                        setShowExternalLinkForm(false);
                      }}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors ${
                        showResourceAggregator && aggregatorTab === 'resources'
                          ? 'bg-[#0f4369] text-white border-[#0f4369]'
                          : 'text-[#0f4369] border-[#0f4369]/25 bg-white hover:bg-[#0f4369]/5'
                      }`}
                    >
                      <LinkIcon size={12} /> {showResourceAggregator && aggregatorTab === 'resources' ? "Cerrar" : "Enlace interno"}
                    </button>
                    <button
                      onClick={() => {
                        setShowExternalLinkForm(!showExternalLinkForm);
                        setShowResourceAggregator(false);
                      }}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors ${
                        showExternalLinkForm
                          ? 'bg-red-600 text-white border-red-600'
                          : 'text-red-700 border-red-200 bg-white hover:bg-red-50'
                      }`}
                    >
                      <ExternalLink size={12} /> {showExternalLinkForm ? "Cancelar" : "Enlace externo"}
                    </button>
                  </div>
                )}
              </div>

              {showExternalLinkForm && isAdmin && (
                <div className="p-4 bg-white border border-red-200 rounded-xl shadow-sm space-y-3">
                  <h4 className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
                    <ExternalLink size={13} /> Crear enlace externo
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] font-medium text-[#72777f] block mb-1">Título del recurso</label>
                      <input
                        type="text"
                        value={externalLinkData.title}
                        onChange={(e) => setExternalLinkData({ ...externalLinkData, title: e.target.value })}
                        placeholder="Ej. Estándar ISO avanzado"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#72777f] block mb-1">URL (Drive, Web, etc.)</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={externalLinkData.url}
                          onChange={(e) => setExternalLinkData({ ...externalLinkData, url: e.target.value })}
                          placeholder="https://drive.google.com/..."
                          className={inputClass}
                        />
                        <button
                          onClick={handleCreateExternalLink}
                          disabled={isCreatingLink}
                          className="bg-[#0f4369] text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-[#0b3350] transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          {isCreatingLink ? "Guardando..." : "Añadir"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                {resourcesLoading ? (
                  <div className="text-xs text-[#72777f] p-4">Cargando recursos...</div>
                ) : moduleResources.length === 0 ? (
                  <div className="p-6 border border-dashed border-[#1c1c19]/15 rounded-xl text-center bg-white">
                    <p className="text-xs text-[#72777f]">No hay recursos vinculados a este módulo.</p>
                  </div>
                ) : (
                  moduleResources.map(res => (
                    <div key={res.id} className="group bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm hover:shadow-md transition-shadow p-3 flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 shrink-0 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/10 flex items-center justify-center overflow-hidden">
                          {res.image_url ? (
                            <img src={res.image_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <FileText size={16} className="text-[#0f4369]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-[11px] font-medium text-[#0f4369]">{res.category}</span>
                          </div>
                          <h4 className="text-xs font-semibold text-[#1c1c19] truncate">{res.title}</h4>
                          {res.description && (
                            <p className="text-[11px] text-[#72777f] truncate">{res.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                        <button
                          onClick={() => {
                            if (res.project_id) {
                              navigate(`/project/${res.project_id}?tab=protocolos&resourceId=${res.id}`);
                            } else {
                              navigate(`/resource/${res.id}`);
                            }
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-white bg-[#0f4369] rounded-lg px-2.5 py-1.5 hover:bg-[#0b3350] transition-colors"
                        >
                          <ArrowRight size={12} /> Ver
                        </button>
                        {res.url && (
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1c1c19] bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-lg px-2.5 py-1.5 hover:bg-[#e5e2dd] transition-colors"
                          >
                            <ExternalLink size={12} /> Drive
                          </a>
                        )}
                        {isAdmin && (
                          <button
                            onClick={() => unlinkResourceFromModule(moduleData.id, res.id)}
                            className="text-[#72777f] hover:text-red-600 transition-colors p-1.5 rounded-lg hover:bg-red-50"
                            title="Desvincular del módulo"
                          >
                            <Unlink size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Aggregator Modal */}
          {showResourceAggregator && isAdmin && (
            <div className="fixed inset-0 z-[100] flex flex-col bg-[#fcf9f4]">
              <div className="bg-white border-b border-[#1c1c19]/12 px-5 md:px-8 py-4 sticky top-0 z-10 flex flex-col md:flex-row md:justify-between md:items-center gap-4 shadow-sm">
                <div>
                  <h2 className="font-semibold text-[#1c1c19] text-lg">Agregador de enlaces internos</h2>
                  <p className="text-xs text-[#72777f] mt-0.5">
                    Selecciona un recurso global o nodo de esquema BIM para vincular a MOD_{moduleData.id}.
                  </p>
                </div>

                <div className="flex bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg p-1 gap-1">
                  <button
                    onClick={() => setAggregatorTab('resources')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      aggregatorTab === 'resources' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'
                    }`}
                  >
                    Recursos
                  </button>
                  <button
                    onClick={() => setAggregatorTab('esquemas')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      aggregatorTab === 'esquemas' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'
                    }`}
                  >
                    Esquemas BIM
                  </button>
                </div>

                <button
                  onClick={() => setShowResourceAggregator(false)}
                  className="inline-flex items-center justify-center gap-1.5 bg-[#1c1c19] text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-[#0f4369] transition-colors"
                >
                  <X size={14} /> Cerrar
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 md:p-8 max-w-7xl mx-auto w-full">
                {aggregatorTab === 'resources' ? (
                  <ResourceList moduleMode={true} moduleId={moduleData.id} onSelectResource={handleLinkResource} />
                ) : (
                  <div className="flex flex-col gap-6">
                    <div className="bg-white border border-[#1c1c19]/12 rounded-xl px-4 py-3 flex items-center gap-3 shadow-sm">
                      <Search size={18} className="text-[#0f4369]" />
                      <input
                        autoFocus
                        value={searchEsquema}
                        onChange={e => setSearchEsquema(e.target.value)}
                        placeholder="Buscar nodo de esquema... (ej. ISO, MEP, LOD)"
                        className="flex-1 bg-transparent border-none text-sm text-[#1c1c19] outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-20">
                      {allEsquemaNodes
                        .filter(n => n.node_name.toLowerCase().includes(searchEsquema.toLowerCase()) || n.esquema_name.toLowerCase().includes(searchEsquema.toLowerCase()))
                        .map((node, i) => {
                          const isLinked = associatedEsquemas.some(a => a.esquema_id === node.esquema_id && a.node_id === node.node_id);
                          return (
                            <div
                              key={`${node.esquema_id}-${node.node_id}-${i}`}
                              className={`bg-white border rounded-xl p-4 flex flex-col justify-between transition-all ${
                                isLinked ? 'border-[#0f4369]/15 opacity-55' : 'border-[#1c1c19]/12 shadow-sm hover:shadow-md hover:border-[#0f4369]/30'
                              }`}
                            >
                              <div className="mb-4">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <Database size={12} className="text-[#0f4369]" />
                                  <span className="text-[11px] font-medium text-[#0f4369] truncate">{node.esquema_name}</span>
                                </div>
                                <h4 className="font-semibold text-sm text-[#1c1c19] line-clamp-2">{node.node_name}</h4>
                              </div>
                              <button
                                disabled={isLinked}
                                onClick={() => handleLinkEsquemaNode(node)}
                                className={`w-full py-2 rounded-lg text-xs font-medium transition-colors ${
                                  isLinked
                                    ? 'bg-[#f6f3ee] text-[#72777f] cursor-not-allowed'
                                    : 'bg-[#0f4369] text-white hover:bg-[#0b3350]'
                                }`}
                              >
                                {isLinked ? 'Vinculado' : 'Vincular componente'}
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Execution Parameters Content */}
      <div className="mt-10 mb-16 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
        <div className="flex items-center justify-center mb-6">
          <div className="h-px flex-1 bg-[#1c1c19]/10"></div>
          <h3 className="mx-5 text-xs font-semibold text-[#72777f] uppercase tracking-wider">
            Parámetros de ejecución
          </h3>
          <div className="h-px flex-1 bg-[#1c1c19]/10"></div>
        </div>

        <div className="w-full bg-white border border-[#1c1c19]/12 rounded-2xl py-6 md:py-10 px-4 md:px-10 shadow-sm relative overflow-hidden">
          <div className="w-full">
            <ContentBlockEditor
              blocks={blocks}
              onChange={setBlocks}
              onUploadImage={uploadModuleImage}
              isEditing={isEditing}
            />
          </div>

          <div className="mt-8 md:mt-12 pt-5 border-t border-dashed border-[#1c1c19]/15 text-[#493f36] text-xs md:text-sm flex items-start gap-3 bg-[#f6f3ee] rounded-xl p-4 md:p-6">
            <div>
              <span className="block font-semibold mb-0.5 text-[11px] uppercase tracking-wider text-[#72777f]">
                Nota interna de documentación
              </span>
              {moduleData.notes || "Asegurar precisión de 0px en todos los planos de coordenadas."}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
