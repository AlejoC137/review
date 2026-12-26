import React, { useState, useEffect } from 'react';
import { Database, Plus, Trash2, Edit2, Loader2, X, Save } from 'lucide-react';
import { projectService } from '../services/projectService';
import { useAuth } from '../context/AuthContext';
import { PROMPTS } from '../config/aiPrompts';

const translateToEnglish = (spanishName) => {
  const dictionary = {
    'arquitectura': 'architecture',
    'diseño arquitectónico': 'architecture',
    'estructura': 'structure',
    'hidrosanitario': 'plumbing',
    'eléctrico': 'electrical',
    'red contra incendio': 'fire protection',
    'aire acondicionado': 'hvac',
    'presupuesto': 'budget',
    'programación': 'scheduling',
    'interventoría': 'supervision',
    'constructora': 'construction',
    'topografía': 'surveying',
    'geotecnia': 'geotechnical',
    'paisajismo': 'landscape',
    'acústica': 'acoustics',
    'iluminación': 'lighting'
  };

  const lowerName = spanishName.toLowerCase().trim();
  return dictionary[lowerName] || lowerName;
};

const generateAbbreviation = (name) => {
  if (!name) return '';
  const englishName = translateToEnglish(name);
  return englishName.substring(0, 3).toUpperCase();
};

export default function SpecialtiesView({ projectId = null }) {
  const { isAdmin, isBimManager } = useAuth();
  const canEdit = isAdmin || (projectId && isBimManager);
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({ name: '', abbreviation: '', description: '' });

  useEffect(() => {
    fetchSpecialties();
  }, []);

  const fetchSpecialties = async () => {
    try {
      setLoading(true);
      const data = await projectService.getSpecialties(projectId);
      setSpecialties(data || []);
    } catch (error) {
      console.error("Error fetching specialties:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleNameChange = (e) => {
    const newName = e.target.value;
    setForm(prev => {
      const updated = { ...prev, name: newName };
      if (!prev.abbreviation || prev.abbreviation === generateAbbreviation(prev.name)) {
        updated.abbreviation = generateAbbreviation(newName);
      }
      return updated;
    });
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    try {
      if (editingId) {
        await projectService.updateSpecialty(editingId, form);
      } else {
        await projectService.createSpecialty({ ...form, project_id: projectId });
      }
      setForm({ name: '', abbreviation: '', description: '' });
      setIsAdding(false);
      setEditingId(null);
      fetchSpecialties();
    } catch (error) {
      console.error("Error saving specialty:", error);
      alert("Error al guardar la Especialidad. Asegúrese de haber ejecutado el script SQL para actualizar la tabla.");
    }
  };

  const handleEdit = (specialty) => {
    setForm({
      name: specialty.name,
      abbreviation: specialty.abbreviation || generateAbbreviation(specialty.name),
      description: specialty.description || ''
    });
    setEditingId(specialty.id);
    setIsAdding(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Está seguro de eliminar esta Especialidad?')) return;
    try {
      const { supabase } = await import('../services/supabaseClient');
      const { error } = await supabase.from('specialties').delete().eq('id', id);
      if (error) throw error;
      fetchSpecialties();
    } catch (error) {
      console.error("Error deleting specialty:", error);
      alert("Error al eliminar la especialidad.");
    }
  };

  const renderForm = () => (
    <div className="bg-white rounded-xl border border-[#1c1c19]/12 p-5 mb-6 shadow-sm">
      <div className="flex justify-between items-center mb-4 pb-3 border-b border-[#1c1c19]/10">
        <h3 className="text-sm font-semibold text-[#1c1c19]">
          {editingId ? 'Editar especialidad' : 'Nueva especialidad'}
        </h3>
        <button
          onClick={() => { setIsAdding(false); setEditingId(null); setForm({ name: '', abbreviation: '', description: '' }); }}
          className="p-1 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#f6f3ee]"
        >
          <X size={16} />
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <div className="md:col-span-3">
          <label className="text-[11px] font-medium text-[#72777f] block mb-1">Nombre</label>
          <input
            type="text"
            className="w-full text-xs px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
            placeholder="Ej. Arquitectura"
            value={form.name}
            onChange={handleNameChange}
          />
        </div>
        <div className="md:col-span-1">
          <label className="text-[11px] font-medium text-[#72777f] block mb-1">Diminutivo</label>
          <input
            type="text"
            className="w-full text-xs px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 uppercase font-mono"
            placeholder="ARC"
            maxLength={10}
            value={form.abbreviation}
            onChange={(e) => setForm({ ...form, abbreviation: e.target.value.toUpperCase() })}
          />
        </div>
        <div className="md:col-span-4">
          <label className="text-[11px] font-medium text-[#72777f] block mb-1">Descripción</label>
          <textarea
            className="w-full text-xs px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 min-h-[70px]"
            placeholder="Descripción opcional..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={() => { setIsAdding(false); setEditingId(null); setForm({ name: '', abbreviation: '', description: '' }); }}
          className="px-4 py-2 rounded-lg text-xs font-medium border border-[#1c1c19]/12 bg-[#f6f3ee] hover:bg-[#eae5dc] transition-colors"
        >
          Cancelar
        </button>
        <button
          onClick={handleSave}
          className="px-4 py-2 rounded-lg text-xs font-medium bg-[#0f4369] text-white hover:bg-[#0c3554] transition-colors inline-flex items-center gap-1.5 shadow-sm"
        >
          <Save size={14} /> Guardar
        </button>
      </div>
    </div>
  );

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto h-full flex flex-col bg-[#fcf9f4]">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-5 border-b border-[#1c1c19]/12">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
            <Database size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#1c1c19]">
              Catálogo de Especialidades
            </h1>
            <p className="text-xs text-[#72777f]">
              Administra las especialidades y disciplinas del sistema
            </p>
          </div>
        </div>

        {canEdit && !isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] shadow-sm transition-all"
          >
            <Plus size={15} /> Nueva especialidad
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="animate-spin text-[#0f4369]" size={26} />
          </div>
        ) : (
          <>
            {isAdding && renderForm()}

            {specialties.length === 0 && !isAdding ? (
              <div className="text-center py-14 bg-white rounded-xl border border-dashed border-[#1c1c19]/15">
                <Database className="mx-auto text-[#72777f]/50 mb-3" size={28} />
                <p className="text-[#72777f] text-sm">No hay especialidades registradas.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {specialties.map(spec => (
                  <div
                    key={spec.id}
                    className="bg-white rounded-xl border border-[#1c1c19]/12 p-5 flex flex-col group hover:border-[#0f4369]/35 hover:shadow-md transition-all"
                  >
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <h4 className="font-semibold text-sm text-[#1c1c19]">{spec.name}</h4>
                      {spec.abbreviation && (
                        <span className="bg-[#f6f3ee] text-[#0f4369] px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold border border-[#1c1c19]/10 shrink-0">
                          {spec.abbreviation}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#72777f] line-clamp-3 flex-1 mb-4 leading-relaxed">
                      {spec.description || 'Sin descripción'}
                    </p>

                    {canEdit && (
                      <div className="flex justify-end gap-1.5 mt-auto pt-3 border-t border-[#1c1c19]/8 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleEdit(spec)}
                          className="p-1.5 rounded-lg text-[#72777f] hover:text-[#0f4369] hover:bg-[#0f4369]/8 transition-colors"
                          title="Editar"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(spec.id)}
                          className="p-1.5 rounded-lg text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2] transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
