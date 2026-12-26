import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Edit2, Check, Loader2, Bot, Copy, CheckCircle, Play } from 'lucide-react';
import { projectService } from '../../services/projectService';
import { useAuth } from '../../context/AuthContext';
import { PROMPTS } from '../../config/aiPrompts';

export default function SpecialtiesModal({ isOpen, onClose, onSelectSpecialty, projectId }) {
  const { isAdmin } = useAuth();
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showAiInput, setShowAiInput] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [jsonError, setJsonError] = useState(null);
  const [parsedData, setParsedData] = useState(null);

  const [form, setForm] = useState({ name: '', description: '' });

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(PROMPTS.specialties);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 2000);
  };

  const handleJsonChange = (e) => {
    const text = e.target.value;
    setJsonInput(text);
    setJsonError(null);
    setParsedData(null);

    if (!text.trim()) return;

    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        throw new Error('El JSON debe ser un Array [...]');
      }
      setParsedData(parsed);
    } catch (err) {
      setJsonError(err.message);
    }
  };

  const handleProcessJson = async () => {
    if (!parsedData || !Array.isArray(parsedData)) return;
    try {
      setLoading(true);
      for (const Specialty of parsedData) {
        if (Specialty.name) {
          await projectService.createSpecialty({ name: Specialty.name, description: Specialty.description || '', project_id: projectId });
        }
      }
      setJsonInput('');
      setParsedData(null);
      setShowAiInput(false);
      fetchSpecialties();
      alert("Especialidades importadas correctamente.");
    } catch (err) {
      console.error("Error importando JSON:", err);
      alert("Error al importar Specialtys: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchSpecialties();
    }
  }, [isOpen]);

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

  const handleSave = async () => {
    if (!form.name.trim()) return;
    try {
      if (editingId) {
        await projectService.updateSpecialty(editingId, form);
      } else {
        await projectService.createSpecialty({ ...form, project_id: projectId });
      }
      setForm({ name: '', description: '' });
      setIsAdding(false);
      setEditingId(null);
      fetchSpecialties();
    } catch (error) {
      console.error("Error saving specialty:", error);
      alert("Error al guardar la Especialidad. Asegúrese de que la tabla 'specialties' exista en la base de datos.");
    }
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

  const startEdit = (Specialty) => {
    setForm({ name: Specialty.name, description: Specialty.description || '' });
    setEditingId(Specialty.id);
    setIsAdding(true);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1c19]/45 backdrop-blur-sm p-4">
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[82vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#1c1c19]/12 flex justify-between items-center bg-[#f6f3ee]">
          <h2 className="text-lg font-bold text-[#1c1c19] tracking-tight">Catálogo de Especialidades</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white border border-transparent hover:border-[#1c1c19]/12 transition-all"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex-1 overflow-y-auto bg-[#fcf9f4] space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <p className="text-xs text-[#72777f]">Selecciona o administra las especialidades disponibles</p>
            <div className="flex gap-2">
              {isAdmin && !isAdding && (
                <button
                  onClick={() => setShowAiInput(!showAiInput)}
                  className="flex items-center gap-1.5 bg-white text-[#1c1c19] px-3 py-2 rounded-lg text-xs font-semibold border border-[#1c1c19]/12 hover:bg-[#f6f3ee] shadow-sm transition-all"
                >
                  <Bot size={14} className="text-[#0f4369]" />
                  {showAiInput ? 'Ocultar IA' : 'Asistente IA'}
                </button>
              )}
              {!isAdding && (
                <button
                  onClick={() => { setForm({ name: '', description: '' }); setEditingId(null); setIsAdding(true); setShowAiInput(false); }}
                  className="flex items-center gap-1.5 bg-[#0f4369] text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-[#0c3654] shadow-sm transition-all"
                >
                  <Plus size={14} /> Nueva Especialidad
                </button>
              )}
            </div>
          </div>

          {isAdmin && showAiInput && !isAdding && (
            <div className="border border-[#0f4369]/25 rounded-xl overflow-hidden shadow-sm bg-white flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#1c1c19]/12 bg-[#f6f3ee]">
                <div className="flex items-center gap-2">
                  <Bot size={16} className="text-[#0f4369]" />
                  <h3 className="text-xs font-bold text-[#0f4369]">Importador IA (JSON)</h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyPrompt}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#0f4369]/25 rounded-md text-[11px] font-semibold text-[#0f4369] hover:bg-[#0f4369]/5 transition-colors"
                  >
                    {copyFeedback ? <CheckCircle size={12} /> : <Copy size={12} />}
                    <span>{copyFeedback ? 'Copiado' : 'Copiar Prompt'}</span>
                  </button>
                  <button
                    onClick={handleProcessJson}
                    disabled={!parsedData || !!jsonError}
                    className="flex items-center gap-1.5 px-3 py-1 bg-[#0f4369] text-white rounded-md text-[11px] font-semibold hover:bg-[#0c3654] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Play size={12} /> Procesar JSON
                  </button>
                </div>
              </div>
              <div className="relative h-32">
                <textarea
                  className="w-full h-full p-3.5 border-none resize-none bg-white focus:outline-none text-xs font-mono text-[#1c1c19] leading-relaxed"
                  placeholder="Pega aquí el JSON generado por la IA..."
                  value={jsonInput}
                  onChange={handleJsonChange}
                  spellCheck={false}
                />
                <div className="absolute bottom-2.5 right-2.5 pointer-events-none flex gap-2">
                  {parsedData && (
                    <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 border border-emerald-200 rounded-md text-[11px] font-semibold">
                      JSON válido ({parsedData.length})
                    </span>
                  )}
                  {jsonError && (
                    <span className="bg-red-50 text-red-700 px-2.5 py-1 border border-red-200 rounded-md text-[11px] font-semibold">
                      Error de sintaxis
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {isAdding && (
            <div className="p-5 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-[#1c1c19]">
                {editingId ? 'Editar Especialidad' : 'Nueva Especialidad'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#72777f] block">Nombre de la Especialidad *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-sm font-medium focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none"
                    placeholder="Ej. Arquitectura BIM"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#72777f] block">Descripción</label>
                  <input
                    type="text"
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-sm focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none"
                    placeholder="Opcional..."
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setIsAdding(false)}
                  className="px-4 py-2 bg-white border border-[#1c1c19]/12 rounded-lg text-xs font-semibold text-[#1c1c19] hover:bg-[#f6f3ee] transition-all"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  className="px-4 py-2 bg-[#0f4369] text-white rounded-lg text-xs font-semibold hover:bg-[#0c3654] shadow-sm transition-all"
                >
                  Guardar
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center p-8">
              <Loader2 size={28} className="animate-spin text-[#0f4369]" />
            </div>
          ) : (
            <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f6f3ee] border-b border-[#1c1c19]/12 text-[11px] font-semibold uppercase tracking-wider text-[#72777f]">
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3">Descripción</th>
                    <th className="px-4 py-3 w-24 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1c1c19]/10">
                  {specialties.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-6 text-center text-xs text-[#72777f]">
                        No hay especialidades registradas
                      </td>
                    </tr>
                  ) : (
                    specialties.map((specialty) => (
                      <tr key={specialty.id} className="hover:bg-[#fcf9f4] transition-colors">
                        <td className="px-4 py-3 font-semibold text-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => onSelectSpecialty(specialty)}
                              className="text-[#0f4369] hover:underline flex items-center gap-2 text-left"
                              title="Seleccionar esta Especialidad"
                            >
                              <Check size={14} /> {specialty.name}
                            </button>
                            {!specialty.project_id && (
                              <span className="bg-[#f6f3ee] text-[#72777f] px-2 py-0.5 text-[11px] font-medium border border-[#1c1c19]/12 rounded-md">
                                Global
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#72777f]">
                          {specialty.description || '-'}
                        </td>
                        <td className="px-4 py-3 flex justify-center gap-1.5">
                          <button
                            onClick={() => startEdit(specialty)}
                            className="p-1.5 rounded-lg text-[#0f4369] hover:bg-[#0f4369]/10 transition-colors"
                            title="Editar"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(specialty.id)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
