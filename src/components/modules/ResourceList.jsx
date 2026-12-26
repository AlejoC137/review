import React, { useState, useEffect } from 'react';
import { Plus, X, Image as ImageIcon, ArrowRight, FileText, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useResources } from '../../hooks/useResources';
import { useNavigate } from 'react-router-dom';
import ResourcePlaceholder from '../ui/ResourcePlaceholder';
import { RESOURCE_CATEGORIES } from '../../services/sareNames';

export default function ResourceList({ moduleMode = false, moduleId = null, onSelectResource = null, onlyCategory = null }) {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const {
    resources,
    loading,
    fetchResources,
    createResource,
    reorderResources
  } = useResources();

  const [isEditing, setIsEditing] = useState(null);
  const [formData, setFormData] = useState({
    category: onlyCategory || RESOURCE_CATEGORIES[0],
    title: '',
    image_url: '',
    description: '',
    url: ''
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [draggedResourceId, setDraggedResourceId] = useState(null);
  const [dragOverResourceId, setDragOverResourceId] = useState(null);

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  const handleDragStart = (e, resourceId) => {
    if (!isAdmin) return;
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
    if (!isAdmin || draggedResourceId === resourceId) return;
    setDragOverResourceId(resourceId);
  };

  const handleDrop = (e, targetResourceId) => {
    const sourceResourceId = e.dataTransfer.getData('application/resource-id');
    if (!isAdmin || sourceResourceId === targetResourceId) return;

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

  const filteredResources = resources.filter(res => {
    const matchesSearch = res.title.toLowerCase().includes(searchQuery.toLowerCase()) && res.published === true;
    const matchesCategory = onlyCategory ? res.category === onlyCategory : true;
    return matchesSearch && matchesCategory;
  });

  const categories = [...new Set(filteredResources.map(r => r.category))];

  return (
    <div className="flex flex-col gap-8">
      {!isEditing && (
        <div className="relative w-full max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#72777f] pointer-events-none" />
          <input
            id="resource-search"
            type="text"
            placeholder="Buscar recursos por nombre..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white rounded-xl border border-[#1c1c19]/12 pl-10 pr-9 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 shadow-sm transition-all placeholder:text-[#72777f]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-3 flex items-center text-[#72777f] hover:text-[#1c1c19] transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {loading && (
        <div className="text-center p-8 text-xs text-[#72777f]">Cargando recursos...</div>
      )}

      {!loading && categories.map(category => (
        <div key={category} className="flex flex-col gap-4">
          <h3 className="text-sm font-semibold text-[#1c1c19] border-b border-[#1c1c19]/12 pb-2">
            {category}
          </h3>
          <div className="flex flex-col gap-4">
            {filteredResources.filter(r => r.category === category).map(res => (
              <div
                key={res.id}
                onDragOver={(e) => handleDragOver(e, res.id)}
                onDrop={(e) => handleDrop(e, res.id)}
                className="relative"
              >
                <button
                  draggable={false}
                  onClick={() => {
                    if (moduleMode && onSelectResource) {
                      onSelectResource(res);
                    } else {
                      navigate(`/resourceView/${res.id}`);
                    }
                  }}
                  className="w-full flex flex-col md:flex-row items-stretch rounded-xl border border-[#1c1c19]/12 hover:border-[#0f4369]/40 transition-all text-left overflow-hidden focus:outline-none relative z-10 shadow-sm hover:shadow-md hover:-translate-y-0.5 bg-white group"
                >
                  {/* 1. Name and Category */}
                  <div className="flex flex-col flex-1 min-w-[160px] md:min-w-[200px] p-4 md:p-5 border-b md:border-b-0 md:border-r border-[#1c1c19]/8">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0f4369]/8 text-[#0f4369] text-[11px] font-medium">
                        <FileText size={11} />
                        {res.category}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold leading-snug text-[#1c1c19]">
                      {res.title}
                    </h3>
                    <span className="text-[11px] font-mono text-[#72777f] mt-auto pt-3 hidden md:block">
                      ID: {res.id.substring(0, 8)}
                    </span>
                  </div>

                  {/* 2. Preview */}
                  <div className="w-full md:w-[150px] lg:w-[180px] shrink-0 min-h-[100px] md:min-h-[115px] border-b md:border-b-0 md:border-r border-[#1c1c19]/8 bg-[#f6f3ee] relative flex items-center justify-center overflow-hidden">
                    {res.image_url ? (
                      <img
                        src={res.image_url}
                        alt={res.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <ResourcePlaceholder seed={res.id} iconSize={28} />
                    )}
                  </div>

                  {/* 3. Description */}
                  <div className="flex flex-col justify-center flex-[1.5] p-4 md:p-5 border-b md:border-b-0 md:border-r border-[#1c1c19]/8">
                    <p className="text-xs leading-relaxed text-[#72777f] line-clamp-2 md:line-clamp-3">
                      {res.description || 'Sin descripción disponible para este recurso.'}
                    </p>
                  </div>

                  {/* 4. Open Action */}
                  <div className="w-full md:w-[96px] shrink-0 flex items-center justify-center p-3 md:p-4 bg-[#fcf9f4] transition-colors group-hover:bg-[#0f4369]">
                    <div className="flex items-center md:flex-col gap-1.5 text-[#0f4369] group-hover:text-white transition-colors text-[11px] font-medium">
                      {moduleMode ? <Plus size={16} /> : <ArrowRight size={16} />}
                      <span>{moduleMode ? 'Agregar' : 'Abrir'}</span>
                    </div>
                  </div>
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}

      {!loading && resources.length === 0 && (
        <div className="py-12 flex flex-col items-center justify-center text-[#72777f] rounded-xl border border-dashed border-[#1c1c19]/15 bg-white/70">
          <ImageIcon size={28} className="mb-3 text-[#72777f]/50" />
          <span className="text-xs font-medium">No se encontraron recursos en la base de datos.</span>
        </div>
      )}

      {!loading && resources.length > 0 && filteredResources.length === 0 && (
        <div className="py-12 flex flex-col items-center justify-center text-[#72777f] rounded-xl border border-dashed border-[#1c1c19]/15 bg-white/70">
          <Search size={28} className="mb-3 text-[#72777f]/50" />
          <span className="text-xs font-medium">No hay resultados para "{searchQuery}".</span>
        </div>
      )}
    </div>
  );
}
