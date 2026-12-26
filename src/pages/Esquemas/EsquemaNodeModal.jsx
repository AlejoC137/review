import React, { useState, useEffect } from 'react';
import { X, Search, Plus, Trash2, Database, FileText, Save, Eye, Users, BookOpen, Loader2 } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useNavigate } from 'react-router-dom';
import { NODE_TYPES } from './constants';
import { useResources } from '../../hooks/useResources';
import ContentBlockEditor from '../../components/modules/ContentBlockEditor';

const TYPE_BADGE_COLORS = {
  '.RVT': 'bg-blue-600',
  '.RTE': 'bg-teal-600',
  '.RFA': 'bg-purple-600',
  '.DWG': 'bg-orange-500',
  '.PDF': 'bg-red-500',
  '.DOC': 'bg-sky-500',
  '.MD': 'bg-amber-700',
};

const EsquemaNodeModal = ({ node, activeEsquema, onClose, onSave, isAdmin, onAssociationsChanged }) => {
  console.group(`[NODO INSPECCIONADO] "${node.name}"`);
  console.log('📐 esquema_nodes (tabla: esquema_nodes)          →', { id: node.id, name: node.name, category: node.category, type: node.type, description: node.description });
  console.log('🔗 RECURSO_ID  (tabla: esquema_nodes.recurso_id) →', node.recurso_id || '(no guardado aún — dale Guardar Cambios)');
  console.log('🗂️  Nodo completo                                →', node);
  console.groupEnd();

  const navigate = useNavigate();
  const [name, setName] = useState(node.name || '');
  const [description, setDescription] = useState(node.description || '');
  const [roles, setRoles] = useState(node.roles || '');
  const [externalLinks, setExternalLinks] = useState(node.externalLinks || []);
  const [externalResources, setExternalResources] = useState(node.externalResources || []);
  const [type, setType] = useState(node.type || 'DOC');
  const [category, setCategory] = useState(node.category || '');

  const [newLink, setNewLink] = useState({ title: '', url: '' });
  const [newResource, setNewResource] = useState({ title: '', url: '' });

  // State for local associations lists using real DB records
  const [linkedModules, setLinkedModules] = useState([]);
  const [linkedResources, setLinkedResources] = useState([]);

  const [allModules, setAllModules] = useState([]);
  const [allResources, setAllResources] = useState([]);

  const [searchModule, setSearchModule] = useState('');
  const [isModuleSearchOpen, setIsModuleSearchOpen] = useState(false);

  const [searchResource, setSearchResource] = useState('');
  const [isResourceSearchOpen, setIsResourceSearchOpen] = useState(false);
  const [selectedPreviewId, setSelectedPreviewId] = useState(null);

  useEffect(() => {
    if (linkedResources.length > 0) {
      if (!selectedPreviewId || !linkedResources.includes(selectedPreviewId)) {
        setSelectedPreviewId(linkedResources[0]);
      }
    } else {
      setSelectedPreviewId(null);
    }
  }, [linkedResources, selectedPreviewId]);

  useEffect(() => {
    const fetchUniverse = async () => {
      const { data: mods } = await supabase.from('roadmap_modules').select('id, title');
      if (mods) setAllModules(mods);

      const { data: res } = await supabase.from('resources').select('id, title, category');
      if (res) setAllResources(res);
    };
    fetchUniverse();
  }, []);

  useEffect(() => {
    const loadAssociations = async () => {
      if (!activeEsquema) return;

      const { data: mLinks } = await supabase
        .from('esquema_nodes_modules')
        .select('module_id')
        .eq('esquema_id', activeEsquema.id)
        .eq('node_id', node.id);

      const { data: rLinks } = await supabase
        .from('esquema_nodes_resources')
        .select('resource_id')
        .eq('esquema_id', activeEsquema.id)
        .eq('node_id', node.id);

      let mIds = mLinks ? mLinks.map(l => l.module_id) : [];
      let rIds = rLinks ? rLinks.map(l => l.resource_id) : [];

      if (node.recurso_id && !rIds.includes(node.recurso_id)) {
        rIds.push(node.recurso_id);
      }

      setLinkedModules(mIds);
      setLinkedResources(rIds);
    };
    loadAssociations();
  }, [activeEsquema, node.id, node.recurso_id]);

  const handleLinkModule = async (moduleId) => {
    const { error } = await supabase.from('esquema_nodes_modules').insert([{
      esquema_id: activeEsquema.id,
      node_id: node.id,
      module_id: moduleId
    }]);
    if (!error) {
      setLinkedModules(prev => [...prev, moduleId]);
      if (onAssociationsChanged) onAssociationsChanged();
    }
    setIsModuleSearchOpen(false);
    setSearchModule('');
  };

  const handleUnlinkModule = async (moduleId) => {
    if (!window.confirm("¿Seguro que deseas desconectar este módulo de este nodo?")) return;
    const { error } = await supabase.from('esquema_nodes_modules')
      .delete()
      .eq('esquema_id', activeEsquema.id)
      .eq('node_id', node.id)
      .eq('module_id', moduleId);
    if (!error) {
      setLinkedModules(prev => prev.filter(id => id !== moduleId));
      if (onAssociationsChanged) onAssociationsChanged();
    }
  };

  const handleLinkResource = async (resourceId) => {
    const { error } = await supabase.from('esquema_nodes_resources').insert([{
      esquema_id: activeEsquema.id,
      node_id: node.id,
      resource_id: resourceId
    }]);
    if (!error) {
      await supabase.from('esquema_nodes').update({ recurso_id: resourceId }).eq('id', node.id);
      setLinkedResources(prev => [...prev, resourceId]);
      if (onAssociationsChanged) onAssociationsChanged();
    }
    setIsResourceSearchOpen(false);
    setSearchResource('');
  };

  const handleUnlinkResource = async (resourceId) => {
    if (!window.confirm("¿Seguro que deseas desconectar este recurso de este nodo?")) return;
    const { error } = await supabase.from('esquema_nodes_resources')
      .delete()
      .eq('esquema_id', activeEsquema.id)
      .eq('node_id', node.id)
      .eq('resource_id', resourceId);
    if (!error) {
      if (node.recurso_id === resourceId) {
        await supabase.from('esquema_nodes').update({ recurso_id: null }).eq('id', node.id);
      }
      setLinkedResources(prev => prev.filter(id => id !== resourceId));
      if (onAssociationsChanged) onAssociationsChanged();
    }
  };

  const handleSave = () => {
    const firstResource = displayLinkedResources[0] || null;

    console.group(`[GUARDAR NODO] "${name}"`);
    console.log(`📦 esquema_nodes (tabla: esquema_nodes)  →`, { name, description, roles, type, category });
    console.log(`🔗 RECURSO_ID (tabla: esquema_nodes.recurso_id)  →`, firstResource ? firstResource.id : null);
    console.log(`🧩 MÓDULOS (tabla: esquema_nodes_modules)  →`, linkedModules);
    console.groupEnd();

    onSave({
      ...node,
      name,
      description,
      roles,
      externalLinks,
      externalResources,
      type,
      category,
      recurso_id: firstResource ? firstResource.id : null,
      RECURSO: firstResource
    });
  };

  const addExternalLink = () => {
    if (!newLink.url) return;
    setExternalLinks([...externalLinks, { ...newLink }]);
    setNewLink({ title: '', url: '' });
  };

  const removeExternalLink = (index) => {
    setExternalLinks(externalLinks.filter((_, i) => i !== index));
  };

  const addExternalResource = () => {
    if (!newResource.url) return;
    setExternalResources([...externalResources, { ...newResource }]);
    setNewResource({ title: '', url: '' });
  };

  const removeExternalResource = (index) => {
    setExternalResources(externalResources.filter((_, i) => i !== index));
  };

  const displayLinkedModules = allModules.filter(m => linkedModules.includes(m.id));
  const displayLinkedResources = allResources.filter(r => linkedResources.includes(r.id));
  const filteredSearchModules = allModules.filter(m => !linkedModules.includes(m.id) && m.title?.toLowerCase().includes(searchModule.toLowerCase()));
  const filteredSearchResources = allResources.filter(r => !linkedResources.includes(r.id) && r.title?.toLowerCase().includes(searchResource.toLowerCase()));

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1c1c19]/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-[#fcf9f4] w-full max-w-5xl h-[86vh] flex flex-col border border-[#1c1c19]/12 rounded-2xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="bg-[#1c1c19] text-white px-6 py-4 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="p-2 rounded-lg bg-white/10">
              <Database className="text-sky-200" size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Inspección de nodo ISO · {node.id}</h2>
              <p className="font-mono text-[11px] text-white/60">REF: {node.id.toUpperCase()}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-white/75 hover:text-white hover:bg-white/15 transition-colors"
            title="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Split Body */}
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">

          {/* Left Column: Data Editor */}
          <div className="flex-1 p-6 flex flex-col gap-5 overflow-auto border-r border-[#1c1c19]/12 bg-white">
            <div>
              <label className="block text-[11px] font-semibold text-[#0f4369] uppercase tracking-wide mb-1.5">
                Título del componente
              </label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full text-sm font-semibold border border-[#1c1c19]/12 bg-[#fcf9f4] rounded-lg px-3.5 py-2.5 focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#0f4369] uppercase tracking-wide mb-1.5">
                Categoría técnica
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: '', label: 'Sin categoría' },
                  { value: 'Protocolo', label: 'Protocolo' },
                  { value: 'Manual', label: 'Manual' },
                  { value: 'Plantilla', label: 'Plantilla' },
                  { value: 'Requisito', label: 'Requisito' }
                ].map(cType => (
                  <button
                    key={cType.value}
                    onClick={() => setCategory(cType.value)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      category === cType.value
                        ? 'bg-[#0f4369] text-white border-[#0f4369] shadow-sm'
                        : 'bg-[#f6f3ee] text-[#1c1c19] border-transparent hover:border-[#1c1c19]/15'
                    }`}
                  >
                    {cType.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#0f4369] uppercase tracking-wide mb-1.5">
                Tipo de componente
              </label>
              <div className="flex flex-wrap gap-2">
                {Object.values(NODE_TYPES).map(tType => {
                  const dotColor = TYPE_BADGE_COLORS[tType];
                  return (
                    <button
                      key={tType}
                      onClick={() => setType(tType)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-2 ${
                        type === tType
                          ? 'bg-[#1c1c19] text-white border-[#1c1c19] shadow-sm'
                          : 'bg-white text-[#1c1c19] border-[#1c1c19]/12 hover:bg-[#f6f3ee]'
                      }`}
                    >
                      {dotColor && <span className={`w-2 h-2 rounded-full ${dotColor}`} />}
                      {tType}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 flex flex-col">
              <label className="block text-[11px] font-semibold text-[#0f4369] uppercase tracking-wide mb-1.5">
                Definición normativa (Markdown)
              </label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="flex-1 w-full min-h-[140px] resize-none text-sm leading-relaxed border border-[#1c1c19]/12 rounded-xl bg-[#fcf9f4] p-3.5 focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                placeholder="Escribe la definición aquí..."
              />
            </div>

            {/* Roles Section */}
            <div>
              <label className="block text-[11px] font-semibold text-[#0f4369] uppercase tracking-wide mb-1.5">
                Roles asociados (ej. BIM Manager, Coordinador)
              </label>
              <div className="flex gap-2">
                <div className="bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-lg px-3 flex items-center justify-center text-[#0f4369]">
                  <Users size={16} />
                </div>
                <input
                  value={roles}
                  onChange={e => setRoles(e.target.value)}
                  placeholder="Especifique roles..."
                  className="w-full text-sm border border-[#1c1c19]/12 rounded-lg bg-[#fcf9f4] px-3 py-2 focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                />
              </div>
            </div>

            {/* External Links Section */}
            <div className="border border-[#1c1c19]/12 rounded-xl p-4 bg-[#fcf9f4]">
              <label className="block text-[11px] font-semibold text-[#0f4369] uppercase tracking-wide mb-3">
                Enlaces externos
              </label>

              <div className="flex flex-col gap-2 mb-3">
                {externalLinks.map((link, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-white border border-[#1c1c19]/12 rounded-lg px-3 py-2 shadow-sm">
                    <div className="flex flex-col overflow-hidden">
                      <span className="text-xs font-semibold text-[#1c1c19] truncate">{link.title || 'Sin título'}</span>
                      <span className="text-[11px] font-mono text-[#72777f] truncate">{link.url}</span>
                    </div>
                    <button onClick={() => removeExternalLink(idx)} className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              {isAdmin && (
                <div className="flex gap-2">
                  <div className="flex-1 flex flex-col gap-1.5">
                    <input
                      placeholder="Título (opcional)"
                      value={newLink.title}
                      onChange={e => setNewLink({ ...newLink, title: e.target.value })}
                      className="text-xs px-3 py-2 bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                    />
                    <input
                      placeholder="URL (https://...)"
                      value={newLink.url}
                      onChange={e => setNewLink({ ...newLink, url: e.target.value })}
                      className="text-xs font-mono px-3 py-2 bg-white border border-[#1c1c19]/12 rounded-lg focus:outline-none focus:border-[#0f4369]"
                    />
                  </div>
                  <button
                    onClick={addExternalLink}
                    className="bg-[#0f4369] hover:bg-[#0c3554] text-white px-4 rounded-lg flex items-center justify-center shadow-sm transition-colors"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              )}
            </div>

            {/* External Resources Section */}
            <div className="border border-dashed border-[#1c1c19]/20 rounded-xl p-4 bg-white">
              <label className="block text-[11px] font-semibold text-[#0f4369] uppercase tracking-wide mb-3">
                Recursos adicionales (externos)
              </label>

              <div className="flex flex-col gap-2 mb-3">
                {externalResources.map((res, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <FileText size={14} className="text-[#0f4369] shrink-0" />
                      <div className="flex flex-col overflow-hidden">
                        <span className="text-xs font-semibold text-[#1c1c19] truncate">{res.title || 'Recurso'}</span>
                        <span className="text-[11px] font-mono text-[#72777f] truncate">{res.url}</span>
                      </div>
                    </div>
                    <button onClick={() => removeExternalResource(idx)} className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              {isAdmin && (
                <div className="flex gap-2">
                  <div className="flex-1 flex flex-col gap-1.5">
                    <input
                      placeholder="Nombre del recurso"
                      value={newResource.title}
                      onChange={e => setNewResource({ ...newResource, title: e.target.value })}
                      className="text-xs px-3 py-2 border border-[#1c1c19]/12 bg-[#fcf9f4] rounded-lg focus:bg-white focus:outline-none focus:border-[#0f4369]"
                    />
                    <input
                      placeholder="URL del recurso"
                      value={newResource.url}
                      onChange={e => setNewResource({ ...newResource, url: e.target.value })}
                      className="text-xs font-mono px-3 py-2 border border-[#1c1c19]/12 bg-[#fcf9f4] rounded-lg focus:bg-white focus:outline-none focus:border-[#0f4369]"
                    />
                  </div>
                  <button
                    onClick={addExternalResource}
                    className="bg-[#1c1c19] hover:bg-[#0f4369] text-white px-4 rounded-lg flex items-center justify-center shadow-sm transition-colors"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Relational Tools */}
          <div className="w-full md:w-[390px] p-6 flex flex-col gap-6 overflow-auto bg-[#f6f3ee]">

            {/* Modules */}
            <section>
              <div className="flex justify-between items-center mb-3 pb-2 border-b border-[#1c1c19]/12">
                <label className="text-[11px] font-semibold uppercase tracking-wide text-[#1c1c19]">
                  Módulos asociados
                </label>
                {isAdmin && (
                  <button
                    onClick={() => setIsModuleSearchOpen(!isModuleSearchOpen)}
                    className="text-[11px] font-semibold text-[#0f4369] hover:underline flex items-center gap-1"
                  >
                    <Plus size={13} /> Vincular
                  </button>
                )}
              </div>

              {isModuleSearchOpen && isAdmin && (
                <div className="mb-3 bg-white border border-[#0f4369]/40 rounded-xl p-2.5 shadow-lg">
                  <div className="flex items-center border-b border-[#1c1c19]/10 pb-2 mb-2">
                    <Search size={14} className="text-[#0f4369] mr-2" />
                    <input
                      autoFocus
                      value={searchModule}
                      onChange={e => setSearchModule(e.target.value)}
                      placeholder="Buscar módulo..."
                      className="w-full text-xs bg-transparent outline-none"
                    />
                    <button onClick={() => setIsModuleSearchOpen(false)} className="text-[#72777f] hover:text-[#1c1c19]">
                      <X size={14} />
                    </button>
                  </div>
                  <div className="max-h-[140px] overflow-auto flex flex-col gap-1">
                    {filteredSearchModules.map(m => (
                      <div
                        key={m.id}
                        onClick={() => handleLinkModule(m.id)}
                        className="text-xs font-medium cursor-pointer hover:bg-[#0f4369] hover:text-white px-2 py-1.5 rounded-lg transition-colors"
                      >
                        {m.title}
                      </div>
                    ))}
                    {filteredSearchModules.length === 0 && <div className="text-xs text-[#72777f] px-2 py-1">No hay coincidencias.</div>}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2">
                {displayLinkedModules.map(m => (
                  <div key={m.id} className="bg-white border border-[#1c1c19]/12 rounded-xl p-2.5 shadow-sm flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#0f4369]/10 text-[#0f4369] shrink-0">
                        <Database size={14} />
                      </div>
                      <p className="text-xs font-semibold text-[#1c1c19] leading-tight truncate">{m.title}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => navigate(`/module/${m.id}`)}
                        className="px-2 py-1 rounded-lg border border-[#1c1c19]/12 text-[#1c1c19] bg-[#fcf9f4] hover:bg-[#0f4369] hover:text-white transition-colors text-[11px] font-semibold flex items-center gap-1"
                        title="Ver módulo"
                      >
                        <Eye size={12} /> Ver
                      </button>
                      {isAdmin && (
                        <button
                          onClick={() => handleUnlinkModule(m.id)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Eliminar asociación"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {displayLinkedModules.length === 0 && (
                  <p className="text-xs text-[#72777f] text-center py-4 bg-white/50 border border-dashed border-[#1c1c19]/15 rounded-xl">
                    No hay módulos vinculados.
                  </p>
                )}
              </div>
            </section>

            {/* Resources */}
            <section>
              <div className="flex justify-between items-center mb-3 pb-2 border-b border-[#1c1c19]/12">
                <label className="text-[11px] font-semibold uppercase tracking-wide text-[#1c1c19]">
                  Recursos técnicos vinculados
                </label>
                {isAdmin && (
                  <button
                    onClick={() => setIsResourceSearchOpen(!isResourceSearchOpen)}
                    className="text-[11px] font-semibold text-[#0f4369] hover:underline flex items-center gap-1"
                  >
                    <Plus size={13} /> Vincular
                  </button>
                )}
              </div>

              {isResourceSearchOpen && isAdmin && (
                <div className="mb-3 bg-white border border-[#0f4369]/40 rounded-xl p-2.5 shadow-lg">
                  <div className="flex items-center border-b border-[#1c1c19]/10 pb-2 mb-2">
                    <Search size={14} className="text-[#0f4369] mr-2" />
                    <input
                      autoFocus
                      value={searchResource}
                      onChange={e => setSearchResource(e.target.value)}
                      placeholder="Buscar recurso..."
                      className="w-full text-xs bg-transparent outline-none"
                    />
                    <button onClick={() => setIsResourceSearchOpen(false)} className="text-[#72777f] hover:text-[#1c1c19]">
                      <X size={14} />
                    </button>
                  </div>
                  <div className="max-h-[140px] overflow-auto flex flex-col gap-1">
                    {filteredSearchResources.map(r => (
                      <div
                        key={r.id}
                        onClick={() => handleLinkResource(r.id)}
                        className="text-xs cursor-pointer hover:bg-[#0f4369] hover:text-white px-2 py-1.5 rounded-lg flex justify-between gap-2 transition-colors"
                      >
                        <span className="font-medium truncate">{r.title}</span>
                        <span className="text-[11px] opacity-70 shrink-0">{r.category}</span>
                      </div>
                    ))}
                    {filteredSearchResources.length === 0 && <div className="text-xs text-[#72777f] px-2 py-1">No hay coincidencias.</div>}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2">
                {displayLinkedResources.map(r => (
                  <div key={r.id} className="bg-white border border-[#1c1c19]/12 rounded-xl p-2.5 flex items-center justify-between gap-2 group transition-all shadow-sm hover:border-[#0f4369]/35">
                    <div className="flex items-center gap-2 overflow-hidden">
                      {['protocolo', 'manual', 'plantilla'].includes(r.category?.toLowerCase()) ? (
                        <BookOpen size={14} className="text-[#0f4369] shrink-0" />
                      ) : (
                        <FileText size={14} className="text-[#0f4369] shrink-0" />
                      )}
                      <p className="text-xs font-semibold text-[#1c1c19] truncate">{r.title}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => navigate(
                          ['protocolo', 'manual', 'plantilla'].includes(r.category?.toLowerCase()) ? `/resourceView/${r.id}` : `/resource/${r.id}`
                        )}
                        className="px-2 py-1 rounded-lg border border-[#1c1c19]/12 text-[#1c1c19] bg-[#fcf9f4] hover:bg-[#0f4369] hover:text-white transition-colors text-[11px] font-semibold flex items-center gap-1"
                        title="Ver documento"
                      >
                        <Eye size={11} /> Ver
                      </button>
                      <span className="text-[11px] font-semibold bg-[#f6f3ee] text-[#493f36] px-1.5 py-0.5 rounded-md">
                        {['protocolo', 'manual', 'plantilla'].includes(r.category?.toLowerCase())
                          ? (r.category || 'Doc')
                          : (r.category?.substring(0, 3).toUpperCase() || 'DOC')}
                      </span>
                      {isAdmin && (
                        <button
                          onClick={() => handleUnlinkResource(r.id)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                          title="Eliminar asociación"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {displayLinkedResources.length === 0 && (
                  <p className="text-xs text-[#72777f] text-center py-4 bg-white/50 border border-dashed border-[#1c1c19]/15 rounded-xl">
                    No hay recursos vinculados.
                  </p>
                )}
              </div>
            </section>

            {/* Preview Section */}
            {displayLinkedResources.length > 0 && (
              <section className="border border-[#1c1c19]/12 rounded-xl bg-white p-4 shadow-sm flex flex-col min-h-[280px] max-h-[440px]">
                <div className="flex justify-between items-center mb-3 pb-2 border-b border-[#1c1c19]/10 shrink-0">
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-[#1c1c19]">
                    Previsualización de recurso
                  </label>
                </div>
                {displayLinkedResources.length > 1 && (
                  <div className="flex gap-1.5 overflow-x-auto pb-2 border-b border-[#1c1c19]/10 mb-2 shrink-0">
                    {displayLinkedResources.map(r => (
                      <button
                        key={r.id}
                        onClick={() => setSelectedPreviewId(r.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border truncate max-w-[130px] transition-colors shrink-0 ${
                          selectedPreviewId === r.id
                            ? 'bg-[#0f4369] text-white border-[#0f4369]'
                            : 'bg-[#fcf9f4] text-[#1c1c19] border-[#1c1c19]/12 hover:border-[#0f4369]/40'
                        }`}
                      >
                        {r.title}
                      </button>
                    ))}
                  </div>
                )}
                <ResourcePreviewPanel resourceId={selectedPreviewId || displayLinkedResources[0]?.id} />
              </section>
            )}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="bg-white px-6 py-3.5 flex justify-end items-center gap-3 border-t border-[#1c1c19]/12 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-[#72777f] hover:text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors"
          >
            Cancelar
          </button>
          {isAdmin ? (
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2 bg-[#0f4369] hover:bg-[#0c3554] text-white rounded-lg font-semibold text-xs shadow-sm transition-colors"
            >
              <Save size={15} />
              Guardar cambios
            </button>
          ) : (
            <button className="px-5 py-2 bg-[#f6f3ee] border border-[#1c1c19]/12 text-[#72777f] rounded-lg font-semibold text-xs cursor-not-allowed">
              Solo lectura
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// Sub-component for displaying a compact preview of a linked resource
function ResourcePreviewPanel({ resourceId }) {
  const { fetchResourceBlocks, fetchResourceById } = useResources();
  const [blocks, setBlocks] = useState([]);
  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      if (!resourceId) return;
      setLoading(true);
      try {
        const resData = await fetchResourceById(resourceId);
        if (!isMounted) return;
        setResource(resData);

        const blockData = await fetchResourceBlocks(resourceId);
        if (!isMounted) return;

        if (blockData && blockData.length > 0) {
          setBlocks(blockData);
        } else if (resData?.manual) {
          setBlocks([{ type: 'text', content: resData.manual, id: 'migrated-manual' }]);
        } else {
          setBlocks([]);
        }
      } catch (err) {
        console.error("Error loading preview:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [resourceId, fetchResourceBlocks, fetchResourceById]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-12 text-xs font-medium text-[#72777f]">
        <Loader2 size={16} className="animate-spin text-[#0f4369] mb-2" />
        Cargando previsualización...
      </div>
    );
  }

  if (!resource) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs text-[#72777f] py-12">
        Error al cargar el recurso.
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex justify-between items-center mb-2 pb-1.5 border-b border-[#1c1c19]/10 shrink-0">
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#0f4369]/10 text-[#0f4369]">
          {resource.category || 'DOC'}
        </span>
        <span className="text-[11px] font-mono text-[#72777f]">
          ID: {resource.id.substring(0, 8)}
        </span>
      </div>

      <div className="flex-1 overflow-auto bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-lg p-3 text-xs leading-relaxed custom-scrollbar max-h-[300px]">
        {resource.description && (
          <div className="border-l-2 border-[#0f4369] pl-2.5 mb-3 text-[#72777f] italic">
            {resource.description}
          </div>
        )}

        {blocks.length === 0 ? (
          <div className="text-center py-4 text-xs text-[#72777f]">
            Sin contenido documentado.
          </div>
        ) : (
          <div className="prose prose-sm max-w-none">
            <ContentBlockEditor
              blocks={blocks}
              onChange={() => {}}
              onUploadImage={() => {}}
              isEditing={false}
              fontSize={12}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default EsquemaNodeModal;
