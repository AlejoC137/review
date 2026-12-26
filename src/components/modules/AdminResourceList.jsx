import React, { useState, useEffect } from 'react';
import { Plus, X, Image as ImageIcon, ArrowRight, Save, LayoutTemplate, FileText, Search, Sparkles, Copy, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useResources } from '../../hooks/useResources';
import { useNavigate } from 'react-router-dom';
import ResourcePlaceholder from '../ui/ResourcePlaceholder';
import { RESOURCE_CATEGORIES } from '../../services/sareNames';

export default function AdminResourceList({ moduleMode = false, moduleId = null, onSelectResource = null, onlyCategory = null }) {
  const { isAdmin, isBimManager } = useAuth();
  const canEdit = isAdmin || isBimManager;

  const navigate = useNavigate();
  const {
    resources,
    loading,
    fetchResources,
    createResource,
    updateResource,
    reorderResources
  } = useResources();

  const [isEditing, setIsEditing] = useState(null);
  const [formData, setFormData] = useState({
    category: onlyCategory || RESOURCE_CATEGORIES[0],
    title: '',
    image_url: '',
    description: '',
    url: '',
    published: false
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [draggedResourceId, setDraggedResourceId] = useState(null);
  const [dragOverResourceId, setDragOverResourceId] = useState(null);
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [jsonError, setJsonError] = useState(null);
  const [copied, setCopied] = useState(false);

  const promptText = `Eres un asistente experto en clasificación de recursos BIM y AEC. Genera los datos para un nuevo recurso en estricto formato JSON.
El recurso trata sobre: ${aiTopic}

Debes devolver ÚNICAMENTE un bloque JSON válido con la siguiente estructura exacta (sin Markdown extra, sin explicaciones):
{
  "title": "Título del recurso",
  "description": "Breve descripción detallada del propósito y uso del recurso",
  "category": "Una de estas: [Recurso, Plantilla]",
  "url": "https://url-del-recurso.com o dejar vacío",
  "image_url": "https://url-de-portada.com o dejar vacío"
}`;

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(promptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  const handleDragStart = (e, resourceId) => {
    if (!canEdit) return;
    setDraggedResourceId(resourceId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/resource-id', resourceId);
    setTimeout(() => {
      e.target.style.opacity = '0.5';
    }, 0);
  };

  const handleDragEnd = (e) => {
    e.target.style.opacity = '1';
    setDraggedResourceId(null);
    setDragOverResourceId(null);
  };

  const handleDragOver = (e, resourceId) => {
    e.preventDefault();
    if (!canEdit || draggedResourceId === resourceId) return;
    setDragOverResourceId(resourceId);
  };

  const handleDrop = (e, targetResourceId) => {
    const sourceResourceId = e.dataTransfer.getData('application/resource-id');

    if (!canEdit || sourceResourceId === targetResourceId) return;

    const targetIndex = resources.findIndex(r => r.id === targetResourceId);
    const sourceIndex = resources.findIndex(r => r.id === sourceResourceId);

    if (sourceIndex !== -1 && targetIndex !== -1 && sourceIndex !== targetIndex) {
      const reorderedResources = Array.from(resources);
      const [removed] = reorderedResources.splice(sourceIndex, 1);

      const targetResource = resources[targetIndex];
      removed.category = targetResource.category;

      reorderedResources.splice(targetIndex, 0, removed);

      const updatedResources = reorderedResources.map((r, idx) => ({
        ...r,
        sort_order: idx + 1
      }));

      reorderResources(updatedResources);
    }

    setDraggedResourceId(null);
    setDragOverResourceId(null);
  };

  const handleAdd = () => {
    setIsEditing('new');
    setFormData({ category: onlyCategory || RESOURCE_CATEGORIES[0], title: '', image_url: '', description: '', url: '', published: false });
    setJsonInput('');
    setJsonError(null);
    setAiTopic('');
  };

  const handleParseJson = () => {
    try {
      setJsonError(null);
      if (!jsonInput.trim()) return;
      let cleanJson = jsonInput.trim();
      if (cleanJson.startsWith('```json')) cleanJson = cleanJson.replace(/```json/g, '').trim();
      if (cleanJson.startsWith('```')) cleanJson = cleanJson.replace(/```/g, '').trim();
      if (cleanJson.endsWith('```')) cleanJson = cleanJson.replace(/```/g, '').trim();

      const parsed = JSON.parse(cleanJson);

      setFormData(prev => ({
        ...prev,
        title: parsed.title || prev.title,
        description: parsed.description || prev.description,
        category: parsed.category || prev.category,
        url: parsed.url || prev.url,
        image_url: parsed.image_url || prev.image_url
      }));
      setJsonInput('');
      setShowAiModal(false);
    } catch (err) {
      setJsonError("Error al parsear JSON. Asegúrate de copiar solo el formato JSON válido. Detalles: " + err.message);
    }
  };

  const handleSave = async () => {
    if (!formData.title || !formData.category) {
      alert('Por favor provee un título y categoría.');
      return;
    }

    try {
      if (isEditing === 'new') {
        const res = await createResource(formData);
        setIsEditing(null);
        fetchResources();
        if (!moduleMode && res?.id) {
          navigate(`/admin/resourceEdit/${res.id}`);
        }
      }
    } catch (e) {
      alert('Error al guardar el recurso.');
    }
  };

  const filteredResources = resources.filter(res => {
    const matchesSearch = res.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = onlyCategory ? res.category === onlyCategory : true;
    const isExcluded = res.category === 'Protocolo' || res.category === 'Manual';
    return matchesSearch && matchesCategory && !isExcluded;
  });

  const displayCategories = onlyCategory
    ? [onlyCategory]
    : [...new Set([...RESOURCE_CATEGORIES.filter(cat => cat !== 'Protocolo' && cat !== 'Manual'), ...filteredResources.map(r => r.category)])];

  const handleCategoryDrop = (e, targetCategory) => {
    e.preventDefault();
    const sourceResourceId = e.dataTransfer.getData('application/resource-id');

    if (!canEdit || !sourceResourceId) return;
    if (dragOverResourceId) return;

    const sourceIndex = resources.findIndex(r => r.id === sourceResourceId);
    if (sourceIndex === -1) return;

    const sourceResource = resources[sourceIndex];
    if (sourceResource.category === targetCategory) return;

    const reorderedResources = Array.from(resources);
    const [removed] = reorderedResources.splice(sourceIndex, 1);

    removed.category = targetCategory;
    reorderedResources.push(removed);

    const updatedResources = reorderedResources.map((r, idx) => ({
      ...r,
      sort_order: idx + 1
    }));

    reorderResources(updatedResources);

    setDraggedResourceId(null);
    setDragOverResourceId(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-3 items-center">
        {canEdit && !isEditing && !moduleMode && (
          <button
            onClick={handleAdd}
            className="bg-[#0f4369] hover:bg-[#0a314e] text-white px-4 py-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors shadow-sm w-full md:w-max whitespace-nowrap"
          >
            <Plus size={15} /> Nuevo recurso
          </button>
        )}

        {!isEditing && (
          <div className="relative flex-1 w-full max-w-none md:max-w-md">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-[#72777f]">
              <Search size={15} />
            </div>
            <input
              id="resource-search"
              type="text"
              placeholder="Buscar recursos por nombre..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-[#1c1c19]/15 rounded-lg pl-9 pr-9 py-2.5 text-xs text-[#1c1c19] focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 shadow-sm transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-3 flex items-center text-[#72777f] hover:text-red-600 transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Create Form */}
      {isEditing === 'new' && (
        <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-md flex flex-col relative z-20 overflow-hidden">
          <div className="flex justify-between items-center bg-[#f6f3ee] border-b border-[#1c1c19]/12 px-5 py-4 text-[#1c1c19]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#0f4369] text-white flex items-center justify-center">
                <LayoutTemplate size={17} />
              </div>
              <div>
                <span className="font-semibold text-sm block leading-tight">Crear nuevo recurso</span>
                <span className="text-xs text-[#72777f]">Configura los metadatos y vista previa</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setShowAiModal(true)}
                className="bg-white text-[#0f4369] px-3.5 py-1.5 rounded-lg border border-[#0f4369]/20 text-xs font-medium flex items-center gap-1.5 hover:bg-[#fcf9f4] transition-colors shadow-sm"
              >
                <Sparkles size={14} className="text-amber-500" /> Importar IA
              </button>
              <button onClick={() => setIsEditing(null)} className="p-2 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#1c1c19]/5 transition-colors">
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="flex flex-col xl:flex-row divide-y xl:divide-y-0 xl:divide-x divide-[#1c1c19]/10">
            {/* Form Fields */}
            <div className="p-6 xl:w-2/3 flex flex-col gap-5 bg-white">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-[#72777f]">Título del recurso *</label>
                  <input
                    type="text"
                    placeholder="Ej: Plan de ejecución ISO 19650"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm bg-[#fcf9f4] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-[#72777f]">Categoría *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm bg-[#fcf9f4] focus:bg-white focus:outline-none focus:border-[#0f4369] transition-all cursor-pointer"
                  >
                    {RESOURCE_CATEGORIES.filter(cat => cat !== 'Protocolo' && cat !== 'Manual').map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-xs font-medium text-[#72777f]">URL externa (Google Drive / Sitio web)</label>
                  <input
                    type="url"
                    placeholder="https://drive.google.com/..."
                    value={formData.url}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    className="border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-xs font-mono bg-[#fcf9f4] focus:bg-white focus:outline-none focus:border-[#0f4369] transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-xs font-medium text-[#72777f]">URL de imagen de portada</label>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    className="border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-xs font-mono bg-[#fcf9f4] focus:bg-white focus:outline-none focus:border-[#0f4369] transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-xs font-medium text-[#72777f]">Descripción breve</label>
                  <textarea
                    placeholder="Explica el propósito y uso de este recurso..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm leading-relaxed bg-[#fcf9f4] focus:bg-white focus:outline-none focus:border-[#0f4369] transition-all resize-y"
                  />
                </div>

                <div className="flex flex-col gap-2 md:col-span-2">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.published}
                      onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                      className="w-4 h-4 accent-[#0f4369] rounded"
                    />
                    <span className="text-xs font-medium text-[#1c1c19]">
                      Publicar en recursos públicos
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-[#1c1c19]/10">
                <button
                  onClick={() => setIsEditing(null)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-[#1c1c19]/15 text-[#1c1c19] bg-white hover:bg-[#f6f3ee] transition-colors order-2 sm:order-1"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  className="bg-[#0f4369] hover:bg-[#0a314e] text-white px-5 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors shadow-sm order-1 sm:order-2"
                >
                  <Save size={14} /> Guardar y abrir
                </button>
              </div>
            </div>

            {/* Live Preview Pane */}
            <div className="p-6 xl:w-1/3 bg-[#fcf9f4] flex flex-col gap-3">
              <span className="text-[11px] font-semibold text-[#72777f] uppercase tracking-wide flex items-center gap-2">
                <span className="w-2 h-2 bg-[#0f4369] rounded-full animate-pulse" />
                Vista previa
              </span>

              <div className="pointer-events-none bg-white flex flex-col border border-[#1c1c19]/12 rounded-xl shadow-sm overflow-hidden max-w-[300px] mx-auto xl:max-w-none w-full">
                <div className="w-full h-36 bg-[#f6f3ee] border-b border-[#1c1c19]/10 flex items-center justify-center relative">
                  {formData.image_url ? (
                    <img src={formData.image_url} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <ResourcePlaceholder seed={formData.title || 'preview'} iconSize={24} />
                  )}
                </div>
                <div className="flex flex-col p-4 gap-2">
                  <span className="text-[11px] font-medium text-[#0f4369] bg-[#0f4369]/10 px-2 py-0.5 rounded-full w-fit">
                    {formData.category || 'Categoría'}
                  </span>
                  <h4 className="font-semibold text-sm text-[#1c1c19] leading-tight line-clamp-2">
                    {formData.title || 'Título del recurso'}
                  </h4>
                  <p className="text-xs text-[#72777f] line-clamp-3 leading-relaxed">
                    {formData.description || 'La descripción del recurso aparecerá aquí...'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading && <div className="text-center p-8 text-xs font-medium text-[#72777f]">Cargando recursos...</div>}

      {!loading && displayCategories.map(category => {
        const categoryResources = filteredResources.filter(r => r.category === category);
        return (
          <div
            key={category}
            className="flex flex-col gap-3 rounded-xl transition-colors"
            onDragOver={(e) => { e.preventDefault(); }}
            onDrop={(e) => handleCategoryDrop(e, category)}
          >
            <div className="flex items-center justify-between border-b border-[#1c1c19]/12 pb-2">
              <h3 className="font-semibold text-sm text-[#1c1c19]">{category}</h3>
              <span className="text-[11px] font-medium text-[#72777f] bg-[#f6f3ee] px-2 py-0.5 rounded-full">
                {categoryResources.length}
              </span>
            </div>
            <div className="flex flex-col gap-3 min-h-[56px]">
              {categoryResources.length === 0 && (
                <div className="text-center p-5 text-xs text-[#72777f] rounded-xl border border-dashed border-[#1c1c19]/20 bg-[#fcf9f4] pointer-events-none">
                  Suelta elementos aquí para moverlos a {category}
                </div>
              )}
              {categoryResources.map(res => (
                <div
                  key={res.id}
                  onDragOver={(e) => { e.stopPropagation(); handleDragOver(e, res.id); }}
                  onDrop={(e) => { e.stopPropagation(); handleDrop(e, res.id); }}
                  className="relative"
                >
                  {canEdit && dragOverResourceId === res.id && (
                    <div className="absolute -top-2 left-0 right-0 h-1 bg-[#0f4369] rounded-full z-50">
                      <div className="absolute right-0 -top-5 bg-[#0f4369] text-white text-[11px] px-2 py-0.5 rounded-md font-medium shadow-sm">
                        Soltar aquí
                      </div>
                    </div>
                  )}
                  <div
                    draggable={canEdit}
                    onDragStart={(e) => handleDragStart(e, res.id)}
                    onDragEnd={handleDragEnd}
                    onClick={() => {
                      if (moduleMode && onSelectResource) {
                        onSelectResource(res);
                      } else {
                        navigate(`/admin/resourceEdit/${res.id}`);
                      }
                    }}
                    className={`w-full flex flex-col md:flex-row items-stretch rounded-xl border border-[#1c1c19]/12 transition-all duration-200 text-left overflow-hidden relative z-10 shadow-sm hover:shadow-md hover:border-[#0f4369]/30 bg-white group cursor-pointer ${canEdit ? 'cursor-grab active:cursor-grabbing' : ''}`}
                  >
                    {/* 1. Name and Category Panel */}
                    <div className="flex flex-col flex-1 min-w-[160px] md:min-w-[220px] p-4 md:p-5 border-b md:border-b-0 md:border-r border-[#1c1c19]/10">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-md bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
                          <FileText size={12} />
                        </div>
                        <span className="text-[11px] font-medium text-[#72777f] font-mono">
                          {res.id.substring(0, 8)} • {res.category}
                        </span>
                      </div>
                      <h3 className="text-sm md:text-base font-semibold leading-snug text-[#1c1c19]">
                        {res.title}
                      </h3>
                    </div>

                    {/* 1.5. Published Switch */}
                    <div className="w-full md:w-[116px] shrink-0 border-b md:border-b-0 md:border-r border-[#1c1c19]/10 bg-[#fcf9f4] flex flex-col items-center justify-center p-3" onClick={(e) => e.stopPropagation()}>
                      <label className="flex flex-col items-center gap-1.5 cursor-pointer">
                        <span className={`text-[11px] font-medium ${res.published ? 'text-[#0f4369]' : 'text-[#72777f]'}`}>
                          {res.published ? 'Publicado' : 'Borrador'}
                        </span>
                        <div className="relative">
                          <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={res.published}
                            onChange={() => updateResource(res.id, { published: !res.published })}
                          />
                          <div className="w-10 h-5 bg-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#0f4369]" />
                        </div>
                      </label>
                    </div>

                    {/* 2. Image / Preview Panel */}
                    <div className="w-full md:w-[160px] lg:w-[180px] shrink-0 min-h-[100px] border-b md:border-b-0 md:border-r border-[#1c1c19]/10 bg-[#f6f3ee] relative flex items-center justify-center overflow-hidden">
                      {res.image_url ? (
                        <img src={res.image_url} alt={res.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <ResourcePlaceholder seed={res.id} iconSize={24} md:iconSize={32} />
                      )}
                    </div>

                    {/* 3. Explanation Panel */}
                    <div className="flex flex-col justify-center flex-[1.5] p-4 md:p-5 border-b md:border-b-0 md:border-r border-[#1c1c19]/10">
                      <p className="text-xs leading-relaxed text-[#72777f] line-clamp-3">
                        {res.description || "Sin descripción disponible para este recurso."}
                      </p>
                    </div>

                    {/* 4. Action Panel */}
                    <div className="w-full md:w-[88px] shrink-0 flex items-center justify-center p-3 bg-[#f6f3ee] transition-colors group-hover:bg-[#0f4369]">
                      <div className="flex items-center md:flex-col gap-1.5 text-[#0f4369] group-hover:text-white transition-colors">
                        {moduleMode ? <Plus size={16} /> : <ArrowRight size={16} />}
                        <span className="text-xs font-medium md:hidden">
                          {moduleMode ? 'Agregar' : 'Abrir'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {!loading && resources.length === 0 && (
        <div className="py-12 flex flex-col items-center justify-center text-[#72777f] rounded-xl border border-dashed border-[#1c1c19]/20 bg-white">
          <ImageIcon size={30} className="mb-3 opacity-35" />
          <span className="text-xs font-medium">No se encontraron recursos en la base de datos.</span>
        </div>
      )}

      {!loading && resources.length > 0 && filteredResources.length === 0 && (
        <div className="py-12 flex flex-col items-center justify-center text-[#72777f] rounded-xl border border-dashed border-[#1c1c19]/20 bg-white">
          <Search size={30} className="mb-3 opacity-35" />
          <span className="text-xs font-medium">No hay recursos que coincidan con "{searchQuery}".</span>
        </div>
      )}

      {/* AI Modal */}
      {showAiModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1c1c19]/50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-2xl w-full max-w-3xl my-8 flex flex-col max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#1c1c19]/12 bg-[#0f4369] text-white flex justify-between items-center flex-none">
              <div className="flex items-center gap-3">
                <Sparkles size={20} className="text-amber-300" />
                <div>
                  <h3 className="text-base font-semibold leading-tight">Importador de Recursos IA</h3>
                  <p className="text-xs text-white/75">Genera y valida metadatos en formato JSON</p>
                </div>
              </div>
              <button onClick={() => setShowAiModal(false)} className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-6 bg-[#fcf9f4]">
              {/* Step 1 */}
              <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 space-y-4 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="bg-[#0f4369]/10 text-[#0f4369] font-semibold text-xs px-2.5 py-0.5 rounded-md">Paso 1</span>
                  <h4 className="text-sm font-semibold text-[#1c1c19]">Configurar y Copiar Prompt</h4>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#72777f]">¿Qué recurso necesitas crear?</label>
                  <textarea
                    value={aiTopic}
                    onChange={e => setAiTopic(e.target.value)}
                    placeholder="Ej: Necesito un manual de usuario para Revit..."
                    className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg p-3 text-sm focus:bg-white focus:border-[#0f4369] focus:outline-none min-h-[96px] custom-scrollbar"
                  />
                </div>

                <button
                  onClick={handleCopyPrompt}
                  className={`w-full py-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors ${copied ? 'bg-emerald-600 text-white' : 'bg-[#1c1c19] text-white hover:bg-[#0f4369]'}`}
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? 'Prompt copiado' : 'Copiar prompt maestro para IA'}
                </button>
              </div>

              {/* Step 2 */}
              <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 space-y-4 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="bg-[#0f4369]/10 text-[#0f4369] font-semibold text-xs px-2.5 py-0.5 rounded-md">Paso 2</span>
                  <h4 className="text-sm font-semibold text-[#1c1c19]">Pegar y Validar Resultado</h4>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#72777f]">Pega el JSON generado por la IA aquí:</label>
                  <textarea
                    value={jsonInput}
                    onChange={e => { setJsonInput(e.target.value); setJsonError(null); }}
                    placeholder="{ ... }"
                    className="w-full bg-[#1c1c19] text-emerald-300 font-mono rounded-lg border border-[#1c1c19]/20 p-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f4369]/30 min-h-[150px] custom-scrollbar"
                  />
                </div>

                {jsonError && (
                  <div className="p-3 bg-red-50 text-red-700 text-xs font-medium rounded-lg border border-red-200">
                    {jsonError}
                  </div>
                )}

                <button
                  onClick={handleParseJson}
                  disabled={!jsonInput.trim()}
                  className="w-full py-2.5 bg-[#0f4369] hover:bg-[#0a314e] text-white rounded-lg text-xs font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors shadow-sm"
                >
                  <Check size={15} /> Validar JSON
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
