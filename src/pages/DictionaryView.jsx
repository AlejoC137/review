import React, { useState, useEffect } from 'react';
import {
  Book, Search, Plus, Trash2, Edit3, Save, ArrowUpRight, Info
} from 'lucide-react';

const INITIAL_TERMS = [
  { id: 1, term: 'BIM', definition: 'Building Information Modeling. Process for creating and managing information on a construction project throughout its whole life cycle.', category: 'GENERAL' },
  { id: 2, term: 'LOD', definition: 'Level of Development. Specifies the content and reliability of BIM elements at different stages.', category: 'TECHNICAL' },
  { id: 3, term: 'IFC', definition: 'Industry Foundation Classes. Open file format for exchanging BIM data between different software.', category: 'STANDARDS' },
  { id: 4, term: 'COBIE', definition: 'Construction Operations Building information exchange. Non-proprietary data format for the publication of a subset of BIM.', category: 'STANDARDS' },
  { id: 5, term: 'CLASH DETECTION', definition: 'Automated process for identifying where building elements occupy the same space.', category: 'TECHNICAL' }
];

const DictionaryView = () => {
  const [terms, setTerms] = useState(() => {
    const saved = localStorage.getItem('bim_dictionary_terms');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        console.error('Failed to parse dictionary terms from localStorage', e);
      }
    }
    return INITIAL_TERMS;
  });

  useEffect(() => {
    localStorage.setItem('bim_dictionary_terms', JSON.stringify(terms));
  }, [terms]);

  const [activeTermId, setActiveTermId] = useState(terms.length > 0 ? terms[0].id : null);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [editTerm, setEditTerm] = useState('');
  const [editDefinition, setEditDefinition] = useState('');
  const [editCategory, setEditCategory] = useState('GENERAL');

  const activeTerm = terms.find(t => t.id === activeTermId);

  useEffect(() => {
    if (activeTerm) {
      setEditTerm(activeTerm.term);
      setEditDefinition(activeTerm.definition);
      setEditCategory(activeTerm.category);
    }
  }, [activeTerm]);

  const filteredTerms = terms.filter(t =>
    t.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.definition.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSave = () => {
    setTerms(prev => prev.map(t =>
      t.id === activeTermId
        ? { ...t, term: editTerm, definition: editDefinition, category: editCategory }
        : t
    ));
    setIsEditing(false);
  };

  const handleCreate = () => {
    const newId = Math.max(...terms.map(t => t.id), 0) + 1;
    const newEntry = {
      id: newId,
      term: editTerm || 'NEW_TERM',
      definition: editDefinition || 'Definition goes here...',
      category: editCategory
    };
    setTerms([...terms, newEntry]);
    setActiveTermId(newId);
    setIsCreating(false);
    resetForm();
  };

  const handleDelete = (id) => {
    if (!window.confirm("¿Seguro que quieres eliminar este término del diccionario?")) return;
    const newTerms = terms.filter(t => t.id !== id);
    setTerms(newTerms);
    if (activeTermId === id) {
      if (newTerms.length > 0) {
        setActiveTermId(newTerms[0].id);
      } else {
        setActiveTermId(null);
      }
    }
  };

  const resetForm = () => {
    setEditTerm('');
    setEditDefinition('');
    setEditCategory('GENERAL');
  };

  return (
    <div className="flex-1 overflow-hidden flex flex-col md:flex-row h-full bg-[#fcf9f4]">
      {/* LEFT PANEL: Term List */}
      <div className="w-full md:w-80 border-r border-[#1c1c19]/12 bg-[#f6f3ee] flex flex-col shrink-0">
        <div className="p-5 border-b border-[#1c1c19]/12 bg-white">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#0f4369] text-white flex items-center justify-center shadow-sm">
                <Book size={16} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#1c1c19] leading-tight">Glosario BIM</h2>
                <p className="text-[11px] text-[#72777f]">{terms.length} términos</p>
              </div>
            </div>
          </div>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
            <input
              type="text"
              placeholder="Buscar términos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg py-2 pl-9 pr-3 text-xs text-[#1c1c19] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
            />
          </div>
        </div>

        <div className="p-3 space-y-1.5 flex-1 overflow-y-auto custom-scrollbar">
          {filteredTerms.map((t) => {
            const isActive = activeTermId === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setActiveTermId(t.id);
                  setIsCreating(false);
                  setIsEditing(false);
                }}
                className="w-full text-left group transition-all"
              >
                <div
                  className={`px-3.5 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                    isActive
                      ? 'bg-white border-[#0f4369]/30 shadow-sm'
                      : 'bg-transparent border-transparent hover:bg-white hover:border-[#1c1c19]/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div className={`text-xs font-semibold truncate ${isActive ? 'text-[#0f4369]' : 'text-[#1c1c19]'}`}>
                      {t.term}
                    </div>
                    <div className="text-[11px] text-[#72777f] mt-0.5">{t.category}</div>
                  </div>
                  {isActive && <ArrowUpRight size={14} className="text-[#0f4369] shrink-0" />}
                </div>
              </button>
            );
          })}

          <button
            onClick={() => {
              setIsCreating(true);
              setActiveTermId(null);
              resetForm();
            }}
            className="mt-4 border border-dashed border-[#1c1c19]/20 rounded-xl p-3.5 flex items-center justify-center gap-2 w-full text-xs font-medium text-[#72777f] hover:text-[#0f4369] hover:border-[#0f4369]/40 hover:bg-white transition-all"
          >
            <Plus size={15} />
            <span>Agregar término</span>
          </button>
        </div>

        <div className="px-5 py-3 bg-white border-t border-[#1c1c19]/10 flex items-center justify-between text-[11px] text-[#72777f]">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[#0f4369] rounded-full" />
            Diccionario local
          </span>
          <span className="font-medium tabular-nums">{terms.length} entradas</span>
        </div>
      </div>

      {/* RIGHT PANEL: Content Viewer/Editor */}
      <div className="flex-1 overflow-y-auto p-6 md:p-12 custom-scrollbar bg-[#fcf9f4]">
        <div className="max-w-3xl mx-auto">
          {isCreating || isEditing ? (
            <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm p-6 md:p-8 space-y-6">
              <div className="border-b border-[#1c1c19]/10 pb-5">
                <span className="text-[11px] font-medium text-[#0f4369] bg-[#0f4369]/10 px-2.5 py-0.5 rounded-full inline-block mb-2">
                  {isCreating ? 'Nueva entrada' : `Editando ${activeTerm?.term}`}
                </span>
                <h1 className="text-2xl font-semibold text-[#1c1c19]">
                  {isCreating ? 'Crear término' : 'Editar término'}
                </h1>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-[#72777f]">Nombre del término</label>
                  <input
                    type="text"
                    value={editTerm}
                    onChange={e => setEditTerm(e.target.value)}
                    placeholder="Ej: Digital Twin"
                    className="bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm text-[#1c1c19] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-[#72777f]">Categoría</label>
                  <select
                    value={editCategory}
                    onChange={e => setEditCategory(e.target.value)}
                    className="bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm text-[#1c1c19] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                  >
                    <option value="GENERAL">GENERAL</option>
                    <option value="TECHNICAL">TECHNICAL</option>
                    <option value="STANDARDS">STANDARDS</option>
                    <option value="MANAGEMENT">MANAGEMENT</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-[#72777f]">Definición</label>
                <textarea
                  rows={6}
                  value={editDefinition}
                  onChange={e => setEditDefinition(e.target.value)}
                  placeholder="Explica el término aquí..."
                  className="bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg p-3.5 text-sm text-[#1c1c19] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-[#1c1c19]/10">
                <button
                  onClick={() => {
                    setIsCreating(false);
                    setIsEditing(false);
                  }}
                  className="px-4 py-2 bg-white text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-medium hover:bg-[#f6f3ee] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={isCreating ? handleCreate : handleSave}
                  className="px-5 py-2 bg-[#0f4369] hover:bg-[#0a314e] text-white rounded-lg text-xs font-medium transition-colors shadow-sm flex items-center gap-2"
                >
                  <Save size={14} />
                  {isCreating ? 'Crear término' : 'Guardar cambios'}
                </button>
              </div>
            </div>
          ) : activeTerm ? (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#1c1c19]/12">
                <div>
                  <div className="flex items-center gap-2 text-[#0f4369] mb-2">
                    <Book size={14} />
                    <span className="text-[11px] font-medium uppercase tracking-wide">
                      Glosario BIM • Entrada {activeTerm.id.toString().padStart(3, '0')}
                    </span>
                  </div>
                  <h1 className="text-3xl md:text-4xl font-semibold text-[#1c1c19] leading-tight">
                    {activeTerm.term}
                  </h1>
                </div>

                <div className="flex gap-2 no-print">
                  <button
                    onClick={() => setIsEditing(true)}
                    className="p-2.5 rounded-lg border border-[#1c1c19]/12 bg-white text-[#72777f] hover:text-[#0f4369] hover:bg-[#f6f3ee] transition-colors shadow-sm"
                    title="Editar término"
                  >
                    <Edit3 size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(activeTerm.id)}
                    className="p-2.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 transition-colors shadow-sm"
                    title="Eliminar término"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-8 md:p-10 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-[0.04] pointer-events-none">
                  <Info size={120} strokeWidth={1.25} />
                </div>

                <div className="flex items-center gap-3 mb-6">
                  <span className="px-3 py-1 rounded-full bg-[#0f4369]/10 text-[#0f4369] text-[11px] font-medium">
                    {activeTerm.category}
                  </span>
                </div>

                <p className="text-base md:text-lg text-[#1c1c19] leading-relaxed relative z-10">
                  {activeTerm.definition}
                </p>

                <div className="mt-10 pt-5 border-t border-[#1c1c19]/10 flex justify-between items-center text-[11px] text-[#72777f]">
                  <span>Sistema BIM Review</span>
                  <span className="font-mono">REF: 44.20.11</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-[#72777f] py-24">
              <div className="w-16 h-16 rounded-2xl bg-[#f6f3ee] border border-[#1c1c19]/10 flex items-center justify-center mb-4">
                <Book size={28} className="text-[#0f4369]/50" />
              </div>
              <p className="text-sm font-medium text-[#1c1c19]">Selecciona un término para ver su definición</p>
              <p className="text-xs text-[#72777f] mt-1">O crea una nueva entrada en el panel lateral.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DictionaryView;
