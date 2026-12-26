import React, { useState, useEffect } from 'react';
import {
  Database, Plus, Trash2, Edit2, Check, Loader2, Bot,
  X, Save, AlertCircle
} from 'lucide-react';
import { projectService } from '../../services/projectService';
import { useAuth } from '../../context/AuthContext';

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

export default function SpecialtiesProjectTab({ project }) {
  const { isAdmin } = useAuth();
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showAiInput, setShowAiInput] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [jsonError, setJsonError] = useState(null);
  const [parsedData, setParsedData] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);

  const [form, setForm] = useState({ name: '', abbreviation: '', description: '', responsible_name: '' });

  useEffect(() => {
    if (project?.id) {
      fetchSpecialties();
    }
  }, [project?.id]);

  const fetchSpecialties = async () => {
    try {
      setLoading(true);
      const [specData, staffData, dirData] = await Promise.all([
        projectService.getSpecialties(project.id),
        projectService.getStaff(),
        projectService.getDirectoryContacts(project.id)
      ]);
      setSpecialties(specData || []);

      const combinedTeam = [
        ...(staffData || []).map(s => ({ id: s.id, name: s.name || s.nombre, type: 'Staff' })),
        ...(dirData || []).map(d => ({ id: d.id, name: d.name, type: 'Directorio' }))
      ];
      setTeamMembers(combinedTeam);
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

  const handleJsonChange = (e) => {
    const text = e.target.value;
    setJsonInput(text);
    setJsonError(null);
    setParsedData(null);
    if (!text.trim()) return;
    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('El JSON debe ser un Array [...]');
      setParsedData(parsed);
    } catch (err) {
      setJsonError(err.message);
    }
  };

  const handleProcessJson = async () => {
    if (!parsedData || !Array.isArray(parsedData)) return;
    try {
      setLoading(true);
      for (const spec of parsedData) {
        if (spec.name) {
          const abbreviation = spec.abbreviation || generateAbbreviation(spec.name);
          await projectService.createSpecialty({
            name: spec.name,
            abbreviation,
            description: spec.description || '',
            project_id: project.id
          });
        }
      }
      setJsonInput('');
      setParsedData(null);
      setShowAiInput(false);
      fetchSpecialties();
      alert("Especialidades importadas correctamente.");
    } catch (err) {
      console.error("Error importando JSON:", err);
      alert("Error al importar Especialidades: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadStandardDisciplines = async () => {
    if (!window.confirm("¿Cargar las disciplinas estándar de la Matriz LOD como especialidades?")) return;
    try {
      setLoading(true);
      const standardDisciplines = [
        'Espacial', 'Sitio', 'Cimentación', 'Estructura', 'Envolvente',
        'Interiorismo', 'Plomería', 'Eléctrica y Comunicación', 'Seguridad y Control', 'HVAC'
      ];
      for (const d of standardDisciplines) {
        if (!specialties.find(s => s.name.toLowerCase() === d.toLowerCase())) {
          await projectService.createSpecialty({
            name: d,
            abbreviation: generateAbbreviation(d),
            description: `Especialidad estándar: ${d}`,
            project_id: project.id
          });
        }
      }
      await fetchSpecialties();
      alert("Disciplinas estándar cargadas correctamente como especialidades.");
    } catch (err) {
      console.error(err);
      alert("Error al cargar disciplinas: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    try {
      const specialtyData = {
        name: form.name,
        abbreviation: form.abbreviation || null,
        description: form.description || null,
        responsible_name: form.responsible_name || null,
        project_id: project.id
      };
      if (editingId) {
        await projectService.updateSpecialty(editingId, specialtyData);
      } else {
        await projectService.createSpecialty(specialtyData);
      }
      setForm({ name: '', abbreviation: '', description: '', responsible_name: '' });
      setIsAdding(false);
      setEditingId(null);
      fetchSpecialties();
    } catch (error) {
      console.error("Error saving specialty:", error);
      alert("Error al guardar la Especialidad: " + error.message);
    }
  };

  const startEdit = (spec) => {
    setForm({
      name: spec.name,
      abbreviation: spec.abbreviation || generateAbbreviation(spec.name),
      description: spec.description || '',
      responsible_name: spec.responsible_name || ''
    });
    setEditingId(spec.id);
    setIsAdding(false);
    setShowAiInput(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("¿Eliminar esta Especialidad?")) return;
    try {
      await projectService.deleteSpecialty(id);
      fetchSpecialties();
    } catch (error) {
      console.error("Error deleting Specialty:", error);
    }
  };

  const inputClass =
    'w-full px-3 py-2 bg-white border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369] transition-colors';

  return (
    <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-6 py-4 border-b border-[#1c1c19]/10 flex flex-wrap justify-between items-center gap-3 bg-[#f6f3ee]">
        <div>
          <h2 className="text-lg font-semibold text-[#1c1c19]">Catálogo de Especialidades</h2>
          <p className="text-xs text-[#72777f] mt-0.5">Selecciona o administra las disciplinas asignadas al proyecto.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && !isAdding && (
            <button
              onClick={() => setShowAiInput(!showAiInput)}
              className="inline-flex items-center gap-1.5 bg-white text-[#1c1c19] px-3 py-2 rounded-lg text-xs font-medium border border-[#1c1c19]/15 hover:bg-[#fcf9f4] transition-colors"
            >
              <Bot size={14} className="text-[#0f4369]" /> {showAiInput ? 'Ocultar IA' : 'Asistente IA'}
            </button>
          )}
          {!isAdding && specialties.length === 0 && (
            <button
              onClick={handleLoadStandardDisciplines}
              className="inline-flex items-center gap-1.5 bg-sky-50 text-[#0f4369] px-3 py-2 rounded-lg text-xs font-medium border border-sky-200 hover:bg-sky-100 transition-colors"
              title="Cargar las disciplinas estándar de la matriz LOD (Sitio, Estructura, etc.)"
            >
              <Database size={14} /> Cargar disciplinas LOD
            </button>
          )}
          {!isAdding && (
            <button
              onClick={() => { setForm({ name: '', abbreviation: '', description: '', responsible_name: '' }); setEditingId(null); setIsAdding(true); setShowAiInput(false); }}
              className="inline-flex items-center gap-1.5 bg-[#0f4369] text-white px-3.5 py-2 rounded-lg text-xs font-medium hover:bg-[#0b3350] shadow-sm transition-colors"
            >
              <Plus size={14} /> Nueva especialidad
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-5">
        {showAiInput && !isAdding && (
          <div className="p-5 border border-dashed border-[#0f4369]/30 rounded-xl bg-[#fcf9f4] space-y-3">
            <h3 className="text-sm font-semibold text-[#0f4369] flex items-center gap-2">
              <Bot size={16} /> Pegar JSON de especialidades
            </h3>
            <textarea
              className="w-full h-32 p-3 font-mono text-xs bg-white border border-[#1c1c19]/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]"
              placeholder={'[\n  { "name": "Arquitectura BIM", "description": "Modelado BIM Arquitectura" }\n]'}
              value={jsonInput}
              onChange={handleJsonChange}
            />
            {jsonError && (
              <div className="text-red-600 text-xs font-medium flex items-center gap-1.5">
                <AlertCircle size={13} /> {jsonError}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowAiInput(false)} className="px-3.5 py-1.5 border border-[#1c1c19]/15 bg-white rounded-lg text-xs font-medium text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors">
                Cancelar
              </button>
              <button
                onClick={handleProcessJson}
                disabled={!parsedData || loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0f4369] text-white rounded-lg text-xs font-medium hover:bg-[#0b3350] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                Procesar {parsedData ? `(${parsedData.length})` : ''}
              </button>
            </div>
          </div>
        )}

        {isAdding && !editingId && (
          <div className="p-5 border border-[#1c1c19]/12 rounded-xl bg-[#fcf9f4] space-y-4">
            <h3 className="text-sm font-semibold text-[#1c1c19]">Nueva especialidad</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="text-xs font-medium text-[#72777f] mb-1.5 block">Nombre *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={handleNameChange}
                  className={inputClass}
                  placeholder="Ej. Diseño Arquitectónico"
                />
              </div>
              <div className="md:col-span-1">
                <label className="text-xs font-medium text-[#72777f] mb-1.5 block">Diminutivo</label>
                <input
                  type="text"
                  value={form.abbreviation}
                  onChange={e => setForm({ ...form, abbreviation: e.target.value.toUpperCase() })}
                  maxLength={10}
                  className={`${inputClass} font-mono uppercase`}
                  placeholder="ARC"
                />
              </div>
              <div className="md:col-span-1">
                <label className="text-xs font-medium text-[#72777f] mb-1.5 block">Responsable</label>
                <select
                  value={form.responsible_name}
                  onChange={e => setForm({ ...form, responsible_name: e.target.value })}
                  className={inputClass}
                >
                  <option value="">Sin asignar</option>
                  {teamMembers.map(member => (
                    <option key={member.id} value={member.name}>{member.name} ({member.type})</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className="text-xs font-medium text-[#72777f] mb-1.5 block">Descripción</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  className={inputClass}
                  placeholder="Opcional..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setIsAdding(false)} className="px-4 py-2 border border-[#1c1c19]/15 bg-white rounded-lg text-xs font-medium text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors">
                Cancelar
              </button>
              <button onClick={handleSave} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0f4369] text-white rounded-lg text-xs font-medium hover:bg-[#0b3350] shadow-sm transition-colors">
                <Save size={13} /> Guardar
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center p-10">
            <Loader2 size={28} className="animate-spin text-[#0f4369]" />
          </div>
        ) : (
          <div className="border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f6f3ee] border-b border-[#1c1c19]/10 text-[11px] uppercase font-semibold tracking-wider text-[#72777f]">
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3 w-28 text-center">Diminutivo</th>
                    <th className="px-4 py-3">Responsable</th>
                    <th className="px-4 py-3">Descripción</th>
                    <th className="px-4 py-3 w-24 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1c1c19]/8">
                  {specialties.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-sm text-[#72777f]">
                        No hay especialidades registradas.
                      </td>
                    </tr>
                  ) : (
                    specialties.map((specialty) => (
                      <tr key={specialty.id} className={`transition-colors ${editingId === specialty.id ? 'bg-[#fcf9f4]' : 'bg-white hover:bg-[#fcf9f4]'}`}>
                        {editingId === specialty.id ? (
                          <>
                            <td className="p-2.5">
                              <input
                                type="text"
                                value={form.name}
                                onChange={handleNameChange}
                                className="w-full px-2.5 py-1.5 bg-white border border-[#1c1c19]/15 rounded-lg text-xs font-medium focus:outline-none focus:border-[#0f4369]"
                                placeholder="Nombre"
                              />
                            </td>
                            <td className="p-2.5">
                              <input
                                type="text"
                                value={form.abbreviation}
                                onChange={e => setForm({ ...form, abbreviation: e.target.value.toUpperCase() })}
                                maxLength={10}
                                className="w-full px-2 py-1.5 bg-white border border-[#1c1c19]/15 rounded-lg text-xs font-mono font-semibold text-center uppercase focus:outline-none focus:border-[#0f4369]"
                                placeholder="ARC"
                              />
                            </td>
                            <td className="p-2.5">
                              <select
                                value={form.responsible_name}
                                onChange={e => setForm({ ...form, responsible_name: e.target.value })}
                                className="w-full px-2.5 py-1.5 bg-white border border-[#1c1c19]/15 rounded-lg text-xs focus:outline-none focus:border-[#0f4369]"
                              >
                                <option value="">Sin asignar</option>
                                {teamMembers.map(member => (
                                  <option key={member.id} value={member.name}>{member.name}</option>
                                ))}
                              </select>
                            </td>
                            <td className="p-2.5">
                              <input
                                type="text"
                                value={form.description}
                                onChange={e => setForm({ ...form, description: e.target.value })}
                                className="w-full px-2.5 py-1.5 bg-white border border-[#1c1c19]/15 rounded-lg text-xs focus:outline-none focus:border-[#0f4369]"
                                placeholder="Descripción"
                              />
                            </td>
                            <td className="p-2.5">
                              <div className="flex justify-center gap-1.5">
                                <button onClick={handleSave} className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0b3350] transition-colors" title="Guardar">
                                  <Save size={13} />
                                </button>
                                <button onClick={() => setEditingId(null)} className="p-1.5 rounded-lg bg-white border border-[#1c1c19]/15 text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors" title="Cancelar">
                                  <X size={13} />
                                </button>
                              </div>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-4 py-3 text-sm font-medium text-[#1c1c19]">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Check size={14} className="text-[#0f4369]/60 shrink-0" />
                                <span>{specialty.name}</span>
                                {!specialty.project_id && (
                                  <span className="bg-[#f6f3ee] text-[#72777f] px-2 py-0.5 text-[11px] font-medium rounded-full border border-[#1c1c19]/10">
                                    Global
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="inline-block px-2 py-0.5 rounded-md bg-[#f6f3ee] border border-[#1c1c19]/10 font-mono text-xs font-semibold text-[#0f4369]">
                                {specialty.abbreviation || '—'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#1c1c19]">
                              {specialty.responsible_name ? (
                                <span className="inline-block bg-[#0f4369]/8 text-[#0f4369] px-2.5 py-0.5 rounded-full font-medium">
                                  {specialty.responsible_name}
                                </span>
                              ) : (
                                <span className="text-[#72777f]">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#72777f]">
                              {specialty.description || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex justify-center gap-1.5">
                                <button onClick={() => startEdit(specialty)} className="p-1.5 rounded-lg text-[#0f4369] hover:bg-[#0f4369]/10 transition-colors" title="Editar">
                                  <Edit2 size={13} />
                                </button>
                                <button onClick={() => handleDelete(specialty.id)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors" title="Eliminar">
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
